import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import assert from 'node:assert/strict';
const modules = {};
for (const name of ['scaling', 'scaleStepInstruction']) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(`src/utils/${name}.ts`, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, { exports, require: id => modules[id.replace('./', '')] });
  modules[name] = exports;
}
const { scaleStepInstruction: scale } = modules.scaleStepInstruction;
const { scaleQuantity } = modules.scaling;
const selected = JSON.parse(fs.readFileSync('src/data/library/selected40.json', 'utf8'));
const sardines = selected.find(recipe => recipe.id === 'recetas-seleccion-20261031-05');
const oil = sardines.ingredients.find(ingredient => ingredient.name === 'Aceite de oliva');
for (const [servings, totalOil, stepOil, fish] of [[1, 11, 9, 300], [3, 32, 27, 900], [6, 64, 54, 1800]]) {
  assert.equal(scaleQuantity(oil, sardines.baseServings, servings), totalOil);
  assert.equal(scale(sardines, sardines.steps[1].instruction, servings), `Picar ajo y perejil. Mezclar con ${stepOil} g de aceite y la sal.`);
  assert(scale(sardines, sardines.steps[0].instruction, servings).includes(`${fish} g de sardinas`));
  assert.equal(scale(sardines, sardines.steps[2].instruction, servings), sardines.steps[2].instruction);
  assert.equal(scale(sardines, sardines.steps[3].instruction, servings), sardines.steps[3].instruction);
}
function fixture(ingredient, texts) { return { baseServings: 4, ingredients: [ingredient], steps: texts.map((instruction, number) => ({ number: number + 1, instruction })) }; }
const split = fixture({ name: 'Aceite de oliva', quantity: 100, unit: 'g', scalingMode: 'linear' }, ['Añade 33 g de aceite.', 'Emulsiona con 33 g de aceite.', 'Termina con 34 g de aceite.']);
const outputs = split.steps.map(step => scale(split, step.instruction, 2));
assert.deepEqual(outputs, ['Añade 17 g de aceite.', 'Emulsiona con 16 g de aceite.', 'Termina con 17 g de aceite.']);
assert.equal(outputs.reduce((sum, text) => sum + Number(text.match(/(\d+) g/)[1]), 0), scaleQuantity(split.ingredients[0], 4, 2));
const culinary = fixture({ name: 'Sal fina', quantity: 10, unit: 'g', scalingMode: 'culinary' }, ['Añade 4 g de sal.', 'Termina con 6 g de sal.']);
const saltTotal = scaleQuantity(culinary.ingredients[0], 4, 2);
const saltParts = culinary.steps.map(step => Number(scale(culinary, step.instruction, 2).match(/([\d,]+) g/)[1].replace(',', '.')));
assert.equal(saltParts.reduce((a, b) => a + b, 0), saltTotal);
assert(saltTotal > 5); // culinary scaling, not a forced linear half
const fixed = fixture({ name: 'Aceite', quantity: 20, unit: 'g', scalingMode: 'fixed' }, ['Añade 5 g de aceite.']);
assert.equal(scale(fixed, fixed.steps[0].instruction, 2), fixed.steps[0].instruction);
const negative = fixture({ name: 'Pollo', quantity: 600, unit: 'g', scalingMode: 'linear' }, ['Añade 100 g de repollo y hornea 20 minutos a 180 °C.']);
assert.equal(scale(negative, negative.steps[0].instruction, 2), negative.steps[0].instruction);
const decimal = fixture({ name: 'Agua', quantity: 100, unit: 'ml', scalingMode: 'linear' }, ['Mezcla con 12,5 ml de agua.']);
assert.equal(scale(decimal, decimal.steps[0].instruction, 2), 'Mezcla con 6,5 ml de agua.');
for (const servings of [0, -1, NaN, Infinity]) assert.equal(scale(sardines, sardines.steps[1].instruction, servings), sardines.steps[1].instruction);
console.log('PASS REV-D24-004: sardinas reales a 1/3/6 comensales, cantidades parciales y totales coherentes, reparto redondeado sin exceso, sal culinaria, cantidad fija, decimal, comensales inválidos y tiempos/temperaturas intactos.');
