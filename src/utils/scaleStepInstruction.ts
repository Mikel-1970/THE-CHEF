import type { Recipe, RecipeIngredient } from '../domain/types';
import { formatQuantity, scaleQuantity } from './scaling';

/**
 * Ajusta cantidades explícitas ligadas a ingredientes, incluidas las partes
 * utilizadas en distintas elaboraciones. Respeta el modo de escalado culinario.
 * No toca tiempos, temperaturas, tamaños de corte ni cifras que no estén ligadas a un ingrediente.
 */
export function scaleStepInstruction(recipe: Recipe, instruction: string, servings: number): string {
  if (!instruction || servings === recipe.baseServings || !Number.isFinite(servings) || servings <= 0 || !Number.isFinite(recipe.baseServings) || recipe.baseServings <= 0) return instruction;
  // Resolve all replacements against the original text. Otherwise an amount
  // already scaled for one ingredient can match the next ingredient's base.
  const replacements = new Map<number, { end: number; value: string; score: number }>();
  const addReplacement = (start: number, end: number, value: string, score: number) => {
    const previous = replacements.get(start);
    if (!previous || score < previous.score) replacements.set(start, { end, value, score });
  };

  for (const ingredient of recipe.ingredients) {
    const base = ingredient.quantity;
    const scaled = scaleQuantity(ingredient, recipe.baseServings, servings);
    if (!Number.isFinite(base) || !Number.isFinite(scaled) || scaled === base) continue;

    const basePattern = numberPattern(base);
    const unitPattern = unitRegex(ingredient.unit);
    const ingredientPattern = escapeRegExp(ingredient.name);

    if (unitPattern) {
      const allocations = allocatedParts(recipe, instruction, ingredient, scaled);
      for (const match of ingredientAmounts(instruction, ingredient)) {
        const quantity = allocations.get(match.start) ?? scaleQuantity({ ...ingredient, quantity: match.amount }, recipe.baseServings, servings);
        addReplacement(match.start, match.end, `${formatQuantity(quantity)} ${match.unit}`, match.score);
      }
    }

    if (isCountUnit(ingredient.unit)) {
      const re = new RegExp(`(^|[^\\d.,])(${basePattern})\\s+(?:uds?\\.?|unidades?\\s+de\\s+)?(${ingredientPattern})(?![\\p{L}\\d])`, 'giu');
      for (const match of instruction.matchAll(re)) {
        addReplacement(match.index! + match[1].length, match.index! + match[0].length, `${formatQuantity(scaled)} ${match[3]}`, 0);
      }
    }
  }

  let result = instruction;
  let nextStart = instruction.length;
  for (const [start, replacement] of [...replacements].sort((a, b) => b[0] - a[0])) {
    if (replacement.end > nextStart) continue;
    result = result.slice(0, start) + replacement.value + result.slice(replacement.end);
    nextStart = start;
  }
  return result;
}

type IngredientAmount = { start: number; end: number; amount: number; unit: string; score: number };

function ingredientAmounts(instruction: string, ingredient: RecipeIngredient): IngredientAmount[] {
  const unitPattern = unitRegex(ingredient.unit);
  if (!unitPattern) return [];
  const re = new RegExp(`(^|[^\\d.,])(\\d+(?:[.,]\\d+)?)\\s*(${unitPattern})(?![\\p{L}\\d])`, 'giu');
  const amounts: IngredientAmount[] = [];
  for (const match of instruction.matchAll(re)) {
    const amount = Number(match[2].replace(',', '.'));
    if (amount <= 0 || amount > ingredient.quantity) continue;
    const start = match.index! + match[1].length;
    const end = match.index! + match[0].length;
    const score = ingredientDistance(ingredient.name, instruction, start, end);
    if (score !== undefined) amounts.push({ start, end, amount, unit: match[3], score });
  }
  return amounts;
}

/** If the explicitly used parts exhaust one ingredient, apportion its rounded
 * total once. Independently rounding 33 + 33 + 34 g to half servings would
 * otherwise produce 17 + 17 + 17 = 51 g when the ingredient list says 50 g. */
function allocatedParts(recipe: Recipe, instruction: string, ingredient: RecipeIngredient, scaled: number): Map<number, number> {
  const instructions = recipe.steps?.length ? recipe.steps.map(step => step.instruction) : [instruction];
  const instructionIndex = instructions.indexOf(instruction);
  const result = new Map<number, number>();
  if (instructionIndex < 0 || instructions.lastIndexOf(instruction) !== instructionIndex) return result;
  const parts = instructions.flatMap((text, index) => ingredientAmounts(text, ingredient)
    .filter(part => !recipe.ingredients.some(other => other !== ingredient && ingredientAmounts(text, other).some(candidate => candidate.start === part.start && candidate.score <= part.score)))
    .map(part => ({ ...part, instructionIndex: index })));
  if (parts.length < 2 || Math.abs(parts.reduce((sum, part) => sum + part.amount, 0) - ingredient.quantity) > 0.00001) return result;
  const quantum = ingredient.scalingMode === 'discrete' ? 1 : scaled >= 100 ? 5 : scaled >= 10 ? 1 : scaled >= 1 ? 0.5 : 0.1;
  const units = Math.round(scaled / quantum);
  const shares = parts.map((part, index) => {
    const exact = part.amount / ingredient.quantity * units;
    return { index, units: Math.floor(exact), fraction: exact - Math.floor(exact) };
  });
  const remainder = units - shares.reduce((sum, share) => sum + share.units, 0);
  [...shares].sort((a, b) => b.fraction - a.fraction || a.index - b.index).slice(0, remainder).forEach(share => { share.units++; });
  shares.forEach(share => {
    const part = parts[share.index];
    if (part.instructionIndex === instructionIndex) result.set(part.start, Math.round(share.units * quantum * 10) / 10);
  });
  return result;
}

function numberPattern(value: number): string {
  const raw = String(value);
  if (!raw.includes('.')) return escapeRegExp(raw);
  const [integer, decimals] = raw.split('.');
  return `${escapeRegExp(integer)}[.,]${escapeRegExp(decimals)}`;
}

function unitRegex(unit: string): string | undefined {
  switch (normalize(unit)) {
    case 'g': return 'g|gr\\.?|gramos?';
    case 'kg': return 'kg|kilos?|kilogramos?';
    case 'ml': return 'ml|mililitros?';
    case 'cl': return 'cl|centilitros?';
    case 'l': return 'l|litros?';
    case 'ud':
    case 'uds':
    case 'u':
    case 'unidad':
    case 'unidades': return 'uds?\\.?|u\\.?|unidades?';
    default: return undefined;
  }
}

function isCountUnit(unit: string): boolean {
  return ['ud','uds','u','unidad','unidades'].includes(normalize(unit));
}

function ingredientDistance(name: string, instruction: string, start: number, end: number): number | undefined {
  // Do not bind an amount to a different ingredient after the next amount or
  // sentence. Within this span the closest ingredient name wins.
  const after = normalize(instruction.slice(end, end + 120).split(/[.;!?]|\d+(?:[.,]\d+)?/)[0]);
  const before = normalize(instruction.slice(Math.max(0, start - 90), start).split(/[.;!?]|\d+(?:[.,]\d+)?/).pop() ?? '');
  const normalizedName = normalize(name);
  const qualifiers = /^(?:deshuesad[oa]s?|rallad[oa]s?|picad[oa]s?|fresc[oa]s?|cocid[oa]s?|limpi[oa]s?|enter[oa]s?|pequen[oa]s?|grandes?|fin[oa]s?|suaves?|templad[oa]s?|friad[oa]s?|virgen|extra)$/;
  const terms = [normalizedName, ...normalizedName.split(/\s+/).filter(token => token.length >= 3 && !qualifiers.test(token))];
  let nearestAfter: number | undefined;
  let nearestBefore: number | undefined;
  for (const term of terms) {
    const re = new RegExp(`(^|[^\\p{L}\\d])(${escapeRegExp(term)})(?=$|[^\\p{L}\\d])`, 'gu');
    for (const match of after.matchAll(re)) {
      const distance = match.index! + match[1].length;
      nearestAfter = nearestAfter === undefined ? distance : Math.min(nearestAfter, distance);
    }
    for (const match of before.matchAll(re)) {
      const distance = before.length - match.index! - match[0].length;
      nearestBefore = nearestBefore === undefined ? distance : Math.min(nearestBefore, distance);
    }
  }
  return nearestAfter ?? (nearestBefore === undefined ? undefined : 1000 + nearestBefore);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalize(value: string): string {
  return value.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}
