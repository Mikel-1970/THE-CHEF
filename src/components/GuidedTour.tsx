import { ChefHat, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import './GuidedTour.css';

const TUTORIAL_ACTIVE_KEY = 'chef:tutorial:active:v2';
const TUTORIAL_INVITE_HIDDEN_KEY = 'chef:tutorial:invite-hidden:v2';
const TUTORIAL_INVITE_DISMISSED_SESSION_KEY = 'chef:tutorial:invite-dismissed-session:v2';

type TutorialTip = {
  selector?: string;
  title: string;
  body: string;
};

const HOME_TIPS: TutorialTip[] = [
  {
    selector: '[data-tour="desire"]',
    title: 'Pídele al Chef lo que quieras',
    body: 'Escribe o dicta un plato o los ingredientes que tienes. Primero buscamos en la biblioteca; si no encaja ninguna receta, puedes pedir una con IA.'
  },
  {
    selector: '[data-tour="photo"]',
    title: 'Foto/Video Receta',
    body: 'Haz una foto o elige una imagen. Primero confirmarás qué plato es y sus ingredientes; después se generará la receta completa.'
  },
  {
    selector: '[data-tour="quick"]',
    title: 'Tus accesos rápidos',
    body: 'Desde aquí puedes entrar directamente en Mis recetas, Favoritas, Historial y Cesta de compra.'
  },
  {
    selector: '[data-tour="profile"]',
    title: 'Perfil y ajustes',
    body: 'Desde tu avatar puedes abrir Ajustes y cambiar tus datos, preferencias, permisos y personaje. Al navegar por la app, el menú completo se convierte en un botón flotante con ese mismo avatar.'
  }
];

function tipsForPath(pathname: string): TutorialTip[] {
  if (pathname === '/') return HOME_TIPS;
  if (pathname.startsWith('/foto')) return [
    { selector: '.photo-recipe-upload', title: 'Añade la imagen', body: 'Puedes hacer una foto o elegir una de la galería. Procura que el plato se vea completo y con buena luz.' },
    { selector: '.photo-recipe-actions', title: 'Foto o galería', body: 'Elige la entrada que prefieras. Después El Chef analizará el plato antes de generar ninguna receta.' },
    { selector: '.photo-identification-card', title: 'Confirma antes de continuar', body: 'Revisa la identificación, corrígela por texto o voz si hace falta y confirma los ingredientes, personalización y comensales antes de generar la receta.' }
  ];
  if (pathname.startsWith('/propuestas')) return [
    { selector: '.proposal-stack', title: 'Compara las propuestas', body: 'Elige la opción que más te encaje. La receta completa se genera solo cuando seleccionas una propuesta.' },
    { selector: '.proposal-footer-actions', title: 'Cambia sin empezar de cero', body: 'Puedes pedir otras ideas o volver a cambiar opciones conservando el contexto de la búsqueda.' }
  ];
  if (pathname.startsWith('/receta/')) return [
    { selector: '.recipe-action-grid', title: 'Consulta lo importante', body: 'Ingredientes, Mise en place, Puntos críticos y Recomendaciones están separados para que puedas consultarlos sin duplicar la elaboración.' },
    { selector: '.cook-cta', title: 'Pasa al modo cocina', body: 'Cuando quieras empezar, entra en Elaboración para avanzar paso a paso con tiempos, temperaturas y temporizador.' }
  ];
  if (pathname.startsWith('/cocinar/')) return [
    { selector: '.cook-main', title: 'Sigue un paso cada vez', body: 'Cada pantalla muestra únicamente lo necesario para ese paso: instrucción, tiempo, temperatura y señales visuales.' },
    { selector: '.cook-footer', title: 'Avanza a tu ritmo', body: 'Usa Anterior y Siguiente. Al terminar podrás fotografiar el resultado o elegir una imagen de la galería y compararlo con la referencia cuando exista.' }
  ];
  if (pathname.startsWith('/lista-compra')) return [
    { selector: '.pantry-add-input', title: 'Añade cualquier compra', body: 'La lista funciona por sí sola. Puedes escribir o dictar productos, con cantidades y unidades.' },
    { selector: '.editable-stock-list', title: 'Gestiona la compra', body: 'Marca productos comprados, modifica cantidades o unidades y elimina lo que ya no necesites.' }
  ];
  if (pathname.startsWith('/mis-recetas')) return [
    { selector: '.library-type-tabs', title: 'Tu biblioteca', body: 'Separa recetas completas y técnicas. Dentro de Platos puedes consultar guardadas, favoritas e historial.' },
    { selector: '.dish-category-row', title: 'Filtra por tipo de plato', body: 'Usa las categorías para localizar más rápido arroces, pastas, carnes, pescados, guisos, postres y otros platos.' }
  ];
  if (pathname.startsWith('/tecnicas')) return [
    { selector: '.technique-input-box', title: 'Pregunta por una técnica', body: 'Escribe o dicta la preparación que quieres aprender. El Chef generará una ficha reutilizable.' },
    { selector: '.recipe-action-grid', title: 'Consulta antes de empezar', body: 'Revisa Ingredientes, Mise en place, Recomendaciones y Puntos críticos, y después entra en la elaboración de la técnica.' }
  ];
  if (pathname.startsWith('/buscar')) return [
    { selector: '.search-box', title: 'Busca una receta', body: 'Utiliza este apartado cuando quieras localizar una receta concreta por nombre, ingrediente o idea.' }
  ];
  if (pathname.startsWith('/antojo')) return [
    { selector: '.desire-box', title: 'Dile al Chef qué te apetece', body: 'Describe un plato o los ingredientes disponibles, confirma el texto y pulsa Buscar receta.' },
    { selector: '.visual-generate', title: 'Biblioteca primero', body: 'Si no encontramos una receta adecuada, te preguntaremos si quieres generarla con IA. La personalización está en la ficha de la receta.' }
  ];
  if (pathname.startsWith('/ajustes')) return [
    { selector: '.settings-user-fields', title: 'Tus datos de acceso', body: 'Aquí puedes revisar nombre, usuario y contraseña. La contraseña permanece oculta hasta que pulses el icono del ojo.' },
    { selector: '.profile-settings-card', title: 'Elige tu avatar', body: 'Selecciona uno de los 16 personajes. Ese avatar aparecerá en Inicio y en el botón flotante de navegación.' },
    { selector: '.settings-mic-actions', title: 'Permiso del micrófono', body: 'Puedes activar o desactivar el uso del micrófono desde aquí si cambias de decisión después del registro.' }
  ];
  return [{ title: 'Tutorial activo', body: 'Navega normalmente por la aplicación. Al entrar en cada función verás consejos breves sobre cómo utilizarla. El avatar flotante te permite abrir la navegación fuera de Inicio.' }];
}

export function GuidedTour() {
  const location = useLocation();
  const navigate = useNavigate();
  const [active, setActive] = useState(false);
  const [inviteVisible, setInviteVisible] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const tips = useMemo(() => tipsForPath(location.pathname), [location.pathname]);
  const tip = tips[Math.min(tipIndex, Math.max(0, tips.length - 1))];

  useEffect(() => {
    setTipIndex(0);
    if (location.pathname === '/tutorial') {
      setActive(false);
      setInviteVisible(false);
      return;
    }
    let hideInvite = false;
    let dismissedThisSession = false;
    try {
      hideInvite = localStorage.getItem(TUTORIAL_INVITE_HIDDEN_KEY) === '1';
      dismissedThisSession = sessionStorage.getItem(TUTORIAL_INVITE_DISMISSED_SESSION_KEY) === '1';
    } catch { /* sin persistencia */ }
    // La guía completa vive en /tutorial. El overlay queda reservado para
    // ayudas contextuales puntuales, nunca para duplicar el tutorial.
    setActive(false);
    setInviteVisible(location.pathname === '/' && !hideInvite && !dismissedThisSession);
  }, [location.pathname]);

  useEffect(() => {
    if (!active || !tip?.selector) return;
    const target = document.querySelector<HTMLElement>(tip.selector);
    if (!target) return;
    target.classList.add('guided-tour-highlight');
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return () => target.classList.remove('guided-tour-highlight');
  }, [active, tip]);

  const startTutorial = () => {
    try {
      localStorage.setItem(TUTORIAL_ACTIVE_KEY, '1');
      sessionStorage.setItem(TUTORIAL_INVITE_DISMISSED_SESSION_KEY, '1');
      if (dontShowAgain) localStorage.setItem(TUTORIAL_INVITE_HIDDEN_KEY, '1');
    } catch { /* sin persistencia */ }
    setInviteVisible(false);
    setTipIndex(0);
    setActive(false);
    navigate('/tutorial');
  };

  const dismissInvite = () => {
    try {
      sessionStorage.setItem(TUTORIAL_INVITE_DISMISSED_SESSION_KEY, '1');
      if (dontShowAgain) localStorage.setItem(TUTORIAL_INVITE_HIDDEN_KEY, '1');
    } catch { /* sin persistencia */ }
    setInviteVisible(false);
  };

  const stopTutorial = () => {
    try {
      localStorage.removeItem(TUTORIAL_ACTIVE_KEY);
      sessionStorage.setItem(TUTORIAL_INVITE_DISMISSED_SESSION_KEY, '1');
    } catch { /* sin persistencia */ }
    setActive(false);
    setInviteVisible(false);
  };

  return (
    <>
      {inviteVisible && (
        <section className="tutorial-invite" role="dialog" aria-modal="true" aria-label="Guía tutorial de El Chef">
          <button className="tutorial-hat-button" type="button" onClick={startTutorial} aria-label="Iniciar guía tutorial"><ChefHat size={38} /></button>
          <div className="tutorial-invite-copy"><span>GUÍA / TUTORIAL</span><strong>¿Quieres que El Chef te enseñe la app?</strong><p>La guía no te obliga a seguir un recorrido. Tú navegas y recibirás ayuda cuando entres en cada función.</p></div>
          <label className="tutorial-dont-show"><input type="checkbox" checked={dontShowAgain} onChange={event => setDontShowAgain(event.target.checked)} /> <span>No volver a ver</span></label>
          <div className="tutorial-invite-actions"><button type="button" className="tutorial-later" onClick={dismissInvite}>Ahora no</button><button type="button" className="tutorial-start" onClick={startTutorial}>Iniciar guía</button></div>
        </section>
      )}

      {active && tip && (
        <div className="guided-tour-layer" aria-live="polite">
          <button className="guided-tour-exit" type="button" onClick={stopTutorial} aria-label="Salir del tutorial"><X size={20} /><span>Salir del tutorial</span></button>
          <section className="guided-tour-card" role="status" aria-label="Ayuda contextual">
            <span className="guided-tour-progress">Tutorial activo · {tipIndex + 1}/{tips.length}</span>
            <h2>{tip.title}</h2>
            <p>{tip.body}</p>
            <div className="guided-tour-actions">
              <button type="button" className="guided-tour-secondary" onClick={() => setTipIndex(current => Math.max(0, current - 1))} disabled={tipIndex === 0}><ChevronLeft size={18} /> Anterior</button>
              <button type="button" className="guided-tour-primary" onClick={() => setTipIndex(current => Math.min(tips.length - 1, current + 1))} disabled={tipIndex >= tips.length - 1}>Siguiente consejo <ChevronRight size={18} /></button>
            </div>
            <small className="guided-tour-free-nav">Puedes cerrar esta ayuda visualmente o seguir navegando; la X superior sale del tutorial completo.</small>
          </section>
        </div>
      )}
    </>
  );
}

export function requestGuidedTourReplay() {
  try {
    localStorage.setItem(TUTORIAL_ACTIVE_KEY, '1');
    sessionStorage.setItem(TUTORIAL_INVITE_DISMISSED_SESSION_KEY, '1');
  } catch { /* sin persistencia */ }
}
