import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import assert from 'node:assert/strict';

const modules = {};
for (const name of ['shoppingQuantity', 'shoppingInput', 'ingredientInput']) {
  const code = ts.transpileModule(fs.readFileSync(`src/utils/${name}.ts`, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  const exports = {};
  vm.runInNewContext(code, { exports, require: id => modules[id.replace('./', '')] });
  modules[name] = exports;
}
const { splitShoppingEntries, shoppingQuantityFromInput } = modules.shoppingInput;
const { parseIngredientInput } = modules.ingredientInput;
const entries = splitShoppingEntries('0,5 kg tomate, 1,25 l leche; sal y pimienta\n2 huevos');
assert.deepEqual(Array.from(entries), ['0.5 kg tomate', '1.25 l leche', 'sal', 'pimienta', '2 huevos']);
assert.equal(parseIngredientInput(entries[0]).quantity, 0.5);
assert.equal(parseIngredientInput(entries[0]).unit, 'kg');
assert.equal(parseIngredientInput(entries[1]).quantity, 1.25);
assert.equal(parseIngredientInput(entries[1]).unit, 'l');
assert.equal(shoppingQuantityFromInput('-5', 'g'), 0);
assert.equal(shoppingQuantityFromInput('-5', 'ud'), 1);
assert.equal(shoppingQuantityFromInput('0,5', 'kg'), 0.5);
assert.equal(shoppingQuantityFromInput('', 'g'), undefined);
assert.equal(shoppingQuantityFromInput('NaN', 'g'), undefined);
assert.equal(shoppingQuantityFromInput('Infinity', 'g'), undefined);
const decoratedUnit = 'ud (440 g sin cáscara)';
assert.equal(modules.shoppingQuantity.isCountUnit(decoratedUnit), true);
const importedEggs = modules.shoppingQuantity.normalizeShoppingItem({ id: 'eggs', name: 'Huevos', quantity: 8, unit: decoratedUnit, checked: false });
assert.equal(importedEggs.quantity, 8);
assert.equal(importedEggs.unit, decoratedUnit);
assert.equal(shoppingQuantityFromInput('-1', decoratedUnit), 1);
assert.equal(modules.shoppingQuantity.normalizeShoppingItem({ id: 'eggs', name: 'Huevos', quantity: 0.2, unit: decoratedUnit, checked: false }).quantity, 1);
assert.equal(modules.shoppingQuantity.isCountUnit('g (peso neto)'), false);
console.log('PASS: shopping decimal commas stay within each product; mass/volume stay decimal, count lower bound is one, negative and non-finite input is not persisted.');
