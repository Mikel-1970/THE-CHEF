import {loadEdgeModule} from './load-edge-module.mjs';
import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';import assert from 'node:assert/strict';
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
// Fixture independently transcribed from the user's clip, not production recipe rules.
const facts={title:'Pasta con cherry, ricotta y parmesano',summary:'Salsa asada y triturada',ingredients:['Espaguetis','Tomates cherry','Ricotta','Parmesano','Albahaca'].map(name=>({name,evidence:'vídeo aportado',certainty:'observed'})),steps:[{instruction:'Asar los tomates cherry',evidence:'subtítulo HORNEE LOS TOMATES CHERRY CON SAL'},{instruction:'Triturar con ricotta, parmesano y albahaca',evidence:'batidora y rótulo PARMESANO RICOTTA'},{instruction:'Mezclar con la pasta cocida',evidence:'secuencia final'}],statedQuantities:[],unknowns:['cantidades','temperatura']};
let requests=[],checks=0,issues=[['Faltan cherry y ricotta; faltan horno y triturado.'],[]];
const mod={};vm.runInNewContext(compile(fs.readFileSync('src/services/sourceRecipeGeneration.ts','utf8')),{exports:mod,Error,require:name=>name.includes('aiProposal')?{generateAiRecipe:async r=>{requests.push(r);return {id:'test',description:'Cantidades y tiempos estimados',ingredients:[],steps:[]}}}:{checkSourceRecipe:async()=>{checks++;return issues.shift()}}});
const controller=new AbortController(),progress=[];
await mod.generateFaithfulSourceRecipe({desireText:'Reproducir la fuente'},{title:'Pasta'},facts,'',controller.signal,s=>progress.push(s));
assert.equal(requests.length,2);assert.equal(checks,2);assert(requests.every(r=>r.sourceFidelity));assert.match(requests[0].desireText,/Ricotta/);assert.match(requests[0].desireText,/HORNEE/);assert.match(requests[1].desireText,/Faltan cherry/);
issues=[['Falta horno'],['Falta horno']];await assert.rejects(mod.generateFaithfulSourceRecipe({}, {},facts,'',controller.signal,()=>{}),/no se ha guardado/);assert.equal(requests.length,4);
issues=[[]];await mod.generateFaithfulSourceRecipe({}, {},facts,'Sustituye ricotta por queso fresco',controller.signal,()=>{});assert.equal(requests.length,5);
const cancelled=new AbortController();cancelled.abort(Error('Cancelado'));await assert.rejects(mod.generateFaithfulSourceRecipe({}, {},facts,'',cancelled.signal,()=>{}),/Cancelado/);
// Exercise the actual server handler and paid boundary with mocked external providers.
let handler,providerBody,reservation,providerCalls=0;
const fetchMock=async(url,init)=>{
 if(url.includes('/auth/'))return Response.json({id:'user',is_anonymous:false});
 if(url.includes('reserve_paid_ai')){reservation=JSON.parse(init.body);return Response.json({allowed:true});}
 if(url.includes('finish_paid_ai'))return Response.json({});
 providerCalls++;providerBody=JSON.parse(init.body);return Response.json({output_text:JSON.stringify(providerBody.text.format.name==='recipe_source'?facts:{issues:['Falta triturar en los pasos']})});
};
const deno={env:{get:n=>({OPENAI_API_KEY:'test',SUPABASE_URL:'https://db.test',SUPABASE_SERVICE_ROLE_KEY:'test',SUPABASE_ANON_KEY:'test'}[n])},serve:h=>handler=h};
const context={Deno:deno,fetch:fetchMock,Response,Request,Headers,URL,File,FormData,AbortSignal,Uint8Array,Date,JSON,Error,console};
loadEdgeModule('supabase/functions/chef-media/index.ts',context);
const headers={apikey:'sb_publishable_b08-tfZCh2pEBGK0lBH-1g_oB3RwvV8','Content-Type':'application/json',Authorization:'Bearer a.b.c','x-request-id':'00000000-0000-4000-8000-000000000001'};
const request=(operation,body,auth=true)=>new Request('https://db.test/functions/v1/chef-media/'+operation,{method:'POST',headers:auth?headers:{apikey:headers.apikey},body:JSON.stringify(body)});
assert.equal((await handler(request('analyse-source',{},false))).status,401);assert.equal(providerCalls,0);
assert.equal((await handler(request('analyse-source',{frames:[{time:1,image:'data:image/jpeg;base64,AAAA'}],transcript:'PARMESANO RICOTTA'}))).status,200);
assert.equal(reservation.p_operation,'evaluate-dish');assert.equal(providerBody.input[0].content[2].detail,'high');assert.match(providerBody.input[0].content[0].text,/PARMESANO RICOTTA/);assert.equal(providerBody.max_output_tokens,3500);
assert.equal((await handler(request('analyse-source',{frames:Array.from({length:19},()=>({time:1,image:'data:image/jpeg;base64,AAAA'}))}))).status,400);
assert.equal((await handler(request('check-source',{evidence:facts,recipe:{steps:[]},correction:''}))).status,200);assert.match(providerBody.input[0].content[0].text,/PASOS ejecutables/);assert.match(providerBody.input[0].content[0].text,/Un aviso claro en la descripción/);assert.match(providerBody.input[0].content[0].text,/NO exijas etiquetas/);assert.match(providerBody.input[0].content[0].text,/nata en vez de ricotta/);
console.log('PASS: complete source ledger reaches generation, bounded repair, refusal after second failure, user correction, cancellation; actual edge handler schemas, full-detail frames, transcript, frame cap and authenticated credit boundary (providers mocked).');
