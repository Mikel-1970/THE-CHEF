import { Link } from 'react-router-dom';
import { isRegistrationOpen, privacyConfig } from '../config/privacy';
import './PrivacyPage.css';
import { AvatarPicker } from '../components/AvatarPicker';
import { WelcomeSplash } from '../components/WelcomeSplash';
import { BrandMark } from '../components/BrandMark';
import { Eye, EyeOff, KeyRound, LockKeyhole, Mic, UserRound } from 'lucide-react';
import { FormEvent, useEffect, useState, useRef } from 'react';
import { useApp } from '../AppContext';
import { supabase } from '../services/supabaseClient';
import { loadMicrophonePreference, requestMicrophoneAccess, saveMicrophonePreference } from '../utils/microphonePreference';
import '../entry-flow.css';

type AccessMode = 'login' | 'register' | 'recover';
type Props = { onAuthenticated: () => void };
const REGISTRATION_PAUSED_MESSAGE = 'Las nuevas cuentas están temporalmente pausadas. Si ya tienes cuenta, puedes entrar o recuperar el acceso.';

export function AccessPage({ onAuthenticated }: Props) {
  const { settings, updateSettings } = useApp();
  const [mode, setMode] = useState<AccessMode>('login');
  const [avatar, setAvatar] = useState(settings.avatarEmoji);
  const [name, setName] = useState(settings.displayName);
  const [user, setUser] = useState(settings.loginUser);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const submitting=useRef(false);const [busy,setBusy]=useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [micStep, setMicStep] = useState(false);
  const [micBusy, setMicBusy] = useState(false);
  const [cleaned] = useState(() => sessionStorage.getItem('alm:device-cleanup-complete')==='1');
  const registrationOpen = isRegistrationOpen();
  useEffect(()=>{if(cleaned)sessionStorage.removeItem('alm:device-cleanup-complete');},[cleaned]);

  const chooseMode = (chosen: AccessMode) => {
    setMode(chosen === 'register' && !isRegistrationOpen() ? 'login' : chosen);
    setError('');
    setStatus('');
    setPassword('');
    setConfirmPassword('');
  };

  const finishAuthentication = () => {
    if (loadMicrophonePreference() === 'unset') setMicStep(true);
    else onAuthenticated();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setStatus('');
    // Recheck on submission: hiding a button does not protect an already-open form.
    if (mode === 'register' && !isRegistrationOpen()) {
      setName(settings.displayName);
      setAvatar(settings.avatarEmoji);
      setUser(settings.loginUser);
      setPassword('');
      setConfirmPassword('');
      setError(REGISTRATION_PAUSED_MESSAGE);
      return;
    }
    const email = user.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError('Introduce un correo electrónico válido.'); return; }

    if (mode === 'recover') {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
      if (resetError) throw resetError;
      setStatus('Te hemos enviado un enlace para crear una nueva contraseña. Revisa tu correo.');
      return;
    }
    if (password.length < 8) { setError('La contraseña debe tener al menos 8 caracteres.'); return; }
    if (mode === 'register') {
      if (!name.trim()) { setError('Indica tu nombre.'); return; }
      if (password !== confirmPassword) { setError('Las contraseñas no coinciden.'); return; }
      const { data, error: signUpError } = await supabase.auth.signUp({ email, password, options: { data: { display_name: name.trim(), avatar_emoji: avatar }, emailRedirectTo: window.location.origin } });
      if (signUpError) throw signUpError;
      updateSettings({ displayName: name.trim(), avatarEmoji: avatar, profileImage: undefined, loginUser: email, loginPassword: undefined });
      if (!data.session) { setMode('login'); setPassword(''); setConfirmPassword(''); setStatus('Registro creado. Revisa tu correo y pulsa el enlace de confirmación. Después podrás entrar aquí.'); return; }
      finishAuthentication();
      return;
    }
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) throw signInError;
    updateSettings({ loginUser: email, loginPassword: undefined });
    finishAuthentication();
  };

  const safeSubmit = async (event: FormEvent) => {
    event.preventDefault();if(submitting.current)return;submitting.current=true;setBusy(true);
    try { await submit(event); } catch (caught) { setError(friendlyAuthError(caught)); }
    finally{submitting.current=false;setBusy(false)}
  };

  const allowMicrophone = async () => {
    if (micBusy) return;
    setMicBusy(true);
    await requestMicrophoneAccess();
    setMicBusy(false);
    onAuthenticated();
  };

  const skipMicrophone = () => { saveMicrophonePreference('disabled'); onAuthenticated(); };

  if (micStep) return <div className="entry-page"><section className="entry-card microphone-entry-card"><div className="entry-brand-mark"><BrandMark /></div><div className="entry-round-icon"><Mic size={34} /></div><span className="entry-eyebrow">CONFIGURACIÓN INICIAL</span><h1>¿Permitir el micrófono?</h1><p>Podrás dictar pulsando el botón del micrófono y volver a pulsarlo para parar.</p><div className="entry-actions stacked"><button className="entry-primary" type="button" onClick={() => void allowMicrophone()} disabled={micBusy}>{micBusy ? 'Solicitando permiso…' : 'Permitir micrófono'}</button><button className="entry-secondary" type="button" onClick={skipMicrophone}>Ahora no</button></div><small>El permiso real lo gestiona iPhone/Safari. Si lo deniegas, podrás activarlo después desde Ajustes.</small></section></div>;

  return <WelcomeSplash onChoose={chooseMode} avatar={mode === 'register' ? avatar : settings.avatarEmoji} greeting={mode === 'login' && settings.displayName ? `Bienvenido, ${settings.displayName}` : undefined}>
    <section key={mode} className="access-card">
      <span className="entry-eyebrow">ACCESO BETA</span>
      {mode !== 'login' && <h2>{mode === 'register' ? registrationOpen ? 'Crear usuario' : 'Nuevas altas pausadas' : 'Recuperar contraseña'}</h2>}
      <p>{mode === 'login' ? 'Entra para tener tus recetas, favoritos e historial sincronizados en todos tus dispositivos.' : mode === 'register' ? registrationOpen ? 'Crea tu cuenta para guardar tu cocina en la nube.' : REGISTRATION_PAUSED_MESSAGE : 'Te enviaremos un enlace seguro para cambiar la contraseña.'}</p>
      {cleaned&&<p role="status">Las copias de esta cuenta se han eliminado de este navegador y la sesión se ha cerrado.</p>}
      {error && <div className="entry-message" role="alert" aria-atomic="true">{error}</div>}
      {status && <div className="entry-message success" role="status" aria-atomic="true">{status}</div>}
      {mode === 'register' && registrationOpen && <div className="entry-privacy-note">{privacyConfig.controllerName} trata tu correo y perfil para crear la cuenta y guardar y sincronizar tu cocina. Las funciones de IA que solicites envían el contenido necesario a OpenAI a través de nuestros servicios. Puedes ejercer tus derechos en <a href={`mailto:${privacyConfig.rightsEmail}`}>{privacyConfig.rightsEmail}</a>. <Link to="/privacidad">Consulta la información de privacidad antes de crear tu cuenta.</Link></div>}
      {(mode !== 'register' || registrationOpen) && <form className="entry-form" onSubmit={safeSubmit}>
        {mode === 'register' && <><label><span>Nombre</span><div className="entry-input"><UserRound size={18} /><input value={name} onChange={event => setName(event.target.value)} autoComplete="name" placeholder="Tu nombre" /></div></label><AvatarPicker value={avatar} onChange={setAvatar} /></>}
        <label><span>Correo electrónico</span><div className="entry-input"><UserRound size={18} /><input value={user} onChange={event => setUser(event.target.value)} type="email" autoComplete="email" placeholder="tu@correo.com" required /></div></label>
        {mode !== 'recover' && <label><span>Contraseña</span><div className="entry-input"><KeyRound size={18} /><input type={showPassword ? 'text' : 'password'} value={password} onChange={event => setPassword(event.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="Mínimo 8 caracteres" required /><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button></div></label>}
        {mode === 'register' && <label><span>Repetir contraseña</span><div className="entry-input"><LockKeyhole size={18} /><input type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} autoComplete="new-password" placeholder="Repite la contraseña" required /></div></label>}
        <button className="entry-primary" type="submit" disabled={busy}>{busy?'Conectando…':mode === 'login' ? 'Entrar' : mode === 'register' ? 'Crear cuenta' : 'Enviar enlace'}</button>
      </form>}
      <div className="entry-links">{mode !== 'login' && <button type="button" onClick={() => chooseMode('login')}>Volver al acceso</button>}{mode === 'login' && <>{registrationOpen && <button type="button" onClick={() => chooseMode('register')}>Crear cuenta</button>}<button type="button" onClick={() => chooseMode('recover')}>¿Has olvidado la contraseña?</button></>}</div>
      <Link to="/privacidad" className="entry-local-note">Información de privacidad</Link>
      <small className="entry-local-note">Tus recetas, favoritos, historial y ajustes se guardan asociados a tu cuenta y estarán disponibles desde el móvil y el ordenador.</small>
    </section>
  </WelcomeSplash>;
}

function friendlyAuthError(error: unknown) {
  const detail = error && typeof error === 'object' ? error as { message?: unknown; status?: unknown; code?: unknown } : {};
  const message = typeof detail.message === 'string' ? detail.message : typeof error === 'string' ? error : '';
  if (detail.code === 'signup_disabled' || /signup_disabled|signups not allowed|signups? (?:are )?disabled/i.test(message)) return REGISTRATION_PAUSED_MESSAGE;
  if ((typeof detail.status === 'number' && detail.status >= 500) || /database error|querying schema|read.only transaction|unexpected_failure/i.test(message)) return 'El servicio de acceso no está disponible en este momento. Inténtalo de nuevo en unos minutos.';
  if (/failed to fetch|fetch failed|network|load failed|offline/i.test(message)) return 'No hemos podido conectar con el servicio de acceso. Comprueba tu conexión e inténtalo de nuevo.';
  if (/invalid login credentials/i.test(message)) return 'Correo o contraseña incorrectos.';
  if (/email not confirmed/i.test(message)) return 'Confirma tu correo antes de entrar.';
  if (/user already registered/i.test(message)) return 'Ese correo ya está registrado. Prueba a entrar o recuperar la contraseña.';
  if (/password should be at least/i.test(message)) return 'La contraseña debe tener al menos 8 caracteres.';
  return 'No se ha podido completar el acceso. Inténtalo de nuevo.';
}
