import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { CookingRequest, Proposal, Recipe } from '../domain/types';
import { useApp } from '../AppContext';
import { AppShell } from '../components/AppShell';
import { AlmPageHeader } from '../components/AlmPageHeader';
import { ChefLoadingOverlay } from '../components/ChefLoadingOverlay';
import { getAiRecipeChoices } from '../services/aiRecipeChoices';
import { generateDirectRecipe, RecipeImagePendingError } from '../services/directRecipeGateway';

export function ResultsPage() {
  const navigate=useNavigate(),location=useLocation();
  const {currentRequest,setSearch}=useApp();
  const incoming=(location.state as {request?:CookingRequest}|null)?.request;
  const request=incoming??currentRequest;
  const [choices,setChoices]=useState<Proposal[]>([]);
  const [loading,setLoading]=useState(false),[generating,setGenerating]=useState(false);
  const [error,setError]=useState(''),[progress,setProgress]=useState('');
  const [selected,setSelected]=useState<Proposal>(),[prepared,setPrepared]=useState<{proposalId:string;recipe:Recipe}>();
  const run=useRef(0),choosing=useRef(false);
  const load=async()=>{
    if(!request)return;
    const id=++run.current;setLoading(true);setError('');setProgress('');setChoices([]);setPrepared(undefined);setSelected(undefined);
    try{const proposals=await getAiRecipeChoices(request);if(run.current===id)setChoices(proposals);}
    catch(caught){if(run.current===id)setError(caught instanceof Error?caught.message:'No se han podido preparar las propuestas.');}
    finally{if(run.current===id)setLoading(false);}
  };
  useEffect(()=>{void load();return()=>{run.current++;};},[location.key]);
  const choose=async(proposal:Proposal)=>{
    if(!request||choosing.current)return;
    choosing.current=true;const id=run.current;
    setGenerating(true);setError('');setSelected(proposal);
    if(prepared?.proposalId!==proposal.id)setPrepared(undefined);
    try{
      const aiRequest={...request,generationMode:'ai' as const};
      const result=await generateDirectRecipe(aiRequest,message=>{if(run.current===id)setProgress(message);},proposal,prepared?.proposalId===proposal.id?prepared.recipe:undefined);
      if(run.current!==id)return;
      setSearch(aiRequest,[result.proposal]);
      navigate(`/receta/${result.recipe.id}?servings=${request.servings}`);
    }catch(caught){
      if(run.current!==id)return;
      if(caught instanceof RecipeImagePendingError)setPrepared({proposalId:proposal.id,recipe:caught.recipe});
      else setPrepared(undefined);
      setError(caught instanceof Error?caught.message:'No se ha podido completar la receta.');
    }finally{choosing.current=false;if(run.current===id)setGenerating(false);}
  };
  return <AppShell>
    <ChefLoadingOverlay active={loading||generating} title={loading?'Preparando propuestas':'Preparando tu receta completa'} progress={progress} messages={loading?['Buscando platos diferentes para ti…']:['Elaborando la receta seleccionada…','Preparando su fotografía…']}/>
    <AlmPageHeader eyebrow="ELIGE TU PLATO" title="¿Cuál te apetece?" subtitle="Primero eliges una propuesta. Después preparo esa receta con su fotografía."/>
    <div className="page-content nav-safe">
      {!request&&<p role="alert">No hay una petición activa. Vuelve a Inicio para indicar qué quieres cocinar.</p>}
      <div className="recipe-choice-grid">{choices.map(proposal=><article className="editorial-card" key={proposal.id}>
        <h2>{proposal.title}</h2><p>{proposal.subtitle}</p>
        <p>{proposal.durationLabel??`${proposal.minutes} min`} · {proposal.difficulty}</p>
        {proposal.usedIngredients.length>0&&<p>Ingredientes principales: {proposal.usedIngredients.join(', ')}.</p>}
        {proposal.missingIngredients.length>0&&<p>Te falta: {proposal.missingIngredients.join(', ')}.</p>}
        <button type="button" className="secondary-button" disabled={loading||generating} onClick={()=>void choose(proposal)}>Elegir {proposal.title}</button>
      </article>)}</div>
      {!loading&&!generating&&choices.length===1&&!error&&<p role="status">Solo hemos encontrado una propuesta compatible con tu petición. Puedes elegirla sin cambiar tus preferencias.</p>}
      {error&&<p role="alert">{error}</p>}
      {prepared&&selected&&<button type="button" className="secondary-button" disabled={generating} onClick={()=>void choose(selected)}>Reintentar solo la imagen</button>}
      {request&&!loading&&!generating&&!choices.length&&<button type="button" className="secondary-button" onClick={()=>void load()}>Reintentar propuestas</button>}
    </div>
  </AppShell>;
}
