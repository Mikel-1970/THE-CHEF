import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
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
 const response=await env.ASSETS.fetch(request);
 if(response.status!==404||!request.headers.get('accept')?.includes('text/html'))return secure(response,url.pathname);
 url.pathname='/index.html';url.search='';return secure(await env.ASSETS.fetch(new Request(url,request)),url.pathname);
}};`);
