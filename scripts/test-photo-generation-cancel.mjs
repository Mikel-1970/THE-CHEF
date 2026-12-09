import {loadSource} from './revapp-catalog-fixture.mjs';
import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';import assert from 'node:assert/strict';
const compile=p=>ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
const bounded={};vm.runInNewContext(compile('src/services/mediaOperation.ts'),{exports:bounded,AbortController,Error,Promise,setTimeout,clearTimeout});
const recipe={id:'generated',title:'Arroz de prueba',ingredients:[],steps:[],prepMinutes:1,cookMinutes:2,difficulty:'Fácil'};
const fixture={id:'source',title:'Arroz de prueba',usedIngredients:[],subtitle:'Arroz',missingIngredients:[]};
function scenario(){
 let values=[],index=0,registered=[],navigated=[],generation,photo,seenSignal;const refs=[];let refIndex=0;
 const react={useState:initial=>{const i=index++;if(!(i in values))values[i]=typeof initial==='function'?initial():initial;return[values[i],next=>values[i]=typeof next==='function'?next(values[i]):next]},useRef:()=>{const i=refIndex++;return refs[i]??(refs[i]={current:undefined})},useEffect:()=>{}};
 const mocks={'../utils/recipeTime':loadSource('src/utils/recipeTime.ts'),react,'react/jsx-runtime':{jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})},'react-router-dom':{useNavigate:()=>path=>navigated.push(path)},'../AppContext':{useApp:()=>({settings:{},savedRecipes:[],favorites:[],removeRecipeFromLibrary:()=>{}})},'../components/CookingOptions':{useCookingOptions:()=>({value:{servings:2}}),cookingRequestOptions:()=>({servings:2})},'../hooks/useAiDictation':{useAiDictation:()=>({})},'../services/sourceRecipeGeneration':{generateFaithfulSourceRecipe:(r,p,_facts,_correction,signal)=>mocks['../services/aiProposalGateway'].generateAiRecipe(r,p,signal)},'../services/mediaLimits':{assertMediaSize:()=>{}},'../services/mediaRecipeSource':{analyseMediaFile:async()=>({summary:'arroz visible',image:'foto-original',note:'vídeo analizado',kind:'media'})},'../services/aiProposalGateway':{fetchAiProposals:async()=>[fixture],generateAiRecipe:(_r,_p,signal)=>{seenSignal=signal;return generation?generation.promise:Promise.resolve({...recipe})}},'../utils/photoIngredients':{reviewPhotoProposal:p=>p,assertPhotoSeasonings:()=>{}},'../utils/importDuplicates':{findImportDuplicates:()=>[]},'../services/recipeValidator':{validateRecipe:()=>({valid:true})},'../services/importedImage':{prepareImportedImage:()=>photo?photo.promise:Promise.resolve()},'../services/recipeCatalog':{getMyRecipes:()=>[],registerExternalRecipes:rs=>{registered.push(...rs);return rs},getRecipeById:id=>registered.find(r=>r.id===id),rememberActiveRecipe:()=>{},rememberLibraryRecipe:()=>{}},'../services/mediaOperation':bounded};
 const module={};const context={exports:module,require:name=>mocks[name]??{},AbortController,Error,Set,URL:{createObjectURL:()=> 'blob:test',revokeObjectURL:()=>{}},crypto:{randomUUID:()=> 'test'},window:{setTimeout,clearTimeout}};
 vm.runInNewContext(compile('src/pages/PhotoRecipePage.tsx'),context);
 const render=()=>{index=0;refIndex=0;return module.PhotoRecipePage()};
 const all=n=>!n||typeof n!=='object'?[]:[n,...[n.props?.children].flat(Infinity).flatMap(all)];
 const nodes=()=>all(render());
 const tick=async()=>{for(let i=0;i<12;i++)await Promise.resolve()};
 const analyse=async()=>{nodes().find(n=>n.type==='input'&&n.props.type==='file').props.onChange({target:{files:[{type:'video/mp4',size:1}]}});const action=nodes().find(n=>n.props?.onClick&&n.props.children==='Analizar el plato');action.props.onClick();await tick();};
 const start=()=>{const button=nodes().find(n=>n.type==='button'&&JSON.stringify(n.props.children).includes('Sí, generar receta'));button.props.onClick()};
 const overlay=()=>nodes().find(n=>n.props?.active&&n.props.title==='Preparando tu receta');
 return{analyse,start,nodes,overlay,tick,registered,navigated,setGeneration:g=>generation=g,setPhoto:p=>photo=p,signal:()=>seenSignal};
}
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return{promise,resolve}};
// Provider ignores cancellation and returns late: the page must not register or navigate.
const s=scenario();await s.analyse();const generation=deferred();s.setGeneration(generation);s.start();await s.tick();assert.equal(s.overlay().props.cancelLabel,'Cancelar generación');s.overlay().props.onCancel();await s.tick();assert.equal(s.signal().aborted,true);assert.equal(s.overlay(),undefined);generation.resolve({...recipe});await s.tick();assert.equal(s.registered.length,0);assert.equal(s.navigated.length,0);
// A fresh attempt after cancellation still works without reanalysing the source.
s.setGeneration(undefined);s.start();await s.tick();assert.equal(s.registered.length,1);assert.equal(s.navigated.length,1);
// Cancelling while preparing the source image preserves the pending recipe, prevents save.
const p=scenario();await p.analyse();const photo=deferred();p.setPhoto(photo);p.start();await p.tick();p.overlay().props.onCancel();await p.tick();photo.resolve();await p.tick();assert.equal(p.registered.length,0);assert.equal(p.navigated.length,0);assert(p.nodes().some(n=>n.type==='button'&&n.props.children==='Reintentar solo la imagen'));
p.setPhoto(undefined);p.nodes().find(n=>n.type==='button'&&n.props.children==='Reintentar solo la imagen').props.onClick();await p.tick();assert.equal(p.registered.length,1);
console.log('PASS: generation cancel button, abort propagation, ignored late provider result, no late save/navigation, fresh retry, image-stage cancellation and image-only retry.');
