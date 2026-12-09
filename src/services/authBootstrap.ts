import type { Session, SupabaseClient } from '@supabase/supabase-js';

export const AUTH_BOOTSTRAP_TIMEOUT_MS = 3000;
export const AUTH_BOOTSTRAP_SLOW_MESSAGE = 'El servicio de acceso está tardando en responder. Puedes reintentar la conexión.';
export const AUTH_BOOTSTRAP_ERROR_MESSAGE = 'No se ha podido comprobar tu cuenta. Comprueba la conexión e inténtalo de nuevo.';

// Only skip the initial wait for a genuinely anonymous visit. A saved session
// or an Auth redirect must still be resolved by the SDK, never trusted locally.
export function canStartAsGuest(storageKey: string, recoveryKey: string): boolean {
  try {
    if (localStorage.getItem(storageKey) !== null || localStorage.getItem(`${storageKey}-code-verifier`) !== null || sessionStorage.getItem(recoveryKey) === '1') return false;
    const url = new URL(window.location.href);
    const hash = new URLSearchParams(url.hash.slice(1));
    const authParams = ['code', 'access_token', 'refresh_token', 'token_hash', 'error', 'error_code', 'error_description', 'type'];
    return !authParams.some(key => url.searchParams.has(key) || hash.has(key));
  } catch {
    return false;
  }
}

type BootstrapHandlers = {
  startAsGuest: boolean;
  onSession: (session: Session | null) => void;
  onSettled: () => void;
  onIssue: (message: string | null) => void;
  onRecovery: () => void;
};

export function startAuthBootstrap(auth: Pick<SupabaseClient['auth'], 'getSession' | 'onAuthStateChange'>, handlers: BootstrapHandlers) {
  let active = true;
  let version = 0;
  let pendingInitial = !handlers.startAsGuest;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const clearWait = () => { if (timeout !== undefined) clearTimeout(timeout); timeout = undefined; };
  const accept = (session: Session | null) => {
    pendingInitial = false;
    clearWait();
    handlers.onSession(session);
    handlers.onIssue(null);
    handlers.onSettled();
  };
  const failed = () => {
    clearWait();
    handlers.onIssue(AUTH_BOOTSTRAP_ERROR_MESSAGE);
  };
  const refresh = () => {
    const requestedVersion = ++version;
    void Promise.resolve().then(() => auth.getSession()).then(({ data, error }) => {
      if (!active || requestedVersion !== version) return;
      if (error) failed();
      else accept(data.session);
    }).catch(() => {
      if (active && requestedVersion === version) failed();
    });
  };
  const { data } = auth.onAuthStateChange((event, session) => {
    if (!active) return;
    ++version;
    if (event === 'PASSWORD_RECOVERY') handlers.onRecovery();
    accept(session);
  });
  if (pendingInitial) timeout = setTimeout(() => {
    if (active && pendingInitial) handlers.onIssue(AUTH_BOOTSTRAP_SLOW_MESSAGE);
  }, AUTH_BOOTSTRAP_TIMEOUT_MS);
  refresh();
  return {
    refresh,
    dispose: () => { active = false; ++version; clearWait(); data.subscription.unsubscribe(); },
  };
}
