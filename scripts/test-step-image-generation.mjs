import {loadEdgeModule} from './load-edge-module.mjs';
import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';import assert from 'node:assert/strict';
const compile=s=>ts.transpileModule(s.replaceAll('import.meta.env','({})'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
let account='A',calls=0,saves=0,failed=false,pause;const cache=new Map(),mod={};
const recipe={id:'lib-065',title:'Ajoblanco',description:'Sopa fría',cuisine:'Española',style:'Tradicional',ingredients:[{name:'pan'}]},step={number:1,instruction:'Remoja el pan con parte del agua.'};
vm.runInNewContext(compile(fs.readFileSync('src/services/recipeStepImages.ts','utf8')),{exports:mod,localStorage:{getItem:()=>account},Blob,Uint8Array,URL,atob,Image:class{naturalWidth=1;async decode(){}},require:n=>n==='../data/library'?{isLibraryRecipe:id=>id.startsWith('lib-')}:n==='./recipeCatalog'?{isRegisteredSharedRecipe:()=>false}:n==='./libraryStepImages'?{stepImagesEnabled:async()=>false,getSharedStepImage:async()=>undefined}:n==='./paidAccess'?{paidAiFetch:async(_url,init)=>{calls++;const body=JSON.parse(init.body);assert.equal(body.recipe.id,'lib-065');assert.equal(body.step.instruction,step.instruction);if(pause)await pause;return new Response(JSON.stringify(failed?{message:'provider failed'}:{imageBase64:'AAAA',mimeType:'image/webp'}),{status:failed?502:200})}}:{readSyncedPhoto:async(id,kind)=>cache.has(kind)?URL.createObjectURL(cache.get(kind)):undefined,saveSyncedPhoto:async(id,kind,blob)=>{saves++;cache.set(kind,blob)}}});
const controller=new AbortController();let result=await mod.generateStepImage(recipe,step,controller.signal);assert.equal(result.reused,false);URL.revokeObjectURL(result.url);assert(cache.has('step-1'));result=await mod.generateStepImage(recipe,step,controller.signal);assert.equal(result.reused,true);URL.revokeObjectURL(result.url);assert.equal(calls,1);assert.equal(saves,1);
await assert.rejects(mod.generateStepImage(recipe,{...step,number:0},controller.signal),/válido/);cache.clear();failed=true;await assert.rejects(mod.generateStepImage(recipe,step,controller.signal),/provider failed/);assert.equal(saves,1);failed=false;
let release;pause=new Promise(r=>release=r);const pending=mod.generateStepImage(recipe,step,controller.signal);await new Promise(r=>setImmediate(r));account='B';release();await assert.rejects(pending,/ACCOUNT_CHANGED/);assert.equal(saves,1);pause=undefined;account='A';const cancelled=new AbortController();cancelled.abort(Error('cancelled'));const before=calls;await assert.rejects(mod.generateStepImage(recipe,step,cancelled.signal),/cancelled/);assert.equal(calls,before);
let handler,providerBody,providerCalls=0;
const publicKey='sb_publishable_b08-tfZCh2pEBGK0lBH-1g_oB3RwvV8';
loadEdgeModule('supabase/functions/chef-media/index.ts',{
 Deno:{env:{get:name=>({OPENAI_API_KEY:'fake-provider',SUPABASE_URL:'https://db.test',SUPABASE_SERVICE_ROLE_KEY:'fake-service',SUPABASE_ANON_KEY:publicKey})[name]},serve:h=>handler=h},
 Request,Response,Headers,URL,FormData,AbortSignal,Uint8Array,Date,JSON,Error,console,
 fetch:async(url,init)=>{
  if(url.includes('/auth/v1/user'))return Response.json({id:'fixture-user',is_anonymous:false});
  if(url.includes('/rest/v1/rpc/')){assert(['reserve_paid_ai','finish_paid_ai'].some(name=>url.endsWith('/'+name)));return Response.json({allowed:true});}
  assert.equal(url,'https://api.openai.com/v1/images/generations');
  providerCalls++;providerBody=JSON.parse(init.body);
  return Response.json({data:[{b64_json:'AAAA'}],usage:{input_tokens:100,output_tokens:400}});
 }
});
const req=body=>new Request('https://app.test/chef-media/image',{method:'POST',headers:{Authorization:'Bearer a.b.c',apikey:publicKey,'x-request-id':'22222222-2222-4222-8222-222222222222','Content-Type':'application/json'},body:JSON.stringify(body)});
let response=await handler(req({recipe,step}));assert.equal(response.status,200);assert.match(providerBody.prompt,/Acción exacta/);assert.match(providerBody.prompt,/Remoja el pan/);assert.match(providerBody.prompt,/No muestres fuego/);assert.equal(providerBody.model,'gpt-image-2');assert.equal(providerBody.quality,'low');assert.equal((await response.json()).usage.outputTokens,400);
await handler(req({recipe}));assert.match(providerBody.prompt,/plato completo/);const total=providerCalls;assert.equal((await handler(req({recipe:{...recipe,id:'other'},step:{...step,number:0}}))).status,400);assert.equal(providerCalls,total);
console.log('PASS step image trial: explicit generation, library feature gate disabled until activation, reuse without charge, valid decoded save per step, provider error and late account switch/cancel without save; server step-specific cold-recipe prompt, unchanged plate prompt, low-quality model, usage reporting and invalid step rejection (provider mocked).');

response=await handler(req({recipe:{...recipe,id:'custom',title:'Risotto'},step:{number:2,instruction:'Añade caldo caliente.'}}));assert.equal(response.status,200);assert.match(providerBody.prompt,/caldo caliente/);assert.doesNotMatch(providerBody.prompt,/Ajoblanco/);
