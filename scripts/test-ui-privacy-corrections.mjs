import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function load(file, mocks, globals = {}) {
  const exports = {};
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), { fileName: file, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  vm.runInNewContext(source, { exports, ...globals, require: name => { if (name.endsWith('.css')) return {}; assert(name in mocks, `Unexpected import ${name}`); return mocks[name]; } }, { filename: file });
  return exports;
}
const jsx = { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) };
const walk = (node, predicate) => {
  if (!node) return [];
  if (Array.isArray(node)) return node.flatMap(item => walk(item, predicate));
  if (!node.props) return [];
  return [...(predicate(node) ? [node] : []), ...walk(node.props.children, predicate)];
};
function surveyHarness() {
  let slots = [], cursor = 0, submitted = [];
  const react = { useState: initial => { const i = cursor++; if (!(i in slots)) slots[i] = initial; return [slots[i], next => slots[i] = typeof next === 'function' ? next(slots[i]) : next]; } };
  const { BetaSurveyPage } = load('src/pages/BetaSurveyPage.tsx', {
    react, 'react/jsx-runtime': jsx, 'lucide-react': { Mic: 'Mic', MicOff: 'MicOff' }, 'react-router-dom': { useNavigate: () => () => {} },
    '../components/AppShell': { AppShell: 'AppShell' }, '../components/AlmPageHeader': { AlmPageHeader: 'Header' },
    '../hooks/useAiDictation': { useAiDictation: () => ({}) },
    '../services/userStateSync': { submitBetaFeedback: async data => submitted.push(JSON.parse(JSON.stringify(data))) },
  });
  const render = () => { cursor = 0; return BetaSurveyPage(); };
  const fill = rating => {
    for (const question of walk(render(), node => node.props.question && node.props.options)) {
      if (question.props.question === '¿Qué nota le das a la app?') question.props.onChange(rating);
      else if (question.props.required) question.props.onChange(question.props.options[0]);
    }
  };
  return { render, fill, submitted };
}
for (const value of ['1', '2', '3', '4', '5']) {
  const harness = surveyHarness();
  const question = walk(harness.render(), node => node.props.question === '¿Qué nota le das a la app?')[0];
  const select = walk(question.type(question.props), node => node.type === 'select')[0];
  assert.equal(select.props.required, true);
  const options = walk(select, node => node.type === 'option');
  assert(options.some(option => option.props.value === value && option.props.children === `${value} / 5`));
  harness.fill(value);
  await walk(harness.render(), node => node.type === 'form')[0].props.onSubmit({ preventDefault() {} });
  assert.equal(harness.submitted.length, 1);
  assert.equal(harness.submitted[0].rating, Number(value));
  assert(Number.isInteger(harness.submitted[0].rating));
}
for (const invalid of ['', '5 / 5', 'NaN', 'Infinity', '0', '6', '1.5', ' 5 ', 'null']) {
  const harness = surveyHarness(); harness.fill(invalid);
  await walk(harness.render(), node => node.type === 'form')[0].props.onSubmit({ preventDefault() {} });
  assert.equal(harness.submitted.length, 0, `Reject invalid rating: ${invalid}`);
}
console.log('PASS survey: real component options and submit handler send integer ratings 1–5; missing, legacy-label, non-finite, out-of-range and decimal values never reach the service.');

class MemoryStorage {
  data = new Map(); get length() { return this.data.size; } key(index) { return [...this.data.keys()][index] ?? null; }
  getItem(key) { return this.data.get(key) ?? null; } setItem(key, value) { this.data.set(key, String(value)); } removeItem(key) { this.data.delete(key); }
}
function device() {
  const localStorage = new MemoryStorage(), sessionStorage = new MemoryStorage(), buckets = new Map();
  const caches = {
    keys: async () => [...buckets.keys()], delete: async name => buckets.delete(name),
    open: async name => { if (!buckets.has(name)) buckets.set(name, new Map()); const bucket = buckets.get(name); return {
      keys: async () => [...bucket.keys()].map(url => new Request(url)), match: async request => bucket.get(request.url)?.clone(),
      put: async (request, response) => bucket.set(request.url, response.clone()),
    }; },
  };
  const globals = { localStorage, sessionStorage, caches, btoa, Request, Response, window: { dispatchEvent() {} }, Event };
  const accounts = load('src/services/accountStorage.ts', {}, globals);
  const cleanup = load('src/services/deviceDataCleanup.ts', { './accountStorage': accounts }, globals);
  return { localStorage, sessionStorage, caches, buckets, accounts, cleanup };
}
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
const d = device();
d.localStorage.setItem('alm:active-account', A);
d.localStorage.setItem('chef:settings', '{"displayName":"Synthetic account A"}');
d.localStorage.setItem('chef:photo-pending-choices:v1', '{"dish":"result"}');
d.localStorage.setItem(`alm:cache:${A}`, '{"chef:settings":"A-vault"}');
d.localStorage.setItem(`alm:pending:${A}`, '{"state":{"favorites":["unsynced"]},"revision":7}');
d.localStorage.setItem(`alm:recovery:${A}:old`, '{"local":"old-local","cloud":"old-cloud"}');
d.localStorage.setItem(`alm:cache:${B}`, '{"chef:settings":"B-vault"}');
d.localStorage.setItem(`alm:pending:${B}`, 'B-pending');
d.localStorage.setItem(`alm:recovery:${B}:old`, 'B-recovery');
d.localStorage.setItem('alm:cache:legacy-unassigned', 'legacy');
d.localStorage.setItem('sb-synthetic-auth-token', 'not-exported');
d.sessionStorage.setItem('chef:source-photo:pending', 'data:image/png;base64,cGhvdG8=');
d.sessionStorage.setItem('alm:password-recovery', '1');
const ownedNames = ['chef-recipe-images-v1', 'chef-recipe-source-photos-v1', 'chef-recipe-result-photos-v1', 'chef-recipe-thumbnails-v1', 'chef-recipe-step-1-photos-v1', 'chef-technique-images-v1', 'chef-shared-step-images-v1', 'alm-account-recovery-v1', 'alm-photo-recovery-v1'].map(name => `${name}:${A}`);
for (const name of [...ownedNames, `chef-recipe-result-photos-v1:${B}`, `alm-photo-recovery-v1:${B}`, 'workbox-public-assets']) {
  await (await d.caches.open(name)).put(new Request('https://the-chef.local/fixture'), new Response(`bytes:${name}`, { headers: { 'X-ALM-Pending': '1', 'Content-Type': 'image/png' } }));
}
await assert.rejects(() => d.cleanup.collectAccountDeviceBackup(A), /preparación/);
d.accounts.pauseAccountCleanup(A);
assert.throws(() => d.accounts.accountCacheName('chef-recipe-images-v1'), /limpieza/);
const backup = await d.cleanup.collectAccountDeviceBackup(A);
assert.equal(backup.caches.length, ownedNames.length);
assert.equal(backup.localStorage[`alm:pending:${A}`], d.localStorage.getItem(`alm:pending:${A}`));
assert.equal(backup.localStorage[`alm:recovery:${A}:old`], '{"local":"old-local","cloud":"old-cloud"}');
assert.equal(backup.sessionStorage['chef:source-photo:pending'], 'data:image/png;base64,cGhvdG8=');
assert.equal(backup.localStorage['sb-synthetic-auth-token'], undefined);
assert(!JSON.stringify(backup).includes(B));
for (const item of backup.caches) assert.equal(atob(item.bodyBase64), `bytes:${item.cache}`);
assert.equal(d.cleanup.serializeDeviceBackup(backup), d.cleanup.serializeDeviceBackup(await d.cleanup.collectAccountDeviceBackup(A)), 'stable exports allow a change check before deletion');
await assert.rejects(() => d.cleanup.clearAccountDeviceData(A), /confirmada/);
d.accounts.commitAccountCleanup(A);
// Account switch during sign-out cannot recreate the account being cleared.
d.accounts.activateAccountStorage();
assert.equal(d.localStorage.getItem('chef:settings'), null);
assert.equal(d.localStorage.getItem(`alm:cache:${A}`), '{"chef:settings":"A-vault"}', 'sign-out did not overwrite the old vault with fresh private data');
await d.cleanup.clearAccountDeviceData(A);
for (const key of [`alm:cache:${A}`, `alm:pending:${A}`, `alm:recovery:${A}:old`, `alm:device-cleanup:${A}`]) assert.equal(d.localStorage.getItem(key), null);
for (const name of ownedNames) assert(!d.buckets.has(name));
assert(d.buckets.has(`chef-recipe-result-photos-v1:${B}`)); assert(d.buckets.has('workbox-public-assets'));
assert.equal(d.localStorage.getItem(`alm:pending:${B}`), 'B-pending');
assert.equal(d.localStorage.getItem(`alm:recovery:${B}:old`), 'B-recovery');
assert.equal(d.localStorage.getItem('alm:cache:legacy-unassigned'), 'legacy');
assert.equal(d.localStorage.getItem('sb-synthetic-auth-token'), 'not-exported', 'auth is handled by signOut, not broad token removal');
assert.equal(d.sessionStorage.getItem('chef:source-photo:pending'), null);
assert.equal(d.sessionStorage.getItem('alm:password-recovery'), null);

const switched = device(); switched.localStorage.setItem('alm:active-account', A); switched.accounts.pauseAccountCleanup(A); switched.accounts.commitAccountCleanup(A); switched.localStorage.setItem('alm:pending:'+A, 'keep'); switched.localStorage.setItem('alm:active-account', B);
await assert.rejects(() => switched.cleanup.clearAccountDeviceData(A), /Otra cuenta/);
assert.equal(switched.localStorage.getItem('alm:pending:'+A), 'keep');
assert(!switched.cleanup.isAccountDataCache('unrelated:'+A, A));
assert(!switched.cleanup.isAccountDataCache('chef-recipe-images-v1:'+B, A));
switched.localStorage.setItem('alm:device-cleanup:'+A, String(Date.now()-1));
assert.equal(switched.accounts.isAccountCleanupPaused(A), false, 'a crashed tab must not hold an unlimited lock');
console.log('PASS cleanup: full JSON/photos/recovery export, no auth or other-account export, stable-snapshot comparison, all owned stores removed, other account/legacy/public cache preserved, no re-vault on sign-out, account-switch refusal and expiring pause.');

const privacy = load('src/config/privacy.ts', {});
assert.equal(privacy.isPrivacyNoticeApproved(), false);
assert.equal(privacy.isPrivacyNoticeApproved({ ...privacy.privacyConfig, status: 'approved' }), false);
console.log('PASS privacy gate: draft/missing controller data cannot be presented as an approved notice.');

// WCAG sRGB contrast for the entry note against the actual opaque panel color
// and the darkest composited background from the previous audit.
const rgb = hex => hex.match(/[\da-f]{2}/gi).map(value => parseInt(value,16));
const luminance = color => color.map(value => { const s=value/255; return s<=.04045?s/12.92:((s+.055)/1.055)**2.4; }).reduce((sum,value,index)=>sum+value*[.2126,.7152,.0722][index],0);
const ratio=(a,b)=>{const values=[luminance(rgb(a)),luminance(typeof b==='string'?rgb(b):b)].sort((a,b)=>b-a);return (values[0]+.05)/(values[1]+.05);};
const css=fs.readFileSync('src/entry-flow.css','utf8');
const note=css.match(/\.entry-local-note,\.microphone-entry-card > small\s*\{[^}]*color:(#[\da-f]{6})/i);
assert(note);const panel=rgb('fffaf1'),darkestPanel=panel.map(channel=>channel*.93);
const contrasts=[panel,darkestPanel].map(background=>ratio(note[1],background));
assert(contrasts.every(value=>value>=4.5));
const linkContrasts=[panel,darkestPanel].map(background=>ratio('0f3d2e',background));
assert(linkContrasts.every(value=>value>=4.5));
console.log('PASS entry note contrast:', contrasts.map(value=>value.toFixed(2)+':1').join(' / '), '; privacy link:',linkContrasts.map(value=>value.toFixed(2)+':1').join(' / '),'(opaque panel / conservative alpha .93 on black; normal-text requirement 4.5:1).');

function makeLocks() {
  const tails=new Map();
  return { request(name,_options,action){const task=(tails.get(name)||Promise.resolve()).then(action);tails.set(name,task.catch(()=>{}));return task;} };
}
const AUTH_KEY='sb-synthetic-auth-token';
const jwt=(userId,sessionId,nonce='initial')=>'eyJhbGciOiJub25lIn0.'+btoa(JSON.stringify({sub:userId,session_id:sessionId,nonce})).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_')+'.synthetic';
const A_SESSION='11111111-2222-4333-8444-555555555555',B_SESSION='22222222-3333-4444-8555-666666666666';
const TOKEN_A=jwt(A,A_SESSION),TOKEN_B=jwt(B,B_SESSION);
const sessionRecord=(id,token)=>JSON.stringify({user:{id},access_token:token});

async function removalForm({ signOutFails = false, strict = false, switchDuringYield = false, switchDuringRevoke = false } = {}) {
  let slots = [], cursor = 0, dependencies = [], effects = [], cleanups = [], tree, version = 1;
  const calls = [];
  const authStorage=new MemoryStorage();authStorage.setItem('alm:active-account',A);authStorage.setItem(AUTH_KEY,sessionRecord(A,TOKEN_A));
  const {createAuthSessionStorage}=load('src/services/authSessionStorage.ts',{}, {localStorage:authStorage,navigator:{locks:makeLocks()},atob});
  const authAdapter=createAuthSessionStorage(AUTH_KEY);
  const switchToB=()=>{authStorage.setItem(AUTH_KEY,sessionRecord(B,TOKEN_B));authStorage.setItem('alm:active-account',B);};
  const react = {
    useState: initial => { const i=cursor++; if (!(i in slots)) slots[i]=typeof initial==='function'?initial():initial; return [slots[i], next=>slots[i]=typeof next==='function'?next(slots[i]):next]; },
    useRef: initial => { const i=cursor++; if (!(i in slots)) slots[i]={current:initial}; return slots[i]; },
    useEffect: (effect, deps) => { const i=cursor++; if (!dependencies[i] || deps.some((value,j)=>!Object.is(value,dependencies[i][j]))) { dependencies[i]=deps; effects.push(effect); } },
  };
  const unmount = () => { cleanups.forEach(cleanup=>cleanup?.()); cleanups=[]; };
  const app = { pauseDeviceSync: async()=>calls.push('pause'), resumeDeviceSync: ()=>calls.push('resume') };
  const { DeviceDataRemoval } = load('src/components/DeviceDataRemoval.tsx', {
    react, 'react/jsx-runtime': jsx,
    '../AppContext': { useApp: ()=>app }, '../services/AuthContext': { useAuth: ()=>({user:{id:A}}) },
    '../services/supabaseClient': { supabase: { auth: {
      getSession: async()=>{calls.push('session');return {data:{session:{user:{id:A},access_token:TOKEN_A}}};},
      signOut: async()=>{throw Error('Shared-client signOut must never be used for device cleanup.');},
    } },signOutExpectedAccount:(id,token,clear)=>authAdapter.removeExpectedSession(id,token,async pinnedToken=>{calls.push(['signOut','local',pinnedToken]);if(switchDuringRevoke)switchToB();return {error:signOutFails?{status:500}:null};},clear) },
    '../services/accountStorage': { renewAccountCleanup:()=>calls.push('renew'), commitAccountCleanup:()=>calls.push('commit'), resumeAccountCleanup:()=>calls.push('release') },
    '../services/deviceDataCleanup': { collectAccountDeviceBackup:async()=>{calls.push('snapshot');return {version};},serializeDeviceBackup:JSON.stringify,clearAccountDeviceData:async userId=>calls.push(['clear',userId]) },
    '../services/deviceCleanupProgress': { setDeviceCleanupProgress: progress=>{calls.push(['progress',progress.phase]);if(progress.phase==='working')unmount();} },
    './RecipePanelDialog': { RecipePanelDialog: 'RecipePanelDialog' },
  }, {
    Blob, URL: { createObjectURL:()=> 'blob:synthetic-backup', revokeObjectURL() {} },
    sessionStorage: new MemoryStorage(),
    document: { createElement:()=>({click(){calls.push('download');}}) },
    window: { addEventListener(){},removeEventListener(){},setInterval:()=>1,clearInterval(){},
      setTimeout:(callback,delay)=>{if(delay===0)queueMicrotask(()=>{if(switchDuringYield)switchToB();callback();});return 1;},
      location:{hash:'',reload:()=>calls.push('reload')},
    },
  });
  const render = () => { cursor=0;tree=DeviceDataRemoval({onClose:()=>{calls.push('close');unmount();}});const queued=effects;effects=[];cleanups.push(...queued.map(effect=>effect()));return tree; };
  render();
  if(strict){unmount();dependencies=[];render();}
  const settle = async()=>{await new Promise(resolve=>setImmediate(resolve));await new Promise(resolve=>setImmediate(resolve));render();};
  await settle();
  const button = text=>walk(tree,node=>node.type==='button'&&node.props.children===text)[0];
  const confirm = ()=>button('Cerrar sesión y eliminar copias locales');
  return { calls, render, settle, confirm, bump:()=>version++, unmount, authStorage,
    download:()=>{button('Descargar copia local completa').props.onClick();render();},
    acknowledge:()=>{walk(tree,node=>node.type==='input'&&node.props.type==='checkbox')[0].props.onChange({target:{checked:true}});render();},
  };
}
const guarded = await removalForm({strict:true});
assert.equal(guarded.calls.filter(call=>call==='pause').length,1,'StrictMode prepares one snapshot and keeps the pause');
assert.equal(guarded.calls.includes('resume'),false);
assert.equal(guarded.confirm().props.disabled,true);guarded.confirm().props.onClick();await guarded.settle();
assert(!guarded.calls.some(call=>Array.isArray(call)&&call[0]==='signOut'));
guarded.download();assert.equal(guarded.confirm().props.disabled,true,'download alone does not confirm deletion');
guarded.acknowledge();assert.equal(guarded.confirm().props.disabled,false);
guarded.bump();guarded.confirm().props.onClick();await guarded.settle();
assert(!guarded.calls.includes('commit'),'changed snapshot cannot authorize deletion');assert.equal(guarded.confirm().props.disabled,true);
guarded.unmount();await new Promise(resolve=>setImmediate(resolve));assert(guarded.calls.includes('resume'),'cancellation resumes sync');

const completed = await removalForm();completed.download();completed.acknowledge();completed.confirm().props.onClick();await completed.settle();
assert(completed.calls.some(call=>Array.isArray(call)&&call[0]==='signOut'&&call[1]==='local'));
assert(completed.calls.some(call=>Array.isArray(call)&&call[0]==='clear'&&call[1]===A));
assert(completed.calls.indexOf('commit')<completed.calls.findIndex(call=>Array.isArray(call)&&call[0]==='signOut'));
assert(completed.calls.findIndex(call=>Array.isArray(call)&&call[0]==='signOut')<completed.calls.findIndex(call=>Array.isArray(call)&&call[0]==='clear'));
assert(completed.calls.includes('reload'));assert(!completed.calls.includes('resume'),'unmount during committed deletion cannot restart sync');
const failed = await removalForm({signOutFails:true});failed.download();failed.acknowledge();failed.confirm().props.onClick();await failed.settle();
assert(!failed.calls.some(call=>Array.isArray(call)&&call[0]==='clear'));
assert(failed.calls.some(call=>Array.isArray(call)&&call[0]==='progress'&&call[1]==='error'));
assert(failed.calls.includes('release'));
console.log('PASS cleanup form: StrictMode safe preparation, download plus acknowledgement required, stale export blocked, cancellation resumes, local sign-out precedes purge, no sync restart during commit, sign-out failure never purges.');

const changedBeforeLogout=await removalForm({switchDuringYield:true});changedBeforeLogout.download();changedBeforeLogout.acknowledge();changedBeforeLogout.confirm().props.onClick();await changedBeforeLogout.settle();
assert(!changedBeforeLogout.calls.some(call=>Array.isArray(call)&&['signOut','clear'].includes(call[0])),'A→B after getSession must not revoke B or purge either account');
assert.equal(JSON.parse(changedBeforeLogout.authStorage.getItem(AUTH_KEY)).user.id,B);
assert(!changedBeforeLogout.calls.includes('reload'));
const changedDuringLogout=await removalForm({switchDuringRevoke:true});changedDuringLogout.download();changedDuringLogout.acknowledge();changedDuringLogout.confirm().props.onClick();await changedDuringLogout.settle();
assert.deepEqual(changedDuringLogout.calls.filter(call=>Array.isArray(call)&&call[0]==='signOut'),[['signOut','local',TOKEN_A]]);
assert(!changedDuringLogout.calls.some(call=>Array.isArray(call)&&call[0]==='clear'));
assert.equal(JSON.parse(changedDuringLogout.authStorage.getItem(AUTH_KEY)).access_token,TOKEN_B);
console.log('PASS account-race regression: change during setTimeout(0) aborts before logout; legacy-tab change during revoke only revokes captured A, preserves B credentials and refuses purge.');

// Every SDK storage writer uses the same public adapter: B is queued until the
// captured session A has been revoked and A's local cleanup has completed.
const shared=new MemoryStorage();shared.setItem('alm:active-account',A);shared.setItem(AUTH_KEY,sessionRecord(A,TOKEN_A));
const api=load('src/services/authSessionStorage.ts',{}, {localStorage:shared,navigator:{locks:makeLocks()},atob}).createAuthSessionStorage(AUTH_KEY);
let releaseLogout,startedLogout,cleared=false,wroteB=false;
const started=new Promise(resolve=>startedLogout=resolve),finished=new Promise(resolve=>releaseLogout=resolve);
const removal=api.removeExpectedSession(A,TOKEN_A,async token=>{assert.equal(token,TOKEN_A);startedLogout();await finished;return {error:null};},async()=>{assert.equal(shared.getItem(AUTH_KEY),null);cleared=true;});
await started;
const lateRefresh=api.storage.setItem(AUTH_KEY,sessionRecord(A,jwt(A,A_SESSION,'refreshed')));
const rejectedRefresh=assert.rejects(lateRefresh,/ya se ha cerrado/);
const signingInB=api.storage.setItem(AUTH_KEY,sessionRecord(B,TOKEN_B)).then(()=>{wroteB=true;shared.setItem('alm:active-account',B);});
await new Promise(resolve=>setImmediate(resolve));assert.equal(wroteB,false);assert.equal(JSON.parse(shared.getItem(AUTH_KEY)).user.id,A);
releaseLogout();await Promise.all([removal,signingInB,rejectedRefresh]);assert(cleared);assert(wroteB);assert.equal(JSON.parse(shared.getItem(AUTH_KEY)).user.id,B);
const withoutLocks=load('src/services/authSessionStorage.ts',{}, {localStorage:shared,navigator:{},atob}).createAuthSessionStorage(AUTH_KEY);
assert.equal(await withoutLocks.storage.getItem(AUTH_KEY),shared.getItem(AUTH_KEY),'ordinary Auth remains available without locks');
await assert.rejects(()=>withoutLocks.removeExpectedSession(B,TOKEN_B,async()=>{throw Error('must not revoke');},async()=>{throw Error('must not purge');}),/navegador/);
assert.equal(JSON.parse(shared.getItem(AUTH_KEY)).user.id,B);
console.log('PASS public Auth storage adapter: cross-tab session writes serialize through cleanup; B remains active afterwards; unsupported locking blocks only destructive cleanup, not normal Auth.');

const newAToken=jwt(A,'33333333-4444-4555-8666-777777777777');await api.storage.setItem(AUTH_KEY,sessionRecord(A,newAToken));assert.equal(JSON.parse(shared.getItem(AUTH_KEY)).access_token,newAToken,'new session for the same account remains allowed');
console.log('PASS refresh race: rotated tokens from the closed session are rejected; a new login to the same account is preserved.');
shared.setItem(AUTH_KEY,sessionRecord(A,jwt(A,A_SESSION,'legacy-after-cleanup')));
const legacyRecord=shared.getItem(AUTH_KEY);assert.equal(await api.storage.getItem(AUTH_KEY),null,'legacy writers cannot make a current client hydrate the closed session');assert.equal(shared.getItem(AUTH_KEY),legacyRecord,'filtering a stale read does not delete another writer\'s storage');
shared.setItem(AUTH_KEY,sessionRecord(B,TOKEN_B));assert.equal(JSON.parse(await api.storage.getItem(AUTH_KEY)).user.id,B,'B remains readable and untouched');
console.log('PASS legacy read: a stale closed-session write is treated as signed out, while B remains readable without any destructive read.');
