import {getRecipeTotalMinutes,formatRecipeDuration} from '../utils/recipeTime';
import {RecipeTrashPanel} from '../components/RecipeTrashPanel';
import {CUISINES} from '../data/cookingOptions';
import {matchesCuisineFilter} from '../utils/cuisineFilter';
import {foodTextMatches,foodProductTerms,foodSearchTerms,foodTitleScore} from '../utils/recipeSearch';
import {DISH_CATEGORIES,canonicalDishCategory,dishCategory as getDishCategory,matchesDishCategory} from '../utils/dishCategories';
import {CATALOG_EMPTY} from '../services/hybridRecommendationEngine';
import { Check, Mic, MicOff, Sparkles, Trash2, X } from 'lucide-react';
import { AlmIcon } from '../components/AlmIcon';
import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { AlmPageHeader } from '../components/AlmPageHeader';
import { ChefLoadingOverlay } from '../components/ChefLoadingOverlay';
import { RecipeThumbnail } from '../components/RecipeThumbnail';
import { useApp } from '../AppContext';
import { useAiDictation } from '../hooks/useAiDictation';
import type { CookingRequest, HistoryEntry, Recipe } from '../domain/types';
import { generateDirectRecipe } from '../services/directRecipeGateway';
import { getAllRecipes, getMyRecipes, getRecipeById, loadRemovedLibraryRecipeIds, backupRecipeBeforeReplacement, loadPurgedRecipeIds } from '../services/recipeCatalog';
import { recipeCompatibleWithRequest } from '../utils/recipeCompatibility';
import '../my-recipes.css';
import '../voice-input.css';

const MONTHS = ['Todos los meses','Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

export function MyRecipesPage() {
  const navigate = useNavigate();
  const location=useLocation();
  const { favorites, savedRecipes, history, settings, setSearch, toggleFavorite, toggleSavedRecipe, removeHistoryEntry } = useApp();
  const choiceState=location.state as {recipeSearchRequest?:CookingRequest;requestedDish?:string}|null;
  const recipeSearchRequest=choiceState?.recipeSearchRequest;
  const requestedDish=choiceState?.requestedDish??recipeSearchRequest?.desireText??'';
  const directSearchMode=Boolean(recipeSearchRequest);
  const [params, setParams] = useSearchParams();
  const categoryParam = canonicalDishCategory(params.get('category') ?? 'Todos');
  const [query, setQuery] = useState('');
  const searchQuery = useDeferredValue(query);
  const [removedIds,setRemovedIds]=useState<string[]>(loadRemovedLibraryRecipeIds);
  const [pendingDelete,setPendingDelete]=useState<Recipe>();
  const [removeError,setRemoveError]=useState('');
  const [showTrash,setShowTrash]=useState(false);
  const purgedIds=new Set(loadPurgedRecipeIds());
  const trashCount=removedIds.filter(id=>!purgedIds.has(id)).length;
  const updateRemoved=(ids:string[])=>{try{localStorage.setItem('chef:removed-library-recipes:v1',JSON.stringify(ids));setRemovedIds(ids);setRemoveError('');window.dispatchEvent(new Event('chef:user-data-changed'));return true;}catch{setRemoveError('No se ha podido guardar el cambio.');return false;}};
  const [isRepeating, setIsRepeating] = useState(false);
  const [isGeneratingChoice,setIsGeneratingChoice]=useState(false);
  const [choiceError,setChoiceError]=useState('');
  const [repeatError,setRepeatError]=useState('');
  const [repeatEntry,setRepeatEntry]=useState<HistoryEntry>();
  const autoGenerationKey=useRef('');
  const [dishCategory, setDishCategory] = useState(categoryParam);
  const [customTypes,setCustomTypes]=useState<{name:string;recipeIds:string[]}[]>(()=>{
    try { const value=JSON.parse(localStorage.getItem('chef:custom-dish-types:v1')??'[]');return Array.isArray(value)?value.filter(t=>typeof t?.name==='string'&&Array.isArray(t.recipeIds)):[]; } catch { return []; }
  });
  const typeDialog=useRef<HTMLDialogElement>(null);
  const [typeOverrides,setTypeOverrides]=useState<Record<string,string>>(()=>{try{const v=JSON.parse(localStorage.getItem('chef:recipe-type-overrides:v1')??'{}');return v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).filter((entry):entry is [string,string]=>typeof entry[1]==='string')):{};}catch{return {};}});
  const changeRecipeType=useCallback((id:string,type:string)=>{
    const next={...typeOverrides};if(type)next[id]=type;else delete next[id];
    try{localStorage.setItem('chef:recipe-type-overrides:v1',JSON.stringify(next));setTypeOverrides(next);setRemoveError('');window.dispatchEvent(new Event('chef:user-data-changed'));}catch{setRemoveError('No se ha podido guardar el tipo de la receta.');}
  },[typeOverrides]);
  const [addingType,setAddingType]=useState(false);
  const [typeName,setTypeName]=useState('');
  const [typeRecipeIds,setTypeRecipeIds]=useState<string[]>([]);
  const [typeError,setTypeError]=useState('');
  useEffect(()=>{if(addingType)typeDialog.current?.showModal();else typeDialog.current?.close();},[addingType]);
  const categories=useMemo(()=>['Todos',...[...DISH_CATEGORIES.filter(c=>c!=='Todos'),...customTypes.map(t=>canonicalDishCategory(t.name)).filter(name=>!DISH_CATEGORIES.includes(name))].sort((a,b)=>a.localeCompare(b,'es',{sensitivity:'base',numeric:true}))],[customTypes]);
  const matchesType=(recipe:Recipe,category:string)=>category==='Todos'||(typeOverrides[recipe.id]?canonicalDishCategory(typeOverrides[recipe.id])===category:customTypes.some(t=>canonicalDishCategory(t.name)===category&&t.recipeIds.includes(recipe.id))||matchesDishCategory(recipe,category));
  const saveType=()=>{
    const name=typeName.trim();
    if(!name||categories.some(c=>c.localeCompare(name,'es',{sensitivity:'base'})===0)){setTypeError('Escribe un nombre nuevo para el tipo.');return;}
    const next=[...customTypes,{name,recipeIds:typeRecipeIds}];
    try { localStorage.setItem('chef:custom-dish-types:v1',JSON.stringify(next)); window.dispatchEvent(new Event('chef:user-data-changed')); } catch { setTypeError('No se ha podido guardar el tipo en este dispositivo.');return; }
    setCustomTypes(next);setDishCategory(name);setAddingType(false);setTypeName('');setTypeRecipeIds([]);setTypeError('');
  };
  const [cuisine,setCuisine]=useState('');
  const [alcohol,setAlcohol]=useState('all');
  const [historyPeriod,setHistoryPeriod]=useState('all');
  const [historyYear, setHistoryYear] = useState('Todos');
  const [historyMonth, setHistoryMonth] = useState('Todos');
  const voice = useAiDictation(transcript => setQuery(current => current.trim() ? `${current.trim()} ${transcript.trim()}` : transcript.trim()));
  const tab = params.get('tab') ?? 'library';
  const libraryRecipes = useMemo(() => getMyRecipes(savedRecipes, favorites, removedIds).sort((a,b)=>a.title.localeCompare(b.title,'es',{sensitivity:'base',numeric:true})||a.id.localeCompare(b.id)), [savedRecipes, favorites, removedIds]);
  // Read stored recipe records once per catalog change, never once per key or history row.
  const catalogById = useMemo(() => new Map(getAllRecipes().map(recipe => [recipe.id, recipe])), [savedRecipes, favorites, removedIds, history]);
  const historyRecipes = useMemo(() => new Map(history.filter(entry=>entry.recipeId).map(entry=>[entry.recipeId!, catalogById.get(entry.recipeId!) ?? getRecipeById(entry.recipeId)])), [history, catalogById]);
  const choices=useMemo(()=>{
    if(!recipeSearchRequest||!requestedDish)return [];
    const terms=foodSearchTerms(requestedDish);
    const primaryProduct=recipeSearchRequest.mainProduct||foodProductTerms(requestedDish)[0];
    const ranked=libraryRecipes.filter(recipe=>recipeCompatibleWithRequest(recipe,recipeSearchRequest)).map(recipe=>{
      const searchable=[recipe.title,recipe.description,recipe.cuisine,...recipe.ingredients.map(i=>i.name)].join(' ');
      const titleTerms=foodSearchTerms(recipe.title);
      const exact=terms.length>0&&titleTerms.join(' ')===terms.join(' ');
      const productMatch=!primaryProduct||foodTextMatches(searchable,primaryProduct);
      const titleRelatedTerms=terms.filter(term=>foodTextMatches(recipe.title,term)).length;
      const relatedTerms=terms.filter(term=>foodTextMatches(searchable,term)).length;
      const score=titleRelatedTerms*1000+relatedTerms*20+foodTitleScore(recipe.title,requestedDish)*3+foodTitleScore(searchable,requestedDish);
      return {recipe,exact,productMatch,score};
    }).sort((a,b)=>Number(b.exact)-Number(a.exact)||b.score-a.score||a.recipe.title.localeCompare(b.recipe.title,'es'));
    const exact=ranked.find(x=>x.exact&&x.productMatch);
    return exact?[exact.recipe]:ranked.filter(x=>x.productMatch&&x.score>0).slice(0,3).map(x=>x.recipe);
  },[libraryRecipes,recipeSearchRequest,requestedDish]);

  const recipes = useMemo(() => {
    const ids = tab === 'library' ? libraryRecipes.map(r=>r.id) : tab === 'favorites' ? favorites : savedRecipes;
    const normalizedQuery = searchQuery.trim().toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    return ids
      .map(id => catalogById.get(id))
      .filter((recipe): recipe is Recipe => Boolean(recipe))
      .filter(recipe=>!removedIds.includes(recipe.id))
      .filter(recipe => !normalizedQuery || foodTextMatches([recipe.title,recipe.source?.label??'',...recipe.ingredients.map(i=>i.name)].join(' '),searchQuery))
      .filter(recipe => matchesType(recipe,dishCategory))
      .filter(recipe=>matchesCuisineFilter(recipe.cuisine,cuisine))
      .filter(recipe=>alcohol==='all'||recipe.recipeKind==='cocktail'&&recipe.alcohol===(alcohol==='yes'))
      .sort((a,b)=>a.title.localeCompare(b.title,'es',{sensitivity:'base',numeric:true})||a.id.localeCompare(b.id));
  }, [libraryRecipes, favorites, savedRecipes, searchQuery, catalogById, tab, dishCategory,cuisine,alcohol,customTypes,removedIds,typeOverrides]);

  const historyYears = useMemo(() => Array.from(new Set(history.map(entry => String(new Date(entry.createdAt).getFullYear())))).sort((a, b) => Number(b) - Number(a)), [history]);
  const filteredHistory = useMemo(() => tab !== 'history' ? [] : history.filter(entry => {
    const date = new Date(entry.createdAt);
    const recipe=entry.recipeId?historyRecipes.get(entry.recipeId):undefined;
    if(dishCategory!=='Todos'&&(!recipe||!matchesType(recipe,dishCategory)))return false;
    if(cuisine&&(!recipe||!matchesCuisineFilter(recipe.cuisine,cuisine)))return false;
    if(alcohol!=='all'&&(!recipe||recipe.recipeKind!=='cocktail'||recipe.alcohol!==(alcohol==='yes')))return false;
    if(searchQuery.trim()&&!foodTextMatches([recipe?.title??entry.label,...(recipe?.ingredients.map(i=>i.name)??[])].join(' '),searchQuery))return false;
    if(historyPeriod!=='all'&&date.getTime()<Date.now()-Number(historyPeriod)*86400000)return false;
    if (historyYear !== 'Todos' && String(date.getFullYear()) !== historyYear) return false;
    if (historyMonth !== 'Todos' && String(date.getMonth() + 1) !== historyMonth) return false;
    return true;
  }), [tab, historyRecipes, history, historyYear, historyMonth,dishCategory,searchQuery,cuisine,alcohol,customTypes,historyPeriod,typeOverrides]);

  const repeatSearch = async (entry: HistoryEntry,forceAi=false) => {
    if (isRepeating) return;
    const request:CookingRequest = {...(entry.request ?? buildLegacyRequest(entry, settings.defaultServings, settings.pantryBasics)),generationMode:forceAi?'ai':'catalog'};
    if(forceAi){navigate('/propuestas',{state:{request}});return;}
    setRepeatEntry(entry);setRepeatError('');
    setIsRepeating(true);
    try {
      const result = await generateDirectRecipe(request);
      setSearch(request, [result.proposal]);
      navigate(`/receta/${result.recipe.id}?servings=${request.servings}`);
    } catch(error) {
      setRepeatError(error instanceof Error?error.message:'No se ha podido recuperar la búsqueda.');
    } finally {
      setIsRepeating(false);
    }
  };

  const openChoice=(recipe:Recipe)=>{
    if(!recipeSearchRequest)return;
    const request={...recipeSearchRequest,generationMode:'catalog' as const};
    const proposal={id:`library-${recipe.id}`,title:recipe.title,subtitle:recipe.description,emoji:recipe.emoji,minutes:getRecipeTotalMinutes(recipe),durationLabel:formatRecipeDuration(recipe),difficulty:recipe.difficulty,style:recipe.style,usedIngredients:recipe.ingredients.slice(0,4).map(i=>i.name),missingIngredients:[],reason:'Una receta de Mis recetas parecida a lo que buscas.',recipeId:recipe.id};
    setSearch(request,[proposal]);
    navigate(`/receta/${recipe.id}?servings=${request.servings}`);
  };

  const generateNewRecipe=async()=>{
    if(!recipeSearchRequest||isGeneratingChoice)return;
    const request={...recipeSearchRequest,generationMode:'ai' as const};
    navigate('/propuestas',{state:{request}});
  };

  useEffect(()=>{
    if(!recipeSearchRequest||!requestedDish||choices.length>0||isGeneratingChoice)return;
    const key=JSON.stringify({text:requestedDish,request:recipeSearchRequest});
    if(autoGenerationKey.current===key)return;
    autoGenerationKey.current=key;
    void generateNewRecipe();
  },[recipeSearchRequest,requestedDish,choices.length,isGeneratingChoice]);

  const confirmQuery = () => {
    if (voice.isListening) voice.stop();
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) document.activeElement.blur();
  };

  useEffect(()=>{
    setDishCategory(current=>current===categoryParam?current:categoryParam);
    if(categoryParam!=='Cócteles')setAlcohol('all');
  },[categoryParam]);

  const setDishCategoryFilter = (nextCategory: string) => {
    setDishCategory(nextCategory);
    if(nextCategory!=='Cócteles')setAlcohol('all');
    const next = new URLSearchParams(params);
    if(nextCategory==='Todos')next.delete('category');else next.set('category',nextCategory);
    setParams(next,{replace:true});
  };

  const setDishTab = (nextTab: string) => {
    const next = new URLSearchParams(params);
    if(nextTab==='library')next.delete('tab');else next.set('tab',nextTab);
    setParams(next);
  };

  return (
    <AppShell>
      <ChefLoadingOverlay active={isRepeating||isGeneratingChoice} title={isGeneratingChoice?'Empezando a generar tu receta con IA':'Preparando tu receta'} messages={isGeneratingChoice?['Creando una receta nueva con IA…','Revisando ingredientes y elaboración…','Preparando la imagen…']:['Recuperando tus preferencias…','Preparando la receta completa…','Preparando la imagen…']} />
      <AlmPageHeader eyebrow={directSearchMode?'BUSCANDO PARA TI':'TU COCINA'} title={directSearchMode?'Resultado de tu búsqueda':'Mis recetas'} subtitle={directSearchMode?'Primero compruebo si existe una receta realmente compatible con el producto principal.':'Recetas y cócteles listos para preparar. Guarda tus favoritos y tus propias versiones.'} accent={directSearchMode?'Si no encaja, la preparo con IA':'Recetas de hoy, recuerdos de siempre'}/>
      <div className="page-content nav-safe recipe-library-content">
            {!directSearchMode&&<div className="search-box"><AlmIcon name="search" size={20}/><input aria-label="Buscar recetas" value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar recetas y cócteles…" /><div className="voice-inline-actions"><button type="button" className="clear-input-button" onClick={() => { voice.stop(); setQuery(''); }} disabled={!query.trim() && !voice.isListening} aria-label="Borrar búsqueda"><X size={17} /></button><button type="button" className={`voice-button ${voice.isListening ? 'listening' : ''}`} onClick={voice.toggle} disabled={!voice.isSupported || voice.isTranscribing} aria-label={voice.isListening ? 'Detener dictado' : 'Dictar búsqueda'}>{voice.isListening ? <MicOff size={18} /> : <Mic size={18} />}</button><button type="button" className="voice-confirm-button" onClick={confirmQuery} disabled={!query.trim() || voice.isListening || voice.isTranscribing} aria-label="Confirmar búsqueda"><Check size={18} /></button></div></div>}
            {recipeSearchRequest&&<section className="recipe-choice-panel" aria-live="polite">
              <span className="eyebrow">PARA LO QUE TE APETECE</span>
              <h2>{choices.length===0?'No hay una alternativa compatible. Prepararé propuestas para que elijas.':choices.length===1&&foodSearchTerms(choices[0].title).join(' ')===foodSearchTerms(requestedDish).join(' ')?`Sí tengo “${choices[0].title}” en Mis recetas`:`No tengo exactamente “${requestedDish}”, pero te puedo ofrecer estas opciones. ¿O prefieres que te genere una nueva?`}</h2>
              {choices.length>0?<div className="recipe-choice-grid">{choices.map(recipe=><button type="button" className="recipe-choice-card" key={recipe.id} onClick={()=>openChoice(recipe)}><RecipeThumbnail recipe={recipe}/><span><strong>{recipe.title}</strong><small>{formatRecipeDuration(recipe)} · {recipe.difficulty}</small></span></button>)}</div>:<p>Podrás seleccionar una propuesta antes de generar la receta completa.</p>}
              {choiceError&&<p role="alert" className="voice-status error">{choiceError}</p>}
              {(choices.length>0||choiceError)&&<button type="button" className="secondary-button recipe-choice-generate" disabled={isGeneratingChoice} onClick={()=>void generateNewRecipe()}>{isGeneratingChoice?'Generando receta con IA…':choiceError?'Reintentar con IA':'Generar receta nueva con IA'}</button>}
            </section>}
            {voice.isListening && <div className="voice-status listening"><Mic size={14} /> Escuchando… toca de nuevo cuando termines.</div>}
            {voice.isTranscribing && <div className="voice-status listening"><Sparkles size={14} /> Interpretando el dictado…</div>}
            {voice.error && <div className="voice-status error">{voice.error}</div>}
            {!directSearchMode&&<div className="library-filters">
              <label>Tipo<select aria-label="Tipo de receta" value={dishCategory} onChange={e=>{if(e.target.value==='__add_type__'){setTypeError('');setAddingType(true);}else{setDishCategoryFilter(e.target.value)}}}>{categories.map(c=><option key={c}>{c}</option>)}<option value="__add_type__">Añadir tipo…</option></select></label>
              <label>Cocina<select aria-label="Filtrar por cocina" value={cuisine} onChange={e=>setCuisine(e.target.value)}><option value="">Todas las cocinas</option>{CUISINES.map(c=><option key={c}>{c}</option>)}</select></label>
              {dishCategory==='Cócteles'&&<label>Alcohol<select aria-label="Filtrar por alcohol" value={alcohol} onChange={e=>setAlcohol(e.target.value)}><option value="all">Todos</option><option value="yes">Con alcohol</option><option value="no">Sin alcohol</option></select></label>}

            </div>}
            {!directSearchMode&&<dialog ref={typeDialog} className="recipe-type-dialog" aria-labelledby="new-type-title" onCancel={()=>setAddingType(false)} onClose={()=>setAddingType(false)}>
              <form className="custom-type-editor" onSubmit={e=>{e.preventDefault();saveType();}}>
                <h2 id="new-type-title">Nuevo tipo de comida</h2>
                <label>Nombre del tipo<input autoFocus value={typeName} maxLength={60} onChange={e=>setTypeName(e.target.value)}/></label>
                <details><summary>Incluir recetas (opcional)</summary><div className="custom-type-recipes">{libraryRecipes.map(r=><label key={r.id}><input type="checkbox" checked={typeRecipeIds.includes(r.id)} onChange={e=>setTypeRecipeIds(ids=>e.target.checked?[...ids,r.id]:ids.filter(id=>id!==r.id))}/>{r.title}</label>)}</div></details>
                <p>Se guardará en este dispositivo. Puedes cambiar el tipo desde cada receta.</p>
                {typeError&&<p role="alert">{typeError}</p>}
                <div className="recipe-type-actions"><button className="secondary-button" type="submit">Guardar tipo</button><button className="secondary-button" type="button" onClick={()=>setAddingType(false)}>Cancelar</button></div>
              </form>
            </dialog>}
            {!directSearchMode&&<div className="library-tabs">
              <button aria-pressed={tab==='favorites'} className={tab==='favorites'?'active':''} onClick={()=>setDishTab(tab==='favorites'?'library':'favorites')}>Favoritos</button>
              <button aria-pressed={tab==='history'} className={tab==='history'?'active':''} onClick={()=>setDishTab(tab==='history'?'library':'history')}>Historial</button>
            </div>}
            {!directSearchMode&&<div className="library-management-actions"><button className="secondary-button library-import" onClick={()=>navigate('/importar-receta')}>Importar receta</button><button type="button" className="icon-button library-trash-toggle" aria-label={`Papelera (${trashCount})`} title="Papelera" aria-expanded={showTrash} aria-controls="recipe-trash-panel" onClick={()=>{setShowTrash(v=>!v)}}><Trash2 size={21} aria-hidden="true"/>{trashCount>0&&<span className="library-trash-count" aria-hidden="true">{trashCount}</span>}</button></div>}
            {!directSearchMode&&tab!=='library'&&<button className="library-back-all" onClick={()=>setDishTab('library')}>Ver todas las recetas</button>}
            {!directSearchMode&&removeError&&<p role="alert">{removeError}</p>}
            {showTrash&&<RecipeTrashPanel removedIds={removedIds} onChange={updateRemoved} onRestore={ids=>{if(!updateRemoved(removedIds.filter(id=>!ids.includes(id))))return false;for(const id of ids)if(!savedRecipes.includes(id)&&!favorites.includes(id))toggleSavedRecipe(id);return true;}} onClose={()=>setShowTrash(false)}/>}
            {!directSearchMode&&tab !== 'history' && <>
            <section className="library-section">
              <div className="section-heading-row"><div><span className="eyebrow">{tab === 'library' ? 'BIBLIOTECA' : tab === 'favorites' ? 'FAVORITOS' : 'MIS RECETAS'}</span><h2>{tab==='library'? recipes.length+' recetas disponibles' : recipes.length ? (tab === 'favorites' ? 'Tus imprescindibles' : 'Recetas guardadas') : (tab === 'favorites' ? 'Todavía no hay favoritas' : 'Todavía no has guardado ninguna receta')}</h2></div></div>
              <div className="library-photo-grid">
                {recipes.map(recipe => (
                  <LibraryRecipeCard key={recipe.id} recipe={recipe} favorite={favorites.includes(recipe.id)} typeOverride={typeOverrides[recipe.id]} categories={categories} navigate={navigate} toggleFavorite={toggleFavorite} onDelete={setPendingDelete} onTypeChange={changeRecipeType} />
                ))}
                {!recipes.length && <div className="empty-card">{tab === 'library' ? 'No hay recetas con estos filtros. Prueba otra categoría o cocina.' : tab === 'favorites' ? 'Marca una receta con ♥ y aparecerá aquí.' : 'Abre una receta y pulsa “Guardar receta” para conservarla aquí.'}</div>}
              </div>
            </section>
          </>}

          {!directSearchMode&&tab === 'history' && <section className="library-section history-only-section">
            {repeatError&&<p role="alert">{repeatError}</p>}
            {repeatError===CATALOG_EMPTY&&repeatEntry&&<button className="secondary-button" disabled={isRepeating} onClick={()=>void repeatSearch(repeatEntry,true)}>Crear receta con IA</button>}
            <div className="section-heading-row"><div><span className="eyebrow">HISTORIAL</span><h2>Actividad reciente</h2></div></div>
            <div className="history-filter-row">
              <label>Periodo<select aria-label="Periodo del historial" value={historyPeriod} onChange={e=>{setHistoryPeriod(e.target.value);setHistoryYear('Todos');setHistoryMonth('Todos')}}><option value="all">Cualquier fecha</option><option value="7">Últimos 7 días</option><option value="30">Últimos 30 días</option><option value="90">Últimos 3 meses</option></select></label>
              <label><span>Año</span><select value={historyYear} onChange={event => {setHistoryYear(event.target.value);setHistoryPeriod('all')}}><option value="Todos">Todos</option>{historyYears.map(year => <option value={year} key={year}>{year}</option>)}</select></label>
              <label><span>Mes</span><select value={historyMonth} onChange={event => {setHistoryMonth(event.target.value);setHistoryPeriod('all')}}><option value="Todos">Todos</option>{MONTHS.slice(1).map((month, index) => <option value={String(index + 1)} key={month}>{month}</option>)}</select></label>
            </div>
            <div className="history-list">
              {filteredHistory.map(entry => {
                const recipe = entry.recipeId ? historyRecipes.get(entry.recipeId) : undefined;
                const date = new Date(entry.createdAt).toLocaleString('es-ES', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
                if (entry.kind === 'recipe') {
                  return <div className="history-card history-recipe-card" key={entry.id} role={recipe ? 'button' : undefined} tabIndex={recipe ? 0 : undefined} onClick={() => recipe && navigate(`/receta/${recipe.id}`)} onKeyDown={event => recipe && event.key === 'Enter' && navigate(`/receta/${recipe.id}`)}>{recipe ? <RecipeThumbnail recipe={recipe} /> : <span className="history-recipe-placeholder">—</span>}<div className="history-card-copy"><span>{recipe ? 'Receta' : 'Receta no disponible'}</span><strong>{recipe?.title ?? entry.label}</strong><small>{date} · {recipe ? 'Abrir receta' : 'Entrada antigua'}</small></div><button className="history-delete" type="button" aria-label="Borrar del historial" onClick={event => { event.stopPropagation(); removeHistoryEntry(entry.id); }}><Trash2 size={16} /></button></div>;
                }
                return <div className="history-card" role="button" tabIndex={0} key={entry.id} onClick={() => void repeatSearch(entry)} onKeyDown={event => event.key === 'Enter' && void repeatSearch(entry)}><span>{entry.mode === 'pantry' ? 'Cocina con lo que hay' : 'Chef'}</span><strong>{entry.label}</strong><small>{date} · Repetir búsqueda</small><button className="history-delete" type="button" aria-label="Borrar del historial" onClick={event => { event.stopPropagation(); removeHistoryEntry(entry.id); }}><Trash2 size={16} /></button></div>;
              })}
              {!filteredHistory.length && <div className="empty-card">No hay actividad con estos filtros.</div>}
            </div>
          </section>}


      </div>
      {pendingDelete&&<div className="recipe-delete-backdrop"><section className="recipe-delete-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-recipe-title"><h2 id="delete-recipe-title">¿Quitar esta receta?</h2><p><strong>{pendingDelete.title}</strong></p><p>Se moverá a la papelera. Desde allí podrás restaurarla o eliminarla definitivamente.</p><button type="button" className="secondary-button" onClick={()=>setPendingDelete(undefined)}>Cancelar</button><button type="button" className="secondary-button" onClick={()=>{try{backupRecipeBeforeReplacement(pendingDelete.id);}catch{setRemoveError('No se ha podido guardar la receta en la papelera.');return;}if(updateRemoved([...new Set([...removedIds,pendingDelete.id])])){setPendingDelete(undefined);}}}>Mover a la papelera</button>{removeError&&<p role="alert">{removeError}</p>}</section></div>}
    </AppShell>
  );
}

function buildLegacyRequest(entry: HistoryEntry, servings: number, pantryBasics: string[]): CookingRequest {
  if (entry.mode === 'pantry') return { mode: 'pantry', servings, maxMinutes: 60, pantryIngredients: entry.label.split(',').map(name => ({ name: name.trim() })).filter(item => item.name), pantryBasics };
  return { mode: 'desire', servings, maxMinutes: 60, desireText: entry.label };
}

// Unchanged cards do not rerender when the search input receives another character.
const LibraryRecipeCard = memo(function LibraryRecipeCard({recipe,favorite,typeOverride,categories,navigate,toggleFavorite,onDelete,onTypeChange}:{recipe:Recipe;favorite:boolean;typeOverride?:string;categories:string[];navigate:(path:string)=>void;toggleFavorite:(id:string)=>void;onDelete:(recipe:Recipe)=>void;onTypeChange:(id:string,type:string)=>void}) {
  return <article className="library-photo-card">
    <button className="library-photo-open" aria-label={`Abrir ${recipe.title}`} onClick={()=>navigate(`/receta/${recipe.id}`)}><RecipeThumbnail recipe={recipe}/><span className="library-photo-kind">{typeOverride?canonicalDishCategory(typeOverride):getDishCategory(recipe)}</span><div className="library-photo-caption"><strong>{recipe.title}</strong><small><AlmIcon name="clock" size={14}/> {formatRecipeDuration(recipe)}</small></div></button>
    <button type="button" className="library-photo-heart" aria-label={`${favorite?'Quitar':'Marcar'} ${recipe.title} ${favorite?'de favoritos':'como favorita'}`} aria-pressed={favorite} onClick={()=>toggleFavorite(recipe.id)}><AlmIcon name="heart" size={21}/></button>
    <button type="button" className="library-delete" aria-label={`Quitar ${recipe.title} de Mis recetas`} onClick={event=>{event.stopPropagation();onDelete(recipe)}}><Trash2 size={17}/></button>
    <label className="recipe-card-type">Tipo<select aria-label={'Cambiar tipo de '+recipe.title} value={typeOverride?canonicalDishCategory(typeOverride):''} onChange={e=>onTypeChange(recipe.id,e.target.value)}><option value="">Asignado por la app</option>{categories.filter(c=>c!=='Todos').map(c=><option key={c}>{c}</option>)}</select></label>
  </article>;
});
