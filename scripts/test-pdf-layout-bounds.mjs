import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';import assert from 'node:assert/strict';
const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/services/pdfLayoutBounds.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports});
const box={top:100,bottom:820,left:-12000,right:-11416,width:584,height:720};
const container=(rects,scrollHeight=720)=>({scrollHeight,clientHeight:720,getBoundingClientRect:()=>box,querySelectorAll:()=>rects.map(rect=>({getBoundingClientRect:()=>({...box,...rect})}))});
assert(exports.pdfContentFits(container([{bottom:818}],740)),'trailing scroll margin is not clipped content');
assert(!exports.pdfContentFits(container([{bottom:835}],720)),'actual text overflow cannot pass even if scrollHeight underreports');
assert(!exports.pdfContentFits(container([{right:-11400}])),'horizontal overflow rejected');
assert(!exports.pdfContentFits(container([{top:97}])));assert(exports.pdfContentFits(container([{width:0,height:0,top:0,bottom:0,left:0,right:0}])));assert(exports.pdfContentFits(container([{bottom:820.5}])));
console.log('PASS: real descendant bounds fit independent of trailing scroll margins; vertical/horizontal/nested overflow rejected; hidden elements and subpixel tolerance handled.');
