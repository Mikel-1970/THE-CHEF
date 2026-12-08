const ACTIVE='alm:active-account';
const isUserKey=(key:string)=>key.startsWith('chef:')||key.startsWith('the-chef:');
export const deviceCleanupKey=(userId:string)=>`alm:device-cleanup:${userId}`;
export const deviceCleanupCommittedKey=(userId:string)=>`alm:device-cleanup-committed:${userId}`;
export function isAccountCleanupPaused(userId?:string|null){
 if(!userId)return false;
 const expires=Number(localStorage.getItem(deviceCleanupKey(userId)));
 return Number.isFinite(expires)&&expires>Date.now();
}
export function renewAccountCleanup(userId:string){localStorage.setItem(deviceCleanupKey(userId),String(Date.now()+120000));}
export function pauseAccountCleanup(userId:string){
 if(localStorage.getItem(ACTIVE)!==userId)throw Error('La cuenta activa ha cambiado.');
 renewAccountCleanup(userId);
}
export function commitAccountCleanup(userId:string){
 if(!isAccountCleanupPaused(userId)||localStorage.getItem(ACTIVE)!==userId)throw Error('La preparación de la limpieza ha cambiado.');
 localStorage.setItem(deviceCleanupCommittedKey(userId),'1');
}
export function resumeAccountCleanup(userId:string){localStorage.removeItem(deviceCleanupKey(userId));localStorage.removeItem(deviceCleanupCommittedKey(userId));}
/** Keep each browser cache in a separate vault. Never import an anonymous legacy
 * cache into a signed-in account. Preserve it for explicit recovery instead. */
export function activateAccountStorage(userId?:string){
 const next=userId||'signed-out';
 const previous=localStorage.getItem(ACTIVE);
 if(previous===next)return;
 // Validate the destination before touching the current account's cache.
 const stored=localStorage.getItem(`alm:cache:${next}`);
 const data:Record<string,string>=stored?JSON.parse(stored):{};
 if(!data||Array.isArray(data)||typeof data!=='object'||Object.entries(data).some(([k,v])=>!isUserKey(k)||typeof v!=='string'))throw Error('La copia de esta cuenta necesita revisión. No se modifica la cuenta actual.');
 const snapshot:Record<string,string>={};
 for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i)!;if(isUserKey(k))snapshot[k]=localStorage.getItem(k)!;}
 // A confirmed device cleanup must not recreate the departing account's vault
 // during the sign-out render. The caller has already offered a complete export.
 if(Object.keys(snapshot).length&&!(previous&&isAccountCleanupPaused(previous)&&localStorage.getItem(deviceCleanupCommittedKey(previous))==='1'))localStorage.setItem(`alm:cache:${previous||'legacy-unassigned'}`,JSON.stringify(snapshot));
 for(const k of Object.keys(snapshot))localStorage.removeItem(k);
 for(let i=sessionStorage.length-1;i>=0;i--){const k=sessionStorage.key(i)!;if(isUserKey(k))sessionStorage.removeItem(k);}
 for(const[k,v]of Object.entries(data))localStorage.setItem(k,v);
 localStorage.setItem(ACTIVE,next);
 window.dispatchEvent(new Event('alm:account-change'));
}

export function accountCacheName(base:string){const account=localStorage.getItem(ACTIVE);if(isAccountCleanupPaused(account))throw Error('La limpieza local está en curso.');return `${base}:${account||'unassigned'}`;}
