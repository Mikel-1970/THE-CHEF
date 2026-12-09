import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';import assert from 'node:assert/strict';
const code=ts.transpileModule(fs.readFileSync('src/AppContext.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
async function scenario({readFails=false,writeConflict=false,conflictCode='40001',pendingConflict=false,backupFails=false,resolveChoice,advanceCloud=false,deviceCleanup=false}={}){
 let slots=[],cursor=0,effects=[],dependencies=[],writes=[],timers=[],readAttempts=0,backups=0,tree,exportBlob;
 const map=new Map(),listeners=new Map();
 const localStorage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
 const react={createContext:()=>({Provider:'Provider'}),useContext:()=>null,useMemo:f=>f(),useRef:value=>{const i=cursor++;if(!(i in slots))slots[i]={current:value};return slots[i]},
 useState:initial=>{const i=cursor++;if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial;return [slots[i],value=>{slots[i]=typeof value==='function'?value(slots[i]):value}]},
 useEffect:(f,deps)=>{const i=cursor++;if(!dependencies[i]||deps.some((v,j)=>!Object.is(v,dependencies[i][j]))){dependencies[i]=deps;effects.push(f)}}};
 const settings={displayName:'',avatarEmoji:'dachshund',fontScale:'normal',theme:'light'};
 const storage={defaultSettings:settings,loadActiveSearch:()=>({request:null,proposals:[]}),loadFavorites:()=>['stale-A'],loadSavedRecipes:()=>[],loadHistory:()=>[],loadSettings:()=>settings,loadShoppingList:()=>[]};
 for(const k of ['saveFavorites','saveSavedRecipes','saveHistory','saveSettings','saveShoppingList','saveActiveSearch'])storage[k]=()=>{};
 const modules={'./components/PhotoSyncStatus':{PhotoSyncStatus:()=>null},'./components/SyncConflictPanel':{SyncConflictPanel:()=>null},'./services/syncRecovery':{serializeStateConflict:(_id,copies)=>JSON.stringify(copies),preserveStateConflictSafely:async()=>{backups++;if(backupFails)throw Error('quota');return 'backup'}},react,'react/jsx-runtime':{jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})},'./services/accountStorage':{activateAccountStorage:()=>{},isAccountCleanupPaused:id=>map.has('alm:device-cleanup:'+id),pauseAccountCleanup:id=>map.set('alm:device-cleanup:'+id,'1'),resumeAccountCleanup:id=>map.delete('alm:device-cleanup:'+id),deviceCleanupKey:id=>'alm:device-cleanup:'+id},'./services/recipePhotoSync':{waitForRecipePhotoSync:async()=>{},syncRecipePhotos:async()=>{}},'./utils/shoppingQuantity':{normalizeShoppingItem:x=>x},'./services/storage':storage,
 './services/AuthContext':{useAuth:()=>({user:{id:'B',email:'b@example.test'}})},
 './services/userStateSync':{ensureUserProfile:async()=>({}),loadUserState:async()=>{readAttempts++;if(readFails)throw Error('offline');return {state:{favorites:['B-real'],savedRecipes:[],history:[],shoppingList:[],settings},revision:advanceCloud&&readAttempts>1?9:7}},saveUserState:async(id,state,revision)=>{writes.push({id,state,revision});if(writeConflict)throw {code:conflictCode};return 8}},
 './services/recipeCatalog':{loadUserCatalogState:()=>({externalRecipes:[],librarySnapshots:[],removedLibraryRecipeIds:['hidden-B'],customDishTypes:[{name:'Tipo B',recipeIds:['B-recipe']}],recipeTypeOverrides:{'B-recipe':'Tipo B'}}),replaceUserCatalogState:()=>{}}};
 const shoppingExports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/utils/shoppingUpsert.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:shoppingExports,require:n=>{if(n==='./shoppingQuantity')return modules['./utils/shoppingQuantity'];throw Error(n)}});modules['./utils/shoppingUpsert']=shoppingExports;
 const exports={};vm.runInNewContext(code,{exports,require:n=>{if(!(n in modules))throw Error(n);return modules[n]},console,localStorage,Blob,URL:{createObjectURL:blob=>{exportBlob=blob;return 'blob:test'},revokeObjectURL:()=>{}},CustomEvent:class{constructor(type,init){this.type=type;this.detail=init.detail}},document:{createElement:()=>({click:()=>{}}),documentElement:{style:{},dataset:{}}},window:{dispatchEvent:()=>{},setTimeout:f=>{timers.push(f);return timers.length},clearTimeout:()=>{},addEventListener:(name,f)=>listeners.set(name,f),removeEventListener:()=>{},matchMedia:()=>({matches:false,addEventListener:()=>{},removeEventListener:()=>{}})}});
 if(pendingConflict)map.set('alm:pending:B',JSON.stringify({state:{favorites:['B-local-pending'],savedRecipes:[],history:[],shoppingList:[],settings},revision:6}));
 const render=()=>{cursor=0;tree=exports.AppProvider({children:null});const queue=effects;effects=[];queue.forEach(f=>f());};
 render();await new Promise(r=>setImmediate(r));render();const queue=timers;timers=[];for(const f of queue)await f();await new Promise(r=>setImmediate(r));render();
 if(pendingConflict){assert.equal(writes.length,0);assert.match(map.get('alm:pending:B'),/B-local-pending/);assert.equal(JSON.parse(map.get('alm:pending:B')).revision,6,'a conflict must not relabel unsaved local data with the cloud revision');listeners.get('online')();await new Promise(r=>setImmediate(r));assert.equal(writes.length,0);assert.ok(slots.some(v=>Array.isArray(v)&&v[0]==='B-local-pending')||backupFails,'local pending remains displayed unless backup failed and hydration is blocked');}
 else if(readFails){assert.equal(writes.length,0);assert.equal(map.has('alm:pending:B'),false);}
 else{assert.equal(writes.length,1);assert.equal(writes[0].id,'B');assert.equal(writes[0].state.favorites[0],'B-real');assert.equal(writes[0].revision,7);assert.equal(writes[0].state.removedLibraryRecipeIds[0],'hidden-B');assert.equal(writes[0].state.customDishTypes[0].name,'Tipo B');assert.equal(writes[0].state.recipeTypeOverrides['B-recipe'],'Tipo B');}
 if(resolveChoice){
  const find=node=>{if(!node)return;if(Array.isArray(node)){for(const n of node){const hit=find(n);if(hit)return hit;}}else if(node.props){if(node.props.copies&&node.props.onChoose)return node;return find(node.props.children);}};
  const panel=find(tree);assert.ok(panel,'comparison available');
  panel.props.onChoose(resolveChoice);await new Promise(r=>setImmediate(r));render();
  assert.ok(backups>=2,'both copies backed up before resolution');
  if(advanceCloud){assert.equal(writes.length,0,'new cloud revision requires another explicit review');assert.ok(find(tree));}
  else if(resolveChoice==='local'){assert.equal(writes.length,1);assert.equal(writes[0].state.favorites[0],'B-local-pending');assert.equal(writes[0].revision,7);}
  else{assert.equal(writes.length,0,'choosing cloud never writes local over remote');await new Promise(r=>setImmediate(r));render();assert.ok(slots.some(v=>Array.isArray(v)&&v[0]==='B-real'));}
 }
 if(writeConflict){assert.equal(map.has('alm:pending:B'),true);listeners.get('online')();await new Promise(r=>setImmediate(r));assert.equal(writes.length,1);}
 else if(!readFails&&!pendingConflict)assert.equal(map.has('alm:pending:B'),false);
 if(readFails||backupFails){const printed=JSON.stringify(tree);assert(!printed.includes('Cargando tus datos de forma segura'),'a failed load must not keep an infinite loading status');if(backupFails&&pendingConflict){
   assert(printed.includes('copias'),'conflict remains available for comparison/export even if backup fails');
   const findPanel=n=>!n?undefined:Array.isArray(n)?n.map(findPanel).find(Boolean):n.props?.copies?n:findPanel(n.props?.children);
   const panel=findPanel(tree);assert(panel);assert.equal(panel.props.canResolve,false,'cannot choose a stale pre-hydration state');
   panel.props.onExport();assert.equal(JSON.parse(await exportBlob.text()).local.state.favorites[0],'B-local-pending','export uses complete pending copy, not stale active cache');
   await panel.props.onChoose('local');assert.equal(writes.length,0,'blocked hydration cannot overwrite cloud');
  }}
 if(deviceCleanup){
   map.set('alm:active-account','B');
   const before=writes.length;
   await tree.props.value.pauseDeviceSync();
   assert(map.has('alm:device-cleanup:B'));assert(map.has('alm:pending:B'));
   listeners.get('online')();listeners.get('chef:user-data-changed')();
   await new Promise(r=>setImmediate(r));assert.equal(writes.length,before,'paused state sync never writes cloud');
   const preserved=JSON.parse(map.get('alm:pending:B'));assert.equal(preserved.state.favorites[0],'B-real');assert.equal(preserved.revision,8);
   tree.props.value.resumeDeviceSync();await new Promise(r=>setImmediate(r));
   assert.equal(map.has('alm:device-cleanup:B'),false);assert.equal(writes.length,before+1,'cancelled cleanup resumes sync');
 }
 return {readFails,writeConflict,writes:writes.length,readAttempts};
}
console.log(JSON.stringify({scenarios:[await scenario({deviceCleanup:true}),await scenario({readFails:true}),await scenario(),await scenario({writeConflict:true}),await scenario({writeConflict:true,conflictCode:'PT409'}),await scenario({pendingConflict:true}),await scenario({pendingConflict:true,backupFails:true}),await scenario({pendingConflict:true,resolveChoice:'local'}),await scenario({pendingConflict:true,resolveChoice:'cloud'}),await scenario({pendingConflict:true,resolveChoice:'local',advanceCloud:true})]},null,2));
