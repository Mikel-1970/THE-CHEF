import fs from 'node:fs';import assert from 'node:assert/strict';import {loadEdgeModule} from './load-edge-module.mjs';
let handler,provider=0,valid=false,job=null,patches=[],providerFails=false;
const fetch=async(url,init={})=>{
 if(url.includes('start_provider_attempt')||url.includes('finish_provider_attempt'))return Response.json(null);
 if(url.includes('check_step_worker'))return Response.json(valid);
 if(url.includes('claim_library_step')){const result=job;job=null;return Response.json(result);}
 if(url.includes('api.openai.com')){const options=JSON.parse(init.body);assert.equal(options.output_compression,78);assert.equal(options.output_format,'webp');assert.equal(options.size,'1024x1024');provider++;return providerFails?Response.json({}, {status:500}):Response.json({data:[{b64_json:Buffer.alloc(200,1).toString('base64')}]});}
 if(url.includes('/storage/'))return Response.json({});
 if(init.method==='PATCH'){patches.push({url,body:JSON.parse(init.body)});return new Response(null,{status:204});}
 throw Error('Unexpected fetch '+url);
};
loadEdgeModule('supabase/functions/library-steps/index.ts',{Deno:{env:{get:name=>name==='SUPABASE_URL'?'https://db.test':['SUPABASE_SERVICE_ROLE_KEY','OPENAI_API_KEY'].includes(name)?'test-key':undefined},serve:h=>handler=h},fetch,Response,Request,Headers,URL,FormData,AbortSignal,Uint8Array,atob,Date,JSON,Error,console});
const request=(secret)=>new Request('https://app.test/library-steps',{method:'POST',headers:secret?{'x-worker-secret':secret}:{},body:'{}'}),secret='11111111-1111-4111-8111-111111111111';
assert.equal((await handler(request())).status,401);assert.equal((await handler(request(secret))).status,401);assert.equal(provider,0);valid=true;assert.equal((await (await handler(request(secret))).json()).idle,true);assert.equal(provider,0);
const fixture={recipe:{id:'lib-065',title:'Ajoblanco',description:'Sopa fría',ingredients:[]},step:{number:1,instruction:'Remoja el pan.'},lease:secret};job=fixture;let response=await handler(request(secret));assert.equal((await response.json()).ready,true);assert.equal(provider,1);assert.equal(patches[0].body.state,'ready');assert(patches[0].url.includes('lease=eq.'+secret));
providerFails=true;job=fixture;response=await handler(request(secret));assert((await response.json()).error);assert.equal(provider,2);assert.equal(patches.at(-1).body.state,'failed');await handler(request(secret));assert.equal(provider,2);
let adminHandler;loadEdgeModule('supabase/functions/admin-users/index.ts',{Deno:{env:{get:()=> 'test'},serve:h=>adminHandler=h},fetch:async()=>Response.json({id:'ordinary-user'}),Response,Request,AbortSignal});assert.equal((await adminHandler(new Request('https://app.test/admin-users',{method:'POST',body:'{}'}))).status,401);assert.equal((await adminHandler(new Request('https://app.test/admin-users',{method:'POST',headers:{Authorization:'Bearer test'},body:'{}'}))).status,403);
// A signed-in member can read prepared catalogue images, but cannot create cost.
const librarySource=fs.readFileSync('supabase/functions/library-steps/index.ts','utf8');
const owner=librarySource.match(/const OWNER='([^']+)'/)?.[1];assert(owner,'Editorial owner guard must be present in source.');
async function memberCase({userId='ordinary-user',state='pending',disabled=false}={}){
 let memberHandler,claims=0,providerCalls=0;
 loadEdgeModule('supabase/functions/library-steps/index.ts',{
  Deno:{env:{get:n=>n==='SUPABASE_URL'?'https://db.test':['SUPABASE_SERVICE_ROLE_KEY','OPENAI_API_KEY'].includes(n)?'test-key':undefined},serve:h=>memberHandler=h},Response,Request,Headers,URL,FormData,AbortSignal,Uint8Array,atob,Date,JSON,Error,console,
  fetch:async(url)=>{
   if(url.includes('/auth/v1/user'))return Response.json({id:userId,is_anonymous:false});
   if(url.includes('membership_accounts?'))return Response.json([{disabled}]);
   if(url.includes('library_step_jobs?'))return Response.json([{state,path:'known/1.webp'}]);
   if(url.includes('claim_library_step')){claims++;return Response.json(null);}
   if(url.includes('api.openai.com')){providerCalls++;throw Error('A read-only case must never invoke the provider.');}
   throw Error('Unexpected fetch '+url);
  }
 });
 const response=await memberHandler(new Request('https://app.test/library-steps',{method:'POST',headers:{Authorization:'Bearer member-test'},body:JSON.stringify({recipeId:'lib-065',stepNumber:1})}));
 return {response,claims,providerCalls};
}
let member=await memberCase();assert.equal(member.response.status,403);assert.equal((await member.response.json()).error,'ADMIN_REQUIRED');assert.equal(member.claims,0);assert.equal(member.providerCalls,0);
member=await memberCase({state:'ready'});assert.equal(member.response.status,200);assert.equal((await member.response.json()).path,'known/1.webp');assert.equal(member.claims,0);assert.equal(member.providerCalls,0);
member=await memberCase({state:'failed'});assert.equal(member.response.status,422);assert.equal(member.claims,0);
member=await memberCase({userId:owner});assert.equal(member.response.status,202);assert.equal(member.claims,1);assert.equal(member.providerCalls,0);
member=await memberCase({userId:owner,disabled:true});assert.equal(member.response.status,403);assert.equal(member.claims,0);
console.log('PASS library worker: authentication, idle without AI, single provider call per lease, ready/failure finalization, no automatic retry; ordinary members can read ready images and cannot claim jobs; owner can claim; disabled owner blocked. Providers simulated.');
