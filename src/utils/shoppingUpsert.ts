import type { ShoppingListItem } from '../domain/types';
import { normalizeShoppingItem } from './shoppingQuantity';

export function createManualShoppingId(): string {
  return `manual:${crypto.randomUUID()}`;
}

function normalize(value: string): string {
  return value.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

function comparableUnit(unit?: string): string | undefined {
  if (!unit?.trim()) return undefined;
  const value = normalize(unit).replace(/\.$/, '');
  const aliases: Record<string, string> = {
    gr: 'g', gramo: 'g', gramos: 'g', kilo: 'kg', kilos: 'kg', kilogramo: 'kg', kilogramos: 'kg',
    litro: 'l', litros: 'l', mililitro: 'ml', mililitros: 'ml', centilitro: 'cl', centilitros: 'cl',
    u: 'ud', uds: 'ud', unidad: 'ud', unidades: 'ud', paquetes: 'paquete', botes: 'bote', latas: 'lata', manojos: 'manojo'
  };
  return aliases[value] ?? value;
}

export function upsertShoppingListItem(current: ShoppingListItem[], incoming: ShoppingListItem): ShoppingListItem[] {
  const item = normalizeShoppingItem(incoming);
  const exactIndex = current.findIndex(entry => entry.id === item.id);
  // An existing ID means editing/replacing a row, never adding another amount.
  if (exactIndex >= 0) {
    const next = [...current];
    next[exactIndex] = { ...current[exactIndex], ...item };
    return next;
  }

  const unit = comparableUnit(item.unit);
  const sameNameIndex = current.findIndex(entry =>
    !entry.id.startsWith('meal-plan:') && normalize(entry.name) === normalize(item.name) &&
    unit !== undefined && comparableUnit(entry.unit) === unit &&
    Number.isFinite(entry.quantity) && Number.isFinite(item.quantity)
  );
  if (sameNameIndex < 0) return [item, ...current];

  const existing = current[sameNameIndex];
  const existingIsManual = !existing.recipeId || existing.id.startsWith('manual:');
  const nextItem: ShoppingListItem = {
    ...existing, ...item, id: existing.id,
    quantity: existing.quantity! + item.quantity!, unit: existing.unit,
    category: item.category ?? existing.category, checked: false,
    recipeId: existingIsManual ? undefined : item.recipeId,
    recipeTitle: existingIsManual ? undefined : item.recipeTitle
  };
  const next = [...current];
  next[sameNameIndex] = nextItem;
  return next;
}
