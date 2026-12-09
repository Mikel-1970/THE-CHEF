import type { Recipe } from '../domain/types';
import { formatDuration } from './time';

/** Elapsed planning time includes consecutive waits, fermentation and cooling.
 * For an editorial range, use its upper end when checking a user's maximum. */
export function getRecipeTotalMinutes(recipe: Recipe): number {
  const activeAndCooking = recipe.prepMinutes + recipe.cookMinutes;
  if (!Number.isFinite(activeAndCooking) || activeAndCooking < 0) return Infinity;
  return Number.isFinite(recipe.elapsedMinutes) && recipe.elapsedMinutes! >= activeAndCooking
    ? recipe.elapsedMinutes!
    : activeAndCooking;
}

export function recipeFitsMaxMinutes(recipe: Recipe, maximum?: number): boolean {
  if (maximum === undefined) return true;
  // An unquantified necessary wait cannot be promised within a fixed maximum.
  return !recipe.timingIncomplete && Number.isFinite(maximum) && maximum >= 0 && getRecipeTotalMinutes(recipe) <= maximum;
}

export function formatRecipeDuration(recipe: Recipe): string {
  const total = getRecipeTotalMinutes(recipe);
  if (!Number.isFinite(total)) return 'Tiempo pendiente';
  if (recipe.timingIncomplete) return `≥ ${formatDuration(total)}`;
  const minimum = recipe.elapsedMinutesMin;
  if (minimum !== undefined && Number.isFinite(minimum) && minimum >= 0 && minimum < total) return `${formatDuration(minimum)}–${formatDuration(total)}`;
  return formatDuration(total);
}
