import { ProviderMeter } from './provider-metering.ts';
const cors = {
 'X-ALM-AI-Guard':'a1-2026-11-04',
 'Access-Control-Allow-Origin':'*',
 'Access-Control-Allow-Headers':'authorization,x-client-info,apikey,content-type,x-request-id',
 'Access-Control-Allow-Methods':'POST,OPTIONS',
 'Cache-Control':'no-store',
 'X-Content-Type-Options':'nosniff'
};
const operations = new Set(['suggest','generate','revise','recommend','search','image','transcribe','evaluate-dish','analyse-source','check-source','import-source']);
function deny(reason:string,status:number){return Response.json({error:reason,errorCode:reason,errorMessage:reason==='PAYMENT_REQUIRED'?'La IA requiere un plan de pago activo. Tu biblioteca y tus recetas guardadas siguen disponibles.':reason==='CREDITS_EXHAUSTED'?'Has agotado los créditos incluidos en tu plan.':'No se ha podido autorizar esta operación.'},{status,headers:cors});}

/** Every provider-capable endpoint, including legacy aliases, uses this boundary.
 * The browser cannot grant entitlements, reserve credits, or finish/refund them.
 */
export async function paidAccess(request:Request,handler:(request:Request,meter:ProviderMeter)=>Response|Promise<Response>):Promise<Response>{
 if(request.method==='OPTIONS')return new Response('ok',{headers:cors});
 if(request.method!=='POST')return deny('METHOD_NOT_ALLOWED',405);
 const operation=new URL(request.url).pathname.split('/').pop()??'';
 if(!operations.has(operation))return deny('UNKNOWN_OPERATION',404);
 const token=request.headers.get('Authorization')?.replace(/^Bearer\s+/i,'');
 if(!token||token.split('.').length!==3)return deny('AUTH_REQUIRED',401);
 const base=Deno.env.get('SUPABASE_URL');
 const serviceKey=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 const publicKey=Deno.env.get('SUPABASE_ANON_KEY')||request.headers.get('apikey');
 if(!base||!serviceKey||!publicKey)return deny('AUTH_UNAVAILABLE',503);
 let reservation:string|undefined;
 let meter:ProviderMeter|undefined;
 async function rpc(name:string,body:unknown){
  const r=await fetch(`${base}/rest/v1/rpc/${name}`,{method:'POST',headers:{apikey:serviceKey!,'Authorization':`Bearer ${serviceKey}`,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Error('billing_store_unavailable');
  return r.status===204?null:await r.json();
 }
 try{
  const checked=await fetch(`${base}/auth/v1/user`,{headers:{apikey:publicKey,Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(8000)});
  if(!checked.ok)return deny('AUTH_REQUIRED',401);
  const user=await checked.json();
  if(!user?.id||user.is_anonymous)return deny('AUTH_REQUIRED',401);
  if(user.banned_until&&Date.parse(user.banned_until)>Date.now())return deny('ACCOUNT_DISABLED',403);
  const limit=operation==='transcribe'?25*1024*1024:operation==='analyse-source'?18_100_000:operation==='evaluate-dish'?10*1024*1024:operation==='import-source'?3000:128000;
  if(Number(request.headers.get('content-length'))>limit)return deny('REQUEST_TOO_LARGE',413);
  const reader=request.body?.getReader();const chunks:Uint8Array[]=[];let size=0;
  if(reader){try{for(;;){const next=await reader.read();if(next.done)break;size+=next.value.length;if(size>limit)return deny('REQUEST_TOO_LARGE',413);chunks.push(next.value);}}finally{await reader.cancel().catch(()=>undefined);}}
  const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
  const bounded=new Request(request.url,{method:'POST',headers:request.headers,body:bytes});
  if(operation!=='import-source'){
   const id=request.headers.get('x-request-id');
   if(!id||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id))return deny('REQUEST_ID_REQUIRED',400);
   const result=await rpc('reserve_paid_ai',{p_user:user.id,p_request:id,p_operation:(operation==='analyse-source'||operation==='check-source')?'evaluate-dish':operation});
   if(result?.allowed!==true){const reason=result?.reason||'PAYMENT_REQUIRED';return deny(reason,reason==='PAYMENT_REQUIRED'?402:reason==='DUPLICATE_REQUEST'?409:429);}
   reservation=id;
  }
  meter=new ProviderMeter({requestId:reservation??'',scope:'paid'},rpc);
  const response=await handler(bounded,meter);
  if(reservation)await rpc('finish_paid_ai',{p_request:reservation,p_success:response.ok}).catch(()=>console.error('ai_ledger_finalize_failed',reservation));
  if(response.status>=500)return meter.decorate(deny('AI_PROVIDER_UNAVAILABLE',502));
  const headers=new Headers(response.headers);for(const [k,v]of Object.entries(cors))headers.set(k,v);
  return meter.decorate(new Response(response.body,{status:response.status,headers}));
 }catch{
  if(reservation)await rpc('finish_paid_ai',{p_request:reservation,p_success:false}).catch(()=>undefined);
  const unavailable=deny('SERVICE_UNAVAILABLE',503);
  return meter?meter.decorate(unavailable):unavailable;
 }
}
