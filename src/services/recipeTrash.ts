import {loadRemovedLibraryRecipeIds,loadPurgedRecipeIds} from './recipeCatalog';
/** Account-local deletion tombstones synchronize with the ordinary user catalog. */
export function permanentlyDeleteRecipes(ids:string[]):string[]{
 const removed=loadRemovedLibraryRecipeIds();
 if(!ids.length||ids.some(id=>!removed.includes(id)))throw Error('Solo se pueden eliminar recetas que estén en la papelera.');
 const selected=new Set(ids),next=removed.filter(id=>!selected.has(id));
 const entries=new Map<string,string>();
 for(const key of ['the-chef:external-recipes:v1','the-chef:library-recipe-snapshots:v1']){
  const value=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(value))throw Error('No se puede comprobar el catálogo. No se elimina.');
  entries.set(key,JSON.stringify(value.filter(r=>!selected.has(r.id))));
 }
 const backupKey='chef:import-replacement-backups:v1';const backups=JSON.parse(localStorage.getItem(backupKey)||'{}');
 if(!backups||Array.isArray(backups)||typeof backups!=='object')throw Error('No se puede comprobar la papelera. No se elimina.');
 for(const id of ids)delete backups[id];entries.set(backupKey,JSON.stringify(backups));
 entries.set('chef:purged-recipes:v1',JSON.stringify([...new Set([...loadPurgedRecipeIds(),...ids])]));
 entries.set('chef:removed-library-recipes:v1',JSON.stringify(next));
 const metadataKey='chef:recipe-metadata-overrides:v1';const metadata=JSON.parse(localStorage.getItem(metadataKey)||'{}');for(const id of ids)delete metadata[id];entries.set(metadataKey,JSON.stringify(metadata));
 const before=new Map([...entries.keys()].map(key=>[key,localStorage.getItem(key)]));
 try{for(const [key,value]of entries)localStorage.setItem(key,value);}
 catch(error){for(const [key,value]of before){try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);}catch{}}throw error;}
 try{const active=JSON.parse(sessionStorage.getItem('the-chef:active-recipe:v1')||'null');if(active&&selected.has(active.id))sessionStorage.removeItem('the-chef:active-recipe:v1');}catch{}
 window.dispatchEvent(new Event('chef:user-data-changed'));return next;
}
