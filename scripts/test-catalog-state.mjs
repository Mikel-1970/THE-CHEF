import vm from 'node:vm';
import fs from 'node:fs';
import ts from 'typescript';
import assert from 'node:assert/strict';

class MemoryStorage {
  data = new Map();
  get length() { return this.data.size; }
  key(i) { return [...this.data.keys()][i] ?? null; }
  getItem(k) { return this.data.get(k) ?? null; }
  setItem(k, v) { this.data.set(k, String(v)); }
  removeItem(k) { this.data.delete(k); }
}
const localStorage = new MemoryStorage(), sessionStorage = new MemoryStorage();
const environment = {localStorage,sessionStorage,window:{dispatchEvent(){}},CustomEvent:class{},Event:class {constructor(type){this.type=type}}};
function load(path, modules={}) {
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(code,{...environment,exports,require:name=>{
    if (!(name in modules)) throw Error(`Unexpected module ${name}`);
    return modules[name];
  }});
  return exports;
}
const metadata=load('src/services/recipeMetadata.ts');
const accounts=load('src/services/accountStorage.ts');
const catalog=load('src/services/recipeCatalog.ts',{'./recipeMetadata':metadata,
  '../data/catalogNutrition':load('src/data/catalogNutrition.ts'),
  '../utils/cuisineFilter':{canonicalCuisine:value=>value},
  '../utils/recipeAdvice':{cleanRecipeAdvice:r=>r},
  '../data/library':{chefLibrary:[]},
  '../data/mockRecipes':{mockRecipes:[]},
  '../data/hauteRecipeEditorial':{applyHauteRecipeEditorial:r=>r},
  './recipeValidator':{validRecipes:r=>r}
});
const plain=value=>JSON.parse(JSON.stringify(value));
const typeKey='chef:custom-dish-types:v1', overrideKey='chef:recipe-type-overrides:v1';
accounts.activateAccountStorage('A');
localStorage.setItem(typeKey,JSON.stringify([{name:'Prueba A',recipeIds:['a1','a2']} ]));
localStorage.setItem(overrideKey,JSON.stringify({a1:'Prueba A'}));
const stateA=plain(catalog.loadUserCatalogState());
assert.deepEqual(stateA.customDishTypes,[{name:'Prueba A',recipeIds:['a1','a2']}]);
assert.deepEqual(stateA.recipeTypeOverrides,{a1:'Prueba A'});
accounts.activateAccountStorage('B');
assert.deepEqual(plain(catalog.loadUserCatalogState()).customDishTypes,[]);
assert.deepEqual(plain(catalog.loadUserCatalogState()).recipeTypeOverrides,{});
catalog.replaceUserCatalogState({customDishTypes:[{name:'Prueba B',recipeIds:['b1']}],recipeTypeOverrides:{b1:'Prueba B'},removedLibraryRecipeIds:['hidden-b']});
assert.deepEqual(plain(catalog.loadUserCatalogState()).removedLibraryRecipeIds,['hidden-b']);
accounts.activateAccountStorage('A');
assert.deepEqual(plain(catalog.loadUserCatalogState()).customDishTypes,stateA.customDishTypes);
assert.deepEqual(plain(catalog.loadUserCatalogState()).recipeTypeOverrides,stateA.recipeTypeOverrides);
catalog.replaceUserCatalogState({externalRecipes:[],librarySnapshots:[],removedLibraryRecipeIds:[]});
assert.deepEqual(plain(catalog.loadUserCatalogState()).customDishTypes,stateA.customDishTypes);
assert.deepEqual(plain(catalog.loadUserCatalogState()).recipeTypeOverrides,stateA.recipeTypeOverrides);
catalog.replaceUserCatalogState({customDishTypes:[],recipeTypeOverrides:{}});
assert.deepEqual(plain(catalog.loadUserCatalogState()).customDishTypes,[]);
assert.deepEqual(plain(catalog.loadUserCatalogState()).recipeTypeOverrides,{});
catalog.replaceUserCatalogState(JSON.parse(JSON.stringify(stateA)));
assert.deepEqual(plain(catalog.loadUserCatalogState()),stateA);
accounts.activateAccountStorage('B');
assert.deepEqual(plain(catalog.loadUserCatalogState()).customDishTypes,[{name:'Prueba B',recipeIds:['b1']}]);
assert.deepEqual(plain(catalog.loadUserCatalogState()).recipeTypeOverrides,{b1:'Prueba B'});
accounts.activateAccountStorage();
assert.deepEqual(plain(catalog.loadUserCatalogState()).customDishTypes,[]);
console.log('PASS: custom types and overrides survive cloud round-trip, legacy hydration, explicit clear, A/B switching and sign-out isolation.');
accounts.activateAccountStorage('replacement-test');
const previous={id:'old-import',title:'Receta anterior',baseServings:4,prepMinutes:5,cookMinutes:10,difficulty:'Fácil',mealType:'Comida',ingredients:[{name:'Patata',quantity:300,unit:'g',scalingMode:'linear'}],steps:[{number:1,instruction:'Cuece la patata.'}],nutritionStatus:'unavailable',source:{kind:'web',label:'Fuente anterior',url:'https://example.com/anterior'}};
const replacement={...previous,id:'new-import',title:'Receta nueva'};
catalog.registerExternalRecipes([previous]);assert.throws(()=>catalog.retireReplacedRecipe(previous.id,replacement.id),/no está guardada/);assert(!catalog.loadRemovedLibraryRecipeIds().includes(previous.id));
catalog.registerExternalRecipes([replacement]);const original=plain(catalog.getRecipeById(previous.id));catalog.backupRecipeBeforeReplacement(previous.id);catalog.retireReplacedRecipe(previous.id,replacement.id);assert.deepEqual(plain(catalog.getRecipeById(previous.id)),original);assert.deepEqual(plain(catalog.getMyRecipes([previous.id,replacement.id],[])).map(r=>r.id),[replacement.id]);
const persisted=plain(catalog.loadUserCatalogState());catalog.replaceUserCatalogState(persisted);assert.deepEqual(plain(catalog.getRecipeById(previous.id)),original);assert(catalog.loadRemovedLibraryRecipeIds().includes(previous.id));accounts.activateAccountStorage('replacement-other-user');assert.equal(catalog.getRecipeById(previous.id),undefined);assert.equal(catalog.loadRemovedLibraryRecipeIds().includes(previous.id),false);
console.log('PASS: replacement requires a saved new record, preserves the full original, hides only the chosen old recipe, survives state round-trip and stays isolated by account.');
accounts.activateAccountStorage('replacement-test');
const trashCode=ts.transpileModule(fs.readFileSync('src/services/recipeTrash.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const trash={};vm.runInNewContext(trashCode,{exports:trash,require:()=>catalog,localStorage,sessionStorage,window:{dispatchEvent:()=>{}},Event:class{}});
assert.throws(()=>trash.permanentlyDeleteRecipes([replacement.id]),/papelera/);
trash.permanentlyDeleteRecipes([previous.id]);
assert.equal(catalog.getRecipeById(previous.id),undefined);assert(!catalog.loadRemovedLibraryRecipeIds().includes(previous.id));assert(catalog.loadUserCatalogState().purgedRecipeIds.includes(previous.id));assert(catalog.getRecipeById(replacement.id));
const purgedState=plain(catalog.loadUserCatalogState());catalog.replaceUserCatalogState(purgedState);assert.equal(catalog.getRecipeById(previous.id),undefined);
accounts.activateAccountStorage('trash-other');assert.deepEqual(plain(catalog.loadPurgedRecipeIds()),[]);accounts.activateAccountStorage('replacement-test');assert(catalog.loadPurgedRecipeIds().includes(previous.id));
console.log('PASS trash: deletion restricted to trash, selected content and backups removed, remaining recipe preserved, deletion marker survives cloud roundtrip and stays account-scoped.');
