import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadEdgeModule} from './load-edge-module.mjs';

const requestId='22222222-2222-4222-8222-222222222222';
const standardUsage={input_tokens:2000,output_tokens:500,total_tokens:2500,input_tokens_details:{cached_tokens:0,cache_write_tokens:0}};
let cases=0;
async function exercise(slug,operation,payload,raws){
 let handler;const providerBodies=[],rpcs=[];
 const source=fs.readFileSync(`supabase/functions/${slug}/index.ts`,'utf8');
 const publicKey=source.match(/"(sb_publishable_[^"]+)"/)?.[1];assert(publicKey);
 const user={id:'fixture-user',is_anonymous:false};
 loadEdgeModule(`supabase/functions/${slug}/index.ts`,{
  Request,Response,Headers,URL,FormData,File,AbortSignal,Uint8Array,TextDecoder,Date,JSON,Error,console,
  Deno:{env:{get:n=>({OPENAI_API_KEY:'fake-provider',SUPABASE_URL:'https://db.test',SUPABASE_SERVICE_ROLE_KEY:'fake-service',SUPABASE_ANON_KEY:publicKey})[n]},serve:h=>handler=h},
  resolveExternal:specifier=>{assert(specifier.startsWith('npm:@supabase/supabase-js'));return {createClient:()=>({auth:{getUser:async()=>({data:{user},error:null})}})};},
  fetch:async(url,init)=>{
   if(url.includes('/auth/v1/user'))return Response.json(user);
   if(url.includes('/rest/v1/rpc/')){const name=url.split('/').pop();rpcs.push(name);assert(['reserve_paid_ai','finish_paid_ai'].includes(name),'Disabled telemetry must not call a new RPC');return Response.json({allowed:true});}
   assert(url.startsWith('https://api.openai.com/v1/'));providerBodies.push(typeof init.body==='string'?JSON.parse(init.body):init.body);
   const next=raws.shift();assert(next,'Unexpected paid retry');return Response.json(next,{headers:{'x-request-id':'fixture-provider'}});
  }
 });
 const headers={apikey:publicKey,Authorization:'Bearer a.b.c','x-request-id':requestId};
 const request=payload instanceof FormData?new Request(`https://app.test/${slug}/${operation}`,{method:'POST',headers,body:payload}):new Request(`https://app.test/${slug}/${operation}`,{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(payload)});
 const response=await handler(request);assert.equal(response.status,200,`${slug}/${operation}`);const result=await response.json();
 assert.equal(result.accounting.attempts,providerBodies.length);assert.equal(result.accounting.persisted,false);
 assert.equal(rpcs[0],'reserve_paid_ai');assert.equal(rpcs.at(-1),'finish_paid_ai');
 for(const body of providerBodies)if(!(body instanceof FormData)&&body.input)assert.equal(body.store,false);
 cases++;return {result,providerBodies};
}
for(const slug of ['recipes','recipes-preview','recipes-candidate']){
 const proposals=slug==='recipes-preview'?[{title:'One'}]:[{title:'One'},{title:'Two'}];
 let r=await exercise(slug,'suggest',{request:{}},[{output_text:JSON.stringify({proposals}),usage:standardUsage}]);assert.equal(r.result.proposals.length,proposals.length);assert.equal(r.result.usage.input_tokens,2000);
 r=await exercise(slug,'generate',{request:{},proposal:{}},[{output_text:'{"recipes":[{"title":"Fixture"}]}',usage:standardUsage}]);assert.equal(r.result.recipes[0].title,'Fixture');assert.equal(r.result.usage.output_tokens,500);
}
const retried=await exercise('recipes-preview','generate',{request:{},proposal:{}},[{status:'incomplete',output_text:'{"recipes":',usage:standardUsage},{output_text:'{"recipes":[{"title":"Retry result"}]}',usage:standardUsage}]);assert.equal(retried.result.usage.input_tokens,4000);assert.equal(retried.result.accounting.attempts,2);
for(const slug of ['chef-media','chef-media-candidate']){
 let r=await exercise(slug,'image',{recipe:{title:'Fixture dish'}},[{data:[{b64_json:'ZmFrZQ=='}],usage:{input_tokens:1000,output_tokens:200,total_tokens:1200}}]);assert.equal(r.result.imageBase64,'ZmFrZQ==');assert.equal(r.result.model,'gpt-image-2');assert.equal(r.result.usage.inputTokens,1000);assert.equal(r.providerBodies[0].output_compression,78);assert.equal(r.providerBodies[0].output_format,'webp');assert.equal(r.providerBodies[0].size,'1024x1024');
 r=await exercise(slug,'evaluate-dish',{imageBase64:'ZmFrZQ==',mimeType:'image/jpeg',recipe:{}},[{output_text:'{"score":7,"summary":"Fixture"}',usage:standardUsage}]);assert.equal(r.result.evaluation.score,7);
 const audio=new FormData();audio.append('audio',new File(['fixture audio'],'test.wav',{type:'audio/wav'}));
 r=await exercise(slug,'transcribe',audio,[{text:'fixture transcription',usage:{type:'duration',seconds:30}}]);assert.equal(r.result.usage.seconds,30);assert.equal(r.result.accounting.estimatedCostUsd,0.00225);
}
await exercise('chef-media','analyse-source',{frames:[{image:'data:image/jpeg;base64,ZmFrZQ==',time:0}]},[{output_text:'{"title":"Fixture"}',usage:standardUsage}]);
await exercise('chef-media','check-source',{evidence:{title:'Fixture'},recipe:{title:'Fixture'}},[{output_text:'{"issues":[]}',usage:standardUsage}]);
console.log(`PASS ${cases} real-handler contracts with mocked providers: store:false, usage transport, retry totals, image output, audio duration, no new RPC when telemetry disabled.`);
