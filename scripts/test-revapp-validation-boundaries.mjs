import assert from 'node:assert/strict';
import { loadSource } from './revapp-catalog-fixture.mjs';
const valid = {
  id: 'ai-gate-control', title: 'Arroz cocido', description: 'Control sintético', emoji: '🍚', baseServings: 2,
  prepMinutes: 5, cookMinutes: 20, difficulty: 'Fácil', mealType: 'Comida', style: 'Casera', cuisine: 'Española',
  ingredients: [{ name: 'Arroz', quantity: 100, unit: 'g', scalingMode: 'linear' }, { name: 'Agua', quantity: 300, unit: 'ml', scalingMode: 'linear' }],
  miseEnPlace: ['Pesar ingredientes.'], steps: [{ number: 1, instruction: 'Cuece el arroz en agua.', minutes: 20, temperatureC: 100 }],
  criticalPoints: ['Comprueba el punto del arroz.'], substitutions: [], storage: 'Conservar refrigerado.',
  nutritionPerServing: { kcal: 180, proteinG: 4, carbsG: 38, fatG: 1 }, source: { kind: 'ai', label: 'Control sintético sin llamadas reales' }
};
const cocoa = { ...valid, id: 'legacy-cocoa', ingredients: [...valid.ingredients, { name: 'Cacao', quantity: 10, unit: 'g', scalingMode: 'linear' }], miseEnPlace: ['Pesar cacao antes de cocinar.'] };
const invalid = [
  { ...valid, nutritionPerServing: {} },
  { ...valid, steps: [null] },
  cocoa,
  { ...valid, criticalPoints: [null] }
];
const memory = new Map();
const localStorage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value), removeItem: key => memory.delete(key) };
let responseRecipe = valid, calls = 0;
const gateway = loadSource('src/services/aiProposalGateway.ts', {
  './paidAccess': { paidAiFetch: async () => { calls++; return { ok: true, status: 200, json: async () => ({ recipes: [responseRecipe] }) }; } }
}, new Map(), { localStorage, AbortController, DOMException, window: { setTimeout: () => 1, clearTimeout: () => {} } });
const request = { mode: 'desire', servings: 2, desireText: 'Arroz' };
const proposal = { id: 'proposal-control', recipeId: valid.id, title: valid.title };
assert.equal((await gateway.generateAiRecipe(request, proposal)).id, valid.id);
for (const fixture of invalid) {
  responseRecipe = fixture;
  await assert.rejects(() => gateway.generateAiRecipe(request, proposal), error => error.name === 'Error' && /no ha devuelto una receta completa utilizable/.test(error.message));
  await assert.rejects(() => gateway.reviseAiRecipe(valid, 'Revisar receta'), error => error.name === 'Error' && /versión revisada utilizable/.test(error.message));
}
responseRecipe = { ...valid, ingredients: [{ name: 'Burrata', quantity: 100, unit: 'g', scalingMode: 'linear' }], steps: [{ number: 1, instruction: 'Sirve la burrata.' }] };
await assert.rejects(() => gateway.generateAiRecipe({ ...request, restrictions: ['Sin lácteos'] }, proposal), /Sin lácteos/);
const catalog = loadSource('src/services/recipeCatalog.ts', {
  '../utils/cuisineFilter': { canonicalCuisine: value => value },
  './recipeMetadata': { loadRecipeMetadata: () => ({}), normalizeRecipeMetadata: value => value, replaceRecipeMetadata: () => {} },
  '../data/library': { chefLibrary: [] },
  '../data/mockRecipes': { mockRecipes: [] },
  '../data/hauteRecipeEditorial': { applyHauteRecipeEditorial: value => value }
}, new Map(), { localStorage });
const storageKey = 'the-chef:external-recipes:v1';
const existingBytes = JSON.stringify([cocoa]);
localStorage.setItem(storageKey, existingBytes);
assert.equal(catalog.getAllRecipes().some(recipe => recipe.id === cocoa.id), true, 'An existing user recipe remains readable');
assert.equal(localStorage.getItem(storageKey), existingBytes, 'Reading legacy recipes does not rewrite user data');
for (const fixture of invalid) assert.equal(catalog.registerExternalRecipes([fixture]).length, 0, 'Raw invalid records must be rejected before normalisation');
assert.equal(localStorage.getItem(storageKey), existingBytes);
assert.throws(() => catalog.storeImportedRecipeBatch([{ ...valid, id: 'bad-import', steps: [null] }], () => assert.fail('invalid import committed')), /no se puede guardar/);
assert.equal(localStorage.getItem('the-chef:library-recipe-snapshots:v1'), null);
assert.equal(catalog.registerExternalRecipes([valid]).length, 1);
assert.equal(catalog.getAllRecipes().some(recipe => recipe.id === valid.id), true);
console.log(`PASS REV-D24-001/002 bordes: generación y revisión validan antes de limpiar; registro/importación rechazan crudos inválidos; ${calls} respuestas controladas,0 llamadas reales; Burrata bloqueada; lectura heredada conserva receta y bytes.`);
