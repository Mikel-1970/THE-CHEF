import {retrieveImportImage} from '../_shared/safe-import.ts';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type','Access-Control-Allow-Methods':'POST,OPTIONS'};
Deno.serve(async(req:Request)=>{
 if(req.method==='OPTIONS')return new Response(null,{headers:cors});
 if(req.method!=='POST')return new Response(null,{status:405,headers:cors});
 const token=req.headers.get('Authorization');if(!token?.startsWith('Bearer '))return new Response(null,{status:401,headers:cors});
 const auth=await fetch(Deno.env.get('SUPABASE_URL')+'/auth/v1/user',{headers:{Authorization:token,apikey:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!}});
 if(!auth.ok)return new Response(null,{status:401,headers:cors});
 try{const body=await req.text();if(body.length>4096)throw Error('Enlace demasiado largo.');const {url}=JSON.parse(body);if(typeof url!=='string')throw Error('Falta el enlace.');const blob=await retrieveImportImage(url);return new Response(blob,{headers:{...cors,'Content-Type':blob.type,'Cache-Control':'no-store'}});}
 catch{return new Response(JSON.stringify({error:'No se ha podido recuperar la imagen original.'}),{status:422,headers:{...cors,'Content-Type':'application/json'}});}
});
