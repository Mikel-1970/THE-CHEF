import fs from 'node:fs';
import assert from 'node:assert/strict';
import { loadSource, localCatalogFixture } from './revapp-catalog-fixture.mjs';
const { calculateRecipeNutrition: calculate, getRecipeNutrition: view } = loadSource('src/utils/recipeNutrition.ts');
const { scaleQuantity } = loadSource('src/utils/scaling.ts');
const { editorial, internal } = localCatalogFixture();
const catalog = [...editorial, ...internal];
const base = JSON.parse(fs.readFileSync('src/data/library/recipes.json', 'utf8'));
const selected = JSON.parse(fs.readFileSync('src/data/library/selected40.json', 'utf8'));
const { breadRecipes } = loadSource('src/data/breadRecipes.ts');
const { mockRecipes } = loadSource('src/data/mockRecipes.ts');
const metrics = { technical: catalog.length, editorial: editorial.length, reproducible: 0, unavailable: 0, legacyUnavailableActive: 0, unverifiedAdditionalSources: selected.length + breadRecipes.length + mockRecipes.length };
const keys = ['kcal', 'proteinG', 'carbsG', 'fatG'];
for (const recipe of catalog) {
  if (recipe.nutritionStatus === 'estimated') {
    const result = calculate(recipe);
    assert(result, recipe.id);
    for (const key of keys) assert.equal(result[key], recipe.nutritionPerServing[key], recipe.id + ': ' + key);
    const displayed = view(recipe, recipe.baseServings);
    assert.equal(displayed.recalculated, true, recipe.id);
    assert(displayed.values);
    metrics.reproducible++;
  } else {
    assert.equal(recipe.nutritionStatus, 'unavailable', recipe.id);
    assert.equal(recipe.nutritionPerServing, undefined, recipe.id);
    assert.equal(view(recipe).values, undefined, recipe.id);
    metrics.unavailable++;
  }
}
metrics.legacyUnavailableActive = base.filter(recipe => !recipe.id.startsWith('lib-haute-source-') && recipe.nutritionStatus === 'unavailable').length;
assert.equal(metrics.reproducible, 174);
assert.equal(metrics.legacyUnavailableActive, 20);
assert.equal(metrics.unverifiedAdditionalSources, 68);
assert.equal(metrics.unavailable, 88);
// Unverified source figures are preserved; only bundled catalogue views hide them.
for (const recipe of [...selected, ...breadRecipes, ...mockRecipes]) assert(recipe.nutritionPerServing, 'Source figures retained: ' + recipe.id);
const culinary = {
  id: 'nutrition-culinary-fixture', title: 'Aceite de control', baseServings: 4,
  ingredients: [{ name: 'aceite de oliva', quantity: 40, unit: 'g', scalingMode: 'culinary' }], nutritionStatus: 'estimated'
};
culinary.nutritionPerServing = calculate(culinary);
assert.equal(scaleQuantity(culinary.ingredients[0], 4, 2), 24);
const scaled = view(culinary, 2);
assert.equal(scaled.recalculated, true);
assert.equal(scaled.values.fatG, Math.round(99.9 * 24 / 100 / 2 * 10) / 10);
assert.notEqual(scaled.values.fatG, culinary.nutritionPerServing.fatG);
const discrete = catalog.find(recipe => recipe.nutritionStatus === 'estimated' && recipe.ingredients.some(ingredient => ingredient.scalingMode === 'discrete'));
for (const servings of [1, 3, 6]) {
  const values = view(discrete, servings).values;
  const independentlyScaled = { ...discrete, baseServings: servings, ingredients: discrete.ingredients.map(ingredient => ({ ...ingredient, quantity: scaleQuantity(ingredient, discrete.baseServings, servings) })) };
  const expected = calculate(independentlyScaled);
  for (const key of keys) assert.equal(values[key], expected[key], discrete.id + ': scaled ' + key);
}
const privateRecipe = { id: 'user-unmapped', baseServings: 4, source: { kind: 'user', label: 'Mi receta' }, ingredients: [{ name: 'Ingrediente de mi marca', quantity: 30, unit: 'g', scalingMode: 'culinary' }], nutritionPerServing: { kcal: 100, proteinG: 4, carbsG: 12, fatG: 4 } };
const original = JSON.stringify(privateRecipe);
assert.equal(view(privateRecipe).values, privateRecipe.nutritionPerServing);
assert.equal(view(privateRecipe, 2).values, undefined);
assert.match(view(privateRecipe, 2).note, /pendientes de recalcular/);
assert.equal(JSON.stringify(privateRecipe), original, 'Private/source recipe is not mutated');
assert.equal(scaleQuantity({ name: 'Especia', quantity: 0.05, scalingMode: 'linear' }, 4, 4), 0.05, 'Base quantities remain exactly as authored');
console.log('PASS REV-D24-002 nutrición: ' + JSON.stringify(metrics) + '; cálculo original reproducido, raciones culinarias/unidades recalculadas, originales68 preservados y receta privada no mutada.');
