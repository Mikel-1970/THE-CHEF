import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
// Pure source fixture: no application storage, account, network or credentials.
export function loadSource(file, mocks = {}, cache = new Map(), globals = {}) {
  file = path.resolve(file);
  if (cache.has(file)) return cache.get(file);
  const exports = {};
  cache.set(file, exports);
  const source = fs.readFileSync(file, 'utf8').replaceAll('import.meta.env', 'testEnv');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(code, { exports, testEnv: { BASE_URL: '/' }, ...globals, require: name => {
    if (name in mocks) return mocks[name];
    if (name.endsWith('.json')) return { default: JSON.parse(fs.readFileSync(path.resolve(path.dirname(file), name), 'utf8')) };
    if (name.startsWith('.')) {
      let resolved = path.resolve(path.dirname(file), name);
      resolved = fs.existsSync(resolved + '.ts') ? resolved + '.ts' : resolved + '/index.ts';
      return loadSource(resolved, mocks, cache, globals);
    }
    throw Error('Unexpected non-fixture import: ' + name);
  } }, { filename: file });
  return exports;
}
export function localCatalogFixture() {
  const { chefLibrary } = loadSource('src/data/library/index.ts');
  const { mockRecipes } = loadSource('src/data/mockRecipes.ts');
  const { applyHauteRecipeEditorial } = loadSource('src/data/hauteRecipeEditorial.ts');
  const { withCatalogNutritionStatus } = loadSource('src/data/catalogNutrition.ts');
  return { editorial: Array.from(chefLibrary).map(applyHauteRecipeEditorial), internal: Array.from(mockRecipes).map(applyHauteRecipeEditorial).map(withCatalogNutritionStatus) };
}
