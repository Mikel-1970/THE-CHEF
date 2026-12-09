import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';import assert from 'node:assert/strict';
const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/services/pdfTextContent.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports});
let released=0,reads=0;const chunks=[{items:[{str:'Acelgas rehogadas',transform:[1,0,0,1,0,80]}]},{items:[{str:'acelga 800 g',transform:[1,0,0,1,0,60]},{str:'sal 4 g',transform:[1,0,0,1,0,40]}]}];
const stream={getReader:()=>({read:async()=>reads<chunks.length?{done:false,value:chunks[reads++]}:{done:true},releaseLock:()=>released++})};assert.equal(stream[Symbol.asyncIterator],undefined);
const items=await exports.readPdfTextItems({streamTextContent:()=>stream});assert.deepEqual(JSON.parse(JSON.stringify(items)),chunks.flatMap(c=>c.items));assert.equal(released,1);
await assert.rejects(exports.readPdfTextItems({streamTextContent:()=>({getReader:()=>({read:async()=>{throw Error('worker failed')},releaseLock:()=>released++})})}),/worker failed/);assert.equal(released,2);
const empty=await exports.readPdfTextItems({streamTextContent:()=>({getReader:()=>({read:async()=>({done:true}),releaseLock:()=>released++})})});assert.equal(empty.length,0);assert.equal(released,3);
console.log('PASS: multi-chunk text without Symbol.asyncIterator, empty scan falls through to OCR, reader lock released on success and worker error.');
