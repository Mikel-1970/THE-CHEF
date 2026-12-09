import type { Recipe } from '../domain/types';

// Match ingredient words, including their plurals, rather than substrings in
// recipe descriptions ("sin leche" is not evidence that a dish contains milk).
const GROUPS: Record<string, string[]> = {
  lacteos: ['leche', 'queso', 'mantequilla', 'nata', 'yogur', 'yogurt', 'lacteo', 'crema de leche', 'paneer', 'mascarpone', 'pecorino', 'gruyer', 'gruyere', 'mozzarella', 'parmesano', 'feta', 'cheddar', 'burrata', 'ricotta', 'requeson', 'gorgonzola', 'brie', 'camembert', 'ghee', 'caseina', 'caseinato', 'lactosuero'],
  gluten: ['trigo', 'cebada', 'centeno', 'espelta', 'avena', 'pan', 'pasta', 'cuscus', 'bulgur', 'seitan', 'harina', 'espagueti', 'tagliatelle', 'lasana', 'penne', 'trofie', 'macarron', 'fideo', 'noqui', 'hojaldre', 'masa filo', 'galleta', 'bizcocho', 'salsa de soja', 'oblea'],
  huevo: ['huevo', 'mayonesa', 'mahonesa', 'yema', 'clara', 'albumina'],
  frutossecos: ['almendra', 'nuez', 'avellana', 'pistacho', 'cacahuete', 'mani', 'anacardo', 'pinon', 'pecana', 'pacana', 'macadamia', 'castana de brasil'],
  cacahuete: ['cacahuete', 'mani'],
  marisco: ['gamba', 'langostino', 'camaron', 'centollo', 'cangrejo', 'mejillon', 'almeja', 'ostra', 'calamar', 'chipiron', 'sepia', 'pulpo', 'zamburina', 'vieira', 'berberecho', 'percebe', 'bogavante', 'langosta', 'cigala', 'navaja', 'buey de mar'],
  pescado: ['pescado', 'merluza', 'salmon', 'bacalao', 'atun', 'bonito', 'lubina', 'dorada', 'sardina', 'anchoa', 'boqueron', 'caballa', 'rape', 'trucha', 'rodaballo', 'lenguado', 'ventresca', 'surimi', 'dashi', 'fumet', 'worcestershire'],
  soja: ['soja', 'soya', 'tofu', 'tamari', 'miso', 'tempeh', 'edamame'],
  sesamo: ['sesamo', 'ajonjoli', 'tahini', 'tahin'],
  apio: ['apio'],
  mostaza: ['mostaza']
};

const GROUP_ALIASES: Record<string, string> = {
  lacteo: 'lacteos', leche: 'lacteos', lacteos: 'lacteos', derivadodelaleche: 'lacteos',
  huevo: 'huevo', frutosseco: 'frutossecos', frutoseco: 'frutossecos',
  frutodecascara: 'frutossecos', frutosdecascara: 'frutossecos',
  cacahuete: 'cacahuete', mani: 'cacahuete', marisco: 'marisco', pescado: 'pescado',
  soya: 'soja', ajonjoli: 'sesamo'
};
const ANIMAL = ['pollo', 'pavo', 'ternera', 'cerdo', 'cordero', 'conejo', 'pato', 'carne', 'jamon', 'beicon', 'bacon', 'chorizo', 'morcilla', 'guanciale', 'gelatina', ...GROUPS.pescado, ...GROUPS.marisco];

export function recipeViolatesRestrictions(recipe: Recipe, restrictions?: string[]): string | undefined {
  if (!restrictions?.length) return;
  const ingredients = Array.isArray(recipe?.ingredients)
    ? recipe.ingredients.map(ingredient => normalize(ingredient?.name ?? '')).filter(Boolean)
    : [];
  for (const raw of restrictions) {
    if (typeof raw !== 'string') continue;
    for (const restriction of restrictionParts(raw)) {
      const vegan = /\bvegan[oa]?s?\b/.test(restriction);
      const vegetarian = /\bvegetarian[oa]?s?\b/.test(restriction);
      if (vegan || vegetarian) {
        if (ingredients.some(name => matchesAny(name, ANIMAL))) return raw;
        if (vegan && ingredients.some(name => matchesGroup(name, 'lacteos') || matchesGroup(name, 'huevo') || containsTerm(name, 'miel'))) return raw;
        continue;
      }
      const compact = canonical(restriction).replace(/\s+/g, '');
      const group = GROUP_ALIASES[compact] ?? (GROUPS[compact] ? compact : undefined);
      if (group ? ingredients.some(name => matchesGroup(name, group)) : ingredients.some(name => containsTerm(name, restriction))) return raw;
    }
  }
  return;
}

export function assertRecipeRestrictions(recipe: Recipe, restrictions?: string[]): void {
  const violation = recipeViolatesRestrictions(recipe, restrictions);
  if (violation) throw new Error(`La receta generada entra en conflicto con la restricción “${violation}”. Pide otra propuesta.`);
}

function restrictionParts(raw: string): string[] {
  return normalize(raw)
    // Split before removing punctuation, otherwise "sin leche, huevo" becomes
    // the single, impossible-to-match ingredient "leche huevo".
    .split(/[,;\n]+|\s+y\s+|\s+o\s+/)
    .map(part => part.replace(/\b(?:sin|evitar|excluir|excluye|no quiero|no usar|alergia a|alergico a|alergica a|intolerancia a|intolerante a)\b/g, ' ').replace(/\b(?:los|las|el|la)\b/g, ' ').trim())
    .filter(part => part.length >= 2);
}

function matchesGroup(name: string, group: string): boolean {
  let ingredient = name;
  if (group === 'lacteos') {
    // Named plant alternatives retain their plant ingredient for other groups.
    // "Sin lactosa" is intentionally not an exemption from milk restriction.
    ingredient = ingredient
      .replace(/\b(leche|nata|crema|yogur|yogurt|mantequilla|queso)\s+de\s+(coco|almendras?|soja|soya|avena|arroz|anacardos?|cacahuetes?|mani)\b/g, '$2')
      .replace(/\b(leche|nata|crema|yogur|yogurt|mantequilla|queso)\s+(vegetal|vegano|vegana)\b/g, '$2');
  }
  if (group === 'gluten') {
    ingredient = ingredient
      .replace(/\b(?:pan|pasta|harina|fideo|galleta|bizcocho|salsa de soja|avena)\s+(?:certificad[oa]\s+)?sin gluten\b/g, '')
      .replace(/\bharina\s+de\s+(arroz|maiz|almendra|garbanzo|coco|yuca|tapioca|trigo sarraceno)\b/g, '$1')
      .replace(/\btrigo sarraceno\b/g, 'alforfon');
  }
  if (group === 'frutossecos') ingredient = ingredient.replace(/\bnue(?:z|ces)\s+(?:moscadas?|de coco)\b/g, '');
  if (group === 'huevo') ingredient = ingredient.replace(/\b(?:mayonesa|mahonesa)\s+(?:vegana|sin huevo)\b/g, '');
  return matchesAny(ingredient, GROUPS[group]);
}

function matchesAny(text: string, terms: string[]): boolean {
  return terms.some(term => containsTerm(text, term));
}

function containsTerm(text: string, term: string): boolean {
  const clean = canonical(term);
  if (clean.length < 2) return false;
  return (` ${canonical(text)} `).includes(` ${clean} `);
}

function canonical(value: string): string {
  return normalize(value).replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean).map(word => {
    if (word.endsWith('ces') && word.length > 4) return `${word.slice(0, -3)}z`; // nueces → nuez
    if (/[lnrdj]es$/.test(word) && word.length > 4) return word.slice(0, -2); // piñones → piñón
    if (word.endsWith('s') && word.length > 3) return word.slice(0, -1);
    return word;
  }).join(' ');
}

function normalize(value: string): string {
  return String(value).toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[ \t]+/g, ' ').trim();
}
