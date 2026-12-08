import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import assert from 'node:assert/strict';

const code = ts.transpileModule(fs.readFileSync('src/utils/navigation.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
}).outputText;
function scenario(stack, hash, expected) {
  const values = new Map([['chef:navigation-stack:v1', JSON.stringify(stack)]]);
  const exports = {};
  const location = { pathname: '/', search: '', hash };
  vm.runInNewContext(code, { exports, window: { location }, sessionStorage: {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value)
  }});
  for (const route of expected) {
    let target;
    exports.navigateBackOrHome((path, options) => {
      assert.equal(options.replace, true);
      target = path;
    });
    assert.equal(target, route);
    location.hash = '#' + target;
    // Mirror NavigationTracker's REPLACE after each navigation.
    const next = JSON.parse(values.get('chef:navigation-stack:v1'));
    if (next.length) next[next.length - 1] = target;
    else next.push(target);
    values.set('chef:navigation-stack:v1', JSON.stringify(next));
  }
}
scenario(['/', '/antojo'], '#/antojo', ['/']);
scenario(['/', '/mis-recetas', '/receta/lib-005?servings=2', '/cocinar/lib-005?servings=2'],
  '#/cocinar/lib-005?servings=2', ['/receta/lib-005?servings=2', '/mis-recetas', '/']);
scenario(['/receta/directa'], '#/receta/directa', ['/']);
scenario([], '#/antojo', ['/']);
console.log('PASS: HashRouter back, repeated back, servings query, restored stack and direct-link fallback.');
