import type { NutritionSummary, Recipe } from '../domain/types';
import ingredientData from '../data/library/nutrition-ingredients.json' with { type: 'json' };
import { scaleQuantity } from './scaling';

type Food = { basis: string; per100: NutritionSummary; densityEstimate?: number; gramsPerUnitEstimate?: number; edibleFractionEstimate: number };
const foods = ingredientData as Record<string, Food>;
const nutrientKeys = ['kcal', 'proteinG', 'carbsG', 'fatG'] as const;
export type RecipeNutritionView = { values?: NutritionSummary; note: string; recalculated: boolean };

/** Same composition records and assumptions as calculate-library-nutrition.mjs.
 * Exact ingredient mappings only: no inferred foods, densities or unit weights. */
export function calculateRecipeNutrition(recipe: Recipe, servings = recipe.baseServings): NutritionSummary | undefined {
  if (!Number.isInteger(servings) || servings <= 0 || !Number.isInteger(recipe.baseServings) || recipe.baseServings <= 0) return;
  const totals: NutritionSummary = { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 };
  for (const ingredient of recipe.ingredients) {
    const food = foods[ingredient.name];
    if (!food || !Number.isFinite(food.edibleFractionEstimate) || food.edibleFractionEstimate < 0 || food.edibleFractionEstimate > 1) return;
    let amount = scaleQuantity(ingredient, recipe.baseServings, servings);
    if (!Number.isFinite(amount) || amount < 0) return;
    if (ingredient.unit === 'unidad') {
      if (!Number.isFinite(food.gramsPerUnitEstimate) || food.gramsPerUnitEstimate! <= 0) return;
      amount *= food.gramsPerUnitEstimate!;
    } else if (ingredient.unit === 'ml' && food.basis !== '100ml') {
      if (!Number.isFinite(food.densityEstimate) || food.densityEstimate! <= 0) return;
      amount *= food.densityEstimate!;
    } else if (!['g', 'ml'].includes(ingredient.unit)) return;
    amount *= food.edibleFractionEstimate;
    const fryingOil = ingredient.name.includes('freír') || (['lib-051', 'lib-055'].includes(recipe.id) && ingredient.name === 'aceite de oliva');
    if (fryingOil) amount = Math.min(amount, servings * 10);
    if (ingredient.optional) amount = 0;
    for (const key of nutrientKeys) {
      const value = food.per100[key];
      if (!Number.isFinite(value) || value < 0) return;
      totals[key] += value * amount / 100;
    }
  }
  return Object.fromEntries(nutrientKeys.map(key => [key, Math.round(totals[key] / servings * 10) / 10])) as NutritionSummary;
}

export function getRecipeNutrition(recipe: Recipe, servings = recipe.baseServings): RecipeNutritionView {
  const original = recipe.nutritionPerServing;
  if (recipe.nutritionStatus === 'unavailable' || !original) return { note: 'Valores nutricionales pendientes de verificar. No hay un cálculo reproducible disponible para esta receta.', recalculated: false };
  const baseline = calculateRecipeNutrition(recipe);
  // Reproduce the original first, so edited/private recipes and changed frying
  // assumptions cannot silently inherit another recipe's nutrient calculation.
  const reproduced = baseline && nutrientKeys.every(key => Number.isFinite(original[key]) && Math.abs(original[key] - baseline[key]) < 0.11);
  const calculated = reproduced ? calculateRecipeNutrition(recipe, servings) : undefined;
  if (calculated) return {
    values: calculated,
    recalculated: true,
    note: `Estimación por ración calculada con las cantidades mostradas para ${servings} ${servings === 1 ? 'ración' : 'raciones'}, incluidos sus redondeos. Base CoFID 2021 y USDA SR Legacy 2018; marcas, partes comestibles y preparación pueden variar los valores. Se mantienen los supuestos de absorción de aceite de la ficha original.`
  };
  if (servings !== recipe.baseServings && recipe.ingredients.some(ingredient => ingredient.scalingMode !== 'linear')) return {
    note: 'Valores nutricionales pendientes de recalcular para estas raciones: el escalado culinario o por unidades modifica las proporciones y esta receta no tiene una base reproducible completa.',
    recalculated: false
  };
  return { values: original, note: 'Estimación de la formulación original por ración; no reproducida con la base de ingredientes disponible. Las marcas, la preparación y los redondeos pueden modificar los valores.', recalculated: false };
}
