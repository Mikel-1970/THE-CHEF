export function isYouTubeUrl(value: string): boolean {
  try {
    const host = new URL(normalizeImportUrl(value)).hostname.toLowerCase().replace(/\.$/, '');
    return ['youtube.com', 'youtu.be', 'youtube-nocookie.com'].some(domain => host === domain || host.endsWith('.' + domain));
  } catch { return false; }
}

export function normalizeImportUrl(value: string): string {
  const compact = value
    .trim()
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\s+/g, '');
  if (!compact) throw Error('Introduce un enlace.');
  const withProtocol = /^[a-z][a-z0-9+.-]*:\/\//i.test(compact) ? compact : `https://${compact}`;
  const url = new URL(withProtocol);
  url.hash = '';
  return url.href;
}

export const VIDEO_IMPORT_UNAVAILABLE = 'La importación de YouTube no está disponible. Usa una página con la receta escrita, pega el texto o importa un archivo.';
