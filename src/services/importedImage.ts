import type {Recipe} from '../domain/types';
import {prepareRecipeImage,saveRecipeSourcePhoto,saveRecipeThumbnail,getRecipeSourcePhoto} from './mediaGateway';
import {authenticatedHeaders} from './paidAccess';
const API=(import.meta.env.VITE_RECIPE_API_URL||'https://nrtmmepynzczfdddvohh.supabase.co/functions/v1').replace(/\/+$/,'');
/** Never replace a supplied source image with a paid generated image on failure. */
export async function prepareImportedImage(recipe:Recipe,source?:string,signal?:AbortSignal):Promise<void>{
 if(!source){const url=await prepareRecipeImage(recipe,signal);
  if(url.startsWith('blob:'))URL.revokeObjectURL(url);
  return;}
 let objectUrl:string|undefined;
 try{
  const remote=/^https:\/\//i.test(source);
  const response=remote?await fetch(API+'/source-image',{method:'POST',headers:await authenticatedHeaders('application/json'),body:JSON.stringify({url:source}),signal:AbortSignal.timeout(25000)}):await fetch(source);
  if(signal?.aborted)throw signal.reason;
  if(!response.ok)throw Error('source unavailable');
  const blob=await response.blob();
  if(!/^image\/(jpeg|png|webp)$/.test(blob.type)||!blob.size||blob.size>8*1024*1024)throw Error('invalid image');
  objectUrl=URL.createObjectURL(blob);
  const image=new Image();image.src=objectUrl;await image.decode();if(!image.naturalWidth)throw Error('invalid image');
  if(!('caches' in window))throw Error('storage unavailable');
  await saveRecipeSourcePhoto(recipe.id,objectUrl);
  await saveRecipeThumbnail(recipe.id,objectUrl);
  const saved=await getRecipeSourcePhoto(recipe.id);if(!saved)throw Error('storage unavailable');URL.revokeObjectURL(saved);
 }catch{throw Error('No se ha podido conservar la fotografía original. Reintenta la imagen; no se ha generado una nueva con IA ni se ha guardado una receta incompleta.');}
 finally{if(objectUrl)URL.revokeObjectURL(objectUrl);}
}
