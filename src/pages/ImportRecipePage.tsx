import {StructuredRecipeBatch} from "../components/StructuredRecipeBatch";
import {ImportDuplicateReview} from '../components/ImportDuplicateReview';
import {findImportDuplicates,type ImportDuplicate} from '../utils/importDuplicates';
import {prepareImportedImage} from '../services/importedImage';
import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {AppShell} from '../components/AppShell';
import {AlmPageHeader} from '../components/AlmPageHeader';
import {ChefLoadingOverlay} from '../components/ChefLoadingOverlay';
import {useApp} from '../AppContext';
import {DISH_CATEGORIES} from '../utils/dishCategories';
import {readRecipeFile} from '../services/recipeImport';
import {analyseMediaLink} from '../services/mediaRecipeSource';
import {generateAiRecipe} from '../services/aiProposalGateway';
import {backupRecipeBeforeReplacement,getMyRecipes,getRecipeById,retireReplacedRecipe,registerExternalRecipes,rememberActiveRecipe,rememberLibraryRecipe} from '../services/recipeCatalog';
import {validateRecipe} from '../services/recipeValidator';
import type {CookingRequest,Proposal,Recipe} from '../domain/types';
import './ImportRecipePage.css';
import { navigateBackOrHome } from '../utils/navigation';

type ImportSource = {
  image?: string;
  text: string;
  label: string;
  url?: string;
  author?: string;
  title?: string;
};

const TYPE_OPTIONS = DISH_CATEGORIES.filter(category => category !== 'Todos');

export function ImportRecipePage(){
 const navigate=useNavigate();
 const {toggleSavedRecipe,savedRecipes,favorites,removeRecipeFromLibrary}=useApp();
 const [text,setText]=useState('');
 const [pendingSourceImage,setPendingSourceImage]=useState<string>();
 const [url,setUrl]=useState('');
 const [selectedType,setSelectedType]=useState('');
 const [alcohol,setAlcohol]=useState(false);
 const [busy,setBusy]=useState(false);
 const [status,setStatus]=useState('');
 const [error,setError]=useState('');
 const [pendingRecipe,setPendingRecipe]=useState<Recipe>();
 const [duplicateReview,setDuplicateReview]=useState<{source:ImportSource;matches:ImportDuplicate[]}>();
 const [pendingReplacementId,setPendingReplacementId]=useState<string|string[]>();

 const clearImport=()=>{
  setText('');setPendingSourceImage(undefined);setUrl('');setSelectedType('');setAlcohol(false);
  setPendingRecipe(undefined);setPendingReplacementId(undefined);
  setDuplicateReview(undefined);setStatus('');setError('');
 };

 const run=async(action:()=>Promise<void>)=>{
  if(busy)return;
  setBusy(true);setError('');
  try{await action();}catch(e){setStatus('');const message=e instanceof Error?e.message:'';setError(/undefined|is not a function|not iterable|withResolvers|getOrInsert/i.test(message)?'El lector de archivos no ha podido procesar este documento en el navegador. Prueba otro archivo o pega el texto de la receta.':message||'No se ha podido importar la receta.');}
  finally{setBusy(false);}
 };

 const saveGeneratedRecipe=async(recipe:Recipe,type=selectedType,previousId?:string|string[],image?:string)=>{
  const category=type||recipe.libraryCategory||guessCategory(recipe);
  const finalRecipe:Recipe={
   ...recipe,
   id:`ai-import-${crypto.randomUUID()}`,
   libraryCategory:category,
   recipeKind:kindFromCategory(category,recipe),
   alcohol:category==='Cócteles'?alcohol:recipe.alcohol,
   nutritionStatus:recipe.nutritionPerServing?'estimated':recipe.nutritionStatus
  };
  const validation=validateRecipe(finalRecipe);
  if(!validation.valid)throw Error(validation.errors.join(' '));
  await finishImport(finalRecipe,previousId,image);
 };

 const finishImport=async(finalRecipe:Recipe,previousId?:string|string[],image=pendingSourceImage)=>{
  setPendingSourceImage(image);
  if(image)finalRecipe={...finalRecipe,imageOrigin:'user-photo'};
  setPendingReplacementId(previousId);
  setPendingRecipe(finalRecipe);
  setStatus('Preparando y comprobando la fotografía…');
  await prepareImportedImage(finalRecipe,image);
  const previousIds=previousId?[previousId].flat():[];
  for(const id of previousIds)backupRecipeBeforeReplacement(id);
  const [registered]=registerExternalRecipes([finalRecipe]);
  if(!registered)throw Error('No se ha podido guardar la receta generada. Revisa que tenga ingredientes y elaboración.');
  if(!getRecipeById(registered.id))throw Error('No se ha podido comprobar el guardado de la nueva receta. Se conserva la anterior.');
  for(const id of previousIds){retireReplacedRecipe(id,registered.id);removeRecipeFromLibrary(id);}
  rememberActiveRecipe(registered);
  rememberLibraryRecipe(registered);
  toggleSavedRecipe(registered.id);
  clearImport();
  navigate(`/receta/${registered.id}?servings=${registered.baseServings}`);
 };

 const checkSource=async(source:ImportSource)=>{
  const matches=findImportDuplicates(source,getMyRecipes(savedRecipes,favorites));
  if(matches.length){setDuplicateReview({source,matches});setStatus('Revisa las recetas parecidas antes de incorporar.');return;}
  await generateFromSource(source);
 };
 const generateFromSource=async(source:ImportSource,previousId?:string|string[])=>{
  const clean=source.text.trim();
  if(clean.length<30)throw Error('Necesito algo más de texto para reconocer la receta.');
  if(clean.length>22000)throw Error('Hay demasiado texto. Pega o importa una sola receta.');
  setStatus('Interpretando la receta y adaptándola al formato ¡A la mesa!…');
  const request:CookingRequest={
   mode:'desire',
   servings:4,
   maxMinutes:180,
   aiPreference:100,
   pantryBasics:[],
   desireText:`Convierte esta fuente en una receta final de ¡A la mesa!.

REGLAS OBLIGATORIAS:
- La fuente aportada es la autoridad: no inventes otro plato ni sustituyas la receta por una nueva.
- Conserva título, ingredientes, cantidades, tiempos y elaboración cuando aparezcan.
- Si falta un dato necesario para el formato de la app, complétalo como estimación culinaria razonable y no lo atribuyas literalmente a la fuente.
- Calcula o estima valores nutricionales por ración a partir de los ingredientes.
- Añade mise en place, puntos críticos, señales de éxito, conservación y recomendaciones útiles.
- Devuelve una receta completa, lista para cocinar y guardar directamente en Mis recetas.
- No incluyas pantallas de revisión ni textos legales dentro de la receta.
${selectedType?`- Clasifícala dentro de este tipo del recetario: ${selectedType}.`:''}

Fuente: ${source.url||source.label}
Autor/fuente si consta: ${source.author||'no indicado'}

CONTENIDO DE LA RECETA:
${clean}`
  };
  const proposal:Proposal={
   id:'import-source',
   recipeId:'import-source',
   title:source.title||firstLine(clean)||'Receta importada',
   subtitle:source.label,
   emoji:'📄',
   minutes:60,
   difficulty:'Media',
   usedIngredients:[],
   missingIngredients:[],
   reason:'Adaptar una receta aportada por el usuario al formato completo de la app'
  };
  const recipe=await generateAiRecipe(request,proposal);
  if(!recipe)throw Error('La IA no ha podido estructurar la receta.');
  recipe.source={
   kind:source.url?'web':'ai',
   label:source.url?`${source.label} · adaptada al formato ¡A la mesa!`:`${source.label} · adaptada al formato ¡A la mesa!`,
   url:source.url,
   publisher:source.author,
   retrievedAt:new Date().toISOString(),
   adapted:true
  };
  setStatus('Abriendo la receta lista…');
  await saveGeneratedRecipe(recipe,selectedType,previousId,source.image);
 };

 const generateFromLink=()=>run(async()=>{
  setStatus('Leyendo el enlace…');
  const evidence=await analyseMediaLink(url,setStatus);
  await checkSource({
   text:evidence.summary,
   label:evidence.author?`Receta de ${evidence.author}`:'Enlace importado',
   url:evidence.sourceUrl,
   author:evidence.author,
   title:evidence.title,
   image:evidence.image
  });
 });

 const generateFromText=()=>run(async()=>checkSource({
  text,
  label:'Texto importado',
  title:firstLine(text)
 }));

 return <AppShell onBack={()=>navigateBackOrHome(navigate)}>
  <ChefLoadingOverlay active={busy} title="Importando receta" messages={['Leyendo la fuente…','Adaptando ingredientes y elaboración…','Calculando valores y consejos…','Preparando la receta final…']}/>
  <AlmPageHeader eyebrow="IMPORTAR" title="Importar receta" subtitle="Pega un enlace, un texto o sube un archivo. Lo convertimos directamente al formato de ¡A la mesa!." accent="Tú trae la receta, yo la pongo bonita"/>
  <div className="page-content nav-safe import-recipe">
   <p>Importa directamente desde un enlace, archivo o texto. Solo tendrás que decidir si encontramos recetas iguales o parecidas.</p>
   {!busy&&!duplicateReview&&!pendingRecipe&&<StructuredRecipeBatch/>}
   <fieldset style={{display:duplicateReview||pendingRecipe?'none':undefined}} disabled={busy||Boolean(pendingRecipe)||Boolean(duplicateReview)}>
    <div className="import-grid">
     <label>Tipo en Mis recetas
      <select value={selectedType} onChange={e=>setSelectedType(e.target.value)}>
       <option value="">Asignado por la app</option>
       {TYPE_OPTIONS.map(type=><option key={type}>{type}</option>)}
      </select>
     </label>
     {selectedType==='Cócteles'&&<label>Alcohol
      <select value={alcohol?'yes':'no'} onChange={e=>setAlcohol(e.target.value==='yes')}>
       <option value="no">Sin alcohol</option>
       <option value="yes">Con alcohol</option>
      </select>
     </label>}
    </div>
    <section className="import-source-card">
     <label>Enlace de vídeo o receta
      <input type="url" value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://…"/>
     </label>
     <button className="primary-button" type="button" onClick={generateFromLink} disabled={!url.trim()}>Generar receta desde enlace</button>
    </section>
    <section className="import-source-card">
     <label>Archivo de receta
      <input type="file" accept=".txt,.md,.docx,.pdf,image/png,image/jpeg,image/webp" onChange={e=>{
       const file=e.target.files?.[0];
       if(file)void run(async()=>{
        const result=await readRecipeFile(file,setStatus);
        setText(result);
        await checkSource({text:result,label:'Archivo: '+file.name,title:firstLine(result)});
       });
       e.target.value='';
      }}/>
     </label>
     <small>TXT, Word DOCX, PDF o fotografía legible. La receta se incorpora directamente; si hay coincidencias, podrás elegir qué conservar.</small>
    </section>
    <section className="import-source-card">
     <label>Texto de la receta
      <textarea aria-label="Texto de la receta" value={text} maxLength={50000} rows={10} onChange={e=>setText(e.target.value)} placeholder={'Nombre de la receta\nIngredientes\n200 g de arroz\nElaboración\n1. …'}/>
     </label>
     <button className="primary-button" type="button" disabled={text.trim().length<30} onClick={generateFromText}>Generar receta desde texto</button>
    </section>
   </fieldset>
   {duplicateReview&&<ImportDuplicateReview incoming={{title:duplicateReview.source.title||'Fuente nueva',text:duplicateReview.source.text}} matches={duplicateReview.matches} busy={busy} onAdd={()=>{const source=duplicateReview.source;setDuplicateReview(undefined);void run(()=>generateFromSource(source));}} onDiscard={()=>{clearImport();setStatus('Importación descartada. Las recetas anteriores se conservan.');}} onReplace={recipe=>{const source=duplicateReview.source;setDuplicateReview(undefined);void run(()=>generateFromSource(source,recipe.id));}} onReplaceMany={recipes=>{const source=duplicateReview.source;setDuplicateReview(undefined);void run(()=>generateFromSource(source,recipes.map(r=>r.id)));}}/>}
   {pendingRecipe&&<section className="import-source-card"><strong>{pendingRecipe.title}</strong><p>La receta se conserva mientras se prepara su fotografía.</p><button className="primary-button" disabled={busy} onClick={()=>void run(()=>finishImport(pendingRecipe,pendingReplacementId))}>Reintentar solo la imagen</button><button className="secondary-button" disabled={busy} onClick={clearImport}>Descartar esta importación</button></section>}
   {status&&<p role="status">{status}</p>}
   {error&&<p role="alert">{error}</p>}
  </div>
 </AppShell>;
}

function firstLine(value:string){return value.split(/\r?\n/).map(line=>line.trim()).find(Boolean);}

function kindFromCategory(category:string,recipe:Recipe):Recipe['recipeKind']{
 if(category==='Postres')return 'dessert';
 if(category==='Cócteles')return 'cocktail';
 return recipe.recipeKind==='dessert'||recipe.recipeKind==='cocktail'?recipe.recipeKind:'dish';
}

function guessCategory(recipe:Recipe){
 if(recipe.recipeKind==='dessert')return 'Postres';
 if(recipe.recipeKind==='cocktail')return 'Cócteles';
 return recipe.libraryCategory||'Otros';
}
