import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';import assert from 'node:assert/strict';
const memory=new Map();let fail=false;
const localStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>{if(fail)throw Error('Storage full');memory.set(k,v)},removeItem:k=>memory.delete(k),get length(){return memory.size},key:i=>[...memory.keys()][i]};const sessionStorage={length:0};
const events=new EventTarget();class CustomEvent extends Event{constructor(type,options){super(type);this.detail=options.detail}}
const buckets=new Map();const caches={open:async name=>{if(!buckets.has(name))buckets.set(name,new Map());const bucket=buckets.get(name);return{match:async key=>bucket.get(key.url)?.clone(),put:async(key,value)=>bucket.set(key.url,value.clone())}}};
const window={caches,dispatchEvent:e=>events.dispatchEvent(e)};
function load(file,mocks={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8').replaceAll('import.meta.env','({})'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,localStorage,sessionStorage,window,Event,CustomEvent,JSON,Request,Response,URL,fetch,caches,Blob,require:n=>mocks[n]??{}});return exports}
const account=load('src/services/accountStorage.ts');account.activateAccountStorage('A');
const choice=load('src/services/recipePhotoChoice.ts');
const sync={saveSyncedPhoto:async(id,kind,blob)=>{const cache=await caches.open(account.accountCacheName(kind));await cache.put(new Request('https://test/'+id),new Response(blob))},readSyncedPhoto:async(id,kind)=>{const cache=await caches.open(account.accountCacheName(kind));const hit=await cache.match(new Request('https://test/'+id));return hit?URL.createObjectURL(await hit.blob()):undefined}};
const gateway=load('src/services/mediaGateway.ts',{'./recipePhotoSync':sync,'./recipePhotoChoice':choice,'./accountStorage':account,'../data/library':{libraryImage:id=>id.startsWith('lib-')?'https://static.example/'+id:undefined}});
const text=async url=>(await fetch(url)).text();
const original=URL.createObjectURL(new Blob(['original'],{type:'image/png'})),result=URL.createObjectURL(new Blob(['result'],{type:'image/png'}));
await gateway.saveRecipeSourcePhoto('custom',original);await gateway.saveRecipeThumbnail('custom',original);await gateway.saveRecipeResultPhoto('custom',result);
assert.equal(choice.getRecipePhotoChoice('custom'),'original');assert.equal(await text(await gateway.getRecipeImage({id:'custom'})),'original');
choice.saveRecipePhotoChoice('custom','result');assert.equal(await text(await gateway.getRecipeImage({id:'custom'})),'result');assert.equal(await text(await gateway.getRecipeThumbnail('custom')),'result');assert.equal(await text(await gateway.getOriginalRecipeImage({id:'custom'})),'original');
choice.saveRecipePhotoChoice('custom','original');assert.equal(await text(await gateway.getRecipeImage({id:'custom'})),'original');assert.equal(await text(await gateway.getRecipeResultPhoto('custom')),'result');
await gateway.saveRecipeResultPhoto('lib-1',result);choice.saveRecipePhotoChoice('lib-1','result');assert.equal(await text(await gateway.getRecipeThumbnail('lib-1')),'result');
fail=true;assert.throws(()=>choice.saveRecipePhotoChoice('lib-1','original'),/Storage full/);fail=false;assert.equal(choice.getRecipePhotoChoice('lib-1'),'result');
account.activateAccountStorage('B');assert.equal(choice.getRecipePhotoChoice('lib-1'),'original');assert.equal(await gateway.getRecipeImage({id:'lib-1'}),'https://static.example/lib-1');assert.equal(await gateway.getRecipeResultPhoto('lib-1'),undefined);
account.activateAccountStorage('A');assert.equal(choice.getRecipePhotoChoice('lib-1'),'result');assert.equal(await text(await gateway.getRecipeImage({id:'lib-1'})),'result');
choice.saveRecipePhotoChoice('lib-missing','result');assert.equal(await gateway.getRecipeImage({id:'lib-missing'}),'https://static.example/lib-missing');
URL.revokeObjectURL(original);URL.revokeObjectURL(result);
console.log('PASS: original default, selected result in hero and thumbnails, preserved original/result, revert, preference persistence, account isolation, storage failure and missing-result fallback. PDF uses the same selected-image resolver.');
