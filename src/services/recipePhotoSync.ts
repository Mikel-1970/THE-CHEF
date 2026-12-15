import {compressRecipePhoto} from './imageCompression';
import {supabase} from './supabaseClient';
import {isAccountCleanupPaused} from './accountStorage';

export type PhotoKind='generated'|'source'|'result'|'thumbnail'|`step-${number}`;
const base=(import.meta.env.VITE_SUPABASE_URL||'https://nrtmmepynzczfdddvohh.supabase.co').replace(/\/$/,'');
const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY||'sb_publishable_b08-tfZCh2pEBGK0lBH-1g_oB3RwvV8';
const BUCKET='recipe-photos',CHOICES='chef:recipe-photo-choice:v1',PENDING='chef:photo-pending-choices:v1';
const stores:Record<string,[string,string]>={generated:['chef-recipe-images-v1','generated-images'],source:['chef-recipe-source-photos-v1','source-photos'],result:['chef-recipe-result-photos-v1','result-photos'],thumbnail:['chef-recipe-thumbnails-v1','recipe-thumbnails']};
type Context={id:string;token:string};
type Row={user_id:string;recipe_id:string;kind:PhotoKind;object_path:string;sha256:string};
export type PhotoSyncStatus='syncing'|'pending'|'synced';
const locks=new Map<string,Promise<void>>();
const reruns=new Set<string>();
function active(){return localStorage.getItem('alm:active-account')||'';}
function valid(id:string){return /^[a-f0-9-]{36}$/i.test(id);}
function same(id:string){if(active()!==id||isAccountCleanupPaused(id))throw Error('ACCOUNT_CHANGED');}
function purged(){return new Set<string>(JSON.parse(localStorage.getItem('chef:purged-recipes:v1')||'[]'));}
function available(){return typeof window!=='undefined'&&'caches' in window;}
function config(kind:PhotoKind):[string,string]{if(/^step-[1-9][0-9]{0,2}$/.test(kind))return [`chef-recipe-${kind}-photos-v1`,`${kind}-photos`];const value=stores[kind];if(!value)throw Error('Tipo de foto no válido.');return value;}
function req(kind:PhotoKind,id:string){return new Request(`https://the-chef.local/${config(kind)[1]}/${encodeURIComponent(id)}`);}
function store(kind:PhotoKind,id:string){return caches.open(`${config(kind)[0]}:${id}`);}
async function localKinds(id:string):Promise<PhotoKind[]>{const kinds=new Set<PhotoKind>(Object.keys(stores) as PhotoKind[]);for(const name of await caches.keys()){const match=name.match(/^chef-recipe-(step-[1-9][0-9]{0,2})-photos-v1:/);if(match&&name.endsWith(':'+id))kinds.add(match[1] as PhotoKind);}same(id);return [...kinds];}
async function digest(blob:Blob){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))).map(x=>x.toString(16).padStart(2,'0')).join('');}
async function folder(id:string){return digest(new Blob([id]));}
async function context(id=active()):Promise<Context>{
 if(!valid(id))throw Error('No hay una cuenta activa.');
 const {data:{session},error}=await supabase.auth.getSession();same(id);
 if(error||!session||session.user.id!==id)throw Error('ACCOUNT_CHANGED');
 return {id,token:session.access_token};
}
async function request(c:Context,path:string,init:RequestInit={}){
 same(c.id);
 const response=await fetch(base+path,{...init,headers:{apikey:key,Authorization:`Bearer ${c.token}`,...init.headers},signal:AbortSignal.timeout(30000)});same(c.id);
 return response;
}
async function json(c:Context,path:string,init:RequestInit={}){
 const r=await request(c,path,init);if(!r.ok)throw Error('No se han podido sincronizar las fotos.');const body=await r.text();return body?JSON.parse(body):undefined;
}
function filter(id:string,kind?:PhotoKind){return `user_id=eq.${encodeURIComponent(id)}${kind?'&kind=eq.'+kind:''}`;}
function recipeFilter(id:string){return `&recipe_id=eq.${encodeURIComponent(id)}`;}
function status(id:string,value:PhotoSyncStatus){if(active()===id)window.dispatchEvent(new CustomEvent('chef:photo-sync-status',{detail:{accountId:id,status:value}}));}
function changed(id:string,recipeId?:string){if(active()===id)window.dispatchEvent(new CustomEvent('chef:recipe-photo-changed',{detail:{recipeId}}));}
function kick(){window.dispatchEvent(new Event('chef:photo-sync-needed'));}
async function localUrl(id:string,response:Response){const blob=await response.blob();same(id);return URL.createObjectURL(blob);}
function assertBlob(blob:Blob){if(!['image/jpeg','image/png','image/webp'].includes(blob.type)||!blob.size||blob.size>8388608)throw Error('La foto debe ser JPEG, PNG o WebP y ocupar como máximo 8 MB.');}
async function cacheBlob(id:string,recipeId:string,kind:PhotoKind,blob:Blob,headers:Record<string,string>={}){
 same(id);const cache=await store(kind,id);same(id);
 await cache.put(req(kind,recipeId),new Response(blob,{headers:{'Content-Type':blob.type,...headers}}));same(id);
}
async function preserve(id:string,recipeId:string,kind:PhotoKind,blob:Blob){
 same(id);const hash=await digest(blob);same(id);const cache=await caches.open(`alm-photo-recovery-v1:${id}`);same(id);
 await cache.put(new Request(`https://the-chef.local/photo-recovery/${encodeURIComponent(recipeId)}/${kind}/${hash}`),new Response(blob));same(id);
}
/** Local durable write first. Upload retries never need generation or the source URL. */
export async function saveSyncedPhoto(recipeId:string,kind:PhotoKind,blob:Blob){
 assertBlob(blob);if(!available())throw Error('No se puede conservar la fotografía en este dispositivo.');
 const id=active();if(!valid(id))throw Error('Inicia sesión para conservar la foto.');if(purged().has(recipeId))throw Error('La receta se ha eliminado definitivamente.');
 blob=await compressRecipePhoto(blob,kind==='thumbnail');same(id);assertBlob(blob);
 const cache=await store(kind,id);same(id);const previous=await cache.match(req(kind,recipeId));same(id);
 if(previous&&await digest(await previous.clone().blob())!==await digest(blob))await preserve(id,recipeId,kind,await previous.blob());
 await cacheBlob(id,recipeId,kind,blob,{'X-ALM-Pending':'1'});status(id,'pending');kick();
}
async function allRows<T>(c:Context,table:string):Promise<T[]>{
 const rows:T[]=[];for(let offset=0;offset<100000;offset+=500){const page=await json(c,`/rest/v1/${table}?select=*&${filter(c.id)}&order=${table==='recipe_photos'?'recipe_id,kind':'recipe_id'}&limit=500&offset=${offset}`);rows.push(...page);if(page.length<500)return rows;}throw Error('Quedan fotos pendientes de revisar.');
}
async function row(c:Context,recipeId:string,kind:PhotoKind):Promise<Row|undefined>{
 const rows=await json(c,`/rest/v1/recipe_photos?select=*&${filter(c.id,kind)}${recipeFilter(recipeId)}`);return rows[0];
}
async function download(c:Context,r:Row){
 if(r.user_id!==c.id||r.object_path!==`${c.id}/${await folder(r.recipe_id)}/${r.kind}/${r.sha256}`)throw Error('Referencia de foto no válida.');
 const response=await request(c,`/storage/v1/object/authenticated/${BUCKET}/${r.object_path}`);if(!response.ok)throw Error('La fotografía guardada no está disponible.');
 const blob=await response.blob();assertBlob(blob);if(await digest(blob)!==r.sha256)throw Error('La fotografía no coincide con la copia guardada.');same(c.id);return blob;
}
/** Revalidate remote pointer, reuse bytes by hash, fall back to own cache offline. */
export async function readSyncedPhoto(recipeId:string,kind:PhotoKind,localOnly=false):Promise<string|undefined>{
 if(!available())return undefined;const id=active();if(!valid(id)||purged().has(recipeId))return undefined;
 const cache=await store(kind,id);same(id);const local=await cache.match(req(kind,recipeId));same(id);
 if(local?.headers.get('X-ALM-Pending')){kick();return localUrl(id,local);}
 if(localOnly)return local?localUrl(id,local):undefined;
 try{
  const c=await context(id),remote=await row(c,recipeId,kind);same(id);
  if(!remote){if(local)kick();return local?localUrl(id,local):undefined;}
  if(local?.headers.get('X-ALM-SHA')===remote.sha256)return localUrl(id,local);
  const blob=await download(c,remote);
  if(local)await preserve(id,recipeId,kind,await local.blob());
  await cacheBlob(id,recipeId,kind,blob,{'X-ALM-SHA':remote.sha256});same(id);return URL.createObjectURL(blob);
 }catch(error){same(id);if(local)return localUrl(id,local);throw error;}
}
async function upload(c:Context,recipeId:string,kind:PhotoKind,local:Response,existing?:Row){
 const blob=await local.blob();assertBlob(blob);const hash=await digest(blob);same(c.id);
 const pending=local.headers.get('X-ALM-Pending')==='1';
 if(existing&&(!pending||existing.sha256===hash)){
  // Migration never overwrites a photo already synchronized by another device.
  if(existing.sha256!==hash){await preserve(c.id,recipeId,kind,blob);const remote=await download(c,existing);await replaceIfUnchanged(c,recipeId,kind,blob,remote,existing.sha256);}
  else await replaceIfUnchanged(c,recipeId,kind,blob,blob,hash);
  return;
 }
 const path=`${c.id}/${await folder(recipeId)}/${kind}/${hash}`;
 const r=await request(c,`/storage/v1/object/${BUCKET}/${path}`,{method:'POST',headers:{'Content-Type':blob.type,'Cache-Control':'max-age=31536000'},body:blob});
 if(!r.ok){const e=await r.json().catch(()=>({}));if(String(e.statusCode)!=='409'&&e.error!=='Duplicate')throw Error('No se ha podido subir la fotografía.');}
 const payload:Row={user_id:c.id,recipe_id:recipeId,kind,object_path:path,sha256:hash};
 await json(c,'/rest/v1/recipe_photos?on_conflict=user_id,recipe_id,kind',{method:'POST',headers:{'Content-Type':'application/json',Prefer:`resolution=${pending?'merge':'ignore'}-duplicates,return=minimal`},body:JSON.stringify(payload)});
 const confirmed=await row(c,recipeId,kind);if(!confirmed)throw Error('No se ha podido comprobar la foto guardada.');
 const verified=await download(c,confirmed); // Verify actual bytes before removing the pending marker.
 if(confirmed.sha256!==hash)await preserve(c.id,recipeId,kind,blob);
 await replaceIfUnchanged(c,recipeId,kind,blob,verified,confirmed.sha256);
}
async function replaceIfUnchanged(c:Context,recipeId:string,kind:PhotoKind,previous:Blob,blob:Blob,hash:string){
 const cache=await store(kind,c.id);same(c.id);const current=await cache.match(req(kind,recipeId));same(c.id);
 if(!current||await digest(await current.blob())!==await digest(previous))return;
 await cacheBlob(c.id,recipeId,kind,blob,{'X-ALM-SHA':hash});
 if(blob!==previous)changed(c.id,recipeId);
}
async function choices(c:Context){
 const known=await allRows<{recipe_id:string;choice:'original'|'result'}>(c,'recipe_photo_choices');same(c.id);
 const local=JSON.parse(localStorage.getItem(CHOICES)||'{}'),pending=JSON.parse(localStorage.getItem(PENDING)||'{}');
 for(const [recipeId,choice]of Object.entries(local)){
  same(c.id);if(purged().has(recipeId)||!['original','result'].includes(String(choice)))continue;
  const previous=known.find(r=>r.recipe_id===recipeId);if(previous&&(!pending[recipeId]||previous.choice===choice))continue;
  await json(c,'/rest/v1/recipe_photo_choices?on_conflict=user_id,recipe_id',{method:'POST',headers:{'Content-Type':'application/json',Prefer:`resolution=${pending[recipeId]?'merge':'ignore'}-duplicates,return=minimal`},body:JSON.stringify({user_id:c.id,recipe_id:recipeId,choice})});
 }
 const remote=await allRows<{recipe_id:string;choice:'original'|'result'}>(c,'recipe_photo_choices');same(c.id);
 const current=JSON.parse(localStorage.getItem(CHOICES)||'{}'),jobs=JSON.parse(localStorage.getItem(PENDING)||'{}'),updated=new Set<string>();
 for(const r of remote){if(purged().has(r.recipe_id))continue;if(jobs[r.recipe_id]&&jobs[r.recipe_id]!==pending[r.recipe_id])continue;if(current[r.recipe_id]!==r.choice)updated.add(r.recipe_id);current[r.recipe_id]=r.choice;if(jobs[r.recipe_id]===r.choice)delete jobs[r.recipe_id];}
 localStorage.setItem(CHOICES,JSON.stringify(current));localStorage.setItem(PENDING,JSON.stringify(jobs));for(const recipeId of updated)changed(c.id,recipeId);
}
async function removePurged(c:Context,ids:Set<string>,remote:Row[]){
 for(const recipeId of ids){
  same(c.id);const prefix=`${c.id}/${await folder(recipeId)}`;
  for(const kind of new Set([...await localKinds(c.id),...remote.filter(r=>r.recipe_id===recipeId).map(r=>r.kind)])){
   // Repeated first page: removal changes the list; never skip an offset.
   for(let page=0;page<100;page++){const files=await json(c,`/storage/v1/object/list/${BUCKET}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefix:`${prefix}/${kind}`,limit:100,offset:0})});
    if(!files.length)break;if(page===99)throw Error('La limpieza de fotos sigue pendiente.');
    await json(c,`/storage/v1/object/${BUCKET}`,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefixes:files.map((f:{name:string})=>`${prefix}/${kind}/${f.name}`)})});
   }
   const cache=await store(kind,c.id);same(c.id);await cache.delete(req(kind,recipeId));
  }
  // Recovery cache is local and account-owned; delete only this recipe's entries.
  const recovery=await caches.open(`alm-photo-recovery-v1:${c.id}`);same(c.id);
  for(const r of await recovery.keys()){if(new URL(r.url).pathname.startsWith(`/photo-recovery/${encodeURIComponent(recipeId)}/`)){same(c.id);await recovery.delete(r);}}
  await json(c,`/rest/v1/recipe_photos?${filter(c.id)}${recipeFilter(recipeId)}`,{method:'DELETE'});
  await json(c,`/rest/v1/recipe_photo_choices?${filter(c.id)}${recipeFilter(recipeId)}`,{method:'DELETE'});
  same(c.id);for(const key of [CHOICES,PENDING]){const data=JSON.parse(localStorage.getItem(key)||'{}');delete data[recipeId];localStorage.setItem(key,JSON.stringify(data));}
 }
}
/** Scan only the active account's named caches. Never read another account/legacy vault. */
export async function syncRecipePhotos(){
 const id=active();if(!valid(id)||isAccountCleanupPaused(id))return;if(!available()){status(id,'pending');return;}
 if(locks.has(id)){reruns.add(id);return locks.get(id);}
 const task=(async()=>{
  status(id,'syncing');
  try{
   const c=await context(id);
   const state=await json(c,`/rest/v1/user_states?select=state&${filter(c.id)}`);
   const deleted=new Set<string>([...purged(),...(state[0]?.state?.purgedRecipeIds||[])]);
   const remote:Row[]=await allRows<Row>(c,'recipe_photos');
   let failed=false;
   for(const kind of new Set([...await localKinds(id),...remote.map(r=>r.kind)])){
    const cache=await store(kind,id);same(id);
    for(const r of await cache.keys()){
     same(id);const url=new URL(r.url);if(url.origin!=='https://the-chef.local'||!url.pathname.startsWith('/'+config(kind)[1]+'/'))continue;
     const recipeId=decodeURIComponent(url.pathname.slice(config(kind)[1].length+2));if(deleted.has(recipeId))continue;
     const local=await cache.match(r);same(id);if(!local)continue;
     const existing=remote.find(x=>x.recipe_id===recipeId&&x.kind===kind);
     if(existing&&local.headers.get('X-ALM-SHA')===existing.sha256&&!local.headers.has('X-ALM-Pending'))continue;
     try{await upload(c,recipeId,kind,local,existing);}catch{same(id);failed=true;}
    }
   }
   // Upload eligible pending bytes before the potentially long tombstone sweep.
   // Deleted IDs are still filtered above; purge rules and verification stay intact.
   await removePurged(c,deleted,remote);
   // Notify mounted views about remote photos not yet cached on this device.
   for(const r of remote){if(deleted.has(r.recipe_id))continue;const cache=await store(r.kind,id);same(id);if(!await cache.match(req(r.kind,r.recipe_id)))changed(id,r.recipe_id);}
   try{await choices(c);}catch{same(id);failed=true;}status(id,failed?'pending':'synced');
  }catch{status(id,'pending');}
 })().finally(()=>{locks.delete(id);if(reruns.delete(id)&&active()===id)void syncRecipePhotos()});locks.set(id,task);return task;
}
/** Wait for the paused account's current job before inspecting/exporting caches. */
export async function waitForRecipePhotoSync(userId:string){await locks.get(userId);}
export function startRecipePhotoSync(){
 let stopped=false,timer:ReturnType<typeof setTimeout>|undefined;
 const run=()=>{if(stopped)return;clearTimeout(timer);timer=setTimeout(()=>{void syncRecipePhotos()},250)};
 const visible=()=>{if(document.visibilityState==='visible')run()};
 window.addEventListener('online',run);window.addEventListener('focus',run);window.addEventListener('chef:photo-sync-needed',run);window.addEventListener('chef:user-data-changed',run);document.addEventListener('visibilitychange',visible);run();
 return()=>{stopped=true;clearTimeout(timer);window.removeEventListener('online',run);window.removeEventListener('focus',run);window.removeEventListener('chef:photo-sync-needed',run);window.removeEventListener('chef:user-data-changed',run);document.removeEventListener('visibilitychange',visible)};
}
