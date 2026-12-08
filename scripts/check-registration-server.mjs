#!/usr/bin/env node

// Read-only Auth settings check. Never imports the application or invokes Auth flows.
import { readFile } from 'node:fs/promises';

const result = {
  checked_at_utc: new Date().toISOString(),
  http_status: null,
  disable_signup: null,
  email: null,
  anonymous: null,
};

function publicKeyOnly(value) {
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(value)) return value;
  if (/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value)) {
    const payload = JSON.parse(Buffer.from(value.split('.')[1], 'base64url').toString('utf8'));
    if (payload.role === 'anon') return value;
  }
  throw new Error('Public key required');
}

async function clientPublicConfig() {
  const source = await readFile(new URL('../src/services/supabaseClient.ts', import.meta.url), 'utf8');
  // Extract only the existing literal fallbacks. No eval, imports or .env loading.
  const urlLiteral = source.match(/const\s+SUPABASE_URL\s*=\s*\(\s*import\.meta\.env\.VITE_SUPABASE_URL\s*\|\|\s*(['"])([^'"\\\r\n]+)\1\s*\)\.trim\(\)\s*;/)?.[2];
  const keyLiteral = source.match(/const\s+SUPABASE_KEY\s*=\s*\(\s*import\.meta\.env\.VITE_SUPABASE_PUBLISHABLE_KEY\s*\|\|\s*(['"])([^'"\\\r\n]+)\1\s*\)\.trim\(\)\s*;/)?.[2];
  if (!urlLiteral || !keyLiteral) throw new Error('Unsupported client config');
  const url = new URL((process.env.VITE_SUPABASE_URL || urlLiteral).trim());
  if (url.protocol !== 'https:' || !/^[a-z0-9]{20}\.supabase\.co$/.test(url.hostname)
    || url.port || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw new Error('Expected hosted Supabase origin');
  }
  const key = publicKeyOnly((process.env.VITE_SUPABASE_PUBLISHABLE_KEY || keyLiteral).trim());
  return { endpoint: new URL('/auth/v1/settings', url), key };
}

async function limitedJson(response) {
  if (!response.body) throw new Error('Missing settings body');
  const reader = response.body.getReader();
  const chunks = [];
  let bytes = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 65536) throw new Error('Settings body too large');
      chunks.push(Buffer.from(value));
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

async function check() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && !['--observe', '--require-closed'].includes(args[0]))) {
    return 2;
  }
  let config;
  try {
    config = await clientPublicConfig();
  } catch {
    return 2;
  }
  try {
    const response = await fetch(config.endpoint, {
      method: 'GET',
      headers: { apikey: config.key, Accept: 'application/json' },
      credentials: 'omit',
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
    });
    result.http_status = response.status;
    if (response.status !== 200) {
      await response.body?.cancel();
      return 3;
    }
    const settings = await limitedJson(response);
    const flags = [settings?.disable_signup, settings?.external?.email, settings?.external?.anonymous_users];
    if (flags.some(value => typeof value !== 'boolean')) return 3;
    [result.disable_signup, result.email, result.anonymous] = flags;
    return args[0] === '--observe' || result.disable_signup === true ? 0 : 1;
  } catch {
    // Error objects and response bodies may contain credentials or infrastructure details.
    return 3;
  }
}

process.exitCode = await check();
console.log(JSON.stringify(result, null, 2));
