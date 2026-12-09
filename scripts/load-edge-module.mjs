import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';

/** Execute an Edge module with explicit mocked globals; never resolves a network import. */
export function loadEdgeModule(file, globals) {
 const cache = new Map();
 const load = absolute => {
  if (cache.has(absolute)) return cache.get(absolute);
  const exports = {}; cache.set(absolute, exports);
  const code = ts.transpileModule(fs.readFileSync(absolute,'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(code, { ...globals, exports, require: specifier => {
   if (specifier.startsWith('jsr:')) return {};
   if (specifier.startsWith('npm:')) {
    if (globals.resolveExternal) return globals.resolveExternal(specifier);
    throw Error('External import must be explicitly mocked: '+specifier);
   }
   if (!specifier.startsWith('.')) throw Error('Unexpected import: '+specifier);
   return load(path.resolve(path.dirname(absolute),specifier));
  } }, { filename: absolute });
  return exports;
 };
 return load(path.resolve(file));
}
