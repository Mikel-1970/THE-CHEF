import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';

const modules = {};
for (const name of ['shoppingQuantity', 'shoppingUpsert']) {
  const code = ts.transpileModule(fs.readFileSync(`src/utils/${name}.ts`, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  const exports = {};
  vm.runInNewContext(code, { exports, crypto: webcrypto, require: id => modules[id.replace('./', '')] });
  modules[name] = exports;
}
const { createManualShoppingId, upsertShoppingListItem } = modules.shoppingUpsert;
const firstId = createManualShoppingId(), secondId = createManualShoppingId();
assert.notEqual(firstId, secondId);
assert.ok(firstId.startsWith('manual:'));
const item = (id, quantity, unit = 'kg') => ({ id, name: 'Arroz AUDITORÍA C0', quantity, unit, checked: false });
let list = upsertShoppingListItem([], item(firstId, 1.5));
list = upsertShoppingListItem(list, item(secondId, 0.5));
assert.equal(list.length, 1);
assert.equal(list[0].quantity, 2);
assert.equal(list[0].id, firstId);

list = upsertShoppingListItem(list, item(firstId, 3));
assert.equal(list.length, 1);
assert.equal(list[0].quantity, 3);
const editedUnit = upsertShoppingListItem(list, item(firstId, 4, 'ud'));
assert.equal(editedUnit.length, 1);
assert.equal(editedUnit[0].quantity, 4);
assert.equal(editedUnit[0].unit, 'ud');

const incompatible = upsertShoppingListItem(list, item('manual:different-unit', 2, 'ud'));
assert.equal(incompatible.length, 2);
assert.equal(incompatible.find(row => row.unit === 'kg').quantity, 3);
assert.equal(incompatible.find(row => row.unit === 'ud').quantity, 2);
const missingUnit = upsertShoppingListItem(list, { ...item('manual:no-unit', 2), unit: undefined });
assert.equal(missingUnit.length, 2);
assert.equal(missingUnit.find(row => row.id === 'manual:no-unit').unit, undefined);
const missingQuantity = upsertShoppingListItem(list, item('manual:no-quantity', undefined));
assert.equal(missingQuantity.length, 2);
assert.equal(missingQuantity.find(row => row.id === 'manual:no-quantity').quantity, undefined);
const clearedQuantity = upsertShoppingListItem(list, item(firstId, undefined));
assert.equal(clearedQuantity.length, 1);
assert.equal(clearedQuantity[0].quantity, undefined);

const aliases = upsertShoppingListItem([item('a', 100, 'g')], item('b', 50, 'gramos'));
assert.equal(aliases.length, 1);
assert.equal(aliases[0].quantity, 150);
assert.equal(aliases[0].unit, 'g');
const separateWeights = upsertShoppingListItem([item('a', 1, 'kg')], item('b', 500, 'g'));
assert.equal(separateWeights.length, 2);
assert.equal(list[0].quantity, 3);
console.log('PASS: new manual IDs add compatible quantities; editing by ID replaces; incompatible or missing units and quantities stay separate; aliases merge without unit conversion.');
