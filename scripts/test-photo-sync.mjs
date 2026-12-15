import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';import assert from 'node:assert/strict';import {webcrypto} from 'node:crypto';
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
const rows=new Map(),objects=new Map(),selections=new Map(),deleted=new Map(),calls=[];let offline=false,corrupt=false,blockedKind='',pause;
const asJson=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json'}});
async function transport(url,init={}){
 const u=new URL(url),method=init.method||'GET',uid=init.headers.Authorization?.slice(7);calls.push([uid,method,u.pathname]);
 assert([A,B].includes(uid));if(pause){const p=pause;pause=undefined;await p;}
 if(offline)throw Error('offline');
 const table=u.pathname.split('/').pop(),recipe=u.searchParams.get('recipe_id')?.slice(3),kind=u.searchParams.get('kind')?.slice(3);
 if(table==='user_states')return asJson([{state:{purgedRecipeIds:deleted.get(uid)||[]}}]);
 if(table==='recipe_photos'||table==='recipe_photo_choices'){
  const map=table==='recipe_photos'?rows:selections;
  if(method==='GET')return asJson([...map.values()].filter(r=>r.user_id===uid&&(!recipe||r.recipe_id===recipe)&&(!kind||r.kind===kind)));
  if(method==='POST'){const r=JSON.parse(init.body);assert.equal(r.user_id,uid);if((deleted.get(uid)||[]).includes(r.recipe_id))return asJson({},403);const k=[uid,r.recipe_id,r.kind||'choice'].join('|');if(init.headers.Prefer.includes('merge')||!map.has(k))map.set(k,r);return new Response(null,{status:201});}
  if(method==='DELETE'){for(const[k,r]of map)if(r.user_id===uid&&r.recipe_id===recipe)map.delete(k);return new Response(null,{status:204});}
 }
 if(u.pathname.includes('/storage/v1/object/list/')){const {prefix,limit}=JSON.parse(init.body);return asJson([...objects.keys()].filter(k=>k.startsWith(prefix+'/')).slice(0,limit).map(k=>({name:k.slice(prefix.length+1)})));}
 if(method==='DELETE'){for(const p of JSON.parse(init.body).prefixes){assert(p.startsWith(uid+'/'));objects.delete(p);}return asJson({});}
 const path=u.pathname.split('/recipe-photos/')[1];assert(path.startsWith(uid+'/'));
 if(method==='POST'){if(path.includes('/'+blockedKind+'/'))return asJson({},500);if(objects.has(path))return asJson({statusCode:'409'},400);objects.set(path,init.body);return asJson({});}
 if(method==='GET'){const blob=objects.get(path);return blob?new Response(corrupt?new Blob(['corrupt'],{type:'image/png'}):blob):asJson({},404);}
 throw Error('unhandled '+method+' '+url);
}
class Store{map=new Map();getItem(k){return this.map.get(k)??null}setItem(k,v){this.map.set(k,String(v))}removeItem(k){this.map.delete(k)}}
function device(uid=A){
 const localStorage=new Store();localStorage.setItem('alm:active-account',uid);
 const buckets=new Map(),caches={keys:async()=>[...buckets.keys()],open:async name=>{if(!buckets.has(name))buckets.set(name,new Map());const m=buckets.get(name);return{keys:async()=>[...m.keys()].map(x=>new Request(x)),match:async r=>m.get(r.url)?.clone(),put:async(r,v)=>m.set(r.url,v.clone()),delete:async r=>m.delete(r.url)}}};
 const events=[];const window={caches,dispatchEvent:e=>{events.push(e)}};class CustomEvent extends Event{constructor(name,args){super(name);this.detail=args?.detail}}
 const code=ts.transpileModule(fs.readFileSync('src/services/recipePhotoSync.ts','utf8').replaceAll('import.meta.env','({})'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const exports={};vm.runInNewContext(code,{exports,window,localStorage,caches,crypto:webcrypto,Blob,Response,Request,URL,AbortSignal,Event,CustomEvent,setTimeout,clearTimeout,fetch:transport,require:n=>{if(n==='./imageCompression')return {compressRecipePhoto:async blob=>blob};if(n==='./accountStorage')return {isAccountCleanupPaused:id=>Number(localStorage.getItem('alm:device-cleanup:'+id))>Date.now()};assert.equal(n,'./supabaseClient');return {supabase:{auth:{getSession:async()=>({data:{session:{user:{id:localStorage.getItem('alm:active-account')},access_token:localStorage.getItem('alm:active-account')}}})}}}}});
 return {api:exports,localStorage,caches,buckets,events};
}
const blob=text=>new Blob([text],{type:'image/png'});
const text=async url=>{assert(url);try{return await(await fetch(url)).text()}finally{URL.revokeObjectURL(url)}};
const d1=device(),d2=device();
await d1.api.saveSyncedPhoto('steps-only','step-1',blob('soaked bread'));await d1.api.syncRecipePhotos();assert.equal(await text(await d2.api.readSyncedPhoto('steps-only','step-1')),'soaked bread');
// Remove this fixture before testing the original four-kind counts.
d1.localStorage.setItem('chef:purged-recipes:v1',JSON.stringify(['steps-only']));await d1.api.syncRecipePhotos();d1.localStorage.setItem('chef:purged-recipes:v1','[]');assert.equal(rows.size,0);assert.equal(objects.size,0);

await d1.api.saveSyncedPhoto('recipe','source',blob('original'));
await d1.api.saveSyncedPhoto('recipe','result',blob('cooked'));
await d1.api.saveSyncedPhoto('recipe','thumbnail',blob('thumb'));
d1.localStorage.setItem('chef:recipe-photo-choice:v1',JSON.stringify({recipe:'result'}));d1.localStorage.setItem('chef:photo-pending-choices:v1',JSON.stringify({recipe:'result'}));
await d1.api.syncRecipePhotos();assert.equal(rows.size,3);assert.equal(objects.size,3);
assert.equal(await text(await d2.api.readSyncedPhoto('recipe','source')),'original');
assert.equal(await text(await d2.api.readSyncedPhoto('recipe','result')),'cooked');
await d2.api.syncRecipePhotos();assert.equal(JSON.parse(d2.localStorage.getItem('chef:recipe-photo-choice:v1')).recipe,'result');
assert.equal(JSON.parse(d1.localStorage.getItem('chef:photo-pending-choices:v1')).recipe,undefined);
assert(d2.events.some(e=>e.type==='chef:recipe-photo-changed'&&e.detail?.recipeId==='recipe'),'remote choice refreshes its recipe and PDF');
const count=objects.size;await d1.api.syncRecipePhotos();assert.equal(objects.size,count,'idempotent repeat');
await d1.api.saveSyncedPhoto('recipe','result',blob('cooked-new'));await d1.api.syncRecipePhotos();
assert.equal(await text(await d2.api.readSyncedPhoto('recipe','result')),'cooked-new','revalidate changed pointer');
assert.equal(await text(await d2.api.readSyncedPhoto('recipe','source')),'original','original retained');
// Legacy cache migration must not replace an already authoritative cloud photo.
const stale=device();const legacy=await stale.caches.open('chef-recipe-result-photos-v1:'+A);await legacy.put(new Request('https://the-chef.local/result-photos/recipe'),new Response(blob('stale')));
await stale.api.syncRecipePhotos();assert.equal(await text(await stale.api.readSyncedPhoto('recipe','result')),'cooked-new');
assert([...stale.buckets.keys()].some(k=>k.startsWith('alm-photo-recovery-v1:')));
// Lost network and a corrupt readback leave a durable pending local copy.
offline=true;await d1.api.saveSyncedPhoto('offline','source',blob('offline-original'));await d1.api.syncRecipePhotos();assert.equal(await text(await d1.api.readSyncedPhoto('offline','source')),'offline-original');
await assert.rejects(d2.api.readSyncedPhoto('never-seen','generated'),/offline/);
assert(d1.events.some(e=>e.detail?.status==='pending'));offline=false;corrupt=true;await d1.api.syncRecipePhotos();
const cache=await d1.caches.open('chef-recipe-source-photos-v1:'+A);const pending=await cache.match(new Request('https://the-chef.local/source-photos/offline'));assert.equal(pending.headers.get('X-ALM-Pending'),'1');
corrupt=false;await d1.api.syncRecipePhotos();assert.equal(await text(await d2.api.readSyncedPhoto('offline','source')),'offline-original');
// One failed kind must not block other independent photos.
await d1.api.saveSyncedPhoto('partial','source',blob('source-fails'));await d1.api.saveSyncedPhoto('partial','result',blob('result-ok'));blockedKind='source';await d1.api.syncRecipePhotos();blockedKind='';
assert.equal(await text(await d2.api.readSyncedPhoto('partial','result')),'result-ok');await d1.api.syncRecipePhotos();
// An identity change cannot deliver A's image to B or write into B's cache.
const switching=device();let release;pause=new Promise(r=>release=r);const reading=switching.api.readSyncedPhoto('recipe','source');await new Promise(r=>setImmediate(r));switching.localStorage.setItem('alm:active-account',B);release();await assert.rejects(reading,/ACCOUNT_CHANGED/);
const other=device(B);assert.equal(await other.api.readSyncedPhoto('recipe','source'),undefined);assert(![...other.buckets.values()].some(m=>m.size));
// Only permanent deletion purges. Other recipes and other accounts survive.
await other.api.saveSyncedPhoto('recipe','source',blob('B-original'));await other.api.syncRecipePhotos();
deleted.set(A,['recipe']);d1.localStorage.setItem('chef:purged-recipes:v1',JSON.stringify(['recipe']));await d1.api.syncRecipePhotos();
assert(![...rows.values()].some(r=>r.user_id===A&&r.recipe_id==='recipe'));assert([...rows.values()].some(r=>r.user_id===A&&r.recipe_id==='offline'));assert.equal(await text(await other.api.readSyncedPhoto('recipe','source')),'B-original');
assert.equal(await d1.api.readSyncedPhoto('recipe','source'),undefined);await assert.rejects(d1.api.saveSyncedPhoto('recipe','source',blob('resurrect')),/eliminado/);
assert(!calls.some(c=>c[2].includes('chef-media')),'sync never requests AI');
console.log('PASS photo sync: two independent devices, private identity-pinned transport, immutable/idempotent upload and hash-verified readback, both photos + choice, changed pointer, stale migration recovery, offline durable retry, corrupt readback, partial progress, mid-request account switch, permanent purge and cross-account isolation; no AI requests.');

// Device cleanup freezes network work and preserves pending bytes for export.
const cleaning=device();await cleaning.api.saveSyncedPhoto('cleanup-pending','source',blob('not uploaded'));
cleaning.localStorage.setItem('alm:device-cleanup:'+A,String(Date.now()+120000));
const beforePausedCalls=calls.length;await cleaning.api.syncRecipePhotos();
assert.equal(calls.length,beforePausedCalls,'paused sync must not make requests');
await assert.rejects(cleaning.api.saveSyncedPhoto('cleanup-pending','result',blob('new during cleanup')),/ACCOUNT_CHANGED/);
const frozen=await (await cleaning.caches.open('chef-recipe-source-photos-v1:'+A)).match(new Request('https://the-chef.local/source-photos/cleanup-pending'));
assert.equal(await frozen.text(),'not uploaded');assert.equal(frozen.headers.get('X-ALM-Pending'),'1');
await cleaning.api.waitForRecipePhotoSync(A);
cleaning.localStorage.removeItem('alm:device-cleanup:'+A);await cleaning.api.syncRecipePhotos();
assert(rows.has(A+'|cleanup-pending|source'),'cancelled cleanup resumes synchronization');
console.log('PASS cleanup pause: no remote calls, pending bytes retained, writes refused, resume after cancellation.');

// Tombstone storage enumeration must not hold new eligible uploads hostage.
const priority=device();deleted.set(A,['old-tombstone']);
await priority.api.saveSyncedPhoto('fresh-priority','generated',blob('new eligible photograph'));
const priorityStart=calls.length;await priority.api.syncRecipePhotos();
const priorityCalls=calls.slice(priorityStart);
const firstPurge=priorityCalls.findIndex(c=>c[1]==='POST'&&c[2].includes('/object/list/'));
const freshUpload=priorityCalls.findIndex(c=>c[1]==='POST'&&c[2].includes('/object/recipe-photos/')&&!c[2].includes('/list/'));
assert(freshUpload>=0&&firstPurge>freshUpload,'new bytes are uploaded before the tombstone sweep');
assert(rows.has(A+'|fresh-priority|generated'));
assert(![...rows.values()].some(r=>r.user_id===A&&r.recipe_id==='old-tombstone'));
console.log('PASS new eligible uploads precede tombstone enumeration; deleted recipes remain excluded.');
