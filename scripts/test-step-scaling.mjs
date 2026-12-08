import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import assert from 'node:assert/strict';

const modules = {};
for (const name of ['scaling', 'scaleStepInstruction']) {
  const code = ts.transpileModule(fs.readFileSync(`src/utils/${name}.ts`, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  const exports = {};
  vm.runInNewContext(code, { exports, require: id => modules[id.replace('./', '')] });
  modules[name] = exports;
}

const { scaleStepInstruction } = modules.scaleStepInstruction;
const ingredient = (name, quantity, unit = 'g') => ({ name, quantity, unit });
const scale = (ingredients, instruction, servings = 2) => scaleStepInstruction({ baseServings: 4, ingredients }, instruction, servings);

assert.equal(scale([ingredient('pollo deshuesado', 600)], 'Añade 600 g de pollo y cocina 8 minutos.'), 'Añade 300 g de pollo y cocina 8 minutos.');
assert.equal(scale([ingredient('pimiento rojo', 150)], 'Incorpora 150 gramos de pimiento; hornea 20 minutos a 180 °C.'), 'Incorpora 75 gramos de pimiento; hornea 20 minutos a 180 °C.');
assert.equal(scale([ingredient('azúcar', 100)], 'Incorpora 100 g de azucar.'), 'Incorpora 50 g de azucar.');
assert.equal(scale([ingredient('leche', 1.5, 'l')], 'Añade 1,5 litros de leche.'), 'Añade 0,8 litros de leche.');
assert.equal(scale([ingredient('huevos (M)', 4, 'ud')], 'Bate 4 huevos (M).'), 'Bate 2 huevos (M).');
assert.equal(scale([ingredient('arroz', 320)], 'Cocina 18 minutos a 180 °C.'), 'Cocina 18 minutos a 180 °C.');
assert.equal(scale([ingredient('arroz', 320)], 'Añade 70 g de mermelada.'), 'Añade 70 g de mermelada.');
assert.equal(scale([ingredient('arroz', 320)], 'Añade 320 g de arroz.', 4), 'Añade 320 g de arroz.');
assert.equal(scale([ingredient('cebolla', 100), ingredient('tomate', 50)], 'Añade 100 g de cebolla y 50 g de tomate.'), 'Añade 50 g de cebolla y 25 g de tomate.');
assert.equal(scale([ingredient('cebolla', 100), { ...ingredient('tomate', 100), scalingMode: 'culinary' }], 'Añade 100 g de cebolla y 100 g de tomate.'), 'Añade 50 g de cebolla y 59 g de tomate.');
assert.equal(scale([ingredient('pollo', 600)], 'Añade 600 g de repollo.'), 'Añade 600 g de repollo.');
console.log('PASS: step quantities scale with short ingredient names, accents, decimal commas, unit aliases and literal parentheses; time and temperature remain unchanged.');
