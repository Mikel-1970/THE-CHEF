// Retired by product decision: timers run only while using the app.
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type','Access-Control-Allow-Methods':'POST,OPTIONS'};
Deno.serve((req:Request)=>new Response(req.method==='OPTIONS'?null:JSON.stringify({error:'Los avisos fuera de la app se han retirado.'}),{status:req.method==='OPTIONS'?204:410,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}}));
