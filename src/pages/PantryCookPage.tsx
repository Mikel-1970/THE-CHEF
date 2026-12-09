import { CATALOG_EMPTY } from '../services/hybridRecommendationEngine';
import { Check, ImagePlus, Mic, MicOff, X } from 'lucide-react';
import { AlmIcon } from '../components/AlmIcon';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../AppContext';
import { AppShell } from '../components/AppShell';
import { ChefLoadingOverlay } from '../components/ChefLoadingOverlay';
import { CookingOptions, cookingRequestOptions, useCookingOptions } from '../components/CookingOptions';
import { PrimaryButton } from '../components/PrimaryButton';
import { AlmPageHeader } from '../components/AlmPageHeader';
import type { CookingRequest, IngredientInput } from '../domain/types';
import { useAiDictation } from '../hooks/useAiDictation';
import { generateDirectRecipe } from '../services/directRecipeGateway';
import { identifyPantryPhoto } from '../services/pantryPhotoGateway';
import { parseIngredientInput } from '../utils/ingredientInput';
import '../voice-input.css';
import '../pantry-cook.css';
const normalize=(s:string)=>s.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();

export function PantryCookPage() {
 const navigate=useNavigate();const {settings,currentRequest,setSearch}=useApp();
 const previous=currentRequest?.mode==='pantry'?currentRequest:undefined;
 const options=useCookingOptions(settings,previous);
 const [items,setItems]=useState<IngredientInput[]>(()=>previous?.pantryIngredients??[]);
 const [draft,setDraft]=useState('');const [photo,setPhoto]=useState<string>();
 const [candidates,setCandidates]=useState<{name:string;checked:boolean}[]>([]);
 const [analysing,setAnalysing]=useState(false),[searching,setSearching]=useState(false),[error,setError]=useState('');
 const photoRun=useRef(0),ignoreVoice=useRef(false);
 useEffect(()=>()=>{photoRun.current++},[]);
 const voice=useAiDictation(t=>{if(ignoreVoice.current){ignoreVoice.current=false;return}setDraft(c=>c.trim()?`${c}, ${t}`:t)});
 const addItems=(nextItems:IngredientInput[])=>{
  setItems(current=>{const merged=[...current];for(const item of nextItems){if(!item.name.trim())continue;const index=merged.findIndex(i=>normalize(i.name)===normalize(item.name));if(index<0)merged.push({...item,priority:true});else merged[index]={...merged[index],...item,priority:true};}return merged});
 };
 const addManual=(e:FormEvent)=>{e.preventDefault();if(voice.isListening||voice.isTranscribing)return;const parsed=draft.split(/[,;\n]+|\s+y\s+/i).map(s=>parseIngredientInput(s.trim())).filter(i=>i.name);addItems(parsed);setDraft('')};
 const removeItem=(name:string)=>setItems(current=>current.filter(item=>normalize(item.name)!==normalize(name)));
 const analyse=async(file?:File)=>{
  if(!file||analysing)return;const run=++photoRun.current;setAnalysing(true);setError('');setCandidates([]);setPhoto(undefined);
  try{const result=await identifyPantryPhoto(file);if(run!==photoRun.current)return;setPhoto(result.previewUrl);setCandidates(result.ingredients.map(name=>({name,checked:true})));if(!result.ingredients.length)setError('No veo alimentos con suficiente claridad. Prueba otra foto o añádelos a mano.')}
  catch(e){if(run===photoRun.current)setError(e instanceof Error?e.message:'No se ha podido analizar la foto.')}
  finally{if(run===photoRun.current)setAnalysing(false)}
 };
 const confirmPhoto=()=>{
  const confirmed=candidates.filter(i=>i.checked&&i.name.trim()).map(i=>({name:i.name.trim(),priority:true}));
  if(!confirmed.length)return;
  addItems(confirmed);setCandidates([]);setPhoto(undefined);
 };
 const search=async(forceAi=false)=>{
  if(!items.length||searching||analysing)return;setSearching(true);setError('');
  const request:CookingRequest={mode:'pantry',generationMode:forceAi?'ai':'catalog',...cookingRequestOptions(options.value),pantryIngredients:items.map(i=>({...i,priority:true})),pantryBasics:settings.pantryBasics,pantryPolicy:'prioritize',aiPreference:settings.aiPreference};
  try{if(forceAi){navigate('/propuestas',{state:{request}});return;}let result;try{result=await generateDirectRecipe(request)}catch(e){if(settings.autoAiFallback!==false&&e instanceof Error&&e.message===CATALOG_EMPTY){navigate('/propuestas',{state:{request:{...request,generationMode:'ai'}}});return;}else throw e;}setSearch(request,[result.proposal]);navigate(`/receta/${result.recipe.id}?servings=${request.servings}`)}
  catch(e){setError(e instanceof Error?e.message:'No se ha podido preparar la receta.')}
  finally{setSearching(false)}
 };
 return <AppShell><ChefLoadingOverlay active={searching} title="Preparando tu receta" messages={['Buscando en Mis recetas…','Preparando la receta completa…','Revisando cantidades y elaboración…','Preparando la imagen…']}/><AlmPageHeader eyebrow="COCINA CON LO QUE TIENES" title="Abre la despensa" subtitle="Escribe los ingredientes que tienes o haz una foto. Primero buscaremos en Mis recetas y, si no hay encaje, crearemos una nueva con IA." accent="Lo bueno también se cocina con lo que tienes"/>
  <div className="page-content pantry-cook-visual">
   <p className="visual-hint">Añade los ingredientes con los que quieres cocinar.</p>
   <div className="pantry-photo-actions">
    <label><AlmIcon name="camera" size={22}/><strong>Hacer foto</strong><input aria-label="Fotografiar ingredientes" type="file" accept="image/*" capture="environment" disabled={analysing} onChange={e=>{void analyse(e.target.files?.[0]);e.target.value=''}}/></label>
    <label><ImagePlus/><strong>Subir foto</strong><input aria-label="Subir foto de ingredientes" type="file" accept="image/*" disabled={analysing} onChange={e=>{void analyse(e.target.files?.[0]);e.target.value=''}}/></label>
   </div>
   {analysing&&<p role="status">Identificando ingredientes…</p>}
   {photo&&candidates.length>0&&<section className="pantry-photo-review" aria-label="Revisar ingredientes de la foto"><img src={photo} alt="Ingredientes fotografiados"/><h2>Confirma lo que ves</h2>{candidates.map((item,index)=><div className="pantry-review-row" key={index}><input type="checkbox" aria-label={`Usar ingrediente ${index+1}`} checked={item.checked} onChange={e=>setCandidates(v=>v.map((x,i)=>i===index?{...x,checked:e.target.checked}:x))}/><input aria-label={`Ingrediente detectado ${index+1}`} value={item.name} onChange={e=>setCandidates(v=>v.map((x,i)=>i===index?{...x,name:e.target.value}:x))}/></div>)}<div className="pantry-review-actions"><button className="secondary-button" onClick={()=>{setCandidates([]);setPhoto(undefined)}}>Descartar</button><button className="secondary-button" disabled={!candidates.some(i=>i.checked&&i.name.trim())} onClick={confirmPhoto}><Check size={18}/>Usar ingredientes</button></div></section>}
   <form className="ingredient-input pantry-add-input" onSubmit={addManual}><input aria-label="Añadir ingredientes" placeholder="Ej. arroz, pollo, calabacín…" value={draft} onChange={e=>setDraft(e.target.value)}/><button type="button" aria-label="Borrar ingredientes" className="clear-input-button" onClick={()=>{if(voice.isListening){ignoreVoice.current=true;voice.stop()}setDraft('')}} disabled={voice.isTranscribing}><X size={18}/></button><button type="button" className={`voice-button ${voice.isListening?'listening':''}`} aria-label={voice.isListening?'Parar micrófono':'Iniciar micrófono'} disabled={!voice.isSupported||voice.isTranscribing} onClick={()=>{ignoreVoice.current=false;voice.toggle()}}>{voice.isListening?<MicOff size={19}/>:<Mic size={19}/>}</button><button type="submit" className="voice-confirm-button" aria-label="Confirmar ingredientes" disabled={!draft.trim()||voice.isListening||voice.isTranscribing}><Check size={19}/></button></form>
   {(voice.isListening||voice.isTranscribing)&&<p role="status">{voice.isListening?'Escuchando… pulsa el micrófono para parar.':'Transcribiendo…'}</p>}
   <div className="pantry-selection-summary" role="status"><strong>{items.length} ingredientes</strong><span>{items.length?items.map(i=>i.name).join(' · '):'Añade ingredientes por texto, voz o foto.'}</span></div>
   {items.length>0&&<div className="chip-row compact">{items.map(item=><button type="button" className="chip selected" key={normalize(item.name)} onClick={()=>removeItem(item.name)}>{item.name} <X size={13}/></button>)}</div>}
   <CookingOptions value={options.value} onChange={options.change}/>

   {error===CATALOG_EMPTY&&<button className="secondary-button" disabled={searching} onClick={()=>void search(true)}>Crear receta con IA</button>}{(error||voice.error)&&<p className="voice-status error" role="alert">{error||voice.error}</p>}
   <div className="visual-generate"><PrimaryButton onClick={()=>void search()} disabled={!items.length||searching||analysing||candidates.length>0}>{searching?'Preparando…':'Generar receta'}</PrimaryButton></div>
  </div>
 </AppShell>
}
