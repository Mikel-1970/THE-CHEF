import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import assert from 'node:assert/strict';
function load(file, mocks = {}) {
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(code, { exports, require: name => {
    if (name in mocks) return mocks[name];
    if (name.startsWith('.')) return load(path.resolve(path.dirname(file), name) + '.ts');
    throw Error('Unexpected import: ' + name);
  } }, { filename: file });
  return exports;
}
const { breadRecipes } = load('src/data/breadRecipes.ts');
const { getRecipeTotalMinutes: total, recipeFitsMaxMinutes: fits, formatRecipeDuration: label } = load('src/utils/recipeTime.ts');
const expected = [195, 265, 196, 1240, 1455, 305, 158, 371, 225, 155];
assert.equal(breadRecipes.length, 10);
breadRecipes.forEach((recipe, i) => {
  assert.equal(total(recipe), expected[i], recipe.id);
  assert(total(recipe) >= Math.max(...recipe.steps.map(step => step.minutes ?? 0)), recipe.id);
  assert.equal(fits(recipe, 60), false, recipe.id);
  assert.equal(fits(recipe), true, recipe.id);
  assert(recipe.timingNotes.length);
});
const noKnead = breadRecipes.find(recipe => recipe.id === 'bread-004-pan-sin-amasado');
assert.equal(label(noKnead), '14 h 40 min–20 h 40 min');
assert.equal(total(noKnead), 5 + 1080 + 5 + 45 + 45 + 60); // preheat overlaps rest
assert.equal(noKnead.elapsedMinutesMin, 5 + 720 + 5 + 45 + 45 + 60);
const sourdough = breadRecipes.find(recipe => recipe.id === 'bread-005-pan-masa-madre');
assert.equal(total(sourdough), 30 + 90 + 180 + 30 + 960 + 45 + 120);
assert.equal(label(sourdough), '16 h 15 min–24 h 15 min');
assert.equal(total(breadRecipes[6]), 8 + 75 + 30 + 5 + 25 + 15); // cooling is in prose
for (const index of [2, 8, 9]) {
  assert(label(breadRecipes[index]).startsWith('≥ '));
  assert.equal(fits(breadRecipes[index], 100000), false, 'A maximum cannot be promised when cooling has no duration');
}
const { getMockProposals } = load('src/services/mockRecommendationEngine.ts', {
  '../utils/recipeSearch': { foodTitleScore: () => 1 },
  '../data/library': { isLibraryRecipe: () => true },
  '../utils/chefChoice': { matchesChosenCuisine: () => true },
  './pantryEvaluation': {},
  '../utils/recipeNutrition': { getRecipeNutrition: () => ({}) },
  './recipeCatalog': { getAllRecipes: () => [noKnead] },
  '../utils/desireIntent': { recipeMatchesDesireIntent: () => true }
});
const request = { mode: 'desire', servings: 8, desireText: 'Pan sin amasado' };
for (const maxMinutes of [30, 60, 120, 1239]) assert.equal(getMockProposals({ ...request, maxMinutes }).length, 0);
const proposals = getMockProposals(request);
assert.equal(proposals.length, 1);
assert.equal(proposals[0].minutes, 1240);
assert.equal(proposals[0].durationLabel, label(noKnead));
assert.equal(getMockProposals({ ...request, maxMinutes: 1240 }).length, 1);
assert.equal(total({ prepMinutes: 10, cookMinutes: 20 }), 30);
assert.equal(fits({ prepMinutes: 10, cookMinutes: 20 }, 30), true);
assert.equal(fits({ prepMinutes: 10, cookMinutes: 20 }, 29), false);
console.log('PASS REV-D24-003: 10 panes con tiempo transcurrido, rangos 12–18/8–16 horas, precalentado sin doble suma, enfriado textual incluido, 3 tiempos mínimos explícitos y filtro/motor real max30/60/120/1239/1240.');
