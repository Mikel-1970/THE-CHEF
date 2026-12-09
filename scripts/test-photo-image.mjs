import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {webcrypto} from 'node:crypto';
const require=createRequire(import.meta.url),states=[];let index=0,generated=0,registered=0,saved=0,opened=0,imageFails=true;const imageIds=[];let duplicateMatches=[];const retired=[];
const recipe={id:'ai-original',title:'Pollo Cordon Bleu',baseServings:4,ingredients:[],steps:[],nutritionPerServing:{kcal:570}};
const exports={};
const code=ts.transpileModule(fs.readFileSync('src/pages/PhotoRecipePage.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
vm.runInNewContext(code,{exports,crypto:webcrypto,console,AbortController,window:{setTimeout,clearTimeout},require:name=>{
 if(name==='react')return {useEffect:()=>{},useRef:initial=>{const slot=index++;if(!(slot in states))states[slot]={current:initial};return states[slot]},useState:initial=>{const slot=index++;if(!(slot in states))states[slot]=initial;return [states[slot],value=>{states[slot]=typeof value==='function'?value(states[slot]):value}];}};
 if(name==='lucide-react')return new Proxy({},{get:()=> 'span'});
 if(name.endsWith('/CookingOptions'))return {useCookingOptions:()=>({value:{servings:4}}),cookingRequestOptions:()=>({servings:4})};
 if(name.includes('/components/'))return {AppShell:'div',AlmPageHeader:'header',ChefLoadingOverlay:'aside',AlmIcon:'span',PrimaryButton:'button',ImportDuplicateReview:'duplicate-review'};
 if(name==='react/jsx-runtime')return require(name);
 if(name==='react-router-dom')return {useNavigate:()=>()=>opened++};
 if(name.endsWith('/AppContext'))return {useApp:()=>({savedRecipes:[],favorites:[],removeRecipeFromLibrary:()=>{},toggleSavedRecipe:()=>saved++,settings:{avatarEmoji:'chef-man'}})};
 if(name.endsWith('/dishCategories'))return {DISH_CATEGORIES:['Todos','Carnes']};
 if(name.endsWith('/mediaOperation'))return {mediaOperation:async(work,_timeout,signal)=>{if(signal?.aborted)throw signal.reason;return work(signal)}};
 if(name.endsWith('/sourceRecipeGeneration'))return {generateFaithfulSourceRecipe:async()=>{generated++;return {...recipe}}};
 if(name.endsWith('/aiProposalGateway'))return {generateAiRecipe:async()=>{generated++;return {...recipe}}};
 if(name.endsWith('/importedImage'))return {prepareImportedImage:async r=>{imageIds.push(r.id);if(imageFails)throw Error('image unavailable');return 'decoded-image'}};
 if(name.endsWith('/mediaRecipeSource'))return {analyseMediaLink:async()=>({kind:'recipe-text',summary:'Pollo, jamón y queso. Rellenar y cocinar.',sourceUrl:'https://example.com/receta',title:'Pollo Cordon Bleu',note:'Fuente escrita simulada'})};
 if(name.endsWith('/useAiDictation'))return {useAiDictation:()=>({isListening:false,isTranscribing:false})};
 if(name.endsWith('/recipeValidator'))return {validateRecipe:()=>({valid:true,errors:[]})};
 if(name.endsWith('/importDuplicates'))return {findImportDuplicates:()=>duplicateMatches};
 if(name.endsWith('/recipeCatalog'))return {backupRecipeBeforeReplacement:()=>{},getMyRecipes:()=>[],getRecipeById:id=>registered?{...recipe,id}:undefined,retireReplacedRecipe:(oldId,newId)=>retired.push([oldId,newId]),registerExternalRecipes:r=>{registered++;return r},rememberActiveRecipe:()=>{},rememberLibraryRecipe:()=>{}};
 return {};
}});
const render=()=>{index=0;return exports.PhotoRecipePage()};
function all(node){if(!node||typeof node!=='object')return [];return [node,...(Array.isArray(node.props?.children)?node.props.children:[node.props?.children]).flatMap(all)];}
function button(tree,text){return all(tree).find(n=>n.type==='button'&&n.props.children===text)}
let tree=render();all(tree).find(n=>n.type==='input'&&n.props.type==='url').props.onChange({target:{value:'https://example.com/receta'}});tree=render();await button(tree,'Generar receta').props.onClick();await new Promise(resolve=>setImmediate(resolve));
assert.equal(generated,1);assert.equal(registered,0);assert.equal(saved,0);assert.equal(opened,0);tree=render();assert(button(tree,'Reintentar solo la imagen'));imageFails=false;button(tree,'Reintentar solo la imagen').props.onClick();await new Promise(resolve=>setImmediate(resolve));
assert.equal(generated,1);assert.equal(registered,1);assert.equal(saved,0);assert.equal(opened,1);assert.equal(imageIds.length,2);assert.equal(imageIds[0],imageIds[1]);assert(!button(render(),'Reintentar solo la imagen'));
console.log('PASS Photo/link: image failure blocks registration/save/navigation; retry keeps the same recipe ID and never regenerates the recipe; decoded image releases one save/open.');

function reset(){states.length=0;generated=registered=saved=opened=0;imageIds.length=0;retired.length=0;imageFails=false;duplicateMatches=[{recipe:{...recipe,steps:[],ingredients:[]},reason:'Mismo nombre'}];}
async function startDuplicate(){let tree=render();all(tree).find(n=>n.type==='input'&&n.props.type==='url').props.onChange({target:{value:'https://example.com/receta'}});button(render(),'Generar receta').props.onClick();await new Promise(resolve=>setImmediate(resolve));return all(render()).find(n=>n.type==='duplicate-review');}
reset();let review=await startDuplicate();assert(review);assert.equal(generated,1);assert.equal(imageIds.length,0);assert.equal(registered,0);review.props.onDiscard();assert.equal(registered,0);
reset();review=await startDuplicate();review.props.onAdd();await new Promise(resolve=>setImmediate(resolve));assert.equal(generated,1);assert.equal(registered,1);assert.equal(retired.length,0);
reset();review=await startDuplicate();imageFails=true;review.props.onReplace(recipe);await new Promise(resolve=>setImmediate(resolve));assert.equal(generated,1);assert.equal(registered,0);assert.equal(retired.length,0);imageFails=false;button(render(),'Reintentar solo la imagen').props.onClick();await new Promise(resolve=>setImmediate(resolve));assert.equal(generated,1);assert.equal(retired.length,1);assert.equal(retired[0][0],recipe.id);assert.notEqual(retired[0][1],recipe.id);
console.log('PASS Photo/link: duplicate decision happens before image spending/save; keep/discard and confirmed replacement preserve old until new save; retries never regenerate recipe text.');
