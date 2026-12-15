import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import assert from 'node:assert/strict';

function load(file,mocks={},globals={}){
  const exports={};
  let raw=fs.readFileSync(file,'utf8').replaceAll('import.meta.env','testEnv');
  const code=ts.transpileModule(raw,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(code,{exports,console,AbortController,AbortSignal,setTimeout,clearTimeout,testEnv:{},...globals,require:name=>{
    if(name in mocks)return mocks[name];
    if(name.startsWith('.'))return load(path.resolve(path.dirname(file),name)+'.ts',{},globals);
    throw Error('Unexpected import '+name);
  }},{filename:file});
  return exports;
}

const compatibility=load('src/utils/recipeCompatibility.ts');
const interpreter=load('src/services/requestInterpreter.ts');
const choice=load('src/utils/chefChoice.ts');
const request={mode:'desire',servings:4,desireText:'Calamares en su tinta',mainProduct:'calamar',maxMinutes:40,restrictions:['Sin lácteos']};
const recipe={id:'ai-test',title:'Calamares en su tinta',description:'Calamares en su tinta',baseServings:4,prepMinutes:10,cookMinutes:20,difficulty:'Fácil',cuisine:'Española',ingredients:[{name:'calamares',quantity:400,unit:'g',scalingMode:'linear'}],steps:[],criticalPoints:[],substitutions:[],miseEnPlace:[],source:{kind:'ai',label:'Prueba'}};
assert.equal(compatibility.recipeCompatibleWithRequest(recipe,request),true);
assert.equal(compatibility.recipeCompatibleWithRequest({...recipe,title:'Arroz con calamares en su tinta'},request),false);
assert.equal(compatibility.recipeCompatibleWithRequest({...recipe,cookMinutes:50},request),false);
assert.equal(compatibility.recipeCompatibleWithRequest({...recipe,ingredients:[...recipe.ingredients,{name:'nata',quantity:100,unit:'ml'}]},request),false);
assert.equal(interpreter.interpretDesireText('Somos cuatro. Quiero pollo sin lácteos en menos de 40 minutos.').servings,4);
assert.deepEqual(Array.from(interpreter.interpretDesireText('Pollo sin lácteos en menos de 40 minutos').restrictions),['Sin lacteos']);
assert.equal(choice.desireFoodText({mode:'desire',servings:4,desireText:'Somos cuatro. Quiero pollo sin lácteos',restrictions:['Sin lácteos']}),'pollo');

const proposal={id:'p1',recipeId:'p1',title:recipe.title,subtitle:recipe.title,reason:recipe.title,emoji:'🍽️',minutes:30,difficulty:'Fácil',usedIngredients:['calamares'],missingIngredients:[]};
let suggestCalls=0;
const options=load('src/services/aiRecipeChoices.ts',{'./accountStorage':{accountCacheName:n=>n+':test-A'},'./recipeCatalog':{getRecipeById:()=>undefined},'./aiProposalGateway':{fetchAiProposals:async()=>[{...proposal,id:'p'+(++suggestCalls),title:recipe.title+(suggestCalls===1?' con arroz':' con patata')}]} });
const [firstChoices,secondChoices]=await Promise.all([options.getAiRecipeChoices(request),options.getAiRecipeChoices(request)]);
assert.equal(firstChoices.length,2);assert.equal(firstChoices,secondChoices);
assert.equal(suggestCalls,2);
let duplicates=0;
const duplicateChoices=load('src/services/aiRecipeChoices.ts',{'./accountStorage':{accountCacheName:n=>n+':test-A'},'./recipeCatalog':{getRecipeById:()=>undefined},'./aiProposalGateway':{fetchAiProposals:async()=>{duplicates++;return [proposal];}}});
const uniqueChoice=await duplicateChoices.getAiRecipeChoices(request);
assert.equal(uniqueChoice.length,1);
assert.equal(uniqueChoice[0].title,proposal.title);
assert.equal(duplicates,2);
const noChoices=load('src/services/aiRecipeChoices.ts',{'./accountStorage':{accountCacheName:n=>n+':test-A'},'./recipeCatalog':{getRecipeById:()=>undefined},'./aiProposalGateway':{fetchAiProposals:async()=>[{...proposal,title:'Arroz con verduras',minutes:90}]}});
await assert.rejects(()=>noChoices.getAiRecipeChoices(request),/ninguna propuesta compatible/);
const musselRequest={mode:'desire',servings:4,desireText:'Mejillones tres salsas',mainProduct:'mejillon',generationMode:'ai'};
const musselProposal={...proposal,title:'Mejillones tres salsas',subtitle:'Al vapor, con salsa de vino blanco, tomate especiado y crema de mostaza',reason:'Mejillones tres salsas',usedIngredients:['mejillones']};
const musselChoices=load('src/services/aiRecipeChoices.ts',{'./accountStorage':{accountCacheName:n=>n+':test-A'},'./recipeCatalog':{getRecipeById:()=>undefined},'./aiProposalGateway':{fetchAiProposals:async()=>[musselProposal]}});
assert.equal((await musselChoices.getAiRecipeChoices(musselRequest)).length,1);

let generationCalls=0,registrations=0,hybridCalls=0,imageFails=true;
const direct=load('src/services/directRecipeGateway.ts',{
  './aiProposalGateway':{fetchAiProposals:async()=>[],generateAiRecipe:async()=>{generationCalls++;return recipe;}},
  './hybridRecommendationEngine':{getHybridProposals:async()=>{hybridCalls++;return {proposals:[proposal],mode:'hybrid',externalRecipesAdded:0};}},
  './mediaGateway':{getRecipeImage:async()=>'/photo',prepareRecipeImage:async()=>{if(imageFails)throw Error('image offline');return '/photo';}},
  './recipeCatalog':{getRecipeById:()=>undefined,registerExternalRecipes:recipes=>{registrations++;return recipes;},rememberActiveRecipe:()=>{},rememberLibraryRecipe:()=>{}}
});
let pending;
try{await direct.generateDirectRecipe({...request,generationMode:'ai'},undefined,proposal);}catch(error){assert.equal(error instanceof direct.RecipeImagePendingError,true);pending=error.recipe;}
assert.equal(generationCalls,1);assert.equal(hybridCalls,0);assert.equal(registrations,0);
imageFails=false;
assert.equal((await direct.generateDirectRecipe({...request,generationMode:'ai'},undefined,proposal,pending)).recipe.id,recipe.id);
assert.equal(generationCalls,1);assert.equal(registrations,1);

const photoBytes=new Map();
const cached=new Map();let mediaCalls=0,downloads=0;
const cache={match:async key=>cached.get(key.url)?.clone(),put:async(key,response)=>cached.set(key.url,response)};
const media=load('src/services/mediaGateway.ts',{
  './recipePhotoSync':{saveSyncedPhoto:async(id,kind,blob)=>photoBytes.set(kind+':'+id,blob),readSyncedPhoto:async(id,kind)=>{const blob=photoBytes.get(kind+':'+id);return blob?URL.createObjectURL(blob):undefined}},
  './accountStorage':{accountCacheName:n=>'account-A:'+n},
  './paidAccess':{paidAiFetch:async()=>{mediaCalls++;return Response.json({imageUrl:'https://images.example.test/dish.webp'});}},
  './recipeCatalog':{isRegisteredSharedRecipe:()=>false},
  './registeredCatalogImages':{},
  '../data/library':{libraryImage:()=>undefined}
},{window:{caches:{}},caches:{open:async()=>cache},sessionStorage:{getItem:()=>null},Request,Response,Blob,URL,AbortSignal,
  fetch:async()=>{downloads++;return new Response(new Blob(['fake valid fixture'],{type:'image/webp'}));},
  Image:class{naturalWidth=100;decode(){return Promise.resolve();}}
});
await media.prepareRecipeImage(recipe);
assert.equal(typeof await media.getRecipeImage(recipe),'string');
assert.equal(mediaCalls,1);assert.equal(downloads,1);
console.log('PASS: main dish, restrictions/time, word servings, 2-option selection boundary, bounded retries, no registration before image, image-only retry, and image URL cache reuse.');
