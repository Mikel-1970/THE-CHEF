import fs from 'node:fs';
import {loadEdgeModule} from './load-edge-module.mjs';
import assert from 'node:assert/strict';
const results=[];
async function run(name,{token='a.b.c',auth=true,allowed=true,reason,operation='generate',body='{}',requestId='11111111-1111-4111-8111-111111111111',status=200}={},expected){
 let calls=0;const rpcs=[];
 const exports=loadEdgeModule('supabase/functions/_shared/paid-access.ts',{Request,Response,Headers,URL,FormData,AbortSignal,Uint8Array,console,Deno:{env:{get:n=>({SUPABASE_URL:'https://auth.example',SUPABASE_SERVICE_ROLE_KEY:'test-service',SUPABASE_ANON_KEY:'test-public'})[n]}},fetch:async(url,init)=>{if(url.endsWith('/auth/v1/user'))return Response.json(auth?{id:'user',is_anonymous:false}:{},{status:auth?200:401});rpcs.push({url,body:JSON.parse(init.body)});return Response.json({allowed,reason});}});
 const headers={apikey:'test-public','Content-Type':'application/json'};if(token)headers.Authorization='Bearer '+token;if(requestId)headers['x-request-id']=requestId;
 const response=await exports.paidAccess(new Request('https://app.example/recipes-preview/'+operation,{method:'POST',headers,body}),async()=>{calls++;return Response.json({ok:true},{status})});
 assert.equal(response.status,expected);if(expected!==200&&status===200)assert.equal(calls,0);
 results.push({name,status:response.status,handlerCalls:calls,reservations:rpcs.filter(x=>x.url.endsWith('reserve_paid_ai')).length});
 if(calls&&operation!=='import-source')assert.equal(rpcs.at(-1).body.p_success,status===200);
}
await run('anonymous rejected',{token:null},401);
await run('public key is not a user token',{token:'sb_publishable_fake'},401);
await run('forged JWT rejected',{auth:false},401);
await run('free account cannot invoke provider',{allowed:false,reason:'PAYMENT_REQUIRED'},402);
await run('expired or unpaid plan cannot invoke provider',{allowed:false,reason:'PAYMENT_REQUIRED'},402);
await run('paid account with credits can invoke provider',{},200);
await run('exhausted credits blocked',{allowed:false,reason:'CREDITS_EXHAUSTED'},429);
await run('duplicate requests blocked',{allowed:false,reason:'DUPLICATE_REQUEST'},409);
await run('missing id rejected',{requestId:null},400);
await run('oversized body rejected',{body:'x'.repeat(128001)},413);
await run('failed provider settles reservation as failed',{status:502},502);
await run('non-AI import requires auth but no paid credits',{operation:'import-source'},200);
await run('anonymous non-AI import rejected',{operation:'import-source',token:null},401);
for(const slug of ['recipes','recipes-preview','recipes-candidate','chef-media','chef-media-candidate'])assert.match(fs.readFileSync(`supabase/functions/${slug}/index.ts`,'utf8'),/Deno\.serve\(\(request: Request\) => paidAccess\(request, handleRequest\)\)/);
console.log(JSON.stringify({tests:results,protectedEndpoints:5},null,2));
