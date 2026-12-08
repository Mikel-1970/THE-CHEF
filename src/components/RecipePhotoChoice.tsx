import {useEffect,useState} from 'react';
import {getRecipeResultPhoto} from '../services/mediaGateway';
import {getRecipePhotoChoice,saveRecipePhotoChoice,type RecipePhotoChoice as Choice} from '../services/recipePhotoChoice';
import '../recipe-photo-choice.css';
export function RecipePhotoChoice({recipeId}:{recipeId:string}){
 const [available,setAvailable]=useState(false),[choice,setChoice]=useState<Choice>(()=>getRecipePhotoChoice(recipeId)),[error,setError]=useState('');
 useEffect(()=>{
  let disposed=false,version=0;
  const refresh=async()=>{const current=++version;setChoice(getRecipePhotoChoice(recipeId));try{const photo=await getRecipeResultPhoto(recipeId);if(!disposed&&current===version)setAvailable(Boolean(photo));if(photo?.startsWith('blob:'))URL.revokeObjectURL(photo);}catch{if(!disposed&&current===version)setAvailable(false);}};
  void refresh();window.addEventListener('chef:recipe-photo-changed',refresh);
  return()=>{disposed=true;window.removeEventListener('chef:recipe-photo-changed',refresh)};
 },[recipeId]);
 if(!available)return null;
 const select=(value:Choice)=>{try{saveRecipePhotoChoice(recipeId,value);setChoice(value);setError('')}catch{setError('No se ha podido guardar la elección. La foto anterior sigue seleccionada.')}};
 return <section className="editorial-card recipe-photo-choice" aria-label="Elegir imagen de la receta"><h2>Imagen de la receta</h2><p>Elige la foto para Mis recetas, la ficha y el PDF. La original se conserva.</p><div className="recipe-photo-choice-actions" role="group" aria-label="Foto principal"><button type="button" className="secondary-button" aria-pressed={choice==='original'} onClick={()=>select('original')}>Foto original</button><button type="button" className="secondary-button" aria-pressed={choice==='result'} onClick={()=>select('result')}>Mi foto</button></div>{error&&<p role="alert">{error}</p>}</section>;
}
