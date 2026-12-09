import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),slots=[];let cursor=0,reads=0,lookups=0,tab='library';
const recipes=[{id:'cake',title:'Tarta de chocolate',ingredients:[],cuisine:'Española',kind:'Postres'},{id:'flan',title:'Flan',ingredients:[],cuisine:'Española',kind:'Postres'},{id:'rice',title:'Arroz',ingredients:[],cuisine:'Española',kind:'Arroces'}];
const app={favorites:[],savedRecipes:[],history:Array.from({length:100},(_,i)=>({id:String(i),recipeId:'cake',label:'Chocolate',createdAt:'2026-11-02'})),settings:{},toggleFavorite:()=>{}};
const navigate=()=>{},exports={};
function memo(fn,deps){const i=cursor++,old=slots[i];if(!old||deps.some((v,j)=>v!==old.deps[j]))slots[i]={deps,value:fn()};return slots[i].value;}
const code=ts.transpileModule(fs.readFileSync('src/pages/MyRecipesPage.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
vm.runInNewContext(code,{exports,console,Date,localStorage:{getItem:()=>null},require:name=>{
 if(name==='react')return {memo:x=>x,useCallback:(fn,d)=>memo(()=>fn,d),useMemo:memo,useDeferredValue:x=>x,useEffect:()=>{},useRef:()=>{const i=cursor++;return slots[i]??(slots[i]={current:null})},useState:initial=>{const i=cursor++;if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial;return [slots[i],value=>{slots[i]=typeof value==='function'?value(slots[i]):value}];}};
 if(name==='react/jsx-runtime')return {jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})};
 if(name.endsWith('/cookingOptions'))return {CUISINES:[]};
 if(name==='react-router-dom')return {useNavigate:()=>navigate,useLocation:()=>({state:null}),useSearchParams:()=>[{get:key=>key==='tab'?tab:key==='category'?'Postres':null},()=>{}]};
 if(name.endsWith('/AppContext'))return {useApp:()=>app};
 if(name.endsWith('/useAiDictation'))return {useAiDictation:()=>({stop:()=>{}})};
 if(name.endsWith('/recipeCatalog'))return {getAllRecipes:()=>{reads++;return recipes},getMyRecipes:()=>recipes,getRecipeById:()=>{lookups++;throw Error('unexpected catalog reconstruction')},loadRemovedLibraryRecipeIds:()=>[],loadPurgedRecipeIds:()=>[]};
 if(name.endsWith('/dishCategories'))return {DISH_CATEGORIES:['Todos','Postres','Arroces'],canonicalDishCategory:x=>x,matchesDishCategory:(r,c)=>r.kind===c};
 if(name.endsWith('/recipeSearch'))return {foodTextMatches:(text,q)=>text.toLowerCase().includes(q.toLowerCase())};
 if(name.endsWith('/cuisineFilter'))return {matchesCuisineFilter:()=>true};
 return {};
}});
const render=()=>{cursor=0;return exports.MyRecipesPage()};
function all(n){if(Array.isArray(n))return n.flatMap(all);if(!n||typeof n!=='object')return [];return [n,...(Array.isArray(n.props?.children)?n.props.children:[n.props?.children]).flatMap(all)];}
const input=t=>all(t).find(n=>n.type==='input'&&n.props.placeholder==='Buscar recetas y cócteles…');
const cards=t=>all(t).filter(n=>n.props?.recipe&&n.props?.onTypeChange).map(n=>n.props.recipe.id);
let tree=render();assert.deepEqual(cards(tree),['flan','cake']);const initialReads=reads;
for(const q of ['c','ch','cho','choc','choco','chocol','chocola','chocolat','chocolate']){input(tree).props.onChange({target:{value:q}});tree=render();assert.equal(input(tree).props.value,q);}
assert.deepEqual(cards(tree),['cake']);assert.equal(reads,initialReads);assert.equal(lookups,0);
all(tree).find(n=>n.props?.['aria-label']==='Borrar búsqueda').props.onClick();tree=render();assert.deepEqual(cards(tree),['flan','cake']);
tab='history';tree=render();input(tree).props.onChange({target:{value:'chocolate'}});tree=render();assert.equal(reads,initialReads);assert.equal(lookups,0);
console.log('PASS: category + text + clear, history search; nine keystrokes cause zero catalog rereads and zero per-row lookups with 100 history entries.');
