import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
const OWNER='a979854f-c30f-42e3-b85f-deb640f8e62f',cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type','Cache-Control':'no-store'};
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:cors});
Deno.serve(async req=>{if(req.method==='OPTIONS')return reply({});if(req.method!=='POST')return reply({error:'METHOD_NOT_ALLOWED'},405);const base=Deno.env.get('SUPABASE_URL')!,key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,headers={apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json'};
 try{const token=req.headers.get('Authorization');if(!token)return reply({error:'AUTH_REQUIRED'},401);const checked=await fetch(base+'/auth/v1/user',{headers:{apikey:key,Authorization:token},signal:AbortSignal.timeout(8000)});if(!checked.ok)return reply({error:'AUTH_REQUIRED'},401);if((await checked.json()).id!==OWNER)return reply({error:'ADMIN_REQUIRED'},403);
 const text=await req.text();if(text.length>2000)return reply({error:'REQUEST_TOO_LARGE'},413);const input=JSON.parse(text);if(typeof input.userId!=='string'||!/^[a-f0-9-]{36}$/i.test(input.userId)||input.userId===OWNER)return reply({error:'OWNER_PROTECTED'},400);
 const targetResponse=await fetch(base+'/auth/v1/admin/users/'+input.userId,{headers,signal:AbortSignal.timeout(8000)});if(!targetResponse.ok)return reply({error:'USER_NOT_FOUND'},404);const target=await targetResponse.json();
 if(input.action==='set-disabled'){if(typeof input.disabled!=='boolean')return reply({error:'INVALID_STATUS'},400);const r=await fetch(base+'/auth/v1/admin/users/'+input.userId,{method:'PUT',headers,body:JSON.stringify({ban_duration:input.disabled?'876000h':'none'}),signal:AbortSignal.timeout(8000)});return r.ok?reply({ok:true}):reply({error:'No se ha podido cambiar el acceso.'},503);}
 if(input.action==='delete-empty')return reply({error:'El borrado definitivo está temporalmente deshabilitado. Puedes desactivar la cuenta para impedir el acceso y conservar sus datos.'},409);
 return reply({error:'INVALID_ACTION'},400);
 }catch{return reply({error:'No se ha podido completar la operación.'},503);}});
