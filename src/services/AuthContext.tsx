import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, RECOVERY_KEY, AUTH_STORAGE_KEY } from './supabaseClient';
import { BrandMark } from '../components/BrandMark';
import { canStartAsGuest, startAuthBootstrap } from './authBootstrap';

type AuthState = { session: Session | null; user: User | null; loading: boolean; recovery:boolean; finishRecovery:()=>void };
const Context = createContext<AuthState>({ session: null, user: null, loading: true,recovery:false,finishRecovery:()=>{} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const [session, setSession] = useState<Session | null>(null);
  const [recovery,setRecovery]=useState(()=>{try{return sessionStorage.getItem(RECOVERY_KEY)==='1'}catch{return false}});
  const finishRecovery=()=>{try{sessionStorage.removeItem(RECOVERY_KEY)}catch{/* Recovery can finish even if browser storage is unavailable. */}setRecovery(false)};
  const [startAsGuest] = useState(() => canStartAsGuest(AUTH_STORAGE_KEY, RECOVERY_KEY));
  const [loading, setLoading] = useState(!startAsGuest);
  const [startupIssue, setStartupIssue] = useState<string | null>(null);
  useEffect(() => {
    const bootstrap = startAuthBootstrap(supabase.auth, {
      startAsGuest,
      onSession: setSession,
      onSettled: () => setLoading(false),
      onIssue: setStartupIssue,
      onRecovery: () => {
        try { sessionStorage.setItem(RECOVERY_KEY, '1'); } catch { /* Keep recovery available in this tab. */ }
        setRecovery(true);
      },
    });
    const storageChanged=(event:StorageEvent)=>{
      if(event.key!==AUTH_STORAGE_KEY&&event.key!==null)return;
      // Device cleanup removes the captured session through the public adapter.
      // Re-read after the shared lock instead of broadcasting a stale SIGNED_OUT.
      bootstrap.refresh();
    };
    window.addEventListener('storage',storageChanged);
    return () => { window.removeEventListener('storage',storageChanged);bootstrap.dispose(); };
  }, [startAsGuest]);
  const value = useMemo(() => ({ session, user: session?.user ?? null, loading,recovery,finishRecovery }), [loading, session,recovery]);
  if (loading && startupIssue && pathname !== '/privacidad') return <Context.Provider value={value}><main className="entry-page"><section className="entry-card"><div className="entry-brand-mark"><BrandMark /></div><h1>No hemos podido comprobar tu cuenta</h1><p role="alert">{startupIssue}</p><p>Reintentar no elimina tus recetas.</p><button className="entry-primary" type="button" onClick={() => window.location.reload()}>Reintentar</button><Link className="entry-local-note" to="/privacidad">Información de privacidad</Link></section></main></Context.Provider>;
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useAuth() { return useContext(Context); }
