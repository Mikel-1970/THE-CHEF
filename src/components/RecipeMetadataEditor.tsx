import {CUISINES} from '../data/cookingOptions';
import {canonicalCuisine} from '../utils/cuisineFilter';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import type {Recipe} from '../domain/types';
import {saveRecipeMetadata,type RecipeMetadata} from '../services/recipeMetadata';
import './RecipeMetadataEditor.css';
export function RecipeMetadataEditor({recipe,onClose,onSaved}:{recipe:Recipe;onClose:()=>void;onSaved:()=>void}){
 const [value,setValue]=useState<RecipeMetadata>({title:recipe.title,description:recipe.description,cuisine:recipe.cuisine,style:recipe.style,mealType:recipe.mealType,difficulty:recipe.difficulty});
 const [error,setError]=useState('');const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const el=dialog.current;el?.showModal();return()=>el?.close()},[]);
 const set=(name:keyof RecipeMetadata,text:string)=>setValue(current=>({...current,[name]:text}));
 return createPortal(<dialog ref={dialog} className="recipe-metadata-editor" aria-labelledby="recipe-metadata-title" onCancel={onClose}><form onSubmit={e=>{e.preventDefault();try{saveRecipeMetadata(recipe.id,value);onSaved();onClose()}catch(err){setError(err instanceof Error?err.message:'No se han podido guardar los cambios.')}}}>
 <header><h2 id="recipe-metadata-title">Editar receta</h2><button type="button" aria-label="Cerrar editor" onClick={onClose}>×</button></header>
 <p>Cambia los datos de tu receta. No consume IA.</p>
 <label>Nombre<input autoFocus required maxLength={250} value={value.title} onChange={e=>set('title',e.target.value)}/></label>
 <label>Descripción<textarea rows={3} maxLength={3000} value={value.description} onChange={e=>set('description',e.target.value)}/></label>
 <div className="recipe-metadata-columns"><label>Tipo de cocina<select value={canonicalCuisine(value.cuisine)??''} onChange={e=>set('cuisine',e.target.value||'Sin especificar')}><option value="">Sin especificar</option>{CUISINES.map(cuisine=><option key={cuisine}>{cuisine}</option>)}</select></label><label>Estilo<input required maxLength={100} value={value.style} onChange={e=>set('style',e.target.value)}/></label></div>
 <div className="recipe-metadata-columns"><label>Tipo de comida<select value={value.mealType} onChange={e=>set('mealType',e.target.value)}>{['Desayuno','Brunch','Comida','Merienda','Cena'].map(x=><option key={x}>{x}</option>)}</select></label><label>Dificultad<select value={value.difficulty} onChange={e=>set('difficulty',e.target.value)}>{['Fácil','Media','Avanzada'].map(x=><option key={x}>{x}</option>)}</select></label></div>
 {error&&<p role="alert">{error}</p>}<footer><button type="button" className="secondary-button" onClick={onClose}>Cancelar</button><button type="submit" className="primary-button">Guardar cambios</button></footer>
 </form></dialog>,document.body);
}
