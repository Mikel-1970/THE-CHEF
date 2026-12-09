import {formatRecipeDuration} from '../utils/recipeTime';
import '../recipe-selection.css';
import {useState} from 'react';
import type {Recipe} from '../domain/types';
import type {ImportDuplicate} from '../utils/importDuplicates';
type Props={matches:ImportDuplicate[];onAdd:()=>void;onDiscard:()=>void;onReplace:(recipe:Recipe)=>void;onReplaceMany?:(recipes:Recipe[])=>void;busy?:boolean;incoming?:{title:string;text:string}};
export function ImportDuplicateReview({matches,onAdd,onDiscard,onReplace,onReplaceMany,busy=false,incoming}:Props){
 const [keepNew,setKeepNew]=useState(true);
 const [keepExisting,setKeepExisting]=useState(()=>matches.map(m=>m.recipe.id));
 const replaced=matches.filter(m=>!keepExisting.includes(m.recipe.id)).map(m=>m.recipe);
 const apply=()=>{if(!keepNew){onDiscard();return;}if(!replaced.length){onAdd();return;}if(replaced.length===1){onReplace(replaced[0]);return;}onReplaceMany?.(replaced);};
 const toggleNew=(checked:boolean)=>{setKeepNew(checked);if(!checked)setKeepExisting(matches.map(m=>m.recipe.id));};
 const canApply=keepNew||keepExisting.length>0;
 return <section className="editorial-card recipe-selection-panel" aria-label="Escoger recetas para conservar"><h2>Escoge las recetas que quieres conservar</h2><p>Marca la nueva, las guardadas o ambas. Las guardadas que desmarques se sustituirán solo después de guardar la nueva y respaldar las anteriores.</p>
 <fieldset disabled={busy} className="recipe-selection-list"><legend className="sr-only">Recetas para conservar</legend>
 <article className="recipe-selection-card"><label className="recipe-selection-label"><input type="checkbox" checked={keepNew} onChange={e=>toggleNew(e.target.checked)}/><span><strong>{incoming?.title||'Receta nueva'}</strong><small>Nueva importación</small></span></label>{incoming&&<details><summary>Consultar la receta nueva</summary><p style={{whiteSpace:'pre-wrap'}}>{incoming.text}</p></details>}</article>
 {matches.map(({recipe,reason})=><article className="recipe-selection-card" key={recipe.id}><label className="recipe-selection-label"><input type="checkbox" checked={keepExisting.includes(recipe.id)} disabled={!keepNew} onChange={e=>setKeepExisting(ids=>e.target.checked?[...ids,recipe.id]:ids.filter(id=>id!==recipe.id))}/><span><strong>{recipe.title}</strong><small>Ya guardada · {reason} · {recipe.baseServings} raciones · {formatRecipeDuration(recipe)}</small></span></label><details><summary>Consultar ingredientes y elaboración</summary><ul>{recipe.ingredients.map((i,n)=><li key={n}>{i.name}: {i.quantity} {i.unit}</li>)}</ul><ol>{recipe.steps.map(s=><li key={s.number}>{s.instruction}</li>)}</ol><p>{recipe.source?.url||recipe.source?.label}</p></details></article>)}
 </fieldset><p role="status">{!keepNew?'Se conserva tu biblioteca y se descarta la nueva.':replaced.length?`Se incorporará la nueva y se sustituirán ${replaced.length} receta(s) desmarcada(s).`:'Se conservarán la nueva y las ya guardadas.'}</p><button type="button" className="primary-button" disabled={busy||!canApply||(replaced.length>1&&!onReplaceMany)} onClick={apply}>Conservar selección</button></section>;
}
