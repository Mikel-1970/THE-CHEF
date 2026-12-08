import {PhotoSyncStatus} from './components/PhotoSyncStatus';
import { SyncConflictPanel } from './components/SyncConflictPanel';
import { preserveStateConflictSafely, serializeStateConflict, type StateConflict } from './services/syncRecovery';
import {activateAccountStorage,isAccountCleanupPaused,pauseAccountCleanup,resumeAccountCleanup,deviceCleanupKey} from './services/accountStorage';
import {waitForRecipePhotoSync,syncRecipePhotos} from './services/recipePhotoSync';
import {normalizeShoppingItem} from './utils/shoppingQuantity';
import {upsertShoppingListItem} from './utils/shoppingUpsert';
import { createContext, useContext, useEffect, useMemo, useState, useRef, type ReactNode } from 'react';
import type { CookingRequest, HistoryEntry, Proposal, Recipe, ShoppingListItem } from './domain/types';
import { defaultSettings, loadActiveSearch, loadFavorites, loadHistory, loadSavedRecipes, loadSettings, loadShoppingList, saveActiveSearch, saveFavorites, saveHistory, saveSavedRecipes, saveSettings, saveShoppingList, type AppSettings } from './services/storage';
import { useAuth } from './services/AuthContext';
import { ensureUserProfile, loadUserState, saveUserState, type UserStatePayload } from './services/userStateSync';
import { loadUserCatalogState, replaceUserCatalogState, storeImportedRecipeBatch } from './services/recipeCatalog';

interface AppState {
  pauseDeviceSync: () => Promise<void>; resumeDeviceSync: () => void;
  currentRequest: CookingRequest | null; proposals: Proposal[]; favorites: string[]; savedRecipes: string[]; history: HistoryEntry[]; settings: AppSettings; shoppingList: ShoppingListItem[];
  saveImportedRecipes: (recipes: Recipe[]) => void;
  replacePlanShopping: (items: ShoppingListItem[]) => void;
  setSearch: (request: CookingRequest, proposals: Proposal[]) => void; replaceProposals: (proposals: Proposal[]) => void; toggleFavorite: (recipeId: string) => void; toggleSavedRecipe: (recipeId: string) => void; recordRecipeView: (recipeId: string, recipeTitle: string) => void; removeHistoryEntry: (entryId: string) => void; removeRecipeFromLibrary: (recipeId: string) => void; updateSettings: (next: Partial<AppSettings>) => void; upsertShoppingItem: (item: ShoppingListItem) => void; removeShoppingItem: (id: string) => void; toggleShoppingItem: (id: string) => void; clearShoppingList: () => void;
}
const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [storageReady]=useState(() => {try{activateAccountStorage(user?.id);return true}catch{return false}});
  const initialSearch = useMemo(() => loadActiveSearch(), []);
  const [currentRequest, setCurrentRequest] = useState<CookingRequest | null>(initialSearch.request);
  const [proposals, setProposals] = useState<Proposal[]>(initialSearch.proposals);
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [savedRecipes, setSavedRecipes] = useState<string[]>(() => loadSavedRecipes());
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [shoppingList, setShoppingList] = useState<ShoppingListItem[]>(() => loadShoppingList().map(normalizeShoppingItem));
  const [hydratedUserId, setHydratedUserId] = useState<string>();

  const [syncMessage,setSyncMessage]=useState('');
  const [loadFailed,setLoadFailed]=useState(false);
  const [retry,setRetry]=useState(0);
  const revision=useRef(0), saving=useRef(false), conflict=useRef(false),alive=useRef(true), hydrating=useRef(true);
  const [copies,setCopies]=useState<StateConflict>();
  const [resolving,setResolving]=useState(false);
  const [cleanupElsewhere,setCleanupElsewhere]=useState(()=>isAccountCleanupPaused(user?.id));
  useEffect(()=>{const changed=(event:StorageEvent)=>{if(user&&event.key===deviceCleanupKey(user.id)){const paused=isAccountCleanupPaused(user.id);setCleanupElsewhere(paused);if(!paused)setRetry(value=>value+1);}};window.addEventListener('storage',changed);return()=>window.removeEventListener('storage',changed)},[user?.id]);
  useEffect(()=>{if(!cleanupElsewhere||!user)return;const check=()=>{if(!isAccountCleanupPaused(user.id)){setCleanupElsewhere(false);setRetry(value=>value+1);}};const timer=window.setInterval(check,2000);return()=>window.clearInterval(timer);},[cleanupElsewhere,user?.id]);
  const pendingKey=user ? `alm:pending:${user.id}` : '';
  const serializeState = (): UserStatePayload => ({ favorites, savedRecipes, history, settings, shoppingList, activeSearch: { request: currentRequest, proposals }, ...loadUserCatalogState(),tipReviews:loadTipReviews() });
  const latest=useRef<UserStatePayload>();latest.current=serializeState();
  const persist=useRef<()=>Promise<void>>(async()=>{});
  useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);
  persist.current=async()=>{
    if(!storageReady||!alive.current||!user||isAccountCleanupPaused(user.id)||hydratedUserId!==user.id||hydrating.current||saving.current||conflict.current||!latest.current)return;
    saving.current=true;
    const snapshot=latest.current;
    try{
      localStorage.setItem(pendingKey,JSON.stringify({state:snapshot,revision:revision.current}));
      const next=await saveUserState(user.id,snapshot,revision.current);
      if(!alive.current)return;
      revision.current=next;
      if(isAccountCleanupPaused(user.id))return;
      if(JSON.stringify(latest.current)===JSON.stringify(snapshot)){localStorage.removeItem(pendingKey);setSyncMessage('');window.dispatchEvent(new CustomEvent('chef:catalog-sync',{detail:'synced'}));}
      else {localStorage.setItem(pendingKey,JSON.stringify({state:latest.current,revision:next}));window.setTimeout(()=>void persist.current(),0);}
    }catch(error){
      if(!alive.current||isAccountCleanupPaused(user.id))return;
      if(['40001','PT409'].includes((error as {code?:string}).code??'')){
        conflict.current=true;setSyncMessage('Hay dos versiones de tus datos. Revisa las diferencias antes de continuar.');
        try{const remote=await loadUserState(user.id);if(alive.current&&remote&&latest.current){const pair={local:{state:latest.current,revision:revision.current},cloud:remote};await preserveStateConflictSafely(user.id,pair);if(alive.current)setCopies(pair);}}catch{setSyncMessage('La copia local sigue intacta. No se ha podido preparar la comparación; reintenta cuando haya conexión o espacio disponible.');}
      }
      else setSyncMessage('No se han guardado los últimos cambios en la nube. Se conservan en este dispositivo y se reintentará al recuperar la conexión.');
    }finally{saving.current=false;}
  };
  useEffect(()=>{
    let current=true;
    if(!storageReady||!user||isAccountCleanupPaused(user.id))return;
    hydrating.current=true;setHydratedUserId(undefined);setLoadFailed(false);setSyncMessage('');
    void(async()=>{let phase='profile';try{
      await ensureUserProfile(String(user.user_metadata?.display_name??'').slice(0,120),String(user.user_metadata?.avatar_emoji??'dachshund').slice(0,80));
      phase='read';
      const remote=await loadUserState(user.id);
      if(!current||isAccountCleanupPaused(user.id))return;
      revision.current=remote?.revision??0;
      let data=remote?.state;
      phase='pending';
      const pending=localStorage.getItem(pendingKey);
      if(pending){const cached=JSON.parse(pending) as {state:UserStatePayload;revision:number};
        if(!cached?.state||typeof cached.state!=='object'||Array.isArray(cached.state)||!Number.isSafeInteger(cached.revision)||cached.revision<0)throw Error('Invalid pending copy');
        if(!remote&&cached.revision!==0)throw Error('Missing remote copy');
        if(cached.revision===revision.current){data=cached.state;}
        else if(remote){
          const pair={local:cached,cloud:remote};
          conflict.current=true;revision.current=cached.revision;setCopies(pair);
          phase='backup';await preserveStateConflictSafely(user.id,pair);
          if(!current||isAccountCleanupPaused(user.id))return;
          data=cached.state;
          setSyncMessage('Hay dos versiones de tus datos. Se muestra tu copia local sin enviarla a la nube. Revisa las diferencias.');
        }
      }
      phase='cache';
      setFavorites(Array.isArray(data?.favorites)?data.favorites:[]);
      setSavedRecipes(Array.isArray(data?.savedRecipes)?data.savedRecipes:[]);
      setHistory(Array.isArray(data?.history)?data.history:[]);
      setShoppingList(Array.isArray(data?.shoppingList)?data.shoppingList.map(normalizeShoppingItem):[]);
      setCurrentRequest(data?.activeSearch?.request??null);setProposals(Array.isArray(data?.activeSearch?.proposals)?data.activeSearch.proposals:[]);
      const {loginPassword:ignored,...safeSettings}=data?.settings??{};
      void ignored;
      setSettings({...defaultSettings,displayName:String(user.user_metadata?.display_name??'').slice(0,120),...safeSettings,loginUser:user.email??''});
      replaceUserCatalogState(data);
      localStorage.setItem('chef:tip-reviews:v2',JSON.stringify(data?.tipReviews??{}));
      hydrating.current=false;setHydratedUserId(user.id);
      if(!conflict.current)setSyncMessage('');
    }catch(error){if(current){
      setLoadFailed(true);
      const name=error&&typeof error==='object'&&'name' in error?String(error.name):'';
      const detail=phase==='backup'?'Los datos de la nube se han leído, pero no se ha podido guardar la copia de recuperación. Puedes comparar y descargar ambas copias.':phase==='pending'?'No se ha podido leer la copia pendiente de este dispositivo. Se conserva para recuperarla.':phase==='cache'?'Los datos de la nube se han leído, pero no se han podido preparar en este dispositivo.': 'No se ha podido completar la lectura de tu cuenta. Reintenta cuando tengas conexión.';
      const storageHint=['QuotaExceededError','NS_ERROR_DOM_QUOTA_REACHED'].includes(name)?' El almacenamiento de este navegador está lleno.':'';
      setSyncMessage(detail+storageHint+' La sincronización sigue detenida para proteger tus datos.');
    }}})();
    return()=>{current=false};
  },[user?.id,retry]);
  useEffect(()=>{
    if(!user||isAccountCleanupPaused(user.id)||hydrating.current||hydratedUserId!==user.id)return;
    try{
      localStorage.setItem(pendingKey,JSON.stringify({state:latest.current,revision:revision.current}));
      saveFavorites(favorites);saveSavedRecipes(savedRecipes);saveHistory(history);saveSettings(settings);saveShoppingList(shoppingList);saveActiveSearch(currentRequest,proposals);
    }catch{setSyncMessage('No se han podido conservar los cambios en este dispositivo. No cierres la app; libera espacio antes de continuar.');return;}
    if(conflict.current){setCopies(current=>current?{...current,local:{state:latest.current!,revision:current.local.revision}}:current);return;}
    const timer=window.setTimeout(()=>void persist.current(),300);
    return()=>window.clearTimeout(timer);
  },[user?.id,hydratedUserId,currentRequest,proposals,favorites,savedRecipes,history,settings,shoppingList]);
  useEffect(()=>{
    const reconnect=()=>{if(user&&isAccountCleanupPaused(user.id))return;if(user&&hydratedUserId!==user.id)setRetry(x=>x+1);else void persist.current()};
    const catalog=()=>{
      if(user&&isAccountCleanupPaused(user.id))return;
      latest.current=serializeState();
      if(user&&!hydrating.current&&hydratedUserId===user.id){
        try{localStorage.setItem(pendingKey,JSON.stringify({state:latest.current,revision:revision.current}));
          if(conflict.current)setCopies(current=>current?{...current,local:{state:latest.current!,revision:current.local.revision}}:current);
        }catch{setSyncMessage('No hay espacio para conservar los últimos cambios. No cierres la app; libera espacio antes de continuar.');return;}
      }
      void persist.current();
    };
    window.addEventListener('online',reconnect);window.addEventListener('chef:user-data-changed',catalog);
    return()=>{window.removeEventListener('online',reconnect);window.removeEventListener('chef:user-data-changed',catalog)};
  },[user?.id,hydratedUserId,currentRequest,proposals,favorites,savedRecipes,history,settings,shoppingList]);
  const resolveConflict=async(choice:'local'|'cloud')=>{
    if(!user||isAccountCleanupPaused(user.id)||!copies||resolving||!latest.current||hydratedUserId!==user.id)return;
    setResolving(true);
    try{
      const remote=await loadUserState(user.id);
      if(!alive.current||!remote)return;
      const pair={local:{state:latest.current,revision:copies.local.revision},cloud:remote};
      await preserveStateConflictSafely(user.id,pair);
      if(!alive.current)return;
      if(remote.revision!==copies.cloud.revision){setCopies(pair);setSyncMessage('La nube ha vuelto a cambiar. Revisa la comparación actualizada antes de elegir.');return;}
      if(choice==='local'){
        const next=await saveUserState(user.id,pair.local.state,remote.revision);
        if(!alive.current)return;
        revision.current=next;
        // Edits made while the request was in flight remain pending at the new revision.
        localStorage.setItem(pendingKey,JSON.stringify({state:latest.current,revision:next}));
        conflict.current=false;setCopies(undefined);setSyncMessage('');
        window.setTimeout(()=>void persist.current(),0);
      }else{
        // Backups are verified above before removing the pending record or hydrating cloud.
        localStorage.removeItem(pendingKey);conflict.current=false;setCopies(undefined);setRetry(x=>x+1);
      }
    }catch{setSyncMessage('No se ha podido resolver el conflicto. Las copias se conservan; no se sustituye tu trabajo.');}
    finally{if(alive.current)setResolving(false);}
  };
  const pauseDeviceSync=async()=>{
    if(!user||hydratedUserId!==user.id||hydrating.current||resolving)throw Error('Espera a que termine la sincronización de la cuenta.');
    if(isAccountCleanupPaused(user.id))throw Error('Ya se está preparando una limpieza local de esta cuenta en otra pestaña.');
    pauseAccountCleanup(user.id);
    try{
      const deadline=Date.now()+35000;
      while(saving.current){if(Date.now()>deadline)throw Error('La sincronización sigue ocupada. Inténtalo de nuevo.');await new Promise(resolve=>window.setTimeout(resolve,50));}
      await waitForRecipePhotoSync(user.id);
      if(!alive.current||localStorage.getItem('alm:active-account')!==user.id)throw Error('La cuenta activa ha cambiado.');
      // Include in-memory edits and the revision returned by any completed save.
      localStorage.setItem(pendingKey,JSON.stringify({state:latest.current,revision:revision.current}));
    }catch(error){resumeAccountCleanup(user.id);throw error;}
  };
  const resumeDeviceSync=()=>{if(!user)return;resumeAccountCleanup(user.id);void persist.current();void syncRecipePhotos();};
  const exportCopies=()=>{
    if(!user||!copies||!latest.current)return;
    try{
      const data=serializeStateConflict(user.id,{...copies,local:hydratedUserId===user.id?{state:latest.current,revision:copies.local.revision}:copies.local});
      const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));
      const link=document.createElement('a');link.href=url;link.download='a-la-mesa-recuperacion.json';link.click();window.setTimeout(()=>URL.revokeObjectURL(url),30000);
    }catch{setSyncMessage('No se ha podido preparar el respaldo. Las versiones siguen sin sustituirse.');}
  };

  useEffect(() => { const fontSizes: Record<AppSettings['fontScale'], string> = { normal: '16px', large: '18px', xlarge: '20px' }; document.documentElement.style.fontSize = fontSizes[settings.fontScale]; }, [settings.fontScale]);

  useEffect(() => {
    const media=window.matchMedia('(prefers-color-scheme: dark)');
    const apply=()=>{document.documentElement.dataset.theme=settings.theme==='dark'||((!settings.theme||settings.theme==='auto')&&media.matches)?'dark':'light'};
    apply();media.addEventListener('change',apply);return()=>media.removeEventListener('change',apply);
  },[settings.theme]);
  const setSearch = (request: CookingRequest, nextProposals: Proposal[]) => {
    setCurrentRequest(request); setProposals(nextProposals); saveActiveSearch(request, nextProposals);
    const label = request.mode === 'pantry' ? (request.pantryIngredients ?? []).map(i => i.name).join(', ') : request.desireText || 'Búsqueda por preferencias';
    const entry: HistoryEntry = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), label, kind: 'search', mode: request.mode, request };
    setHistory(current => { const next = [entry, ...current].slice(0, 30); saveHistory(next); return next; });
  };
  const replaceProposals = (nextProposals: Proposal[]) => { setProposals(nextProposals); saveActiveSearch(currentRequest, nextProposals); };
  const toggleFavorite = (recipeId: string) => setFavorites(current => { const next = current.includes(recipeId) ? current.filter(id => id !== recipeId) : [recipeId, ...current]; saveFavorites(next); return next; });
  const toggleSavedRecipe = (recipeId: string) => setSavedRecipes(current => { const next = current.includes(recipeId) ? current.filter(id => id !== recipeId) : [recipeId, ...current]; saveSavedRecipes(next); return next; });

  const saveImportedRecipes = (recipes: Recipe[]) => {
    if (!user || isAccountCleanupPaused(user.id) || hydratedUserId !== user.id || hydrating.current || localStorage.getItem('alm:active-account') !== user.id) {
      throw Error('La cuenta aún no está lista para importar.');
    }
    if (conflict.current) throw Error('Resuelve primero el conflicto de sincronización de la cuenta.');
    const before = loadSavedRecipes();
    const saved = [...new Set([...recipes.map(recipe => recipe.id), ...before, ...savedRecipes])];
    storeImportedRecipeBatch(recipes, librarySnapshots => {
      if (recipes.some(recipe => !librarySnapshots.some(item => item.id === recipe.id))) {
        throw Error('No se han podido comprobar todas las fichas del lote.');
      }
      const state = {...serializeState(), librarySnapshots, savedRecipes:saved};
      // Leave headroom for PostgreSQL's JSON representation and subsequent edits.
      if (new TextEncoder().encode(JSON.stringify(state)).length > 1_700_000) {
        throw Error('El lote superaría el espacio de sincronización de esta cuenta. Reduce el número de fichas.');
      }
      saveSavedRecipes(saved);
      try {
        localStorage.setItem(pendingKey, JSON.stringify({state, revision:revision.current}));
      } catch (error) {
        saveSavedRecipes(before);
        throw error;
      }
      latest.current=state;
      setSavedRecipes(saved);
    });
  };

  const recordRecipeView = (recipeId: string, recipeTitle: string) => {
    const entry: HistoryEntry = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), label: recipeTitle, kind: 'recipe', recipeId, mode: currentRequest?.mode };
    setHistory(current => { const next = [entry, ...current.filter(item => !(item.kind === 'recipe' && item.recipeId === recipeId))].slice(0, 30); saveHistory(next); return next; });
    // La compra general permanece; solo se descartan pendientes automáticos de otra receta.
    setShoppingList(current => {
      const next = current.filter(item => !item.recipeId || item.recipeId === recipeId);
      if (next.length !== current.length) saveShoppingList(next);
      return next.length === current.length ? current : next;
    });
  };
  const removeHistoryEntry = (entryId: string) => setHistory(current => { const next = current.filter(item => item.id !== entryId); saveHistory(next); return next; });
  const removeRecipeFromLibrary = (recipeId: string) => { setSavedRecipes(current => { const next = current.filter(id => id !== recipeId); saveSavedRecipes(next); return next; }); setFavorites(current => { const next = current.filter(id => id !== recipeId); saveFavorites(next); return next; }); };
  const updateSettings = (next: Partial<AppSettings>) => { const merged = { ...settings, ...next }; setSettings(merged); saveSettings(merged); };

  const upsertShoppingItem = (item: ShoppingListItem) => {
    setShoppingList(current => {
      const next = upsertShoppingListItem(current, item);
      saveShoppingList(next);
      return next;
    });
  };
  const removeShoppingItem = (id: string) => setShoppingList(current => { if (!current.some(item => item.id === id)) return current; const next = current.filter(item => item.id !== id); saveShoppingList(next); return next; });
  const toggleShoppingItem = (id: string) => setShoppingList(current => { const next = current.map(item => item.id === id ? { ...item, checked: !item.checked } : item); saveShoppingList(next); return next; });
  const replacePlanShopping = (items: ShoppingListItem[]) => setShoppingList(current => { const next = [...current.filter(i => !i.id.startsWith('meal-plan:')), ...items.map(normalizeShoppingItem)]; saveShoppingList(next); return next; });
  const clearShoppingList = () => { setShoppingList([]); saveShoppingList([]); };

  const value = useMemo(() => ({ pauseDeviceSync, resumeDeviceSync, currentRequest, proposals, favorites, savedRecipes, history, settings, shoppingList, setSearch, replaceProposals, toggleFavorite, toggleSavedRecipe, saveImportedRecipes, recordRecipeView, removeHistoryEntry, removeRecipeFromLibrary, updateSettings, upsertShoppingItem, removeShoppingItem, toggleShoppingItem, clearShoppingList, replacePlanShopping }), [currentRequest, proposals, favorites, savedRecipes, history, settings, shoppingList, user, hydratedUserId, resolving]);
  return <AppContext.Provider value={value}>{!storageReady?<p role="alert">No se puede preparar un almacenamiento seguro en este dispositivo. Libera espacio o permite el almacenamiento y vuelve a abrir la aplicación.</p>:<>{syncMessage&&<div role="alert" className="settings-message-card"><p>{syncMessage}</p><button type="button" disabled={resolving} onClick={()=>{if(!saving.current)setRetry(x=>x+1)}}>Releer cuenta</button></div>}{copies&&<SyncConflictPanel copies={copies} busy={resolving} canResolve={hydratedUserId===user?.id} onChoose={choice=>void resolveConflict(choice)} onExport={exportCopies}/>} {cleanupElsewhere?<p role="status">Se está preparando la limpieza local de esta cuenta en otra pestaña. Espera a que termine o se cancele.</p>:user&&hydratedUserId!==user.id?(!loadFailed&&<p role="status">Cargando tus datos de forma segura…</p>):<>{user&&<PhotoSyncStatus/>}{children}</>}</>}</AppContext.Provider>;
}
export function useApp() { const ctx = useContext(AppContext); if (!ctx) throw new Error('useApp must be used inside AppProvider'); return ctx; }

function loadTipReviews():Record<string,string>{try{const v=JSON.parse(localStorage.getItem('chef:tip-reviews:v2')||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch{return {}}}
