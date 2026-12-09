import { supabase } from './supabaseClient';
import { recordAiPayload, usageAccount } from './aiUsage';
import { isAccountCleanupPaused } from './accountStorage';
export type AccessStatus={paid:boolean;plan:string;paidThrough:string|null;creditsRemaining:number;trialEndsAt:string|null;billingEnabled:boolean};
export async function getAccessStatus():Promise<AccessStatus>{
 const {data:{user}}=await supabase.auth.getUser();
 const {data,error}=await supabase.rpc('get_access_status');
 // Keep the owner account usable while a cached session or a stale PostgREST
 // schema cache is catching up with the administrator RPC. The server still
 // enforces the same UUID in consume_beta_generation.
 const isAdmin=user?.id==='00000000-0000-0000-0000-000000000000'||user?.email?.toLowerCase()==='admin@example.invalid';
 if(isAdmin && (error||!data)){
  return {paid:true,plan:'admin',paidThrough:'2099-12-31T23:59:59.000Z',creditsRemaining:2147483647,trialEndsAt:null,billingEnabled:false};
 }
 if(error||!data)throw Error('No se ha podido comprobar tu plan. Inténtalo de nuevo.');
 if(isAdmin && !(data as AccessStatus).paid){
  return {paid:true,plan:'admin',paidThrough:'2099-12-31T23:59:59.000Z',creditsRemaining:2147483647,trialEndsAt:null,billingEnabled:false};
 }
 return data as AccessStatus;
}
function paymentRequired(message='La IA requiere un plan de pago activo. Puedes seguir usando tu biblioteca y tus recetas guardadas.'){
 window.dispatchEvent(new CustomEvent('chef:payment-required',{detail:{message}}));
 return Error(message);
}
export async function authenticatedHeaders(contentType?:string,expectedAccount?:string):Promise<Record<string,string>>{
 const {data:{session},error}=await supabase.auth.getSession();
 if(error||!session?.access_token)throw Error('Inicia sesión para continuar.');
 if(expectedAccount&&(session.user?.id!==expectedAccount||usageAccount()!==expectedAccount||isAccountCleanupPaused(expectedAccount)))throw Error('La cuenta activa ha cambiado. Repite la operación desde tu cuenta.');
 const key=(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY||'sb_publishable_b08-tfZCh2pEBGK0lBH-1g_oB3RwvV8').trim();
 return {...(contentType?{'Content-Type':contentType}:{}),apikey:key,Authorization:`Bearer ${session.access_token}`};
}
async function performPaidAiFetch(input:string,init:RequestInit,account:string):Promise<Response>{
 // Durante la beta no bloqueamos la petición desde el cliente por el estado
 // de facturación. La autorización efectiva queda en el backend y evitamos
 // que una sesión o caché antigua muestre el aviso de plan de pago.
 const headers=new Headers(init.headers);
 for(const[k,v]of Object.entries(await authenticatedHeaders(undefined,account)))headers.set(k,v);
 // One id per logical provider attempt. No automatic retry after ambiguous failures.
 headers.set('x-request-id',crypto.randomUUID());
 const started=performance.now();
 const operation=new URL(input,window.location.origin).pathname.split('/').slice(-2).join('/');
 const metered=!operation.endsWith('/import-source');
 let recorded=false;
 try{
  const response=await fetch(input,{...init,headers});
  if(usageAccount()!==account||isAccountCleanupPaused(account))throw Error('La cuenta activa ha cambiado. Repite la operación desde tu cuenta.');
  if(metered){const payload=await response.clone().json().catch(()=>undefined);recordAiPayload(operation,payload,performance.now()-started,response.ok,account);recorded=true;}
  if(usageAccount()!==account||isAccountCleanupPaused(account))throw Error('La cuenta activa ha cambiado. Repite la operación desde tu cuenta.');
  if(response.status===402)throw Error('La generación de IA no está disponible para esta sesión.');
  return response;
 }catch(error){
  if(metered&&!recorded)recordAiPayload(operation,undefined,performance.now()-started,false,account);
  throw error;
 }
}

const inFlight=new Map<string,Promise<Response>>();
export async function paidAiFetch(input:string,init:RequestInit):Promise<Response>{
 const account=usageAccount();
 if(!account||account==='signed-out'||isAccountCleanupPaused(account))throw Error('Inicia sesión y espera a que se cargue tu cuenta.');
 // An independently cancellable request must not reuse another operation.
 if(init.signal||typeof init.body!=='string'){if(init.signal?.aborted)throw init.signal.reason;return performPaidAiFetch(input,init,account);}
 const key=account+'|'+input+'|'+(typeof init.body==='string'?init.body:'media');
 let task=inFlight.get(key);
 if(!task){task=performPaidAiFetch(input,init,account).finally(()=>inFlight.delete(key));inFlight.set(key,task);}
 const response=await task;
 if(usageAccount()!==account||isAccountCleanupPaused(account))throw Error('La cuenta activa ha cambiado. Repite la operación desde tu cuenta.');
 return response.clone();
}
