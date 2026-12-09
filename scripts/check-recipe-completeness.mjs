import fs from 'node:fs';

const recipes = JSON.parse(fs.readFileSync(new URL('../src/data/library/recipes.json', import.meta.url), 'utf8'))
  .filter(recipe => !recipe.id.startsWith('lib-haute-source-'));
const required = ['description', 'ingredients', 'miseEnPlace', 'steps', 'criticalPoints', 'storage'];
const failures = [];
for (const recipe of recipes) {
  for (const field of required) if (!recipe[field] || (Array.isArray(recipe[field]) && recipe[field].length === 0)) failures.push(`${recipe.id}: falta ${field}`);
  if (recipe.recipeKind !== 'cocktail' && (recipe.ingredients?.length ?? 0) < 4) failures.push(`${recipe.id}: menos de 4 ingredientes`);
  if ((recipe.steps?.length ?? 0) < 4) failures.push(`${recipe.id}: menos de 4 pasos`);
  if (recipe.steps?.some(step => !step.instruction?.trim())) failures.push(`${recipe.id}: paso sin elaboración`);
}
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Recetas auditadas: ${recipes.length}. Ingredientes y elaboraciones completos.`);
}
