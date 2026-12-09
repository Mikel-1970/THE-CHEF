import { createClient } from '@supabase/supabase-js';
import { createAuthSessionStorage } from './authSessionStorage';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || 'https://nrtmmepynzczfdddvohh.supabase.co').trim();
const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_b08-tfZCh2pEBGK0lBH-1g_oB3RwvV8').trim();
// Matches the SDK default, so existing sessions remain compatible.
export const AUTH_STORAGE_KEY=`sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`;
const sessionStorageAdapter=createAuthSessionStorage(AUTH_STORAGE_KEY);

export const RECOVERY_KEY='alm:password-recovery';
if(typeof window!=='undefined'&&new URLSearchParams(window.location.hash.slice(1)).get('type')==='recovery')sessionStorage.setItem(RECOVERY_KEY,'1');

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: AUTH_STORAGE_KEY,
    storage: sessionStorageAdapter.storage,
  },
});

export async function signOutExpectedAccount(userId:string,accessToken:string,clearAccountData:()=>Promise<void>){
  await sessionStorageAdapter.removeExpectedSession(userId,accessToken,token=>supabase.auth.admin.signOut(token,'local'),clearAccountData);
}
