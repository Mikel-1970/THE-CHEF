export type RecipePhotoChoice='original'|'result';
const KEY='chef:recipe-photo-choice:v1';
function choices():Record<string,RecipePhotoChoice>{
 try{const data=JSON.parse(localStorage.getItem(KEY)||'{}');return data&&typeof data==='object'&&!Array.isArray(data)?data:{}}catch{return {}}
}
export function getRecipePhotoChoice(recipeId:string):RecipePhotoChoice{return choices()[recipeId]==='result'?'result':'original'}
/** Account storage moves chef:* keys with the active user's vault. */
export function saveRecipePhotoChoice(recipeId:string,choice:RecipePhotoChoice){
 const before=localStorage.getItem(KEY);
 const data=choices();data[recipeId]=choice;localStorage.setItem(KEY,JSON.stringify(data));
 try{const pending=JSON.parse(localStorage.getItem('chef:photo-pending-choices:v1')||'{}');pending[recipeId]=choice;localStorage.setItem('chef:photo-pending-choices:v1',JSON.stringify(pending));}
 catch(error){if(before===null)localStorage.removeItem(KEY);else localStorage.setItem(KEY,before);throw error;}
 window.dispatchEvent(new CustomEvent('chef:recipe-photo-changed',{detail:{recipeId}}));
 window.dispatchEvent(new Event('chef:user-data-changed'));
}
