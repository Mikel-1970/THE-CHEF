import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { loadSource } from './revapp-catalog-fixture.mjs';

// Every identity, policy approval and Auth response below is synthetic. No SDK,
// account storage, network request, email or microphone permission is used.
const privacy = loadSource('src/config/privacy.ts');
const approvedNotice = {
  ...privacy.privacyConfig,
  status: 'approved',
  controllerName: 'Responsable de prueba',
  rightsEmail: 'rights@example.test',
  legalBases: 'Prestación del servicio en esta prueba aislada.',
  retention: 'Conservación definida exclusivamente para la prueba.',
  internationalTransfers: 'Condiciones sintéticas documentadas en la prueba.',
  approvedAt: '2026-12-03T12:00:00Z',
};
const openRegistration = {
  ...privacy.registrationConfig,
  state: 'open',
  conditionsStatus: 'approved',
  conditionsVersion: 'synthetic-conditions-v1',
  serverPolicyVerifiedAt: '2026-12-03T12:00:00Z',
};
assert.equal(privacy.isPrivacyNoticeApproved({ ...privacy.privacyConfig, status: 'draft' }), false);
assert.equal(privacy.isRegistrationOpen(), false, 'the published registration policy remains closed');
assert.equal(privacy.isPrivacyNoticeApproved(approvedNotice), true);
assert.equal(privacy.isRegistrationOpen(approvedNotice), false, 'approving a notice alone must never reopen registration');
assert.equal(privacy.isRegistrationOpen(approvedNotice, openRegistration), true, 'explicitly approved synthetic policies can exercise the permitted branch');
for (const override of [
  { state: 'closed' },
  { conditionsStatus: 'draft' },
  { conditionsVersion: null },
  { serverPolicyVerifiedAt: null },
  { serverPolicyVerifiedAt: 'not-a-date' },
]) assert.equal(privacy.isRegistrationOpen(approvedNotice, { ...openRegistration, ...override }), false);

const compile = file => ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
const code = {
  access: compile('src/pages/AccessPage.tsx'),
  welcome: compile('src/components/WelcomeSplash.tsx'),
};
function nodes(node, predicate) {
  if (Array.isArray(node)) return node.flatMap(item => nodes(item, predicate));
  if (!node?.props) return [];
  return [...(predicate(node) ? [node] : []), ...nodes(node.props.children, predicate)];
}
function content(node) {
  if (Array.isArray(node)) return node.map(content).join('');
  if (node?.props) return content(node.props.children);
  return typeof node === 'string' || typeof node === 'number' ? String(node) : '';
}
function harness({ open = false, signupError = null, loginError = null, microphone = 'enabled', welcome = false } = {}) {
  const policy = { notice: { ...(open ? approvedNotice : privacy.privacyConfig) }, registration: { ...(open ? openRegistration : privacy.registrationConfig) } };
  const calls = { signup: [], login: [], reset: [], settings: [], authenticated: 0, microphone: 0, preference: [], choices: [] };
  const slots = [];
  let cursor = 0;
  let tree;
  const state = initial => {
    const index = cursor++;
    if (!(index in slots)) slots[index] = typeof initial === 'function' ? initial() : initial;
    return [slots[index], value => { slots[index] = typeof value === 'function' ? value(slots[index]) : value; }];
  };
  const modules = {
    react: { useState: state, useRef: value => { const index = cursor++; return slots[index] ?? (slots[index] = { current: value }); }, useEffect: () => {} },
    'react/jsx-runtime': { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }), Fragment: 'Fragment' },
    'react-router-dom': { Link: 'a' },
    '../config/privacy': { ...privacy, privacyConfig: policy.notice, isRegistrationOpen: () => privacy.isRegistrationOpen(policy.notice, policy.registration) },
    '../AppContext': { useApp: () => ({ settings: { avatarEmoji: 'chef-man', displayName: '', loginUser: '' }, updateSettings: value => calls.settings.push(value) }) },
    '../services/supabaseClient': { supabase: { auth: {
      signUp: async payload => { calls.signup.push(payload); return { data: { session: null }, error: signupError }; },
      signInWithPassword: async payload => { calls.login.push(payload); return { error: loginError }; },
      resetPasswordForEmail: async (email, options) => { calls.reset.push({ email, options }); return { error: null }; },
    } } },
    '../utils/microphonePreference': {
      loadMicrophonePreference: () => microphone,
      requestMicrophoneAccess: async () => { calls.microphone++; },
      saveMicrophonePreference: value => calls.preference.push(value),
    },
    '../components/WelcomeSplash': { WelcomeSplash: 'WelcomeSplash' },
    '../components/AvatarPicker': { AvatarPicker: 'AvatarPicker' },
    '../components/BrandMark': { BrandMark: 'BrandMark' },
    './BrandMark': { BrandMark: 'BrandMark' },
    './ChefAvatar': { ChefAvatar: 'ChefAvatar' },
    './FoodCollage': { FoodCollage: 'FoodCollage' },
    'lucide-react': {},
  };
  const exported = {};
  vm.runInNewContext(welcome ? code.welcome : code.access, {
    exports: exported,
    require: name => {
      if (name.endsWith('.css')) return {};
      if (name in modules) return modules[name];
      throw Error('Unexpected non-fixture import: ' + name);
    },
    sessionStorage: { getItem: () => null, removeItem: () => {} },
    window: { location: { origin: 'https://app.example.test' } },
    fetch: () => { throw Error('Network is forbidden in this test'); },
  });
  const render = () => {
    cursor = 0;
    tree = welcome
      ? exported.WelcomeSplash({ children: 'Access form fixture', onChoose: choice => calls.choices.push(choice) })
      : exported.AccessPage({ onAuthenticated: () => calls.authenticated++ });
    return tree;
  };
  const find = predicate => nodes(tree, predicate)[0];
  const button = text => find(node => node.type === 'button' && content(node) === text);
  const input = (autocomplete, value, index = 0) => {
    const field = nodes(tree, node => node.type === 'input' && node.props.autoComplete === autocomplete)[index];
    assert(field, 'Missing input: ' + autocomplete);
    field.props.onChange({ target: { value } });
    render();
  };
  const submit = async () => {
    const form = find(node => node.type === 'form');
    assert(form, 'Expected a permitted form');
    await form.props.onSubmit({ preventDefault() {} });
    render();
  };
  const register = () => {
    tree.props.onChoose('register');
    render();
    input('name', 'Persona de prueba');
    input('email', '  New.Person@example.test  ');
    input('new-password', 'Synthetic-password-123', 0);
    input('new-password', 'Synthetic-password-123', 1);
  };
  render();
  return { policy, calls, render, find, button, input, submit, register, get tree() { return tree; } };
}

// Closed registration is visibly explained. No registration-specific controls
// exist, including after a direct call to the mode callback.
const closed = harness();
assert(!closed.button('Crear cuenta'));
closed.tree.props.onChoose('register');
closed.render();
assert(!closed.find(node => node.type === 'input' && ['name', 'new-password'].includes(node.props.autoComplete)));
assert(!closed.find(node => node.type === 'AvatarPicker'));
assert(closed.find(node => node.type === 'a' && node.props.to === '/privacidad'));
assert.equal(closed.calls.signup.length, 0);

const splash = harness({ welcome: true });
assert(!splash.button('Regístrate'));
assert.match(content(splash.find(node => node.props.role === 'status')), /nuevas cuentas están temporalmente pausadas/i);
assert(splash.find(node => node.type === 'a' && node.props.to === '/privacidad'));
splash.button('Entrar con mi cuenta').props.onClick();
assert.deepEqual(splash.calls.choices, ['login']);
const staleSplash = harness({ welcome: true, open: true });
const oldRegisterButton = staleSplash.button('Regístrate');
staleSplash.policy.registration.state = 'closed';
oldRegisterButton.props.onClick();
assert.deepEqual(staleSplash.calls.choices, ['login'], 'an old welcome callback cannot reopen registration');

// Bypass presentation: submit the real, previously rendered callback after the
// policy changes. The guard must run before Auth, profile persistence or success.
for (const revoke of [policy => { policy.notice.status = 'draft'; }, policy => { policy.registration.state = 'closed'; }]) {
  const stale = harness({ open: true });
  stale.register();
  const oldSubmit = stale.find(node => node.type === 'form').props.onSubmit;
  revoke(stale.policy);
  await oldSubmit({ preventDefault() {} });
  stale.render();
  assert.equal(stale.calls.signup.length, 0);
  assert.equal(stale.calls.login.length, 0);
  assert.equal(stale.calls.reset.length, 0);
  assert.equal(stale.calls.settings.length, 0);
  assert.equal(stale.calls.authenticated, 0);
  assert(!stale.find(node => node.type === 'input'), 'a closed registration view collects no fields');
  assert.match(content(stale.find(node => node.props.role === 'alert')), /temporalmente pausadas/);
}

const permitted = harness({ open: true });
permitted.register();
assert.match(content(permitted.tree), /Responsable de prueba/);
assert(permitted.find(node => node.type === 'a' && node.props.href === 'mailto:rights@example.test'));
await permitted.submit();
assert.equal(permitted.calls.signup.length, 1);
assert.equal(permitted.calls.signup[0].email, 'new.person@example.test');
assert.equal(permitted.calls.signup[0].options.emailRedirectTo, 'https://app.example.test');
assert.equal(permitted.calls.authenticated, 0, 'email confirmation must precede authentication');
assert.equal(permitted.calls.settings.length, 1);
assert.equal(permitted.find(node => node.type === 'input' && node.props.autoComplete === 'current-password').props.value, '');
assert.match(content(permitted.find(node => node.props.role === 'status')), /Registro creado/);
assert(!permitted.find(node => node.props.role === 'alert'));

for (const signupError of [
  { status: 422, code: 'signup_disabled', message: 'Provider detail must not be exposed' },
  { status: 400, message: 'Signups not allowed for this instance' },
]) {
  const denied = harness({ open: true, signupError });
  denied.register();
  await denied.submit();
  assert.equal(denied.calls.signup.length, 1);
  assert.equal(denied.calls.authenticated, 0);
  assert.equal(denied.calls.settings.length, 0);
  assert.match(content(denied.find(node => node.props.role === 'alert')), /nuevas cuentas están temporalmente pausadas/i);
  assert(!denied.find(node => node.props.role === 'status'));
}

const login = harness();
login.input('email', ' Existing@example.test ');
login.input('current-password', 'Synthetic-password-123');
await login.submit();
assert.equal(login.calls.signup.length, 0);
assert.equal(login.calls.login.length, 1);
assert.equal(login.calls.login[0].email, 'existing@example.test');
assert.equal(login.calls.authenticated, 1);

const wrongLogin = harness({ loginError: { status: 400, message: 'Invalid login credentials' } });
wrongLogin.input('email', 'existing@example.test');
wrongLogin.input('current-password', 'Synthetic-password-123');
await wrongLogin.submit();
assert.equal(content(wrongLogin.find(node => node.props.role === 'alert')), 'Correo o contraseña incorrectos.');
assert.equal(wrongLogin.calls.authenticated, 0);
assert.equal(wrongLogin.calls.signup.length, 0);

const recover = harness();
recover.button('¿Has olvidado la contraseña?').props.onClick();
recover.render();
recover.input('email', 'existing@example.test');
await recover.submit();
assert.equal(recover.calls.reset.length, 1);
assert.equal(recover.calls.reset[0].options.redirectTo, 'https://app.example.test');
assert.equal(recover.calls.signup.length, 0);
assert.match(content(recover.find(node => node.props.role === 'status')), /Te hemos enviado un enlace/);
assert(!recover.find(node => node.props.role === 'alert'));

for (const allow of [false, true]) {
  const mic = harness({ microphone: 'unset' });
  mic.input('email', 'existing@example.test');
  mic.input('current-password', 'Synthetic-password-123');
  await mic.submit();
  assert.equal(mic.calls.authenticated, 0);
  assert.match(content(mic.tree), /¿Permitir el micrófono\?/);
  mic.button(allow ? 'Permitir micrófono' : 'Ahora no').props.onClick();
  // The source callback deliberately returns void; let promises from both the
  // VM and host realms settle before checking the mocked permission result.
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(mic.calls.authenticated, 1);
  assert.equal(mic.calls.microphone, allow ? 1 : 0);
  assert.deepEqual(mic.calls.preference, allow ? [] : ['disabled']);
}

console.log('PASS registration privacy: closed UI, fresh submit guard, independent reopening policy, stale callbacks, approved synthetic branch, server signup denial in Spanish, accessible errors/success, existing login/reset and microphone choices. No network, accounts or messages.');
