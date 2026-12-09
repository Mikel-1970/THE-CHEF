import {recipeFitsMaxMinutes} from './recipeTime';
import type { CookingRequest, Proposal, Recipe } from '../domain/types';
import { recipeViolatesRestrictions } from '../services/restrictionGuard';
import { matchesChosenCuisine, isChefChoice } from './chefChoice';
import { foodProductTerms, foodTextMatches } from './recipeSearch';

const ranks = { Fácil: 1, Media: 2, Avanzada: 3 };

/** A matching ingredient in a garnish does not make it the requested main dish. */
export function titlePreservesMainProduct(title: string, request: CookingRequest): boolean {
  if (request.mode !== 'desire' || isChefChoice(request)) return true;
  const primary = request.mainProduct || foodProductTerms((request.desireText ?? '').split('\n')[0])[0];
  if (!primary) return true;
  if(['postre','postres','coctel','cocteles'].includes(primary))return true;
  const titlePrimary = foodProductTerms(title)[0];
  return Boolean(titlePrimary && foodTextMatches(titlePrimary, primary));
}

export function recipeCompatibleWithRequest(recipe: Recipe, request: CookingRequest): boolean {
  return titlePreservesMainProduct(recipe.title, request)
    && matchesChosenCuisine(recipe.cuisine, request.cuisine)
    && recipeFitsMaxMinutes(recipe, request.maxMinutes)
    && (!request.difficulty || ranks[recipe.difficulty] <= ranks[request.difficulty])
    && !recipeViolatesRestrictions(recipe, request.restrictions);
}

export function proposalCompatibleWithRequest(proposal: Proposal, request: CookingRequest): boolean {
  return titlePreservesMainProduct(proposal.title, request)
    && (request.maxMinutes === undefined || proposal.minutes <= request.maxMinutes)
    && (!request.difficulty || ranks[proposal.difficulty] <= ranks[request.difficulty]);
}
