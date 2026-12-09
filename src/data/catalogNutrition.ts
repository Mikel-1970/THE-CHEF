import type { Recipe } from '../domain/types';

/** Applied only to bundled catalogue records, never to stored user recipes.
 * Original, unverified figures stay in their source files for later review. */
export function withCatalogNutritionStatus(recipe: Recipe): Recipe {
  if (recipe.nutritionStatus === 'estimated' && recipe.nutritionPerServing) return recipe;
  return {
    ...recipe,
    nutritionPerServing: undefined,
    nutritionStatus: 'unavailable',
    nutritionNotes: recipe.nutritionNotes?.length ? recipe.nutritionNotes : [
      'Valores nutricionales pendientes de un cálculo reproducible por ingredientes. Las cifras originales no se muestran mientras no conste su trazabilidad.'
    ]
  };
}
