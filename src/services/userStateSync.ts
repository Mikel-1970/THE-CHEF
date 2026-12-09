import type { AppSettings } from './storage';
import type { HistoryEntry, Proposal, Recipe, ShoppingListItem, CookingRequest } from '../domain/types';
import { supabase } from './supabaseClient';

export type UserCatalogState = {
  externalRecipes: Recipe[];
  librarySnapshots: Recipe[];
  removedLibraryRecipeIds: string[];
  purgedRecipeIds?: string[];
  customDishTypes?: Array<{name:string;recipeIds:string[]}>;
  recipeTypeOverrides?: Record<string,string>;
  tipReviews?:Record<string,string>;
  recipeMetadataOverrides?:Record<string,import('./recipeMetadata').RecipeMetadata>;
};

export type UserStatePayload = UserCatalogState & {
  favorites: string[];
  savedRecipes: string[];
  history: HistoryEntry[];
  settings: AppSettings;
  shoppingList: ShoppingListItem[];
  activeSearch: { request: CookingRequest | null; proposals: Proposal[] };
};

export type BetaProfile = {
  user_id: string;
  display_name: string;
  avatar_emoji: string;
  plan: string;
  beta_started_at: string;
  beta_expires_at: string;
  ai_generation_limit: number;
  ai_generation_count: number;
  survey_completed_at?: string | null;
  survey_unlocks: number;
};

export async function ensureUserProfile(displayName = '', avatarEmoji = 'dachshund'): Promise<BetaProfile | undefined> {
  const { data, error } = await supabase.rpc('ensure_user_profile', { p_display_name: displayName, p_avatar_emoji: avatarEmoji });
  if (error) throw error;
  return data as BetaProfile | undefined;
}

export async function loadUserState(userId: string): Promise<{state:UserStatePayload;revision:number}|undefined> {
  const { data, error } = await supabase.from('user_states').select('state,revision').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data ? {state:data.state as UserStatePayload,revision:Number(data.revision)} : undefined;
}
export async function saveUserState(userId:string,state:UserStatePayload,revision:number):Promise<number>{
  const {data:{session},error:sessionError}=await supabase.auth.getSession();
  if(sessionError||!session||session.user.id!==userId)throw Error('ACCOUNT_CHANGED');
  // Pin identity for the entire request, even if another tab signs into another account.
  const base=(import.meta.env.VITE_SUPABASE_URL||'https://nrtmmepynzczfdddvohh.supabase.co').trim();
  const key=(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY||'sb_publishable_b08-tfZCh2pEBGK0lBH-1g_oB3RwvV8').trim();
  const response=await fetch(`${base}/rest/v1/rpc/save_user_state`,{method:'POST',headers:{apikey:key,Authorization:`Bearer ${session.access_token}`,'Content-Type':'application/json'},body:JSON.stringify({p_state:state,p_revision:revision}),signal:AbortSignal.timeout(15000)});
  const data=await response.json();if(!response.ok)throw data;
  if(!Number.isSafeInteger(Number(data)))throw Error('Invalid state revision');
  return Number(data);
}

export async function submitBetaFeedback(answers: Record<string, unknown>): Promise<{ beta_expires_at: string; ai_generation_limit: number; ai_generation_count: number }> {
  const { data, error } = await supabase.rpc('submit_beta_feedback', { p_answers: answers });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  return row as { beta_expires_at: string; ai_generation_limit: number; ai_generation_count: number };
}

export type BetaFeedbackRecord = {
  id: string;
  submitted_at: string;
  display_name: string;
  email: string;
  answers: Record<string, unknown>;
};

export async function loadBetaFeedbackDashboard(): Promise<BetaFeedbackRecord[]> {
  const { data, error } = await supabase.rpc('get_beta_feedback_dashboard');
  if (error) throw error;
  return (Array.isArray(data) ? data : []) as BetaFeedbackRecord[];
}
