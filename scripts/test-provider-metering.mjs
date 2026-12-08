import assert from 'node:assert/strict';
import {loadEdgeModule} from './load-edge-module.mjs';

const source='supabase/functions/_shared/provider-metering.ts';
const id='11111111-1111-4111-8111-111111111111';
const usage={input_tokens:2000,output_tokens:500,total_tokens:2500,input_tokens_details:{cached_tokens:100,cache_write_tokens:0},output_tokens_details:{reasoning_tokens:20}};
const base={Request,Response,Headers,URL,FormData,AbortSignal,Date,JSON,Error,console};
let checks=0;
function fixture({enabled=true,raw={id:'resp_test',model:'gpt-5.6-luna',usage,output_text:'PRIVATE_CONTENT_NEVER_LOGGED'},status=200,startFails=false,finishFails=false,networkFails=false}={}){
 const events=[],rpcs=[],bodies=[];
 const rpc=async(name,body)=>{events.push(name);rpcs.push({name,body});if(name==='start_provider_attempt'&&startFails)throw Error('offline');if(name==='finish_provider_attempt'&&finishFails)throw Error('offline');return null;};
 const exports=loadEdgeModule(source,{...base,Deno:{env:{get:n=>n==='ALM_PROVIDER_TELEMETRY'&&enabled?'true':undefined}},fetch:async(url,init)=>{events.push('provider');bodies.push(typeof init.body==='string'?JSON.parse(init.body):init.body);if(networkFails)throw Error('network timeout');return Response.json(raw,{status,headers:{'x-request-id':'req_test'}});}});
 return {exports,meter:new exports.ProviderMeter({requestId:id,scope:'paid'},rpc),events,rpcs,bodies};
}
const invoke=(meter,model='gpt-5.6-luna',endpoint='responses')=>meter.call('https://api.openai.com/v1/'+endpoint,{method:'POST',body:JSON.stringify({model,store:true,input:'PRIVATE_CONTENT_NEVER_LOGGED'})});

let f=fixture();await invoke(f.meter);assert.deepEqual(f.events,['start_provider_attempt','provider','finish_provider_attempt']);
assert.equal(f.bodies[0].store,false);assert.equal(f.meter.summary().usage.input_tokens,2000);assert.equal(f.meter.summary().usage.output_tokens,500);
assert.equal(f.meter.summary().accounting.estimatedCostUsd,0.000982);assert.equal(f.meter.summary().accounting.persisted,true);
assert(!JSON.stringify(f.rpcs).includes('PRIVATE_CONTENT_NEVER_LOGGED'));checks+=7;
await invoke(f.meter);assert.equal(f.meter.summary().usage.input_tokens,4000);assert.equal(f.meter.summary().accounting.attempts,2);assert.equal(f.rpcs[2].body.p_attempt,2);checks+=3;

f=fixture({enabled:false});await invoke(f.meter);assert.deepEqual(f.events,['provider']);assert.equal(f.rpcs.length,0);assert.equal(f.meter.summary().accounting.persisted,false);assert.equal(f.bodies[0].store,false);checks+=4;
f=fixture({startFails:true});await assert.rejects(invoke(f.meter));assert(!f.events.includes('provider'));assert.equal(f.rpcs.length,1);checks+=3;
f=fixture({finishFails:true});await invoke(f.meter);assert.equal(f.events.filter(e=>e==='provider').length,1);assert.equal(f.events.filter(e=>e==='finish_provider_attempt').length,2);assert.equal(f.meter.summary().accounting.persisted,false);checks+=3;
f=fixture({networkFails:true});await assert.rejects(invoke(f.meter));assert.equal(f.rpcs.at(-1).body.p_metadata.status,'unknown');assert.equal(f.meter.summary().usage.input_tokens,null);assert.equal(f.meter.summary().accounting.estimatedCostUsd,null);checks+=4;
f=fixture({raw:{error:{message:'PRIVATE_CONTENT_NEVER_LOGGED'}},status:429});await invoke(f.meter);assert.equal(f.rpcs.at(-1).body.p_metadata.status,'failed');assert.equal(f.meter.summary().accounting.usageComplete,false);assert(!JSON.stringify(f.rpcs).includes('PRIVATE_CONTENT_NEVER_LOGGED'));checks+=3;
f=fixture({raw:{status:'incomplete',usage}});await invoke(f.meter);assert.equal(f.rpcs.at(-1).body.p_metadata.status,'incomplete');assert.equal(f.meter.summary().usage.input_tokens,2000);checks+=2;
f=fixture({raw:{output_text:'unknown use'}});await invoke(f.meter);assert.equal(f.meter.summary().usage.input_tokens,null);assert.equal(f.meter.summary().accounting.costComplete,false);checks+=2;

const e=fixture().exports;
const meta=(raw,model='gpt-5.6-luna',endpoint='responses')=>e.extractProviderMetadata(raw,Response.json({}),model,endpoint,50);
assert.equal(meta({usage:{input_tokens:1,output_tokens:2}}).estimated_cost_usd,null);checks++;
let m=meta({usage:{input_tokens:300000,output_tokens:1000,input_tokens_details:{cached_tokens:10000,cache_write_tokens:0}}});assert.equal(m.estimated_cost_usd,0.1182);checks++;
m=meta({usage:{input_tokens:2000,output_tokens:500,input_tokens_details:{cached_tokens:100,cache_write_tokens:300,cache_write_tokens_details:{ttl_30m_tokens:200,ttl_12h_tokens:100}}}});assert.equal(m.estimated_cost_usd,0.001022);checks++;
m=meta({usage:{input_tokens:1000,output_tokens:200},data:[{b64_json:'private_bytes'}]},'gpt-image-2','images/generations');assert.equal(m.estimated_cost_usd,0.011);assert.equal(m.image_count,1);checks+=2;
m=meta({usage:{input_tokens:1000,output_tokens:200,input_tokens_details:{image_tokens:100}}},'gpt-image-2','images/generations');assert.equal(m.input_text_tokens,900);assert.equal(m.estimated_cost_usd,0.0113);checks+=2;
m=meta({usage:{input_tokens:1000,output_tokens:200,input_tokens_details:{text_tokens:1000,image_tokens:100}}},'gpt-image-2','images/generations');assert.equal(m.estimated_cost_usd,null);checks++;
m=meta({usage:{type:'duration',seconds:120}},'gpt-transcribe','audio/transcriptions');assert.equal(m.estimated_cost_usd,0.009);assert.equal(m.input_tokens,null);checks+=2;
m=meta({usage:{input_tokens:400,output_tokens:100}},'gpt-transcribe','audio/transcriptions');assert.equal(m.estimated_cost_usd,null);checks++;
m=meta({usage:{input_tokens:-1,output_tokens:2}});assert.equal(m.input_tokens,null);checks++;

f=fixture();await invoke(f.meter);const decorated=await (await f.meter.decorate(Response.json({recipes:[{id:'one'}],meta:{model:'gpt-5.6-luna'}}))).json();assert.equal(decorated.recipes[0].id,'one');assert.equal(decorated.usage.inputTokens,2000);assert.equal(decorated.meta.model,'gpt-5.6-luna');checks+=3;

const imageOptions=(env={})=>loadEdgeModule('supabase/functions/_shared/image-model.ts',{Deno:{env:{get:n=>env[n]}}}).imageGenerationOptions('test prompt');
assert.equal(imageOptions().model,'gpt-image-2');assert.equal(imageOptions().complexity,undefined);checks+=2;
for(const model of ['gpt-image-2.6-flare','gpt-image-2.6-sunburst']){const options=imageOptions({ALM_IMAGE_MODEL:model,ALM_IMAGE_COMPLEXITY:'medium'});assert.equal(options.model,model);assert.equal(options.complexity,'medium');assert.equal(options.quality,'low');assert.equal(options.n,1);checks+=4;}
assert.throws(()=>imageOptions({ALM_IMAGE_MODEL:'unexpected-model'}));assert.throws(()=>imageOptions({ALM_IMAGE_MODEL:'gpt-image-2.6-flare',ALM_IMAGE_COMPLEXITY:'invalid'}));checks+=2;
console.log(`PASS ${checks} provider accounting/image-configuration assertions; all provider calls simulated; no remote writes.`);
