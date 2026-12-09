import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const compile = source => ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
const bootstrapCode = compile(fs.readFileSync('src/services/authBootstrap.ts', 'utf8'));
const providerCode = compile(fs.readFileSync('src/services/AuthContext.tsx', 'utf8'));
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
const deferred = () => { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };
const healthy = { user: { id: 'synthetic-healthy-account' } };
const newer = { user: { id: 'synthetic-newer-account' } };
const find = (tree, predicate) => {
  if (Array.isArray(tree)) { for (const child of tree) { const result = find(child, predicate); if (result) return result; } }
  else if (tree?.props) { if (predicate(tree)) return tree; return find(tree.props.children, predicate); }
};

function fixture({ stored = true, href = 'https://app.example.test/', recovery = false, storageDenied = false } = {}) {
  const values = new Map(stored ? [['test-auth', 'synthetic-session-preserved']] : []);
  const temporary = new Map(recovery ? [['test-recovery', '1']] : []);
  const timers = new Map(), listeners = new Map(), reads = [], effects = [], slots = [];
  let now = 0, timerId = 0, cursor = 0, callback, unsubscribed = 0, reloads = 0, writes = 0, tree;
  const storage = map => ({ getItem: key => { if (storageDenied) throw Error('Storage unavailable'); return map.get(key) ?? null; }, setItem: (key, value) => { writes++; map.set(key, value); }, removeItem: key => { writes++; map.delete(key); } });
  const location = new URL(href);
  location.reload = () => { reloads++; };
  const globals = {
    URL, URLSearchParams, localStorage: storage(values), sessionStorage: storage(temporary),
    setTimeout: (fn, delay) => { const id = ++timerId; timers.set(id, { at: now + delay, fn }); return id; },
    clearTimeout: id => timers.delete(id),
    window: { location, addEventListener: (name, fn) => listeners.set(name, fn), removeEventListener: (name, fn) => { if (listeners.get(name) === fn) listeners.delete(name); } },
    fetch: () => { throw Error('Network forbidden in this test'); },
  };
  const bootstrap = {};
  vm.runInNewContext(bootstrapCode, { ...globals, exports: bootstrap, require: name => { throw Error(`Unexpected runtime dependency: ${name}`); } });
  const auth = {
    getSession: () => { const read = deferred(); reads.push(read); return read.promise; },
    onAuthStateChange: next => { callback = next; return { data: { subscription: { unsubscribe: () => { unsubscribed++; } } } }; },
  };
  const modules = {
    'react-router-dom': { Link: 'RouterLink', useLocation: () => ({ pathname: location.hash.startsWith('#/') ? location.hash.slice(1).split('?')[0] : '/' }) },
    react: {
      createContext: () => ({ Provider: 'ContextProvider' }),
      useState: initial => { const index = cursor++; if (!(index in slots)) slots[index] = typeof initial === 'function' ? initial() : initial; return [slots[index], value => { slots[index] = typeof value === 'function' ? value(slots[index]) : value; }]; },
      useMemo: fn => fn(),
      useEffect: (fn, deps) => { const index = cursor++; if (!(index in slots)) { slots[index] = deps; effects.push(fn); } },
      useContext: () => tree?.props.value,
    },
    'react/jsx-runtime': { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) },
    './supabaseClient': { supabase: { auth }, AUTH_STORAGE_KEY: 'test-auth', RECOVERY_KEY: 'test-recovery' },
    '../components/BrandMark': { BrandMark: 'BrandMark' },
    './authBootstrap': bootstrap,
  };
  const provider = {};
  vm.runInNewContext(providerCode, { ...globals, exports: provider, require: name => { if (name in modules) return modules[name]; throw Error(`Unexpected dependency: ${name}`); } });
  const render = () => { cursor = 0; tree = provider.AuthProvider({ children: 'application-shell' }); return tree; };
  render();
  const cleanups = effects.map(fn => fn());
  const advance = ms => {
    now += ms;
    for (const [id, timer] of [...timers]) if (timer.at <= now && timers.has(id)) { timers.delete(id); timer.fn(); }
    return render();
  };
  return {
    bootstrap, values, reads, render, advance, location,
    event: (name, session) => { callback(name, session); return render(); },
    storageEvent: key => listeners.get('storage')?.({ key }),
    dispose: () => cleanups.forEach(fn => fn?.()),
    counts: () => ({ unsubscribed, reloads, writes, reads: reads.length }),
  };
}

const guest = fixture({ stored: false });
assert.equal(guest.render().props.value.loading, false, 'anonymous visits must not await the Auth network');
assert.equal(guest.render().props.value.user, null);
assert.equal(guest.advance(15000).props.children, 'application-shell');
guest.dispose();

for (const options of [
  { stored: true },
  { stored: false, href: 'https://app.example.test/?code=synthetic-code' },
  { stored: false, href: 'https://app.example.test/#access_token=synthetic&type=recovery' },
  { stored: false, href: 'https://app.example.test/#error=access_denied' },
  { stored: false, recovery: true },
  { stored: false, storageDenied: true },
]) {
  const pending = fixture(options);
  assert.equal(pending.render().props.value.loading, true, 'saved sessions, Auth returns and unavailable storage must remain gated');
  pending.dispose();
}

const ok = fixture();
await flush();
ok.reads[0].resolve({ data: { session: healthy }, error: null });
await flush();
assert.equal(ok.render().props.value.user.id, healthy.user.id);
assert.equal(ok.render().props.value.loading, false);
assert.equal(ok.advance(15000).props.children, 'application-shell', 'healthy sessions must never show the timeout panel');
assert.equal(ok.counts().writes, 0);
ok.dispose();

const slow = fixture();
await flush();
assert.equal(slow.advance(2999).props.children, 'application-shell');
let panel = slow.advance(1);
assert.ok(find(panel, node => node.props.role === 'alert'));
assert.equal(panel.props.value.user, null, 'the timeout must never grant access');
assert.equal(panel.props.value.loading, true);
find(panel, node => node.type === 'button').props.onClick();
assert.equal(slow.counts().reloads, 1, 'retry restarts initialization without changing SDK storage');
assert.equal(slow.counts().writes, 0);
assert.equal(slow.values.get('test-auth'), 'synthetic-session-preserved');
assert.ok(find(slow.render(), node => node.type === 'RouterLink' && node.props.to === '/privacidad'), 'privacy navigation must use the active router');
slow.location.hash = '#/privacidad';
assert.equal(slow.location.pathname, '/', 'HashRouter navigation must not rely on the browser pathname');
assert.equal(slow.render().props.children, 'application-shell', 'privacy route must remain accessible while Auth is slow');
slow.location.hash = '#/';
assert.ok(find(slow.render(), node => node.props.role === 'alert'), 'returning from privacy keeps unresolved Auth gated');
slow.reads[0].resolve({ data: { session: healthy }, error: null });
await flush();
assert.equal(slow.render().props.value.user.id, healthy.user.id, 'a successful late response may recover without reload');
assert.equal(slow.render().props.children, 'application-shell');
slow.dispose();

for (const failure of ['returned-500', 'rejected']) {
  const broken = fixture();
  await flush();
  if (failure === 'returned-500') broken.reads[0].resolve({ data: { session: null }, error: { status: 500, message: 'Database error querying schema' } });
  else broken.reads[0].reject(Error('Failed to fetch'));
  await flush();
  assert.ok(find(broken.render(), node => node.props.role === 'alert'));
  assert.equal(broken.render().props.value.user, null);
  assert.equal(broken.render().props.value.loading, true);
  assert.equal(broken.counts().writes, 0);
  broken.dispose();
}

for (const lateResult of ['stale-session', 'failure']) {
  const raced = fixture();
  await flush();
  raced.event('SIGNED_IN', newer);
  if (lateResult === 'failure') raced.reads[0].reject(Error('old failed request'));
  else raced.reads[0].resolve({ data: { session: healthy }, error: null });
  await flush();
  assert.equal(raced.render().props.value.user.id, newer.user.id, 'older reads must not replace a newer login');
  assert.equal(raced.advance(3000).props.children, 'application-shell');
  raced.dispose();
}

const storageRace = fixture();
await flush();
storageRace.storageEvent('unrelated-key');
await flush();
assert.equal(storageRace.counts().reads, 1);
storageRace.storageEvent('test-auth');
await flush();
storageRace.reads[1].resolve({ data: { session: null }, error: null });
await flush();
storageRace.reads[0].resolve({ data: { session: healthy }, error: null });
await flush();
assert.equal(storageRace.render().props.value.user, null, 'stale initialization must not undo account cleanup in another tab');
assert.equal(storageRace.render().props.value.loading, false);
storageRace.dispose();

const recovery = fixture({ stored: false, href: 'https://app.example.test/#type=recovery' });
recovery.event('PASSWORD_RECOVERY', healthy);
assert.equal(recovery.render().props.value.recovery, true);
assert.equal(recovery.render().props.value.user.id, healthy.user.id);
recovery.render().props.value.finishRecovery();
assert.equal(recovery.render().props.value.recovery, false);
recovery.dispose();

const disposed = fixture();
await flush();
disposed.dispose();
disposed.reads[0].resolve({ data: { session: healthy }, error: null });
disposed.event('SIGNED_IN', newer);
await flush();
assert.equal(disposed.advance(15000).props.value.user, null);
assert.equal(disposed.counts().unsubscribed, 1);

const messages = {};
const accessSource = fs.readFileSync('src/pages/AccessPage.tsx', 'utf8');
vm.runInNewContext(compile(accessSource) + '\nexports.message = friendlyAuthError;', { exports: messages, require: () => ({}) });
for (const error of [{ status: 500, message: 'Internal server error' }, { message: 'Database error querying schema' }, { status: 503 }]) assert.match(messages.message(error), /servicio de acceso no está disponible/);
assert.equal(messages.message({ status: 400, message: 'Invalid login credentials' }), 'Correo o contraseña incorrectos.');
assert.match(messages.message(Error('Failed to fetch')), /Comprueba tu conexión/);
assert.match(messages.message({ message: 'Email not confirmed' }), /Confirma tu correo/);
assert.equal(messages.message({ message: 'internal details must not leak' }), 'No se ha podido completar el acceso. Inténtalo de nuevo.');

console.log('PASS: anonymous fast start; session/redirect gating; healthy session; 3s recoverable timeout; 500/network failures; late success; newer-login and storage races; recovery; disposal; safe error messages. Synthetic only, no network or credentials.');
