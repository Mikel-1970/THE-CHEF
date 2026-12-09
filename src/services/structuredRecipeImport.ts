import type {Difficulty, Recipe} from '../domain/types';
import {canonicalCuisine} from '../utils/cuisineFilter';
import {canonicalDishCategory, DISH_CATEGORIES, dishCategory} from '../utils/dishCategories';
import {findImportDuplicates} from '../utils/importDuplicates';
import {buildImportedRecipe, parseImportText} from './recipeImport';

const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const aliases: Record<string,string> = {
  pescados:'Pescados y mariscos', verduras:'Verduras y ensaladas', legumbres:'Guisos',
  'carnes y guisos':'Carnes', entrantes:'Tapas y huevos', 'sopas y cremas':'Sopas, cremas y salsas'
};
const difficultyByName: Record<string,Difficulty> = {facil:'Fácil',media:'Media',avanzada:'Avanzada'};

export function parseStructuredRecipe(text:string, id:string): Recipe {
  const draft=parseImportText(text);
  const header=text.split(/^Ingredientes\s*:?\s*$/im)[0];
  const field=(name:string)=>header.match(new RegExp('^'+name+':\\s*(.+)$','im'))?.[1]?.trim();
  const inline=(name:string)=>header.match(new RegExp('(?:^|[.\\s])'+name+':\\s*([^\\r\\n.]+)','im'))?.[1]?.trim();
  const cuisine=canonicalCuisine(inline('Cocina')??'');
  if(!cuisine)throw Error('Indica una cocina nacional reconocida.');
  const difficulty=difficultyByName[normalize(inline('Dificultad')??'')];
  if(!difficulty)throw Error('Indica una dificultad válida.');
  const minutes=(name:string)=>{
    const match=header.match(new RegExp(name+':\\s*(\\d+)(?:\\s*[–—-]\\s*(\\d+))?\\s*min','i'));
    return match?.[2]??match?.[1]??'';
  };
  const source=field('Fuente(?: de referencia)?');
  const sourceUrl=source?.match(/https?:\/\/[^\s]+/i)?.[0].replace(/[.,;]+$/,'')??'';
  if(!source||!sourceUrl)throw Error('Incluye el enlace original en la línea Fuente.');
  if(draft.ingredients.some(ingredient=>!ingredient.quantity))throw Error('Hay ingredientes sin cantidad o unidad reconocible.');
  const label=source.slice(0,source.indexOf(sourceUrl)).trim().replace(/[.,;]+$/,'');
  const core=buildImportedRecipe({...draft,prep:minutes('Preparación'),cook:minutes('Cocción'),sourceUrl,sourceLabel:label,description:field('Descripción')??draft.title});
  const requestedType=inline('Tipo(?: de plato)?')??'';
  const category=aliases[normalize(requestedType)]??DISH_CATEGORIES.find(value=>normalize(value)===normalize(requestedType));
  const batchRecipe: Recipe = {
    ...core,id,cuisine,difficulty,style:inline('Estilo')??'Tradicional',
    recipeKind:category==='Postres'?'dessert':'dish',
    mealType:category==='Postres'?'Merienda':'Comida',
    miseEnPlace:[field('Mise en place')].filter((value):value is string=>Boolean(value)),
    criticalPoints:[field('Puntos críticos'),field('Criterio'),field('Ajustes'),field('Seguridad del pescado crudo')].filter((value):value is string=>Boolean(value)),
    substitutions:[field('Sustituciones'),field('Emplatado')].filter((value):value is string=>Boolean(value)),
    source:{...core.source!,kind:'web',adapted:true}
  };
  batchRecipe.libraryCategory=canonicalDishCategory(category&&category!=='Todos'&&category!=='Cócteles'?category:dishCategory(batchRecipe));
  return batchRecipe;
}

function titleKeys(title:string) {
  return new Set([normalize(title),...title.split('·').map(normalize)].filter(key=>key.length>=5));
}

export function checkStructuredRecipeDuplicate(recipe:Recipe, existing:Recipe[]) {
  const keys=titleKeys(recipe.title);
  const exact=existing.find(item=>item.id===recipe.id||[...titleKeys(item.title)].some(key=>keys.has(key)));
  if(exact)return {exact,similar:undefined};
  const text=[recipe.title,...recipe.ingredients.map(item=>item.name),...recipe.steps.map(step=>step.instruction)].join('\n');
  return {exact:undefined,similar:findImportDuplicates({title:recipe.title,text},existing)[0]?.recipe};
}
