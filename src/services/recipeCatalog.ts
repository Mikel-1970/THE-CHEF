import {withCatalogNutritionStatus} from '../data/catalogNutrition';
import {canonicalCuisine} from '../utils/cuisineFilter';
import {loadRecipeMetadata,normalizeRecipeMetadata,replaceRecipeMetadata} from './recipeMetadata';
import {cleanRecipeAdvice} from '../utils/recipeAdvice';
import {chefLibrary} from '../data/library';
import { mockRecipes } from '../data/mockRecipes';
import { applyHauteRecipeEditorial } from '../data/hauteRecipeEditorial';
import type { Difficulty, MealType, Recipe, RecipeIngredient, RecipeSource, RecipeStep } from '../domain/types';
import { validRecipes } from './recipeValidator';
import type { UserCatalogState } from './userStateSync';

const STORAGE_KEY = 'the-chef:external-recipes:v1';
const LIBRARY_RECIPES_KEY = 'the-chef:library-recipe-snapshots:v1';
const SESSION_RECIPE_KEY = 'the-chef:active-recipe:v1';
const CUSTOM_DISH_TYPES_KEY = 'chef:custom-dish-types:v1';
const RECIPE_TYPE_OVERRIDES_KEY = 'chef:recipe-type-overrides:v1';
const REPLACEMENT_BACKUP_KEY = 'chef:import-replacement-backups:v1';
const localSource: RecipeSource = {
  kind: 'local',
  label: 'Catálogo El Chef'
};

const localRecipes = validRecipes([...chefLibrary,...mockRecipes].map(applyHauteRecipeEditorial).map(withCatalogNutritionStatus)).map(recipe => ({
  ...recipe,
  source: recipe.source ?? localSource
}));

let registeredSharedRecipes: Recipe[] = [];

export function setRegisteredSharedRecipes(recipes: Recipe[]): void {
  registeredSharedRecipes = validRecipes(recipes);
}

export function isRegisteredSharedRecipe(id:string):boolean { return registeredSharedRecipes.some(recipe=>recipe.id===id); }

export function getAllRecipes(): Recipe[] {
  const merged = new Map<string, Recipe>();
  localRecipes.forEach(recipe => merged.set(recipe.id, recipe));
  registeredSharedRecipes.forEach(recipe => { if (!merged.has(recipe.id)) merged.set(recipe.id, recipe); });
  try{const backups=JSON.parse(localStorage.getItem(REPLACEMENT_BACKUP_KEY)||'{}');for(const value of Object.values(backups)){const recipe=normalizeStoredRecipe(value);if(recipe&&!merged.has(recipe.id))merged.set(recipe.id,recipe);}}catch{/* backups are never overwritten by a failed read */}
  loadExternalRecipes().forEach(recipe => merged.set(recipe.id, recipe));
  loadLibraryRecipes().forEach(recipe => merged.set(recipe.id, recipe));
  const purged=new Set(loadPurgedRecipeIds());
  const metadata=loadRecipeMetadata();
  return [...merged.values()].filter(r=>!purged.has(r.id)).map(r=>{
    const recipe={...r,...metadata[r.id]};
    return cleanRecipeAdvice({...recipe,cuisine:canonicalCuisine(recipe.cuisine)??recipe.cuisine});
  });
}

export function loadPurgedRecipeIds():string[]{
 try{const ids=JSON.parse(localStorage.getItem('chef:purged-recipes:v1')||'[]');return Array.isArray(ids)?ids.filter((id):id is string=>typeof id==='string'):[];}catch{return [];}
}

export function loadRemovedLibraryRecipeIds(): string[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const value: unknown = JSON.parse(localStorage.getItem('chef:removed-library-recipes:v1') ?? '[]');
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

/** Preserve a verified, account-scoped copy before any bounded catalog write. */
export function backupRecipeBeforeReplacement(previousId:string):void{
 const previous=getRecipeById(previousId);
 if(!previous)throw Error('No se ha podido recuperar la anterior. No se sustituye.');
 let backups:Record<string,Recipe>;
 try{backups=JSON.parse(localStorage.getItem(REPLACEMENT_BACKUP_KEY)||'{}');if(!backups||Array.isArray(backups)||typeof backups!=='object')throw Error();}catch{throw Error('La copia de recuperación necesita revisión. No se sustituye la receta.');}
 if(!backups[previousId])backups[previousId]=previous;
 const serialized=JSON.stringify(backups);localStorage.setItem(REPLACEMENT_BACKUP_KEY,serialized);
 if(localStorage.getItem(REPLACEMENT_BACKUP_KEY)!==serialized)throw Error('No se ha podido conservar la anterior. No se sustituye.');
}

/** Reversible removal: keep the original recipe record and photo caches intact. */
export function retireReplacedRecipe(previousId:string,replacementId:string):void{
 const replacement=getAllRecipes().find(recipe=>recipe.id===replacementId);
 if(!replacement||previousId===replacementId)throw Error('La receta nueva no está guardada. Se conserva la anterior.');
 const backups=JSON.parse(localStorage.getItem(REPLACEMENT_BACKUP_KEY)||'{}');if(!backups[previousId])throw Error('No hay copia de la anterior. Se conservan ambas recetas.');
 const next=[...new Set([...loadRemovedLibraryRecipeIds(),previousId])];
 localStorage.setItem('chef:removed-library-recipes:v1',JSON.stringify(next));
 if(!loadRemovedLibraryRecipeIds().includes(previousId))throw Error('No se ha podido retirar la anterior. Se conservan ambas recetas.');
 notifyUserDataChanged();
}

// Shared source for Mis recetas and the daily proposals. The broader catalog also
// contains development recipes and transient search results that are not saved.
export function getMyRecipes(savedRecipeIds: string[], favoriteRecipeIds: string[], removedIds = loadRemovedLibraryRecipeIds()): Recipe[] {
  const included = new Set([...chefLibrary.map(recipe => recipe.id), ...registeredSharedRecipes.map(recipe => recipe.id), ...savedRecipeIds, ...favoriteRecipeIds]);
  const removed = new Set(removedIds);
  return getAllRecipes().filter(recipe => included.has(recipe.id) && !removed.has(recipe.id));
}

export function getRecipeById(id?: string): Recipe | undefined {
  if (!id || loadPurgedRecipeIds().includes(id)) return undefined;
  return getAllRecipes().find(recipe => recipe.id === id) ?? getActiveRecipe(id);
}

export function rememberActiveRecipe(recipe: Recipe): void {
  const normalized = normalizeStoredRecipe(recipe);
  if (!normalized || typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.setItem(SESSION_RECIPE_KEY, JSON.stringify(normalized));
  } catch {
    // El modo cocina seguirá intentando resolver la receta desde el catálogo persistente.
  }
}

export function rememberLibraryRecipe(recipe: Recipe): void {
  if(chefLibrary.some(item=>item.id===recipe.id)||registeredSharedRecipes.some(item=>item.id===recipe.id))return;
  const normalized = normalizeStoredRecipe(recipe);
  if (!normalized || !validRecipes([normalized], { ingredientUsage: 'warning' }).length || typeof localStorage === 'undefined') return;

  const current = loadLibraryRecipes();
  const merged = new Map<string, Recipe>();
  merged.set(normalized.id, normalized);
  current.forEach(item => {
    if (!merged.has(item.id)) merged.set(item.id, item);
  });

  try {
    localStorage.setItem(LIBRARY_RECIPES_KEY, JSON.stringify([...merged.values()]));
    notifyUserDataChanged();
  } catch {
    // Esta copia es de recuperación; no debe bloquear el uso normal de la receta.
  }
}

/** Keep existing records byte-for-byte as data, including legacy fields. */
export function storeImportedRecipeBatch(recipes: Recipe[], commit: (snapshots: Recipe[]) => void): void {
  const previous = localStorage.getItem(LIBRARY_RECIPES_KEY);
  const stored: unknown = JSON.parse(previous ?? '[]');
  if (!Array.isArray(stored)) throw Error('La biblioteca local necesita revisión antes de importar.');
  const occupied = new Set([...getAllRecipes().map(recipe => recipe.id), ...loadPurgedRecipeIds()]);
  for (const recipe of recipes) {
    if (occupied.has(recipe.id) || !validRecipes([recipe]).length || !normalizeStoredRecipe(recipe)) throw Error('El lote contiene una ficha que ya existe o que no se puede guardar.');
    occupied.add(recipe.id);
  }
  localStorage.setItem(LIBRARY_RECIPES_KEY, JSON.stringify([...recipes, ...stored]));
  try {
    commit(loadLibraryRecipes());
  } catch (error) {
    if (previous === null) localStorage.removeItem(LIBRARY_RECIPES_KEY);
    else localStorage.setItem(LIBRARY_RECIPES_KEY, previous);
    throw error;
  }
}

export function getActiveRecipe(id?: string): Recipe | undefined {
  if (!id || typeof sessionStorage === 'undefined' || loadPurgedRecipeIds().includes(id)) return undefined;
  try {
    const raw = sessionStorage.getItem(SESSION_RECIPE_KEY);
    if (!raw) return undefined;
    const normalized = normalizeStoredRecipe(JSON.parse(raw));
    return normalized?.id === id && normalized.steps.length > 0 ? normalized : undefined;
  } catch {
    return undefined;
  }
}

export function registerExternalRecipes(recipes: Recipe[]): Recipe[] {
  const normalized = validRecipes(Array.isArray(recipes) ? recipes : [])
    .map(recipe => normalizeStoredRecipe(recipe))
    .filter((recipe): recipe is Recipe => Boolean(recipe));

  const accepted = validRecipes(normalized)
    .filter(recipe => recipe.source?.kind === 'web' || recipe.source?.kind === 'ai')
    .map(recipe => ({
      ...recipe,
      source: normalizeExternalSource(recipe.source)
    }));

  if (!accepted.length || typeof localStorage === 'undefined') return accepted;

  const current = loadExternalRecipes();
  const merged = new Map<string, Recipe>();
  accepted.forEach(recipe => merged.set(recipe.id, recipe));
  current.forEach(recipe => {
    if (!merged.has(recipe.id)) merged.set(recipe.id, recipe);
  });

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...merged.values()]));
    notifyUserDataChanged();
  } catch {
    // Si el almacenamiento está lleno o bloqueado, la sesión sigue funcionando con el catálogo local.
  }

  accepted.forEach(rememberLibraryRecipe);
  return accepted;
}

export function removeExternalRecipe(recipeId: string): boolean {
  if (typeof localStorage === 'undefined') return false;
  const current = loadExternalRecipes();
  const next = current.filter(recipe => recipe.id !== recipeId);
  if (next.length === current.length) return false;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    notifyUserDataChanged();
    const active = getActiveRecipe(recipeId);
    if (active && typeof sessionStorage !== 'undefined') sessionStorage.removeItem(SESSION_RECIPE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function externalRecipeCount(): number {
  return loadExternalRecipes().length;
}

function loadExternalRecipes(): Recipe[] {
  return loadStoredRecipeArray(STORAGE_KEY)
    .filter(recipe => recipe.source?.kind === 'web' || recipe.source?.kind === 'ai');
}

function loadLibraryRecipes(): Recipe[] {
  return loadStoredRecipeArray(LIBRARY_RECIPES_KEY);
}

export function loadUserCatalogState(): UserCatalogState {
  return {
    externalRecipes: loadExternalRecipes(),
    librarySnapshots: loadLibraryRecipes(),
    removedLibraryRecipeIds: loadRemovedLibraryRecipeIds(),
    purgedRecipeIds:loadPurgedRecipeIds(),
    customDishTypes: normalizeCustomDishTypes(readLocalValue(CUSTOM_DISH_TYPES_KEY)),
    recipeTypeOverrides: normalizeRecipeTypeOverrides(readLocalValue(RECIPE_TYPE_OVERRIDES_KEY)),
    recipeMetadataOverrides:loadRecipeMetadata(),
  };
}

export function replaceUserCatalogState(state?: Partial<UserCatalogState>): void {
  if (typeof localStorage === 'undefined') return;
  const external = Array.isArray(state?.externalRecipes) ? state.externalRecipes : [];
  const snapshots = Array.isArray(state?.librarySnapshots) ? state.librarySnapshots : [];
  const removed = Array.isArray(state?.removedLibraryRecipeIds) ? state.removedLibraryRecipeIds.filter((id): id is string => typeof id === 'string') : [];
  // Older cloud states have no category fields. Preserve the active account's
  // existing local choices until they can be included in its next cloud save.
  // Explicit empty values from a newer state still clear the corresponding field.
  const customTypes = normalizeCustomDishTypes(state?.customDishTypes === undefined ? readLocalValue(CUSTOM_DISH_TYPES_KEY) : state.customDishTypes);
  const overrides = normalizeRecipeTypeOverrides(state?.recipeTypeOverrides === undefined ? readLocalValue(RECIPE_TYPE_OVERRIDES_KEY) : state.recipeTypeOverrides);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(external));
    localStorage.setItem(LIBRARY_RECIPES_KEY, JSON.stringify(snapshots));
    localStorage.setItem('chef:removed-library-recipes:v1', JSON.stringify(removed));
    localStorage.setItem('chef:purged-recipes:v1',JSON.stringify(state?.purgedRecipeIds===undefined?loadPurgedRecipeIds():state.purgedRecipeIds.filter(id=>typeof id==='string')));
    localStorage.setItem(CUSTOM_DISH_TYPES_KEY, JSON.stringify(customTypes));
    localStorage.setItem(RECIPE_TYPE_OVERRIDES_KEY, JSON.stringify(overrides));
    replaceRecipeMetadata(state?.recipeMetadataOverrides===undefined?loadRecipeMetadata():normalizeRecipeMetadata(state.recipeMetadataOverrides));
  } catch {
    // El estado remoto sigue siendo la fuente de verdad; el almacenamiento local es una caché.
  }
}

function readLocalValue(key: string): unknown {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return undefined; }
}

function normalizeCustomDishTypes(value: unknown): Array<{name:string;recipeIds:string[]}> {
  if (!Array.isArray(value)) return [];
  return value.flatMap(item => {
    if (!isRecord(item) || !text(item.name) || !Array.isArray(item.recipeIds)) return [];
    return [{name:text(item.name)!,recipeIds:[...new Set(item.recipeIds.filter((id):id is string => typeof id === 'string' && Boolean(id.trim())))]}];
  });
}

function normalizeRecipeTypeOverrides(value: unknown): Record<string,string> {
  if (!isRecord(value)) return {};
  return Object.fromEntries(Object.entries(value).filter((entry):entry is [string,string] => Boolean(entry[0].trim()) && typeof entry[1] === 'string' && Boolean(entry[1].trim())));
}

function notifyUserDataChanged(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('chef:user-data-changed'));
}

function loadStoredRecipeArray(key: string): Recipe[] {
  if (typeof localStorage === 'undefined') return [];

  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const normalized = parsed
      .map(item => normalizeStoredRecipe(item))
      .filter((recipe): recipe is Recipe => Boolean(recipe));

    // Existing user records remain readable. New generation/import boundaries
    // enforce ingredient use before registration; legacy uncertainty is a warning.
    return validRecipes(normalized, { ingredientUsage: 'warning' });
  } catch {
    return [];
  }
}

function normalizeStoredRecipe(value: unknown): Recipe | undefined {
  if (!isRecord(value)) return undefined;
  const id = text(value.id);
  const title = text(value.title);
  if (!id || !title) return undefined;
  const builtin=chefLibrary.find(recipe=>recipe.id===id);
  if(builtin)return builtin;

  const ingredients = normalizeIngredients(value.ingredients);
  const steps = normalizeSteps(value.steps);
  if (!ingredients.length || !steps.length) return undefined;

  const nutrition = normalizeNutrition(value.nutritionPerServing);
  if (!nutrition && value.nutritionStatus !== 'unavailable') return undefined;

  const baseServings = positiveNumber(value.baseServings);
  const prepMinutes = nonNegativeNumber(value.prepMinutes);
  const cookMinutes = nonNegativeNumber(value.cookMinutes);
  const difficulty = asDifficulty(value.difficulty);
  if (baseServings === undefined || prepMinutes === undefined || cookMinutes === undefined || !difficulty) return undefined;

  return cleanRecipeAdvice({
    id,
    title,
    description: text(value.description) ?? '',
    emoji: text(value.emoji) ?? '🍽️',
    baseServings,
    prepMinutes,
    cookMinutes,
    elapsedMinutes: nonNegativeNumber(value.elapsedMinutes),
    elapsedMinutesMin: nonNegativeNumber(value.elapsedMinutesMin),
    timingIncomplete: value.timingIncomplete === true ? true : undefined,
    timingNotes: strings(value.timingNotes),
    difficulty,
    mealType: asMealType(value.mealType) ?? 'Comida',
    style: text(value.style) ?? 'Sin especificar',
    cuisine: canonicalCuisine(text(value.cuisine)??'') ?? text(value.cuisine) ?? 'Sin especificar',
    ingredients,
    miseEnPlace: strings(value.miseEnPlace),
    steps,
    criticalPoints: strings(value.criticalPoints),
    substitutions: strings(value.substitutions),
    storage: text(value.storage) ?? '',
    imageOrigin: value.imageOrigin === 'user-photo' ? 'user-photo' : undefined,
    nutritionPerServing: nutrition,
    nutritionStatus: value.nutritionStatus === 'unavailable' ? 'unavailable' : value.nutritionStatus === 'estimated' ? 'estimated' : undefined,
    nutritionNotes: strings(value.nutritionNotes),
    recipeKind: value.recipeKind==='dish'||value.recipeKind==='dessert'||value.recipeKind==='cocktail'?value.recipeKind:undefined,
    libraryCategory: text(value.libraryCategory),
    source: normalizeStoredSource(value.source), techniqueIds: strings(value.techniqueIds)
  });
}

function normalizeIngredients(value: unknown): RecipeIngredient[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap(item => {
    if (!isRecord(item)) return [];
    const name = text(item.name);
    const quantity = positiveNumber(item.quantity);
    const unit = text(item.unit);
    if (!name || quantity === undefined || !unit) return [];
    const scalingMode = item.scalingMode === 'discrete' || item.scalingMode === 'culinary' || item.scalingMode === 'fixed'
      ? item.scalingMode
      : 'linear';
    return [{
      name,
      quantity,
      unit,
      section: text(item.section),
      scalingMode,
      optional: typeof item.optional === 'boolean' ? item.optional : undefined
    }];
  });
}

function normalizeSteps(value: unknown): RecipeStep[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item, index) => {
    if (!isRecord(item)) return [];
    const instruction = text(item.instruction);
    if (!instruction) return [];
    const minutes = positiveNumber(item.minutes);
    const temperatureC = typeof item.temperatureC === 'number' && Number.isFinite(item.temperatureC) && item.temperatureC >= 0 && item.temperatureC <= 350
      ? item.temperatureC
      : undefined;
    return [{
      number: index + 1,
      instruction,
      minutes,
      temperatureC,
      cue: text(item.cue), techniqueIds: strings(item.techniqueIds), timerLabel: text(item.timerLabel), successSignals: strings(item.successSignals), criticalPoint: text(item.criticalPoint)
    }];
  });
}

function normalizeNutrition(value: unknown): Recipe['nutritionPerServing'] | undefined {
  if (!isRecord(value)) return undefined;
  const kcal = nonNegativeNumber(value.kcal);
  const proteinG = nonNegativeNumber(value.proteinG);
  const carbsG = nonNegativeNumber(value.carbsG);
  const fatG = nonNegativeNumber(value.fatG);
  if (kcal === undefined || proteinG === undefined || carbsG === undefined || fatG === undefined) return undefined;
  return { kcal, proteinG, carbsG, fatG };
}

function normalizeStoredSource(value: unknown): RecipeSource {
  if (!isRecord(value)) return { kind: 'ai', label: 'Receta recuperada de El Chef', adapted: true };
  const kind = value.kind === 'local' || value.kind === 'web' || value.kind === 'ai' || value.kind === 'user' ? value.kind : 'ai';
  return {
    kind,
    label: text(value.label) ?? (kind === 'local' ? 'Catálogo El Chef' : 'Receta recuperada de El Chef'),
    url: text(value.url),
    publisher: text(value.publisher),
    retrievedAt: text(value.retrievedAt),
    adapted: typeof value.adapted === 'boolean' ? value.adapted : undefined
  };
}

function normalizeExternalSource(source: RecipeSource | undefined): RecipeSource {
  if (!source || (source.kind !== 'web' && source.kind !== 'ai')) {
    return {
      kind: 'ai',
      label: 'Motor externo The Chef',
      retrievedAt: new Date().toISOString(),
      adapted: true
    };
  }

  return {
    ...source,
    label: source.label.trim() || (source.kind === 'web' ? 'Fuente web' : 'Motor externo The Chef'),
    retrievedAt: source.retrievedAt ?? new Date().toISOString()
  };
}

function asDifficulty(value: unknown): Difficulty | undefined {
  return value === 'Fácil' || value === 'Media' || value === 'Avanzada' ? value : undefined;
}

function asMealType(value: unknown): MealType | undefined {
  return value === 'Desayuno' || value === 'Brunch' || value === 'Comida' || value === 'Merienda' || value === 'Cena' ? value : undefined;
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.map(text).filter((item): item is string => Boolean(item)) : [];
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function positiveNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined;
}

function nonNegativeNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
