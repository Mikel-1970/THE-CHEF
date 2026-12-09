import { ChiliIcon } from '../components/ChiliIcon';
import { SettingsAbout } from '../components/SettingsAbout';
import { BadgeCheck, Edit3, Info, Languages, Mic, MicOff, Monitor, Moon, Save, ShieldCheck, Smartphone, Sun, Type, UserRound, WandSparkles } from 'lucide-react';
import { AlmIcon } from '../components/AlmIcon';
import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { AlmPageHeader } from '../components/AlmPageHeader';
import { ChefAvatar, CHEF_AVATARS, normalizeChefAvatar } from '../components/ChefAvatar';
import { Chip } from '../components/Chip';
import { NumberStepper } from '../components/NumberStepper';
import { useApp } from '../AppContext';
import { useAuth } from '../services/AuthContext';
import { supabase } from '../services/supabaseClient';
import { avatarName } from '../data/avatarNames';
import type { AppLanguage, CookingLevel, FontScale, SpiceLevel } from '../services/storage';
import { loadMicrophonePreference, requestMicrophoneAccess, saveMicrophonePreference, type MicrophonePreference } from '../utils/microphonePreference';
import { navigateBackOrHome } from '../utils/navigation';
import './SettingsPage.css';

const fontScaleLabels: Array<{ value: FontScale; label: string }> = [
  { value: 'normal', label: 'Normal' },
  { value: 'large', label: 'Grande' },
  { value: 'xlarge', label: 'Muy grande' }
];

const LANGUAGE_OPTIONS: Array<{ value: AppLanguage; label: string }> = [
  { value: 'es', label: 'Español' },
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'Français' },
  { value: 'de', label: 'Deutsch' },
  { value: 'it', label: 'Italiano' },
  { value: 'pt', label: 'Português' },
  { value: 'zh', label: '中文' }
];

export function SettingsPage() {
  const { user } = useAuth();
  const isBetaAdmin = user?.email?.toLowerCase() === 'admin@example.invalid';
  const identity = user ? { user: { email: user.email || '', name: String(user.user_metadata?.display_name || '') }, stableUrl: window.location.origin } : null;
  const { settings, updateSettings } = useApp();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [micPreference, setMicPreference] = useState<MicrophonePreference>(() => loadMicrophonePreference());
  const [micBusy, setMicBusy] = useState(false);
  const currentAvatar = normalizeChefAvatar(settings.avatarEmoji);

  const saveAndReturn = () => {
    try {
      updateSettings(settings);
      navigateBackOrHome(navigate);
    } catch {
      setSaveError('No se han podido guardar los cambios. Comprueba el almacenamiento del navegador e inténtalo de nuevo.');
    }
  };

  const enableMicrophone = async () => {
    if (micBusy) return;
    setMicBusy(true);
    setMicPreference(await requestMicrophoneAccess());
    setMicBusy(false);
  };

  const disableMicrophone = () => {
    saveMicrophonePreference('disabled');
    setMicPreference('disabled');
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  return (
    <AppShell>
      <AlmPageHeader eyebrow="TU PERFIL DE COCINA" title="Ajustes" subtitle="Preferencias visuales y de uso para que ¡A la mesa! cocine contigo." accent="Tu cocina, siempre contigo" />
      <div className="page-content nav-safe alm-settings-page">
        <section className="settings-ui-hero">
          <div className="settings-ui-brand">
            <span className="settings-mini-logo">¡A la mesa!</span>
            <span>Componentes globales</span>
          </div>
          <div className="settings-ui-profile">
            <ChefAvatar avatar={settings.avatarEmoji} size={86} showHat={false} />
            <div>
              <small>Tu perfil</small>
              <h2>{settings.displayName || 'Tu cocina'}</h2>
              <p>{identity ? 'Sesión verificada' : 'Perfil local de la beta'}</p>
            </div>
          </div>
          <div className="settings-ui-actions">
            <button type="button" className="settings-primary-action" onClick={saveAndReturn}><Save size={19} /> Guardar cambios</button>
            <button type="button" className="settings-secondary-action" aria-expanded={editing} onClick={() => setEditing(value => !value)}><Edit3 size={18} /> {editing ? 'Cerrar edición' : 'Editar perfil'}</button>
            {identity && <button type="button" className="settings-secondary-action" onClick={() => void signOut()}>Cerrar sesión</button>}
          </div>
        </section>

        <section className="settings-overview-grid" aria-label="Resumen de ajustes">
          <MetricTile icon={<Sun size={24} />} label="Tema" value={settings.theme === 'dark' ? 'Oscuro' : settings.theme === 'light' ? 'Claro' : 'Auto'} />
          <MetricTile icon={<Languages size={24} />} label="Idioma IA" value={LANGUAGE_OPTIONS.find(option => option.value === settings.language)?.label || 'Español'} />
          <MetricTile icon={micPreference === 'enabled' ? <Mic size={24} /> : <MicOff size={24} />} label="Voz" value={micPreference === 'enabled' ? 'Activa' : 'Manual'} />
          <MetricTile icon={<AlmIcon name="users" size={25} />} label="Raciones" value={`${settings.defaultServings}`} />
        </section>

        {editing && (
          <section className="settings-guide-card settings-profile-editor">
            <SectionTitle icon={<UserRound size={21} />} title="Datos y avatar" subtitle={identity ? (isBetaAdmin ? 'Administrador de pruebas · cuenta verificada' : 'Cuenta verificada') : 'Datos locales de acceso.'} />
            <div className="settings-user-fields settings-guide-fields">
              <label><span>Nombre</span><input value={settings.displayName} onChange={event => updateSettings({ displayName: event.target.value })} autoComplete="name" placeholder="Tu nombre" /></label>
              <label><span>Usuario / correo</span><input value={settings.loginUser} readOnly autoComplete="username" placeholder="Usuario" /></label>
            </div>
            <div className="settings-access-note">
              <ShieldCheck size={17} />
              <span>{identity ? <>Identidad de cuenta verificada. Consulta el aviso de sincronización para conocer el estado de tus datos. <button type="button" className="settings-inline-button" onClick={() => void signOut()}>Cerrar sesión</button></> : 'Inicia sesión para sincronizar tus recetas entre dispositivos.'}</span>
            </div>
            <div className="settings-avatar-panel">
              <div className="settings-avatar-current">
                <ChefAvatar avatar={settings.avatarEmoji} size={76} showHat={false} />
                <div><strong>{avatarName(currentAvatar)}</strong><small>Será tu asistente en navegación, esperas y PDF.</small></div>
              </div>
              <div className="avatar-gallery settings-avatar-gallery" aria-label="Avatares disponibles">
                {CHEF_AVATARS.map(avatar => (
                  <button type="button" className={currentAvatar === avatar.id ? 'active' : ''} key={avatar.id} onClick={() => updateSettings({ avatarEmoji: avatar.id, profileImage: undefined })} aria-label={`Elegir avatar ${avatarName(avatar.id)}`} title={avatarName(avatar.id)}>
                    <ChefAvatar avatar={avatar.id} size={48} showHat={false} />
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        <SettingsSection icon={<Sun size={22} />} title="Tema visual" subtitle="Claro, oscuro o automático según el dispositivo.">
          <div className="settings-chip-grid">
            {([{ value: 'light', label: 'Claro', Icon: Sun }, { value: 'dark', label: 'Oscuro', Icon: Moon }, { value: 'auto', label: 'Automático', Icon: Monitor }] as const).map(({ value, label, Icon }) => (
              <Chip key={value} selected={(settings.theme || 'auto') === value} onClick={() => updateSettings({ theme: value })}><Icon size={16} /> {label}</Chip>
            ))}
          </div>
        </SettingsSection>

        <SettingsSection icon={<WandSparkles size={22} />} title="Biblioteca primero" subtitle="Recetas listas para cocinar, con imágenes ya preparadas.">
          <div className="settings-message-card">
            <BadgeCheck size={18} />
            <p>La búsqueda consulta primero la biblioteca. La IA solo se utiliza cuando pulsas generar, revisar o personalizar una receta.</p>
          </div>
          <div className="settings-message-card"><p>{isBetaAdmin ? 'Cuenta administradora: IA habilitada sin límite para pruebas.' : 'La IA se utiliza según el plan y los usos disponibles de tu cuenta.'}</p></div>
          {isBetaAdmin&&<button type="button" className="settings-primary-action" onClick={()=>navigate('/administracion')}>Gestión de usuarios</button>}<button type="button" className="settings-primary-action" onClick={() => navigate('/mi-plan')}>Consultar planes</button>
        </SettingsSection>

        <SettingsSection icon={micPreference === 'enabled' ? <Mic size={22} /> : <MicOff size={22} />} title="Micrófono" subtitle="Dictado por voz para peticiones, ingredientes y recetas.">
          <div className="settings-status-row">
            <span className={micPreference === 'enabled' ? 'status-good' : 'status-neutral'} />
            <strong>{micPreference === 'enabled' ? 'Micrófono activado' : micPreference === 'unsupported' ? 'No disponible en este dispositivo' : 'Micrófono desactivado'}</strong>
          </div>
          {micPreference !== 'enabled' ? (
            <button type="button" className="settings-secondary-action full" onClick={() => void enableMicrophone()} disabled={micBusy}>{micBusy ? 'Solicitando permiso…' : 'Activar micrófono'}</button>
          ) : (
            <button type="button" className="settings-secondary-action full" onClick={disableMicrophone}>Desactivar en ¡A la mesa!</button>
          )}
        </SettingsSection>

        <SettingsSection icon={<Languages size={22} />} title="Idioma" subtitle="La biblioteca fija sigue en español; las recetas nuevas por IA usan el idioma elegido.">
          <select className="settings-select settings-guide-select" value={settings.language} onChange={event => updateSettings({ language: event.target.value as AppLanguage })}>
            {LANGUAGE_OPTIONS.map(option => <option value={option.value} key={option.value}>{option.label}</option>)}
          </select>
        </SettingsSection>

        <SettingsSection icon={<AlmIcon name="users" size={23} />} title="Comensales habituales" subtitle="Valor inicial para nuevas recetas.">
          <div className="settings-stepper-row"><NumberStepper value={settings.defaultServings} onChange={value => updateSettings({ defaultServings: value })} /></div>
        </SettingsSection>

        <SettingsSection icon={<Type size={22} />} title="Tamaño de texto" subtitle="Legibilidad de toda la aplicación.">
          <div className="settings-chip-grid">{fontScaleLabels.map(option => <Chip key={option.value} selected={settings.fontScale === option.value} onClick={() => updateSettings({ fontScale: option.value })}>{option.label}</Chip>)}</div>
        </SettingsSection>

        <SettingsSection icon={<AlmIcon name="chef" size={23} />} title="Nivel de cocina" subtitle="Afecta al detalle y dificultad recomendada.">
          <div className="settings-chip-grid">{(['Principiante', 'Intermedio', 'Avanzado'] as CookingLevel[]).map(value => <Chip key={value} selected={settings.cookingLevel === value} onClick={() => updateSettings({ cookingLevel: value })}>{value}</Chip>)}</div>
        </SettingsSection>

        <SettingsSection icon={<ChiliIcon />} title="Picante habitual" subtitle="Preferencia, no restricción.">
          <div className="settings-chip-grid">{(['Nada', 'Suave', 'Medio', 'Alto'] as SpiceLevel[]).map(value => <Chip key={value} selected={settings.spiceLevel === value} onClick={() => updateSettings({ spiceLevel: value })}>{value}</Chip>)}</div>
        </SettingsSection>

        <section className="settings-system-grid">
          <InfoTile icon={<Smartphone size={22} />} title="Aplicación web instalable" text="La versión de pruebas se instala desde HTTPS y funciona como app." />
          <InfoTile icon={<Info size={22} />} title="Versión de prueba" text={__BUILD_COMMIT__ ? `${__BUILD_COMMIT__.slice(0, 12)}${__BUILD_BRANCH__ ? ` · ${__BUILD_BRANCH__}` : ''}` : 'Build local / sin metadatos de despliegue'} />
          <InfoTile icon={<Info size={22} />} title="Fase 1" text="Versión beta con usuarios reales." />
        </section>

        {saveError && <p className="settings-error" role="alert">{saveError}</p>}
        <button className="settings-primary-action footer" onClick={saveAndReturn}><Save size={19} /> Guardar cambios</button>
        <div className="settings-about-wrapper"><SettingsAbout url={identity?.stableUrl || window.location.origin + import.meta.env.BASE_URL} /></div>
      </div>
    </AppShell>
  );
}

function SectionTitle({ icon, title, subtitle }: { icon: ReactNode; title: string; subtitle: string }) {
  return <div className="settings-section-title"><span>{icon}</span><div><strong>{title}</strong><small>{subtitle}</small></div></div>;
}

function SettingsSection({ icon, title, subtitle, children }: { icon: ReactNode; title: string; subtitle: string; children: ReactNode }) {
  return <section className="settings-guide-card"><SectionTitle icon={icon} title={title} subtitle={subtitle} />{children}</section>;
}

function MetricTile({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <article className="settings-metric-tile"><span>{icon}</span><strong>{value}</strong><small>{label}</small></article>;
}

function InfoTile({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return <article className="settings-info-tile"><span>{icon}</span><strong>{title}</strong><p>{text}</p></article>;
}
