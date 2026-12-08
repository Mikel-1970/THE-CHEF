import {authenticatedHeaders} from './paidAccess';
const DEFAULT_API_URL = 'https://nrtmmepynzczfdddvohh.supabase.co/functions/v1';
const DEFAULT_PUBLIC_API_KEY = 'sb_publishable_b08-tfZCh2pEBGK0lBH-1g_oB3RwvV8';
const API_URL = (import.meta.env.VITE_RECIPE_API_URL || DEFAULT_API_URL).trim().replace(/\/+$/, '');
const API_KEY = (import.meta.env.VITE_RECIPE_API_KEY || DEFAULT_PUBLIC_API_KEY).trim();

export type ImportedSource = { html: string; url: string };

export async function fetchImportSource(url: string, allowVideoPage = false): Promise<ImportedSource> {
  return postImportSource(`${API_URL}/recipes-preview/import-source`, url, allowVideoPage);
}

async function postImportSource(endpoint: string, url: string, allowVideoPage: boolean): Promise<ImportedSource> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: await authenticatedHeaders('application/json'),
    body: JSON.stringify({ url, allowVideoPage }),
    signal: AbortSignal.timeout(30_000)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof result.error === 'string' ? result.error : '';
    throw Error(message || 'No se puede leer el enlace. Pega el texto de la receta o sube el archivo.');
  }
  if (typeof result.html !== 'string' || typeof result.url !== 'string') throw Error('El lector de enlaces no ha devuelto una receta válida.');
  return { html: result.html, url: result.url };
}
