import { deviceCleanupCommittedKey, deviceCleanupKey, isAccountCleanupPaused } from './accountStorage';

const userKey = (key: string) => key.startsWith('chef:') || key.startsWith('the-chef:');
const ownedKey = (key: string, userId: string) => key === `alm:cache:${userId}` || key === `alm:pending:${userId}` || key.startsWith(`alm:recovery:${userId}:`);
export const isAccountDataCache = (name: string, userId: string) => {
  if (!name.endsWith(`:${userId}`)) return false;
  const base = name.slice(0, -userId.length - 1);
  return /^chef-(?:recipe-(?:images|source-photos|result-photos|thumbnails|step-[1-9][0-9]{0,2}-photos)|technique-images|shared-step-images)-v1$/.test(base) || ['alm-account-recovery-v1', 'alm-photo-recovery-v1'].includes(base);
};
function keys(storage: Storage) {
  return Array.from({ length: storage.length }, (_, index) => storage.key(index)).filter((key): key is string => key !== null).sort();
}
function storageSnapshot(storage: Storage, include: (key: string) => boolean) {
  const result: Record<string, string> = {};
  for (const key of keys(storage)) if (include(key)) { const value = storage.getItem(key); if (value !== null) result[key] = value; }
  return result;
}
function base64(bytes: Uint8Array) {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 32768) binary += String.fromCharCode(...bytes.subarray(offset, offset + 32768));
  return btoa(binary);
}
type CacheEntry = { cache: string; url: string; headers: [string, string][]; bodyBase64: string };
export type DeviceBackup = {
  format: 'alm-device-backup-v1'; userId: string;
  localStorage: Record<string, string>; sessionStorage: Record<string, string>;
  caches: CacheEntry[]; cacheNames: string[];
};

/** Includes photo bytes and every recovery version, not just recipe JSON.
 * Authentication tokens and all other accounts are deliberately outside the export. */
export async function collectAccountDeviceBackup(userId: string): Promise<DeviceBackup> {
  if (localStorage.getItem('alm:active-account') !== userId || !isAccountCleanupPaused(userId)) throw Error('La preparación de la copia ha cambiado. Cierra este panel y vuelve a intentarlo.');
  const data: DeviceBackup = {
    format: 'alm-device-backup-v1', userId,
    localStorage: storageSnapshot(localStorage, key => userKey(key) || ownedKey(key, userId)),
    sessionStorage: storageSnapshot(sessionStorage, userKey), caches: [], cacheNames: [],
  };
  if (typeof caches !== 'undefined') {
    data.cacheNames = (await caches.keys()).filter(name => isAccountDataCache(name, userId)).sort();
    for (const name of data.cacheNames) {
      const cache = await caches.open(name);
      for (const request of [...await cache.keys()].sort((a, b) => a.url.localeCompare(b.url))) {
        const response = await cache.match(request);
        if (!response || !response.ok || response.type === 'opaque') throw Error('No se puede incluir una de las copias locales. No se ha eliminado ningún dato.');
        data.caches.push({ cache: name, url: request.url, headers: Array.from(response.headers.entries()).sort(([a], [b]) => a.localeCompare(b)), bodyBase64: base64(new Uint8Array(await response.arrayBuffer())) });
      }
    }
  }
  if (localStorage.getItem('alm:active-account') !== userId || !isAccountCleanupPaused(userId)) throw Error('La cuenta activa ha cambiado. No se ha eliminado ningún dato.');
  return data;
}

export function serializeDeviceBackup(data: DeviceBackup) { return JSON.stringify(data); }

/** Only called after local sign-out and confirmation of an exported snapshot.
 * No database, cloud storage, shared catalog, service worker or other account is erased. */
export async function clearAccountDeviceData(userId: string) {
  if (!isAccountCleanupPaused(userId) || localStorage.getItem(deviceCleanupCommittedKey(userId)) !== '1') throw Error('La limpieza local no está confirmada.');
  const active = localStorage.getItem('alm:active-account');
  if (active && active !== userId && active !== 'signed-out') throw Error('Otra cuenta está activa. No se limpiará su almacenamiento.');
  if (active === userId) {
    for (const key of keys(localStorage)) if (userKey(key)) localStorage.removeItem(key);
    for (const key of keys(sessionStorage)) if (userKey(key)) sessionStorage.removeItem(key);
    localStorage.removeItem('alm:active-account');
  }
  for (const key of keys(localStorage)) if (ownedKey(key, userId)) localStorage.removeItem(key);
  sessionStorage.removeItem('alm:password-recovery');
  if (typeof caches !== 'undefined') {
    for (const name of await caches.keys()) if (isAccountDataCache(name, userId) && !await caches.delete(name)) throw Error('No se ha podido eliminar una caché local.');
    if ((await caches.keys()).some(name => isAccountDataCache(name, userId))) throw Error('Quedan copias locales por eliminar.');
  }
  if (keys(localStorage).some(key => ownedKey(key, userId))) throw Error('Quedan datos locales por eliminar.');
  localStorage.removeItem(deviceCleanupKey(userId));
  localStorage.removeItem(deviceCleanupCommittedKey(userId));
}
