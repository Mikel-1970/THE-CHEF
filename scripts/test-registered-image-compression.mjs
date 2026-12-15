import assert from 'node:assert/strict';
import {loadEdgeModule} from './load-edge-module.mjs';
let handler,valid=false,provider=0,claims=0,finished=[],slot=0,fail=false;
const secret='11111111-1111-4111-8111-111111111111';
const bytes=Buffer.alloc(200,1);bytes.write('RIFF',0);bytes.write('WEBP',8);
loadEdgeModule('supabase/functions/registered-catalog-images/index.ts',{
 Deno:{env:{get:n=>({SUPABASE_URL:'https://db.test',SUPABASE_SERVICE_ROLE_KEY:'fake-service',OPENAI_API_KEY:'fake-provider'})[n]},serve:h=>handler=h},
 Request,Response,Headers,URL,AbortSignal,Uint8Array,TextEncoder,TextDecoder,atob,Date,JSON,Error,console,
 fetch:async(url,init={})=>{
  if(url.includes('check_step_worker'))return Response.json(valid);
  if(url.includes('claim_registered_catalog_image')){claims++;return Response.json({recipe_id:'fixture',slot,title:'Fixture',instruction:'Mezclar',ingredients:'arroz',lease:secret,reserve_micros:50000});}
  if(url.includes('api.openai.com')){provider++;const options=JSON.parse(init.body);assert.equal(options.model,'gpt-image-2-2026-04-21');assert.equal(options.output_compression,78);assert.equal(options.size,'1024x1024');assert.equal(options.output_format,'webp');assert.equal(options.quality,slot===0?'medium':'low');return fail?Response.json({}, {status:500}):Response.json({data:[{b64_json:bytes.toString('base64')}],usage:{input_tokens:1000,output_tokens:200}});}
  if(url.includes('/storage/')){assert.equal(init.headers['x-upsert'],'false');assert.equal(init.headers['Content-Type'],'image/webp');assert.equal(init.body.length,200);return Response.json({});}
  if(url.includes('finish_registered_catalog_image')){finished.push(JSON.parse(init.body));return Response.json(null);}
  throw Error('Unexpected request '+url);
 }
});
const request=(token)=>new Request('https://app.test/registered-catalog-images',{method:'POST',headers:token?{'x-worker-secret':token}:{},body:'{}'});
assert.equal((await handler(request())).status,401);assert.equal((await handler(request(secret))).status,401);assert.equal(claims,0);assert.equal(provider,0);
valid=true;assert.equal((await handler(request(secret))).status,200);assert.equal(finished[0].p_used,11000);assert.equal(finished[0].p_error,null);
slot=1;assert.equal((await handler(request(secret))).status,200);assert.equal(provider,2);
fail=true;assert.equal((await handler(request(secret))).status,503);assert.equal(provider,3);assert.equal(finished.at(-1).p_used,50000);assert.equal(finished.at(-1).p_error,'PROVIDER_HTTP_500');
console.log('PASS registered catalog: worker authentication, compression, unchanged model/slot quality, non-overwriting storage, actual usage and failure reservation; provider simulated.');

