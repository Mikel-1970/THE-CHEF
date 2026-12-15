import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
execFileSync(process.execPath,['scripts/build-site-worker.mjs']);
const worker=(await import(pathToFileURL(process.cwd()+'/dist/server/index.js'))).default;
const assets={fetch:async request=>{const path=new URL(request.url).pathname;assert(path.startsWith('/_site-assets/'),'all static reads use internal physical paths');return path==='/_site-assets/missing'?new Response('Missing',{status:404}):new Response('fixture',{headers:{'Content-Type':'text/html'}})}};
for(const path of ['/','/index.html','/assets/main-hash.js','/sw.js','/missing','/api/not-supported']){
 const response=await worker.fetch(new Request('https://app.example'+path,{headers:{Accept:'text/html'}}),{ASSETS:assets});
 assert.equal(response.headers.get('X-Content-Type-Options'),'nosniff');
 assert.equal(response.headers.get('Referrer-Policy'),'strict-origin-when-cross-origin');
 const policy=response.headers.get('Content-Security-Policy');
 assert(policy.includes("object-src 'none'"));assert(policy.includes("script-src 'self' 'wasm-unsafe-eval'"));assert(!policy.includes("script-src 'self' 'unsafe-inline'"));
 assert(policy.includes('https://cdn.jsdelivr.net'),'OCR assets remain available');
 assert.match(policy,/connect-src[^;]*\bhttps:/,'authenticated API and direct HTTPS media imports remain available');
 assert.match(policy,/connect-src[^;]*wss:\/\/\*\.supabase\.co/,'authenticated realtime remains available');
 if(path.startsWith('/assets/'))assert.match(response.headers.get('Cache-Control'),/immutable/);
 if(path==='/sw.js'||path==='/index.html')assert.equal(response.headers.get('Cache-Control'),'no-cache');
 if(path.startsWith('/api/'))assert.equal(response.status,404);
 if(path==='/missing')assert.equal(response.status,200,'SPA fallback still serves index');
}
assert(fs.readFileSync('public/_headers','utf8').split('\n').every(line=>line.length<=2000));
console.log('PASS security headers on assets, HTML, service worker, SPA fallback and unavailable API; OCR/API sources retained. Hosting enforcement still requires a deployed response.');
