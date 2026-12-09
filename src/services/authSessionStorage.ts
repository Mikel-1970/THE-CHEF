type LogoutResult = { error: { status?: number } | null };
function sessionIdentity(token: unknown): { userId: string; sessionId: string } | null {
  if(typeof token!=='string')return null;
  try{
    const encoded=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
    const payload=JSON.parse(atob(encoded+'='.repeat((4-encoded.length%4)%4)));
    return typeof payload.sub==='string'&&typeof payload.session_id==='string'&&/^[a-f0-9-]{36}$/i.test(payload.session_id)?{userId:payload.sub,sessionId:payload.session_id}:null;
  }catch{return null;}
}
const closedSessionKey=(sessionId:string)=>`alm:closed-auth-session:${sessionId}`;

/** Use the SDK's public storage interface to serialize session mutations across
 * tabs. Ordinary Auth still works without Web Locks; destructive cleanup does not. */
export function createAuthSessionStorage(storageKey: string) {
  const lockName = `alm:session-storage:${storageKey}`;
  const locks = () => typeof navigator !== 'undefined' ? navigator.locks : undefined;
  const locked = async <T>(action: () => T | Promise<T>): Promise<T> => {
    const manager = locks();
    return manager ? await manager.request(lockName, { mode: 'exclusive' }, action) : await action();
  };
  const storage = {
    getItem: (key: string) => locked(() => {
      const value=localStorage.getItem(key);
      if(key===storageKey&&value){
        try{const identity=sessionIdentity(JSON.parse(value)?.access_token);if(identity&&localStorage.getItem(closedSessionKey(identity.sessionId))==='1')return null;}catch{/* Preserve the SDK's handling of an invalid record. */}
      }
      return value;
    }),
    setItem: (key: string, value: string) => locked(() => {
      if(key===storageKey){
        let identity:ReturnType<typeof sessionIdentity>=null;
        try{identity=sessionIdentity(JSON.parse(value)?.access_token);}catch{/* The SDK validates its own session serialization. */}
        if(identity&&localStorage.getItem(closedSessionKey(identity.sessionId))==='1')throw Error('Esta sesión ya se ha cerrado. Vuelve a iniciar sesión.');
      }
      localStorage.setItem(key, value);
    }),
    removeItem: (key: string) => locked(() => localStorage.removeItem(key)),
  };
  const changed = () => Error('La sesión ha cambiado. No se cerrará otra cuenta ni se eliminarán sus datos.');

  async function removeExpectedSession(userId: string, accessToken: string, revoke: (token: string) => Promise<LogoutResult>, clearAccountData: () => Promise<void>) {
    const manager = locks();
    if (!manager) throw Error('Este navegador no permite completar esta limpieza con seguridad. No se han eliminado datos. Prueba en un navegador actualizado.');
    await manager.request(lockName, { mode: 'exclusive' }, async () => {
      const before = localStorage.getItem(storageKey);
      let session: { user?: { id?: string }; access_token?: string } | null;
      try { session = before ? JSON.parse(before) : null; } catch { throw changed(); }
      if (!accessToken || session?.user?.id !== userId || session.access_token !== accessToken || localStorage.getItem('alm:active-account') !== userId) throw changed();
      const identity=sessionIdentity(accessToken);
      if(!identity||identity.userId!==userId)throw Error('No se puede identificar de forma segura la sesión seleccionada. No se han eliminado datos. Vuelve a iniciar sesión.');
      // This public API revokes exactly the captured JWT. Unlike client.signOut,
      // it never reads or removes whichever session is current after the await.
      const { error } = await revoke(accessToken);
      if (error && ![401, 403, 404].includes(error.status ?? 0)) throw Error('No se ha podido cerrar la sesión seleccionada. No se han eliminado datos. Comprueba la conexión e inténtalo de nuevo.');
      // A refresh already in flight can save a rotated token after logout.
      // Its session_id stays the same; a genuine new login receives a new one.
      localStorage.setItem(closedSessionKey(identity.sessionId),'1');
      // Also detect a tab still running an older app version without this adapter.
      if (localStorage.getItem(storageKey) !== before || localStorage.getItem('alm:active-account') !== userId) throw changed();
      localStorage.removeItem(storageKey);
      const userKey = `${storageKey}-user`, userValue = localStorage.getItem(userKey);
      if (userValue) {
        try { const data = JSON.parse(userValue); if (data?.user?.id === userId || data?.id === userId) localStorage.removeItem(userKey); } catch { /* An unidentified record is not attributed to this account. */ }
      }
      // Keep other tabs' Auth writes queued until this account's caches are gone.
      await clearAccountData();
    });
  }
  return { storage, removeExpectedSession };
}
