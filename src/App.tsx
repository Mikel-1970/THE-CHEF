import {PasswordRecoveryPage} from './pages/PasswordRecoveryPage';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { AppProvider } from './AppContext';
import { GlobalTimer } from './components/GlobalTimer';
import { BetaQuotaPrompt } from './components/BetaQuotaPrompt';
import { GuidedTour } from './components/GuidedTour';
import { UiI18n } from './components/UiI18n';
import { PrivacyPage } from './pages/PrivacyPage';
import { getDeviceCleanupProgress, type DeviceCleanupProgress } from './services/deviceCleanupProgress';
import { AccessPage } from './pages/AccessPage';
import { HomePage } from './pages/HomePage';
import { TutorialWelcomePage } from './pages/TutorialWelcomePage';
import { initializeCulinaryCatalog } from './services/culinaryCatalogDb';
import { synchronizeCulinaryCatalog } from './services/culinarySync';
import { AuthProvider, useAuth } from './services/AuthContext';
import { supabase } from './services/supabaseClient';
import { setRegisteredSharedRecipes } from './services/recipeCatalog';
import { clearRegisteredImageManifests } from './services/registeredCatalogImages';
import type { Recipe } from './domain/types';
import { NAVIGATION_STACK_KEY, writeNavigationStack } from './utils/navigation';

const AdministrationPage = lazy(() => import('./pages/AdministrationPage').then(module => ({default: module.AdministrationPage})));
const MembershipPage = lazy(() => import('./pages/MembershipPage').then(module => ({default: module.MembershipPage})));
const BetaSurveyPage = lazy(() => import('./pages/BetaSurveyPage').then(module => ({default: module.BetaSurveyPage})));
const BetaSurveyDashboardPage = lazy(() => import('./pages/BetaSurveyDashboardPage').then(module => ({default: module.BetaSurveyDashboardPage})));
const CookPage = lazy(() => import('./pages/CookPage').then(module => ({default: module.CookPage})));
const DesirePage = lazy(() => import('./pages/DesirePage').then(module => ({default: module.DesirePage})));
const ImportRecipePage = lazy(() => import('./pages/ImportRecipePage').then(module => ({default: module.ImportRecipePage})));
const MyRecipesPage = lazy(() => import('./pages/MyRecipesPage').then(module => ({default: module.MyRecipesPage})));
const NoticesPage = lazy(() => import('./pages/NoticesPage').then(module => ({default: module.NoticesPage})));
const PantryCookPage = lazy(() => import('./pages/PantryCookPage').then(module => ({default: module.PantryCookPage})));
const PhotoRecipePage = lazy(() => import('./pages/PhotoRecipePage').then(module => ({default: module.PhotoRecipePage})));
const RecipePage = lazy(() => import('./pages/RecipePage').then(module => ({default: module.RecipePage})));
const ResultsPage = lazy(() => import('./pages/ResultsPage').then(module => ({default: module.ResultsPage})));
const SearchPage = lazy(() => import('./pages/SearchPage').then(module => ({default: module.SearchPage})));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then(module => ({default: module.SettingsPage})));
const ShoppingListPage = lazy(() => import('./pages/ShoppingListPage').then(module => ({default: module.ShoppingListPage})));
const TechniquesPage = lazy(() => import('./pages/TechniquesPage').then(module => ({default: module.TechniquesPage})));
const TipsPage = lazy(() => import('./pages/TipsPage').then(module => ({default: module.TipsPage})));
const TutorialPage = lazy(() => import('./pages/TutorialPage').then(module => ({default: module.TutorialPage})));

const ENTRY_TUTORIAL_HIDDEN_KEY = 'chef:entry-tutorial:hidden:v1';
const ENTRY_TUTORIAL_SESSION_KEY = 'chef:entry-tutorial:seen-session:v1';

function ScrollToTop() {
  const { pathname, search, key } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname, search, key]);
  return null;
}

function NavigationTracker() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const initialized = useRef(false);

  useEffect(() => {
    const current = `${location.pathname}${location.search}`;
    let stack: string[] = [];
    try {
      const stored = sessionStorage.getItem(NAVIGATION_STACK_KEY);
      const parsed = stored ? JSON.parse(stored) : [];
      stack = Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
    } catch { /* sin persistencia */ }

    if (!initialized.current) {
      initialized.current = true;
      // Conserva la pila de la sesión al recargar una pantalla. Si la ruta
      // viene de un enlace directo o de otra sesión, empieza limpia.
      const existingIndex = stack.lastIndexOf(current);
      stack = existingIndex >= 0 ? stack.slice(0, existingIndex + 1) : [current];
    } else if (navigationType === 'PUSH') {
      if (stack[stack.length - 1] !== current) stack.push(current);
    } else if (navigationType === 'REPLACE') {
      if (stack.length) stack[stack.length - 1] = current;
      else stack = [current];
    } else {
      const index = stack.lastIndexOf(current);
      stack = index >= 0 ? stack.slice(0, index + 1) : [...stack, current];
    }
    writeNavigationStack(stack);
  }, [location.pathname, location.search, navigationType]);

  return null;
}

function readSessionFlag(key: string) {
  try { return sessionStorage.getItem(key) === '1'; } catch { return false; }
}

function readLocalFlag(key: string) {
  try { return localStorage.getItem(key) === '1'; } catch { return false; }
}

function AppFlow() {
  const { user, loading, recovery,finishRecovery } = useAuth();
  const location = useLocation();
  const [tutorialReady, setTutorialReady] = useState(() => readLocalFlag(ENTRY_TUTORIAL_HIDDEN_KEY) || readSessionFlag(ENTRY_TUTORIAL_SESSION_KEY));
  if (location.pathname === '/privacidad') return <PrivacyPage />;
  if (loading) return <p role="status">Comprobando tu cuenta…</p>;
  if(recovery)return <PasswordRecoveryPage onFinished={finishRecovery}/>;
  if (!user) return <AccessPage onAuthenticated={() => undefined} />;
  if (!tutorialReady) return <TutorialWelcomePage onContinue={() => setTutorialReady(true)} />;
  return <>
    <GuidedTour />
    <BetaQuotaPrompt />
    <Suspense fallback={<main className="route-loading" role="status">Abriendo pantalla…</main>}>
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/plan-semanal" element={<Navigate to="/" replace />} />
      <Route path="/plan-comidas" element={<Navigate to="/" replace />} />
      <Route path="/nevera" element={<Navigate to="/despensa" replace />} />
      <Route path="/cocina-despensa" element={<Navigate to="/despensa" replace />} />
      <Route path="/despensa" element={<PantryCookPage />} />
      <Route path="/inventario" element={<Navigate to="/despensa" replace />} />
      <Route path="/foto" element={<PhotoRecipePage />} />
      <Route path="/crear-receta" element={<Navigate to="/foto" replace />} />
      <Route path="/antojo" element={<DesirePage />} />
      <Route path="/buscar" element={<SearchPage />} />
      <Route path="/avisos" element={<NoticesPage />} />
      <Route path="/propuestas" element={<ResultsPage />} />
      <Route path="/receta/:id" element={<RecipePage />} />
      <Route path="/cocinar/:id" element={<CookPage />} />
      <Route path="/lista-compra" element={<ShoppingListPage />} />
      <Route path="/importar-receta" element={<ImportRecipePage />} />
      <Route path="/mis-recetas" element={<MyRecipesPage />} />
      <Route path="/consejos" element={<TipsPage />} />
      <Route path="/tecnicas" element={<TechniquesPage />} />
      <Route path="/tutorial" element={<TutorialPage />} />
      <Route path="/administracion" element={<AdministrationPage/>} />
      <Route path="/mi-plan" element={<MembershipPage/>} />
      <Route path="/ajustes" element={<SettingsPage />} />
      <Route path="/encuesta-beta" element={<BetaSurveyPage />} />
      <Route path="/encuesta-beta/resultados" element={<BetaSurveyDashboardPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  </>;
}

function RegisteredCatalogGate({ accountKey, children }: { accountKey: string; children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let current = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 4500);
    setRegisteredSharedRecipes([]);
    if (accountKey === 'signed-out') {
      window.clearTimeout(timeout);
      setReady(true);
      return;
    }
    void (async () => {
      try {
        const { data, error } = await supabase.from('registered_catalog_recipes')
          .select('payload').order('recipe_id').abortSignal(controller.signal);
        if (current && !error) {
          setRegisteredSharedRecipes((data ?? []).map(row => row.payload as Recipe));
        }
      } catch {
        // A temporary catalog error must not block access to the existing recipes.
      } finally {
        window.clearTimeout(timeout);
        if (current) setReady(true);
      }
    })();
    return () => {
      current = false;
      window.clearTimeout(timeout);
      controller.abort();
      clearRegisteredImageManifests();
      setRegisteredSharedRecipes([]);
    };
  }, [accountKey]);
  return ready ? children : <p role="status">Abriendo catálogo…</p>;
}

function AccountContent(){
 const {user,recovery,finishRecovery,loading}=useAuth();
 const location=useLocation();
 const [cleanup,setCleanup]=useState<DeviceCleanupProgress>(getDeviceCleanupProgress);
 useEffect(()=>{const update=()=>setCleanup(getDeviceCleanupProgress());window.addEventListener('alm:device-cleanup-progress',update);return()=>window.removeEventListener('alm:device-cleanup-progress',update)},[]);
 if(cleanup)return <main className="entry-page"><section className="entry-card"><h1>{cleanup.phase==='working'?'Limpiando datos del dispositivo':'Limpieza local incompleta'}</h1><p role={cleanup.phase==='error'?'alert':'status'}>{cleanup.message}</p>{cleanup.phase==='error'&&<button type="button" className="entry-primary" onClick={()=>window.location.reload()}>Volver a abrir la app</button>}</section></main>;
 if(location.pathname==='/privacidad')return <PrivacyPage/>;
 if(loading)return <p role="status">Comprobando tu cuenta…</p>;
 if(recovery)return <PasswordRecoveryPage onFinished={finishRecovery}/>;
 const accountKey = user?.id ?? 'signed-out';
 return <RegisteredCatalogGate key={accountKey} accountKey={accountKey}><AppProvider key={accountKey}><UiI18n><AppFlow/><GlobalTimer/></UiI18n></AppProvider></RegisteredCatalogGate>;
}

export default function App() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () => void synchronizeCulinaryCatalog();
    window.addEventListener('focus', sync);
    window.addEventListener('online', sync);
    let cancelled = false;
    const done = () => { if (!cancelled) setReady(true); };
    const timeout = window.setTimeout(done, 2000);
    void initializeCulinaryCatalog().then(() => synchronizeCulinaryCatalog()).catch(() => undefined).finally(() => {
      window.clearTimeout(timeout);
      done();
    });
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      window.removeEventListener('focus', sync);
      window.removeEventListener('online', sync);
    };
  }, []);
  if (!ready) return <p role="status">Preparando biblioteca…</p>;
  return <HashRouter><NavigationTracker /><ScrollToTop /><AuthProvider><AccountContent/></AuthProvider></HashRouter>;
}
