import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';import assert from 'node:assert/strict';
const slots=[],effects=[],timers=new Map(),jobs=[];let cursor=0,nextTimer=0;
const exports={},recipe={id:'test',title:'Receta C0',ingredients:[],steps:[]};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/hooks/useRecipePdf.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports,Promise,JSON,Boolean,Error,window:{setTimeout:fn=>{timers.set(++nextTimer,fn);return nextTimer},clearTimeout:id=>timers.delete(id)},require:name=>{
 if(name==='react')return {useState:initial=>{const i=cursor++;if(!(i in slots))slots[i]=initial;return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v]},useRef:initial=>{const i=cursor++;return slots[i]??(slots[i]={current:initial})},useEffect:(fn,deps)=>{const i=cursor++,old=slots[i];if(!old||deps.some((d,j)=>d!==old.deps[j])){effects.push(()=>{old?.cleanup?.();slots[i]={deps,cleanup:fn()}})}}};
 if(name.endsWith('/mediaGateway'))return {getRecipeResultPhoto:async()=>undefined};
 if(name.endsWith('/recipePdf'))return {prepareRecipePdf:(r,servings,options)=>new Promise((resolve,reject)=>jobs.push({r,servings,options,resolve,reject}))};
 return {};
}});
const render=(servings=4)=>{cursor=0;const result=exports.useRecipePdf({...recipe},servings,'chef','Mikel',true,'existing-image');while(effects.length)effects.shift()();return result};
const fire=()=>{const callbacks=[...timers.values()];timers.clear();callbacks.forEach(fn=>fn())};
const flush=()=>new Promise(resolve=>setImmediate(resolve));
assert(render().preparing);fire();await flush();assert.equal(jobs.length,1);assert.equal(jobs[0].servings,4);assert(!render(3).file);fire();await flush();assert.equal(jobs.length,1,'serialize expensive captures');render(2);fire();await flush();jobs[0].resolve({name:'four.pdf'});await flush();assert.equal(jobs.length,2);assert.equal(jobs[1].servings,2,'skip superseded queued rations');assert(!render(2).file);jobs[1].resolve({name:'two.pdf'});await flush();assert.equal(render(2).file.name,'two.pdf');assert.equal(timers.size,0,'identical content must not regenerate on rerender');
render(5);fire();await flush();jobs[2].reject(new Error('capture failed'));await flush();let state=render(5);assert.equal(state.error,'capture failed');state.retry();state=render(5);assert(state.preparing);fire();await flush();assert.equal(jobs[3].servings,5);jobs[3].resolve({name:'five.pdf'});await flush();assert.equal(render(5).file.name,'five.pdf');
console.log('PASS: prebuilt PDF ready before click; current rations/content key, stale files hidden, renders serialized, superseded queue skipped, stable rerenders cached, generation failure retried.');
