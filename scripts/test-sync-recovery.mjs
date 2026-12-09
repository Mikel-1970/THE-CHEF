import vm from 'node:vm';import fs from 'node:fs';import ts from 'typescript';import assert from 'node:assert/strict';
const data=new Map();let serial=0,fail=false;const exports={};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/services/syncRecovery.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,crypto:{randomUUID:()=>String(++serial)},localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>{if(fail)throw Error('quota');data.set(k,v)}}});
const copies={local:{state:{favorites:['local'],settings:{displayName:'Local'}},revision:3},cloud:{state:{favorites:['cloud'],settings:{displayName:'Nube'}},revision:4}};
const first=exports.preserveStateConflict('A',copies);exports.preserveStateConflict('A',copies);exports.preserveStateConflict('B',copies);
assert.equal(data.size,3);assert.equal(data.get('alm:recovery:A:1'),first);assert.deepEqual(JSON.parse(first).local,copies.local);assert.deepEqual(JSON.parse(first).cloud,copies.cloud);assert.deepEqual([...exports.changedStateFields(copies.local.state,copies.cloud.state)],['favorites','settings']);
fail=true;assert.throws(()=>exports.preserveStateConflict('A',copies));assert.equal(data.size,3);
console.log('PASS: full copies, immutable/account-scoped backups, field comparison, quota failure blocks replacement.');
// iOS localStorage quota exhaustion: use the real fallback implementation with
// an independent, persistent-cache adapter and verify complete readback.
let cacheEntries=new Map(),cacheFails=false,corrupt=false,cacheName;const safe={};
const cache={put:async(req,res)=>{if(cacheFails)throw Error('disk full');cacheEntries.set(req.url,await res.text())},match:async req=>cacheEntries.has(req.url)?new Response(corrupt?'damaged':cacheEntries.get(req.url)):undefined};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/services/syncRecovery.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:safe,crypto:{randomUUID:()=>String(++serial)},localStorage:{setItem:()=>{throw Object.assign(Error('quota'),{name:'QuotaExceededError'})}},caches:{open:async name=>{cacheName=name;return cache}},location:{origin:'https://app.test'},Request,Response,URL,encodeURIComponent,setTimeout,clearTimeout});
const backup=await safe.preserveStateConflictSafely('A',copies);assert.deepEqual(JSON.parse(backup).local,copies.local);assert.equal(cacheName,'alm-account-recovery-v1:A');assert.equal(cacheEntries.size,1);
await safe.preserveStateConflictSafely('B',copies);assert.equal(cacheName,'alm-account-recovery-v1:B');assert.equal(cacheEntries.size,2);
corrupt=true;await assert.rejects(safe.preserveStateConflictSafely('A',copies),/verificar/);corrupt=false;cacheFails=true;await assert.rejects(safe.preserveStateConflictSafely('A',copies),/disk full/);
assert.equal(cacheEntries.size,3,'earlier backups remain untouched');
console.log('PASS: localStorage quota fallback, complete verified readback, account isolation, corrupt readback and full-disk failures block replacement.');
