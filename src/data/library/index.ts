import {withCatalogNutritionStatus} from '../catalogNutrition';
import {applyHauteRecipeEditorial} from '../hauteRecipeEditorial';
import type {Recipe} from '../../domain/types';
import data from './recipes.json' with {type:'json'};
import selected40 from './selected40.json' with {type:'json'};
import { breadRecipes } from '../breadRecipes';
import { applyChefReview } from '../chefRecipeReviews';
// The old source-summary cards were reference notes, not executable recipes.
// Keep them out of the user-facing catalogue until they have complete original fiches.
const completeCatalog=(data as Recipe[]).filter(recipe=>!recipe.id.startsWith('lib-haute-source-')).map(recipe=>applyChefReview(recipe.substitutions?.length?recipe:{...recipe,substitutions:['No necesita sustituciones: respeta la formulación indicada para mantener la textura y el resultado.']}));
export const chefLibrary:Recipe[]=[...completeCatalog, ...breadRecipes, ...(selected40 as Recipe[])].map(applyHauteRecipeEditorial).map(withCatalogNutritionStatus);
const ids=new Set(chefLibrary.map(recipe=>recipe.id));
export const isLibraryRecipe=(id:string)=>ids.has(id);
export function libraryImage(id: string, thumbnail = false) {
  if (!isLibraryRecipe(id)) return undefined;
  const revision = /^lib-haute-(?:00[7-9]|01\d|020)$/.test(id)
    ? 'haute-photos-20261209'
    : 'bread-photos-20261007';
  return `${import.meta.env.BASE_URL}library/${id}${thumbnail ? '_min' : ''}.webp?v=${revision}`;
}
