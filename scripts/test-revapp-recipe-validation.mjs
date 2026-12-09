import assert from 'node:assert/strict';
import { loadSource, localCatalogFixture } from './revapp-catalog-fixture.mjs';
const { validateRecipe, validRecipes } = loadSource('src/services/recipeValidator.ts');
const valid = {
  id: 'validator-fixture', title: 'Arroz cocido', baseServings: 2, prepMinutes: 5, cookMinutes: 20,
  ingredients: [{ name: 'Arroz', quantity: 100, unit: 'g', scalingMode: 'linear' }, { name: 'Agua', quantity: 300, unit: 'ml', scalingMode: 'linear' }],
  miseEnPlace: ['Pesar ingredientes.'], steps: [{ number: 1, instruction: 'Cuece el arroz en agua.', minutes: 20, temperatureC: 100 }],
  criticalPoints: ['Comprueba el punto del arroz.'], storage: 'Conservar refrigerado.',
  nutritionPerServing: { kcal: 180, proteinG: 4, carbsG: 38, fatG: 1 }
};
assert.equal(validateRecipe(valid).valid, true);
const cases = [
  ['nutrición vacía', { ...valid, nutritionPerServing: {} }],
  ['temperatura NaN', { ...valid, steps: [{ ...valid.steps[0], temperatureC: NaN }] }],
  ['cacao solo en mise en place', { ...valid, ingredients: [...valid.ingredients, { name: 'Cacao', quantity: 10, unit: 'g', scalingMode: 'linear' }], miseEnPlace: ['Pesar el cacao antes de cocinar.'] }],
  ['paso nulo', { ...valid, steps: [null] }],
  ['ingrediente nulo', { ...valid, ingredients: [null] }],
  ['paso primitivo', { ...valid, steps: [42] }],
  ['ingrediente primitivo', { ...valid, ingredients: ['arroz'] }],
  ['nutriente ausente', { ...valid, nutritionPerServing: { kcal: 0, proteinG: 0, carbsG: 0 } }],
  ['nutriente NaN', { ...valid, nutritionPerServing: { ...valid.nutritionPerServing, proteinG: NaN } }],
  ['nutriente negativo', { ...valid, nutritionPerServing: { ...valid.nutritionPerServing, fatG: -1 } }],
  ['fibra no finita', { ...valid, nutritionPerServing: { ...valid.nutritionPerServing, fiberG: Infinity } }],
  ['cantidad no finita', { ...valid, ingredients: [{ ...valid.ingredients[0], quantity: Infinity }] }],
  ['tiempo no finito', { ...valid, steps: [{ ...valid.steps[0], minutes: Infinity }] }],
  ['temperatura textual', { ...valid, steps: [{ ...valid.steps[0], temperatureC: '180' }] }],
  ['comensales fraccionarios', { ...valid, baseServings: 1.5 }],
  ['pasos no consecutivos', { ...valid, steps: [{ ...valid.steps[0], number: 2 }] }],
  ['tiempo total incoherente', { ...valid, elapsedMinutes: 10 }],
  ['rango temporal invertido', { ...valid, elapsedMinutes: 30, elapsedMinutesMin: 40 }],
  ['nutrición no disponible con objeto incompleto', { ...valid, nutritionStatus: 'unavailable', nutritionPerServing: {} }]
];
for (const [label, recipe] of cases) {
  let result;
  assert.doesNotThrow(() => { result = validateRecipe(recipe); }, label);
  assert.equal(result.valid, false, label);
  assert(result.errors.length > 0, label);
}
for (const input of [null, undefined, [], 42, 'receta']) assert.equal(validateRecipe(input).valid, false);
assert.equal(validateRecipe({ ...valid, nutritionPerServing: { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 } }).valid, true);
assert.equal(validateRecipe({ ...valid, nutritionStatus: 'unavailable', nutritionPerServing: undefined }).valid, true);
assert.equal(validateRecipe({ ...valid, ingredients: [...valid.ingredients, { name: 'Cacao', quantity: 10, unit: 'g', scalingMode: 'linear' }], steps: [{ ...valid.steps[0], instruction: 'Cuece el arroz en agua y mezcla con el cacao.' }] }).valid, true);
const { editorial, internal } = localCatalogFixture();
const catalog = [...editorial, ...internal];
assert.equal(editorial.length, 244);
assert.equal(editorial.reduce((sum, recipe) => sum + recipe.steps.length, 0), 1069);
assert.equal(new Set(catalog.map(recipe => recipe.id)).size, 262);
for (const recipe of catalog) assert.equal(validateRecipe(recipe).valid, true, `${recipe.id}: ${validateRecipe(recipe).errors.join('; ')}`);
assert.equal(validRecipes(catalog).length, 262);
console.log(`PASS REV-D24-002 validación: ${cases.length + 5} entradas inválidas rechazadas sin excepciones; cuatro contraejemplos originales resueltos; ceros y unavailable distinguidos; 244 editoriales,1069 pasos y262 recetas técnicas conservados.`);
