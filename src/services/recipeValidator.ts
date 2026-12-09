import type { Recipe } from '../domain/types';
import { getRecipeTotalMinutes } from '../utils/recipeTime';

export type RecipeValidation = {
  valid: boolean;
  errors: string[];
  warnings: string[];
};
export type RecipeValidationOptions = { ingredientUsage?: 'error' | 'warning' };

const backgroundIngredients = ['sal', 'pimienta', 'aceite', 'aceite de oliva', 'agua'];

export function validateRecipe(recipe: Recipe, options: RecipeValidationOptions = {}): RecipeValidation {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!isRecord(recipe)) return { valid: false, errors: ['La receta no tiene una estructura válida.'], warnings };
  if (typeof recipe.id !== 'string' || !recipe.id.trim()) errors.push('La receta no tiene identificador.');
  if (typeof recipe.title !== 'string' || !recipe.title.trim()) errors.push('La receta no tiene nombre.');
  if (!Number.isInteger(recipe.baseServings) || recipe.baseServings <= 0) errors.push('El número base de comensales no es válido.');
  if (!Number.isFinite(recipe.prepMinutes) || recipe.prepMinutes < 0) errors.push('El tiempo de preparación no es válido.');
  if (!Number.isFinite(recipe.cookMinutes) || recipe.cookMinutes < 0) errors.push('El tiempo de cocción no es válido.');
  if (recipe.elapsedMinutes !== undefined && (!Number.isFinite(recipe.elapsedMinutes) || recipe.elapsedMinutes < recipe.prepMinutes + recipe.cookMinutes)) errors.push('El tiempo total transcurrido no es válido.');
  if (recipe.elapsedMinutesMin !== undefined && (!Number.isFinite(recipe.elapsedMinutesMin) || recipe.elapsedMinutesMin < 0 || recipe.elapsedMinutes === undefined || recipe.elapsedMinutesMin > recipe.elapsedMinutes)) errors.push('El intervalo de tiempo transcurrido no es válido.');
  if (!Array.isArray(recipe.ingredients) || !recipe.ingredients.length) errors.push('La receta no tiene ingredientes.');
  if (!Array.isArray(recipe.steps) || !recipe.steps.length) errors.push('La receta no tiene elaboración.');
  for (const field of ['miseEnPlace', 'criticalPoints', 'substitutions'] as const) {
    const value = recipe[field];
    if (value !== undefined && (!Array.isArray(value) || value.some(item => typeof item !== 'string'))) errors.push(`El apartado ${field} no tiene una estructura válida.`);
  }

  const rawIngredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : [];
  rawIngredients.forEach((ingredient, index) => {
    if (!ingredient || typeof ingredient.name !== 'string' || !ingredient.name.trim()) errors.push(`El ingrediente ${index + 1} no tiene nombre.`);
    if (!Number.isFinite(ingredient?.quantity) || ingredient.quantity <= 0) errors.push(`La cantidad de ${ingredient?.name || `ingrediente ${index + 1}`} no es válida.`);
    if (!ingredient || typeof ingredient.unit !== 'string' || !ingredient.unit.trim()) errors.push(`${ingredient?.name || `Ingrediente ${index + 1}`} no tiene unidad.`);
  });
  const ingredients = rawIngredients.filter(isRecord);

  const rawSteps = Array.isArray(recipe.steps) ? recipe.steps : [];
  const stepNumbers = rawSteps.map(step => step?.number);
  const expectedNumbers = rawSteps.map((_, index) => index + 1);
  if (stepNumbers.some((number, index) => number !== expectedNumbers[index])) {
    errors.push('Los pasos de elaboración no están numerados de forma consecutiva.');
  }

  rawSteps.forEach(step => {
    if (!step || typeof step.instruction !== 'string' || !step.instruction.trim()) errors.push(`El paso ${step?.number ?? '?'} no contiene instrucciones.`);
    if (step?.minutes !== undefined && step.minutes !== null && (!Number.isFinite(step.minutes) || step.minutes <= 0)) {
      errors.push(`El tiempo del paso ${step.number} no es válido.`);
    }
    if (step?.temperatureC !== undefined && step.temperatureC !== null && (!Number.isFinite(step.temperatureC) || step.temperatureC < 0 || step.temperatureC > 350)) {
      errors.push(`La temperatura del paso ${step.number} está fuera de un rango culinario razonable.`);
    }
  });
  const steps = rawSteps.filter(isRecord);

  const totalDeclared = getRecipeTotalMinutes(recipe);
  const totalSteps = steps.reduce((sum, step) => sum + (Number.isFinite(step.minutes) ? step.minutes! : 0), 0);
  if (totalDeclared > 0 && totalSteps > totalDeclared * 1.75 + 10) {
    warnings.push('La suma de tiempos de los pasos es muy superior al tiempo total declarado.');
  }

  const duplicatedIngredients = findDuplicates(ingredients.map(ingredient => normalize(String(ingredient?.name ?? ''))).filter(Boolean));
  if (duplicatedIngredients.length) warnings.push(`Hay ingredientes repetidos: ${duplicatedIngredients.join(', ')}.`);

  // Preparar/pesar un ingrediente no demuestra que después se incorpore al plato.
  const instructions = normalize(steps.map(step => typeof step.instruction === 'string' ? step.instruction : '').join(' '));

  const unused = ingredients
    .filter(ingredient => !ingredient.optional)
    .filter(ingredient => !backgroundIngredients.some(name => new RegExp(`^${name}(?:$|\\s)`).test(normalize(String(ingredient.name ?? '')))))
    .filter(ingredient => !ingredientMentioned(String(ingredient.name ?? ''), instructions))
    .map(ingredient => ingredient.name);

  if (unused.length) (options.ingredientUsage === 'warning' ? warnings : errors).push(`No se identifica el uso en la elaboración de estos ingredientes: ${unused.join(', ')}. La mise en place no acredita su incorporación.`);
  if (!Array.isArray(recipe.criticalPoints) || !recipe.criticalPoints.length) warnings.push('La receta no incluye puntos críticos de ejecución.');
  if (typeof recipe.storage !== 'string' || !recipe.storage.trim()) warnings.push('La receta no incluye indicaciones de conservación.');

  const nutrition = recipe.nutritionPerServing;
  if (!isRecord(nutrition) && recipe.nutritionStatus !== 'unavailable') {
    errors.push('La receta no incluye información nutricional válida.');
  } else if (nutrition !== undefined && nutrition !== null) {
    const required = ['kcal', 'proteinG', 'carbsG', 'fatG'] as const;
    if (!isRecord(nutrition) || required.some(key => !Number.isFinite(nutrition[key]) || nutrition[key] < 0)
      || (nutrition.fiberG !== undefined && (!Number.isFinite(nutrition.fiberG) || nutrition.fiberG < 0))) {
      errors.push('Los valores nutricionales contienen datos no válidos.');
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function validRecipes(recipes: Recipe[], options: RecipeValidationOptions = {}): Recipe[] {
  if (!Array.isArray(recipes)) return [];
  return recipes.filter(recipe => {
    try {
      return validateRecipe(recipe, options).valid;
    } catch {
      return false;
    }
  });
}

function ingredientMentioned(name: string, instructions: string): boolean {
  const normalizedName = normalize(name);
  if (!normalizedName) return false;
  if (instructions.includes(normalizedName)) return true;
  const qualifiers = /^(?:para|con|sin|del|fresc[oa]s?|secos?|secas?|picad[oa]s?|limpi[oa]s?|rallad[oa]s?|pelad[oa]s?|escurrid[oa]s?|enter[oa]s?|cocid[oa]s?|molidos?|blanc[oa]s?|negros?|suaves?|fin[oa]s?|extra|virgen|unidades?)$/;
  const significantWords = normalizedName.split(/\W+/).filter(word => word.length >= 3 && !qualifiers.test(word));
  const words = new Set(instructions.split(/\W+/).map(singular));
  if (significantWords.some(word => words.has(singular(word)))) return true;
  // Bounded culinary aliases: an instruction can legitimately say "la pasta",
  // "las verduras" or "las especias" after naming their components in the list.
  const families: [RegExp, string[]][] = [
    [/\b(espagueti|tagliatelle|trofie|penne|macarron|fideo)/, ['pasta', 'fideo']],
    [/\b(ternera|cerdo|cordero|carne)/, ['carne', 'hamburguesa']],
    [/\b(tomate|cebolla|pimiento|col|champinon|coliflor|zanahoria|guisante|alcachofa)\b/, ['verdura', 'hortaliza']],
    [/\b(comino|curcuma|canela|pimenton|garam masala)\b/, ['especia']],
    [/\b(perejil|cilantro|hierbabuena|menta|cebollino)\b/, ['hierba']],
    [/\bhierbabuena\b/, ['menta']],
    [/\b(parmesano|pecorino|feta)\b/, ['queso']]
  ];
  return families.some(([pattern, aliases]) => pattern.test(normalizedName) && aliases.some(alias => words.has(alias)));
}

function singular(word: string): string {
  if (word.endsWith('ces') && word.length > 4) return `${word.slice(0, -3)}z`;
  if (/[lnrdj]es$/.test(word) && word.length > 4) return word.slice(0, -2);
  return word.endsWith('s') && word.length > 3 ? word.slice(0, -1) : word;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function findDuplicates(values: string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  values.forEach(value => {
    if (seen.has(value)) duplicates.add(value);
    seen.add(value);
  });
  return [...duplicates];
}

function normalize(value: string): string {
  return value.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}
