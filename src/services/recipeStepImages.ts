import {isRegisteredSharedRecipe} from './recipeCatalog';
import {getRegisteredCatalogImage} from './registeredCatalogImages';
import {mediaOperation} from './mediaOperation';
import {isLibraryRecipe} from '../data/library';
import {getSharedStepImage,prepareSharedStep,stepImagesEnabled} from './libraryStepImages';
import type {Recipe,RecipeStep} from '../domain/types';
import {paidAiFetch} from './paidAccess';
import {readSyncedPhoto,saveSyncedPhoto} from './recipePhotoSync';
const API=(import.meta.env.VITE_RECIPE_API_URL||'https://nrtmmepynzczfdddvohh.supabase.co/functions/v1').replace(/\/$/,'');
export const STEP_IMAGE_TRIAL_RECIPE='lib-065';
export async function getStepImage(recipeId:string,number:number){const kind=`step-${number}` as const;const local=(await readSyncedPhoto(recipeId,kind,true))??await readSyncedPhoto(recipeId,kind);if(local)return local;if(isRegisteredSharedRecipe(recipeId))return getRegisteredCatalogImage(recipeId,number).catch(()=>undefined);return isLibraryRecipe(recipeId)?getSharedStepImage(recipeId,number).catch(()=>undefined):undefined;}
/** Existing illustrations are reused; reads and PDF export never generate. */
export async function generateStepImage(recipe:Recipe,step:RecipeStep,signal:AbortSignal,onGenerate?:()=>void){
 if(!Number.isInteger(step.number)||step.number<1||step.number>999||!step.instruction.trim())throw Error('El paso de elaboración no es válido.');
 const owner=localStorage.getItem('alm:active-account');
 const check=()=>{if(signal.aborted)throw signal.reason;if(localStorage.getItem('alm:active-account')!==owner)throw Error('ACCOUNT_CHANGED');};
 const existing=await getStepImage(recipe.id,step.number);check();if(existing)return {url:existing,reused:true};
 if(isRegisteredSharedRecipe(recipe.id))throw Error('Esta foto se está preparando para el catálogo.');
 onGenerate?.();
 if(isLibraryRecipe(recipe.id)&&await stepImagesEnabled())return prepareSharedStep(recipe.id,step.number,signal);
 const response=await paidAiFetch(API+'/chef-media/image',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({recipe:{id:recipe.id,title:recipe.title,description:recipe.description,cuisine:recipe.cuisine,style:recipe.style,ingredients:recipe.ingredients.map(i=>({name:i.name}))},step:{number:step.number,instruction:step.instruction}})});
 const payload=await response.json();check();if(!response.ok)throw Error(payload.message||'No se ha podido generar la ilustración del paso.');
 let blob:Blob;
 if(payload.imageBase64){const data=atob(payload.imageBase64);blob=new Blob([Uint8Array.from(data,c=>c.charCodeAt(0))],{type:payload.mimeType||'image/webp'});}
 else if(payload.imageUrl){const r=await fetch(payload.imageUrl,{signal});if(!r.ok)throw Error('No se ha podido descargar la ilustración.');blob=await r.blob();}
 else throw Error('La respuesta no incluye una imagen.');
 check();const url=URL.createObjectURL(blob);try{const img=new Image();img.src=url;await img.decode();check();if(!img.naturalWidth)throw Error('La ilustración no es válida.');await saveSyncedPhoto(recipe.id,`step-${step.number}`,blob);check();return {url,reused:false};}catch(error){URL.revokeObjectURL(url);throw error;}
}

/** Prepare missing photos on request, keeping each success even if another step fails. */
export async function prepareNewRecipeSteps(recipe:Recipe,signal:AbortSignal,onProgress:(message:string)=>void){
 const missing:number[]=[];
 for(const [index,step] of recipe.steps.entries()){
  signal.throwIfAborted();
  try{
   const result=await mediaOperation(
    stepSignal=>generateStepImage(recipe,step,stepSignal,()=>onProgress(`Preparando foto de elaboración ${index+1} de ${recipe.steps.length}…`)),
    150000,signal,`La foto del paso ${step.number} ha tardado demasiado.`
   );
   URL.revokeObjectURL(result.url);
  }catch(error){
   signal.throwIfAborted();
   if(error instanceof Error&&error.message==='ACCOUNT_CHANGED')throw error;
   missing.push(step.number);
  }
 }
 return missing;
}
