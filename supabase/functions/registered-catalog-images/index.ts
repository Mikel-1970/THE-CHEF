import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
const base=Deno.env.get('SUPABASE_URL')!;
const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
type Job={recipe_id:string;slot:number;title:string;instruction:string;ingredients:string;lease:string;reserve_micros:number};
const headers={apikey:service,Authorization:`Bearer ${service}`,'Content-Type':'application/json'};
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
async function rpc(name:string,args:unknown){
 const r=await fetch(`${base}/rest/v1/rpc/${name}`,{method:'POST',headers,body:JSON.stringify(args),signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw Error('DATABASE_ERROR');
 return r.status===204?null:await r.json();
}
function bounded(s:string){const bytes=new TextEncoder().encode(s);return new TextDecoder().decode(bytes.slice(0,800)).replace(/\uFFFD$/,'');}
function prompt(job:Job){
 const action=job.slot===0?'Fotografía editorial del plato acabado y listo para servir.':'Foto didáctica de esta acción exacta, en su estado real: '+job.instruction;
 return bounded(`${action} Receta: ${job.title}. Ingredientes de referencia: ${job.ingredients}. Una sola escena, sin collage ni texto. Luz natural, cocina real. No añadas ingredientes ni muestres calor si no se indica.`);
}
Deno.serve(async req=>{
 if(req.method!=='POST')return reply({error:'METHOD_NOT_ALLOWED'},405);
 const token=req.headers.get('x-worker-secret')??'';
 if(!/^[a-f0-9-]{36}$/i.test(token))return reply({error:'AUTH_REQUIRED'},401);
 let j:Job|null=null;
 try{
  if(await rpc('check_step_worker',{p_token:token})!==true)return reply({error:'AUTH_REQUIRED'},401);
  const key=Deno.env.get('OPENAI_API_KEY');
  if(!key)return reply({error:'PROVIDER_NOT_CONFIGURED'},503);
  j=await rpc('claim_registered_catalog_image',{});
  if(!j)return reply({idle:true});
  if(!/^[a-z0-9_-]{1,120}$/i.test(j.recipe_id)||!Number.isInteger(j.slot)||j.slot<0||j.slot>999)throw Error('BAD_JOB');
  const r=await fetch('https://api.openai.com/v1/images/generations',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({model:'gpt-image-2-2026-04-21',prompt:prompt(j),size:'1024x1024',quality:j.slot===0?'medium':'low',output_format:'webp',output_compression:78,n:1}),signal:AbortSignal.timeout(110000)});
  if(!r.ok)throw Error(`PROVIDER_HTTP_${r.status}`);
  const p=await r.json(), img=p?.data?.[0]?.b64_json;
  if(typeof img!=='string')throw Error('NO_IMAGE');
  const u=p.usage;
  // Charge the reservation if the provider did not return metering.
  const accounted=typeof u?.input_tokens==='number'&&typeof u?.output_tokens==='number'?Math.ceil(u.input_tokens*5+u.output_tokens*30):j.reserve_micros;
  const bytes=Uint8Array.from(atob(img),c=>c.charCodeAt(0));
  if(bytes.length<100||bytes.length>6291456||String.fromCharCode(...bytes.slice(0,4))!=='RIFF'||String.fromCharCode(...bytes.slice(8,12))!=='WEBP')throw Error('BAD_IMAGE');
  const path=`${j.recipe_id}/${j.slot}-${j.lease}.webp`;
  const stored=await fetch(`${base}/storage/v1/object/registered-recipe-images/${path}`,{method:'POST',headers:{...headers,'Content-Type':'image/webp','x-upsert':'false'},body:bytes,signal:AbortSignal.timeout(15000)});
  if(!stored.ok)throw Error('STORAGE_ERROR');
  await rpc('finish_registered_catalog_image',{p_lease:j.lease,p_path:path,p_used:accounted,p_error:null});
  return reply({ready:true});
 }catch(e){
  const msg=e instanceof Error?e.message:'UNKNOWN';
  const failure=/^PROVIDER_HTTP_[0-9]{3}$/.test(msg)?msg:/^(BAD_JOB|BAD_IMAGE|NO_IMAGE|STORAGE_ERROR|DATABASE_ERROR)$/.test(msg)?msg:'UNCERTAIN_RESULT';
  if(j)await rpc('finish_registered_catalog_image',{p_lease:j.lease,p_path:null,p_used:j.reserve_micros,p_error:failure}).catch(()=>undefined);
  return reply({error:failure},503);
 }
});
