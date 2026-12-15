import {mkdirSync,readFileSync,writeFileSync,readdirSync,renameSync} from 'node:fs';
mkdirSync('dist/server',{recursive:true});
const rules=[];let current;
for(const line of readFileSync('public/_headers','utf8').split(/\r?\n/)){
 if(!line.trim()||line.trim().startsWith('#'))continue;
 if(!/^\s/.test(line)){current={path:line.trim(),headers:{}};rules.push(current);continue;}
 const match=line.trim().match(/^([^:]+):\s*(.*)$/);
 if(!current||!match)throw Error('Invalid public/_headers rule');
 current.headers[match[1]]=match[2];
}
// Import URL retrieval is authenticated in Supabase; no public fetch proxy here.
// Static hosting reads _headers; a Worker deployment uses the same policy.
writeFileSync('dist/server/index.js',`const rules=${JSON.stringify(rules)};
function secure(response,path){const headers=new Headers(response.headers);for(const rule of rules){if(rule.path==='/*'||rule.path===path||(rule.path.endsWith('*')&&path.startsWith(rule.path.slice(0,-1))))for(const [name,value]of Object.entries(rule.headers))headers.set(name,value);}return new Response(response.body,{status:response.status,statusText:response.statusText,headers});}
export default {async fetch(request,env){
 const url=new URL(request.url);
 if(url.pathname.startsWith('/api/'))return secure(Response.json({error:'Endpoint no disponible.'},{status:404,headers:{'Cache-Control':'no-store'}}),url.pathname);
 const assetUrl=new URL(request.url);assetUrl.pathname='/_site-assets'+url.pathname;
 const response=await env.ASSETS.fetch(new Request(assetUrl,request));
 if(response.status!==404||!request.headers.get('accept')?.includes('text/html'))return secure(response,url.pathname);
 url.pathname='/_site-assets/index.html';url.search='';return secure(await env.ASSETS.fetch(new Request(url,request)),url.pathname);
}};`);

// Sites Worker deployments bind the client directory to ASSETS. Keep server code
// outside that tree and run the Worker before static assets so headers apply.
mkdirSync('dist/client',{recursive:true});
for(const entry of readdirSync('dist')){
 if(['server','client','.openai'].includes(entry))continue;
 renameSync('dist/'+entry,'dist/client/'+entry);
}
// Sites serves matching public files before the Worker. Keep their physical
// paths internal so user-facing URLs always receive the Worker header policy.
mkdirSync('dist/client/_site-assets',{recursive:true});
for(const entry of readdirSync('dist/client')){
 if(entry==='_site-assets')continue;
 renameSync('dist/client/'+entry,'dist/client/_site-assets/'+entry);
}
writeFileSync('dist/server/wrangler.json',JSON.stringify({
 name:'a-la-mesa',main:'index.js',compatibility_date:'2026-12-15',
 assets:{directory:'../client',binding:'ASSETS',run_worker_first:true}
},null,2)+'\n');
