import "jsr:@supabase/functions-js/edge-runtime.d.ts";
Deno.serve(()=>new Response("Backup export retired",{status:410,headers:{"Cache-Control":"no-store"}}));
