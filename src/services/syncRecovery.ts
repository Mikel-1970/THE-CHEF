import type { UserStatePayload } from './userStateSync';

export type StateCopy = { state: UserStatePayload; revision: number };
export type StateConflict = { local: StateCopy; cloud: StateCopy };

export function serializeStateConflict(userId:string,copies:StateConflict):string{return JSON.stringify({format:'alm-state-recovery-v1',userId,createdAt:new Date().toISOString(),...copies});}

/** Persist both complete documents before any conflict resolution. Never replace an older backup. */
export function preserveStateConflict(userId: string, copies: StateConflict): string {
  const key = `alm:recovery:${userId}:${crypto.randomUUID()}`;
  const serialized = serializeStateConflict(userId,copies);
  localStorage.setItem(key, serialized);
  if (localStorage.getItem(key) !== serialized) throw Error('No se ha podido verificar la copia de recuperación. Se conservan las dos versiones sin sustituirlas.');
  return serialized;
}

export function changedStateFields(local: UserStatePayload, cloud: UserStatePayload): string[] {
  return [...new Set([...Object.keys(local), ...Object.keys(cloud)])]
    .filter(key => JSON.stringify(local[key as keyof UserStatePayload]) !== JSON.stringify(cloud[key as keyof UserStatePayload]));
}


/** localStorage has a small independent quota on iOS. Keep the same complete,
 * immutable backup in Cache Storage if that quota is exhausted. Never resolve
 * a conflict until a persistent copy has been written and read back. */
export async function preserveStateConflictSafely(userId:string,copies:StateConflict):Promise<string>{
 try{return preserveStateConflict(userId,copies)}catch(localError){
  if(typeof caches==='undefined')throw localError;
  const serialized=serializeStateConflict(userId,copies);
  const request=new Request(new URL(`/__alm-recovery/${encodeURIComponent(userId)}/${crypto.randomUUID()}`,location.origin));
  let timer:ReturnType<typeof setTimeout>|undefined;
  try{
   return await Promise.race([ (async()=>{
    const cache=await caches.open(`alm-account-recovery-v1:${userId}`);
    await cache.put(request,new Response(serialized,{headers:{'Content-Type':'application/json','Cache-Control':'no-store'}}));
    const stored=await cache.match(request);
    if(!stored||await stored.text()!==serialized)throw Error('No se ha podido verificar la copia de recuperación.');
    return serialized;
   })(),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error('No se ha podido completar la copia de recuperación a tiempo.')),12000)})]);
  }finally{if(timer!==undefined)clearTimeout(timer)}
 }
}
