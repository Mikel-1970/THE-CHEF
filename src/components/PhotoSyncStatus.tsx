import {useEffect,useState} from 'react';
import {startRecipePhotoSync,syncRecipePhotos,type PhotoSyncStatus as Status} from '../services/recipePhotoSync';
export function PhotoSyncStatus(){
 const [status,setStatus]=useState<Status>('syncing');
 useEffect(()=>{
  const account=localStorage.getItem('alm:active-account');
  const update=(event:Event)=>{const detail=(event as CustomEvent).detail;if(detail.accountId===account)setStatus(detail.status)};
  window.addEventListener('chef:photo-sync-status',update);const stop=startRecipePhotoSync();
  return()=>{stop();window.removeEventListener('chef:photo-sync-status',update)};
 },[]);
 if(status==='synced')return null;
 return <div className="settings-message-card" role="status"><p>{status==='pending'?'Hay fotos pendientes de sincronizar. Se conservan en este dispositivo y se reintentará al recuperar la conexión.':'Sincronizando fotos…'}</p>{status==='pending'&&<button type="button" onClick={()=>void syncRecipePhotos()}>Reintentar fotos</button>}</div>;
}
