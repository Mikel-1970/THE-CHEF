import {loadEdgeModule} from './load-edge-module.mjs';
import assert from 'node:assert/strict';
let handler,calls=0;
const publicKey='sb_publishable_b08-tfZCh2pEBGK0lBH-1g_oB3RwvV8';
loadEdgeModule('supabase/functions/recipes-preview/index.ts',{
 Response,Request,Headers,URL,FormData,AbortSignal,Uint8Array,Date,JSON,Error,console,
 Deno:{env:{get:name=>({OPENAI_API_KEY:'fake-provider',SUPABASE_URL:'https://db.test',SUPABASE_SERVICE_ROLE_KEY:'fake-service',SUPABASE_ANON_KEY:publicKey})[name]},serve:h=>handler=h},
 fetch:async(url,init)=>{
  if(url.includes('/auth/v1/user'))return Response.json({id:'fixture-user',is_anonymous:false});
  if(url.includes('/rest/v1/rpc/')){assert(['reserve_paid_ai','finish_paid_ai'].some(name=>url.endsWith('/'+name)));return Response.json({allowed:true});}
  assert.equal(url,'https://api.openai.com/v1/responses');
  assert.equal(JSON.parse(init.body).store,false);
  calls++;
  return Response.json({output_text:calls===1?'{"proposals":[{"title":"truncated"}':JSON.stringify({proposals:[{title:'Solomillo'}]})});
 }
});
const response=await handler(new Request('https://example.test/recipes-preview/suggest',{method:'POST',headers:{apikey:publicKey,Authorization:'Bearer a.b.c','x-request-id':'22222222-2222-4222-8222-222222222222','Content-Type':'application/json'},body:'{"request":{}}'}));
assert.equal(response.status,200);assert.equal(calls,2);assert.equal((await response.json()).proposals.length,1);
console.log('PASS: malformed structured output retries successfully; one proposal returned; actual metered handler with mocked provider preserves store:false.');
