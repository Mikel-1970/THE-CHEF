import { isCountUnit } from './shoppingQuantity';

export function splitShoppingEntries(value: string): string[] {
  // A comma between digits is a decimal separator, not a new product.
  return value.replace(/(\d),(\d)/g, '$1.$2').replace(/\bademás\b/gi, ',')
    .split(/[,;\n]+|\s+(?:y|e)\s+/i)
    .map(item => item.replace(/^[.\-–—\s]+|[.\s]+$/g, '').trim()).filter(Boolean);
}

export function shoppingQuantityFromInput(value: string, unit?: string): number | undefined {
  if (!value.trim()) return undefined;
  const parsed = Number(value.replace(',', '.'));
  return Number.isFinite(parsed) ? Math.max(isCountUnit(unit) ? 1 : 0, parsed) : undefined;
}
