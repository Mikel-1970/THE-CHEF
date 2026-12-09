import type {Recipe} from '../domain/types';
export type RecipeMetadata=Pick<Recipe,'title'|'description'|'cuisine'|'style'|'mealType'|'difficulty'>;
const KEY='chef:recipe-metadata-overrides:v1';
export function normalizeRecipeMetadata(value:unknown):Record<string,RecipeMetadata>{
 if(!value||typeof value!=='object'||Array.isArray(value))return {};
 const out:Record<string,RecipeMetadata>=Object.create(null);
 for(const [id,item]of Object.entries(value as Record<string,unknown>)){
  if(!item||typeof item!=='object')continue;const r=item as RecipeMetadata;
  if(!['title','description','cuisine','style'].every(k=>typeof r[k as keyof RecipeMetadata]==='string'))continue;
  if(!r.title.trim()||r.title.length>250||r.description.length>3000||r.cuisine.length>100||r.style.length>100)continue;
  if(!['Fácil','Media','Avanzada'].includes(r.difficulty)||!['Desayuno','Brunch','Comida','Merienda','Cena'].includes(r.mealType))continue;
  out[id]={title:r.title.trim(),description:r.description.trim(),cuisine:r.cuisine.trim(),style:r.style.trim(),mealType:r.mealType,difficulty:r.difficulty};
 }
 return out;
}
export function loadRecipeMetadata(){try{return normalizeRecipeMetadata(JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{return {}}}
export function replaceRecipeMetadata(value:unknown){localStorage.setItem(KEY,JSON.stringify(normalizeRecipeMetadata(value)));}
/** Changes only presentation metadata for the active account; never rewrite the shared catalog. */
export function saveRecipeMetadata(recipeId:string,metadata:RecipeMetadata){
 const next=normalizeRecipeMetadata({[recipeId]:metadata});if(!next[recipeId]||!next[recipeId].cuisine||!next[recipeId].style)throw Error('Comprueba el nombre, el tipo de cocina y el estilo.');
 const raw=localStorage.getItem(KEY);
 if(raw){try{const existing=JSON.parse(raw);if(!existing||typeof existing!=='object'||Array.isArray(existing))throw Error();}catch{throw Error('No se pueden leer las ediciones anteriores. Se conservan sin sustituirlas.');}}
 const all={...loadRecipeMetadata(),...next};
 try{const text=JSON.stringify(all);localStorage.setItem(KEY,text);if(localStorage.getItem(KEY)!==text)throw Error('No se ha podido verificar el guardado.');}
 catch(error){if(raw===null)localStorage.removeItem(KEY);else localStorage.setItem(KEY,raw);throw error;}
 window.dispatchEvent(new CustomEvent('chef:recipe-metadata-changed',{detail:{recipeId}}));window.dispatchEvent(new Event('chef:user-data-changed'));
 return next[recipeId];
}
