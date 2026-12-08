import {supabase} from './supabaseClient';
import {isAccountCleanupPaused} from './accountStorage';

const manifests=new Map<string, {at:number; data:Promise<{slot:number;path:string}[]>}>();
function account(){
 const id=localStorage.getItem('alm:active-account')??'';
 return id&&!isAccountCleanupPaused(id)?id:'';
}
export async function getRegisteredCatalogImage(recipeId:string,slot=0):Promise<string|undefined>{
 const owner=account();
 if(!owner)return undefined;
 const k=owner+':'+recipeId, now=Date.now();
 let m=manifests.get(k);
 if(!m||now-m.at>15000){
  const data=(async()=>{
   const r=await supabase.from('registered_catalog_image_jobs').select('slot,path').eq('recipe_id',recipeId);
   if(r.error){manifests.delete(k);return [];}
   return r.data??[];
  })();
  if(manifests.size>=256)manifests.delete(manifests.keys().next().value!);
  m={at:now,data};manifests.set(k,m);
 }
 const path=(await m.data).find(x=>x.slot===slot)?.path;
 if(!path||account()!==owner)return undefined;
 const {data,error}=await supabase.storage.from('registered-recipe-images').download(path);
 if(error||!data||account()!==owner)return undefined;
 return URL.createObjectURL(data);
}
export function clearRegisteredImageManifests(){manifests.clear();}
