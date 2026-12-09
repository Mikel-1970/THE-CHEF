import {isRegisteredSharedRecipe} from './recipeCatalog';
import {getRegisteredCatalogImage} from './registeredCatalogImages';
import {readSyncedPhoto,saveSyncedPhoto,type PhotoKind} from './recipePhotoSync';
import {getRecipePhotoChoice} from './recipePhotoChoice';
import {mediaOperation} from './mediaOperation';
import {accountCacheName} from './accountStorage';
import {paidAiFetch} from './paidAccess';
import {libraryImage} from '../data/library';
import type { Recipe } from '../domain/types';
import type { Technique } from './techniqueGateway';

const API_URL = (import.meta.env.VITE_RECIPE_API_URL || 'https://nrtmmepynzczfdddvohh.supabase.co/functions/v1').trim().replace(/\/+$/, '');
const API_KEY = (import.meta.env.VITE_RECIPE_API_KEY || 'sb_publishable_b08-tfZCh2pEBGK0lBH-1g_oB3RwvV8').trim();
const IMAGE_CACHE = 'chef-recipe-images-v1';
const THUMBNAIL_CACHE = 'chef-recipe-thumbnails-v1';
const SOURCE_PHOTO_CACHE = 'chef-recipe-source-photos-v1';
const RESULT_PHOTO_CACHE = 'chef-recipe-result-photos-v1';
const TECHNIQUE_IMAGE_CACHE = 'chef-technique-images-v1';

export type DishEvaluation = {
  score: number;
  verdict: 'excelente' | 'muy_bien' | 'bien' | 'mejorable';
  summary: string;
  strengths: string[];
  improvements: string[];
};

/** Resolve and decode the photo before exposing a newly generated recipe. */
export async function prepareRecipeImage(recipe:Recipe,signal?:AbortSignal):Promise<string>{
  const url=await mediaOperation(active=>getRecipeImage(recipe,true,active),90000,signal,'La foto del plato ha tardado demasiado. Puedes reintentarla.');
  if(!url)throw new Error('No se ha recibido la fotografía de la receta.');
  const image=new Image();image.src=url;
  await image.decode();
  if(!image.naturalWidth)throw new Error('La fotografía de la receta no se ha podido abrir.');
  return url;
}

export async function getRecipeImage(recipe: Recipe, allowGenerate=false,signal?:AbortSignal): Promise<string | undefined> {
  if(getRecipePhotoChoice(recipe.id)==='result'){
    const result=await getRecipeResultPhoto(recipe.id).catch(()=>undefined);
    if(result)return result;
  }
  return getOriginalRecipeImage(recipe,allowGenerate,signal);
}

export async function getOriginalRecipeImage(recipe: Recipe, allowGenerate=false,signal?:AbortSignal): Promise<string | undefined> {
  const imageAccount=accountCacheName(IMAGE_CACHE);
  // La foto aportada es la referencia también para recetas anteriores a imageOrigin.
  let source: string | undefined;
  try { source = sessionStorage.getItem(`chef:source-photo:${recipe.id}`) || undefined; } catch { /* almacenamiento restringido */ }
  source ??= await readSyncedPhoto(recipe.id,'source',true).catch(() => undefined);
  if (source) return source;
  if (recipe.imageOrigin === 'user-photo') return getRecipeSourcePhoto(recipe.id);
  const staticImage=libraryImage(recipe.id);
  if(staticImage)return staticImage;
  const local=await readSyncedPhoto(recipe.id,'generated',true);
  if(local)return local;
  source=await getRecipeSourcePhoto(recipe.id).catch(() => undefined);
  if(source)return source;
  const stored=await readSyncedPhoto(recipe.id,'generated');
  if(stored)return stored;
  if(isRegisteredSharedRecipe(recipe.id))return getRegisteredCatalogImage(recipe.id).catch(()=>undefined);

  if(!allowGenerate||recipe.id.startsWith('import-'))return undefined;
  signal?.throwIfAborted();
  const response = await paidAiFetch(`${API_URL}/chef-media/image`, {
    method: 'POST',
    signal,
    headers: headers('application/json'),
    body: JSON.stringify({
      recipe: {
        title: recipe.title,
        description: recipe.description,
        cuisine: recipe.cuisine,
        style: recipe.style,
        ingredients: recipe.ingredients.map(item => ({ name: item.name }))
      }
    })
  });
  const payload = await response.json().catch(() => undefined);
  if (!response.ok) throw new Error(readError(payload, 'No se ha podido generar la imagen.'));
  signal?.throwIfAborted();

  if (payload?.imageBase64) {
    const blob = base64ToBlob(payload.imageBase64, payload.mimeType || 'image/webp');
    if(accountCacheName(IMAGE_CACHE)!==imageAccount)throw Error('ACCOUNT_CHANGED');
    await saveSyncedPhoto(recipe.id,'generated',blob);
    await cacheThumbnailBlob(recipe.id,blob).catch(()=>undefined);
    return URL.createObjectURL(blob);
  }
  if (typeof payload?.imageUrl === 'string') {
    const imageResponse=await fetch(payload.imageUrl,{signal:signal??AbortSignal.timeout(30000)});
    if(!imageResponse.ok)throw new Error('La fotografía generada no está disponible.');
    const blob=await imageResponse.blob();
    signal?.throwIfAborted();
    if(!blob.size||!blob.type.startsWith('image/'))throw new Error('La fotografía generada no tiene un formato de imagen válido.');
    if(accountCacheName(IMAGE_CACHE)!==imageAccount)throw Error('ACCOUNT_CHANGED');
    await saveSyncedPhoto(recipe.id,'generated',blob);
    await cacheThumbnailBlob(recipe.id,blob).catch(()=>undefined);
    return URL.createObjectURL(blob);
  }
  return undefined;
}

export async function getRecipeThumbnail(recipeId: string): Promise<string | undefined> {
  if(getRecipePhotoChoice(recipeId)==='result'){const result=await getRecipeResultPhoto(recipeId).catch(()=>undefined);if(result)return result;}
  const local=libraryImage(recipeId,true) ?? await getCachedImage(THUMBNAIL_CACHE, thumbnailRequest(recipeId));
  return local??(isRegisteredSharedRecipe(recipeId)?getRegisteredCatalogImage(recipeId).catch(()=>undefined):undefined);
}

export async function saveRecipeThumbnail(recipeId: string, imageUrl: string): Promise<void> {
  await saveCachedImage(THUMBNAIL_CACHE, thumbnailRequest(recipeId), imageUrl);
}

export async function saveRecipeSourcePhoto(recipeId: string, imageUrl: string): Promise<void> {
  await saveCachedImage(SOURCE_PHOTO_CACHE, sourcePhotoRequest(recipeId), imageUrl);
}

export async function getRecipeSourcePhoto(recipeId: string): Promise<string | undefined> {
  return (await readSyncedPhoto(recipeId,'source',true))??readSyncedPhoto(recipeId,'source');
}

export async function saveRecipeResultPhoto(recipeId: string, imageUrl: string): Promise<void> {
  await saveCachedImage(RESULT_PHOTO_CACHE, resultPhotoRequest(recipeId), imageUrl);
  window.dispatchEvent(new CustomEvent('chef:recipe-photo-changed',{detail:{recipeId}}));
}

export async function getRecipeResultPhoto(recipeId: string): Promise<string | undefined> {
  return getCachedImage(RESULT_PHOTO_CACHE, resultPhotoRequest(recipeId));
}

export async function getCachedTechniqueImage(techniqueId: string): Promise<string | undefined> {
  return getCachedImage(TECHNIQUE_IMAGE_CACHE, techniqueImageRequest(techniqueId));
}

export async function getTechniqueImage(technique: Technique, allowGenerate=false): Promise<string | undefined> {
  const owner=accountCacheName(TECHNIQUE_IMAGE_CACHE);
  const cacheKey = techniqueImageRequest(technique.id);
  if ('caches' in window) {
    const cache = await caches.open(owner);
    const hit = await cache.match(cacheKey);
    if(owner!==accountCacheName(TECHNIQUE_IMAGE_CACHE))throw Error('ACCOUNT_CHANGED');
    if (hit) return URL.createObjectURL(await hit.blob());
  }

  if(!allowGenerate)return undefined;
  const response = await paidAiFetch(`${API_URL}/chef-media/image`, {
    method: 'POST',
    headers: headers('application/json'),
    body: JSON.stringify({
      recipe: {
        title: `Técnica culinaria: ${technique.title}`,
        description: technique.imagePrompt || technique.description,
        cuisine: 'Técnica culinaria',
        style: 'Fotografía didáctica premium, proceso visible, sin texto',
        ingredients: technique.ingredients.slice(0, 8).map(item => ({ name: item.name }))
      }
    })
  });
  const payload = await response.json().catch(() => undefined);
  if (!response.ok) throw new Error(readError(payload, 'No se ha podido generar la imagen de la técnica.'));
  if(owner!==accountCacheName(TECHNIQUE_IMAGE_CACHE))throw Error('ACCOUNT_CHANGED');

  if (payload?.imageBase64) {
    const blob = base64ToBlob(payload.imageBase64, payload.mimeType || 'image/webp');
    if ('caches' in window) {
      const cache = await caches.open(owner);
      if(owner!==accountCacheName(TECHNIQUE_IMAGE_CACHE))throw Error('ACCOUNT_CHANGED');
      await cache.put(cacheKey, new Response(blob, { headers: { 'Content-Type': blob.type } }));
    }
    return URL.createObjectURL(blob);
  }
  if (typeof payload?.imageUrl === 'string') return payload.imageUrl;
  return undefined;
}

export async function transcribeCookingAudio(audio: Blob, signal?:AbortSignal): Promise<string> {
  return mediaOperation(async signal=>{
  const form = new FormData();
  const extension = audio.type.includes('wav') ? 'wav' : audio.type.includes('mp4') ? 'm4a' : audio.type.includes('ogg') ? 'ogg' : 'webm';
  form.append('audio', audio, `dictado.${extension}`);

  const response = await paidAiFetch(`${API_URL}/chef-media/transcribe`, {
    method: 'POST',
    headers: headers(),
    body: form, signal
  });
  const payload = await response.json().catch(() => undefined);
  if (!response.ok) throw new Error(readError(payload, 'No se ha podido transcribir el audio.'));
  if (typeof payload?.text !== 'string' || !payload.text.trim()) throw new Error('La transcripción ha llegado vacía.');
  return payload.text.trim();
  },60000,signal,'La transcripción ha superado un minuto.');
}

export async function evaluateDishPhoto(recipe: Recipe, file: File, signal?:AbortSignal): Promise<{ evaluation: DishEvaluation; previewUrl: string }> {
 return mediaOperation(async signal=>{
  const { base64, mimeType, previewUrl } = await prepareDishImage(file);
  const response = await paidAiFetch(`${API_URL}/chef-media/evaluate-dish`, {
    signal,
    method: 'POST',
    headers: headers('application/json'),
    body: JSON.stringify({
      imageBase64: base64,
      mimeType,
      recipe: {
        title: recipe.title,
        description: recipe.description,
        style: recipe.style,
        cuisine: recipe.cuisine,
        criticalPoints: recipe.criticalPoints,
        steps: recipe.steps.map(step => ({ instruction: step.instruction, cue: step.cue }))
      }
    })
  });
  const payload = await response.json().catch(() => undefined);
  if (!response.ok) throw new Error(readError(payload, 'No se ha podido valorar la foto final.'));
  const evaluation = payload?.evaluation as DishEvaluation | undefined;
  if (!evaluation || typeof evaluation.score !== 'number' || typeof evaluation.summary !== 'string') throw new Error('La valoración visual no ha llegado completa.');
  return { evaluation, previewUrl };
 },60000,signal,'El análisis visual ha superado un minuto.');
}

async function prepareDishImage(file: File): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  const sourceUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('No se ha podido leer la fotografía.'));
      element.src = sourceUrl;
    });
    const maxSide = 1280;
    const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No se ha podido preparar la fotografía.');
    context.drawImage(image, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', .82);
    return { base64: dataUrl.slice(dataUrl.indexOf(',') + 1), mimeType: 'image/jpeg', previewUrl: dataUrl };
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

async function cacheThumbnailBlob(recipeId: string, blob: Blob) {
  await saveSyncedPhoto(recipeId,'thumbnail',blob);
}
const syncedKinds:Record<string,PhotoKind>={
 [IMAGE_CACHE]:'generated',[THUMBNAIL_CACHE]:'thumbnail',[SOURCE_PHOTO_CACHE]:'source',[RESULT_PHOTO_CACHE]:'result'
};
function requestRecipeId(request:Request){return decodeURIComponent(new URL(request.url).pathname.split('/').pop()!);}
async function saveCachedImage(cacheName: string, request: Request, imageUrl: string) {
  if (!imageUrl) return;
  const owner=accountCacheName(cacheName);
  const response = await fetch(imageUrl);
  if(!response.ok)throw Error('No se ha podido leer la fotografía.');
  const blob = await response.blob();
  if(owner!==accountCacheName(cacheName))throw Error('ACCOUNT_CHANGED');
  const kind=syncedKinds[cacheName];
  if(kind){await saveSyncedPhoto(requestRecipeId(request),kind,blob);return;}
  if(!('caches' in window))return;
  const cache=await caches.open(owner);
  if(owner!==accountCacheName(cacheName))throw Error('ACCOUNT_CHANGED');
  await cache.put(request,new Response(blob,{headers:{'Content-Type':blob.type}}));
}
async function getCachedImage(cacheName: string, request: Request): Promise<string | undefined> {
  const kind=syncedKinds[cacheName];if(kind)return readSyncedPhoto(requestRecipeId(request),kind);
  if (!('caches' in window)) return undefined;
  const owner=accountCacheName(cacheName),cache=await caches.open(owner);
  const hit=await cache.match(request);
  if(owner!==accountCacheName(cacheName))throw Error('ACCOUNT_CHANGED');
  return hit?URL.createObjectURL(await hit.blob()):undefined;
}

function imageRequest(recipeId: string) { return new Request(`https://the-chef.local/generated-images/${encodeURIComponent(recipeId)}`); }
function thumbnailRequest(recipeId: string) { return new Request(`https://the-chef.local/recipe-thumbnails/${encodeURIComponent(recipeId)}`); }
function sourcePhotoRequest(recipeId: string) { return new Request(`https://the-chef.local/source-photos/${encodeURIComponent(recipeId)}`); }
function resultPhotoRequest(recipeId: string) { return new Request(`https://the-chef.local/result-photos/${encodeURIComponent(recipeId)}`); }
function techniqueImageRequest(techniqueId: string) { return new Request(`https://the-chef.local/technique-images/${encodeURIComponent(techniqueId)}`); }

function headers(contentType?: string): HeadersInit {
  return {
    ...(contentType ? { 'Content-Type': contentType } : {}),
    apikey: API_KEY,
    Authorization: `Bearer ${API_KEY}`
  };
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mimeType });
}

function readError(payload: any, fallback: string): string {
  const message = payload?.message || payload?.errorMessage;
  return typeof message === 'string' && message.trim() ? message.trim().slice(0, 180) : fallback;
}


export type SourceEvidence = {
 title:string; summary:string;
 ingredients:{name:string; evidence:string; certainty:'observed'|'uncertain'}[];
 steps:{instruction:string; evidence:string}[];
 statedQuantities:string[]; unknowns:string[];
};
export async function prepareSourcePhoto(file:File):Promise<string>{return (await prepareDishImage(file)).previewUrl;}
async function sourceRequest(operation:string,body:unknown,signal?:AbortSignal){
 return mediaOperation(async signal=>{
 const response=await paidAiFetch(`${API_URL}/chef-media/${operation}`,{method:'POST',headers:headers('application/json'),body:JSON.stringify(body),signal});
 const payload=await response.json().catch(()=>undefined);
 if(!response.ok)throw Error(readError(payload,'No se ha podido comprobar la fuente.'));
 return payload;
 },75000,signal,'La lectura de la fuente ha superado el tiempo máximo.');
}
export async function analyseRecipeSource(frames:{time:number;image:string}[],transcript:string,signal?:AbortSignal):Promise<SourceEvidence>{
 const result=await sourceRequest('analyse-source',{frames,transcript},signal);
 const facts=result?.evidence as SourceEvidence|undefined;
 if(!facts||!facts.title||!Array.isArray(facts.ingredients)||!Array.isArray(facts.steps)||!facts.ingredients.length)throw Error('No se ha podido extraer una receta suficiente de la fuente.');
 return facts;
}
export async function checkSourceRecipe(evidence:SourceEvidence,recipe:Recipe,correction:string,signal?:AbortSignal):Promise<string[]>{
 const result=await sourceRequest('check-source',{evidence,recipe,correction},signal);
 if(!Array.isArray(result?.issues)||result.issues.some((issue:unknown)=>typeof issue!=='string'))throw Error('No se ha podido comprobar la fidelidad de la receta.');
 return result.issues;
}
