import vm from 'node:vm';import fs from 'node:fs';import ts from 'typescript';import assert from 'node:assert/strict';
class MemoryStorage{data=new Map();get length(){return this.data.size}key(i){return [...this.data.keys()][i]??null}getItem(k){return this.data.get(k)??null}setItem(k,v){this.data.set(k,String(v))}removeItem(k){this.data.delete(k)}}
const localStorage=new MemoryStorage(),sessionStorage=new MemoryStorage(),exports={};
localStorage.setItem('chef:favorites','["legacy"]');localStorage.setItem('sb-auth-session','keep');
const code=ts.transpileModule(fs.readFileSync('src/services/accountStorage.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
vm.runInNewContext(code,{exports,localStorage,sessionStorage,window:{dispatchEvent:()=>{}},Event:class{constructor(name){this.type=name}}});
exports.activateAccountStorage('A');assert.equal(localStorage.getItem('chef:favorites'),null);assert.match(localStorage.getItem('alm:cache:legacy-unassigned'),/legacy/);
localStorage.setItem('chef:favorites','["A-private"]');sessionStorage.setItem('chef:source-photo:test','private');
exports.activateAccountStorage('B');assert.equal(localStorage.getItem('chef:favorites'),null);assert.equal(sessionStorage.getItem('chef:source-photo:test'),null);
localStorage.setItem('chef:favorites','["B-private"]');exports.activateAccountStorage();assert.equal(localStorage.getItem('chef:favorites'),null);
exports.activateAccountStorage('A');assert.equal(localStorage.getItem('chef:favorites'),'["A-private"]');
exports.activateAccountStorage('B');assert.equal(localStorage.getItem('chef:favorites'),'["B-private"]');assert.equal(localStorage.getItem('sb-auth-session'),'keep');
console.log('PASS: legacy cache preserved, A/B isolation, sign-out isolation, A/B restoration, session photo isolation, auth token untouched.');

localStorage.setItem('alm:cache:broken','not JSON');assert.throws(()=>exports.activateAccountStorage('broken'));assert.equal(localStorage.getItem('chef:favorites'),'["B-private"]');assert.equal(localStorage.getItem('alm:active-account'),'B');
console.log('PASS: corrupt destination does not clear current account.');
