import { Camera, CheckCircle2, ChefHat, Clock, ListChecks, Pause, Play, Search, ShoppingBasket, SkipBack, SkipForward, Sparkles, TimerReset } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AlmIcon } from '../components/AlmIcon';
import { AppShell } from '../components/AppShell';
import { AlmPageHeader } from '../components/AlmPageHeader';
import './TutorialPage.css';

type TutorialStep = {
  title: string;
  eyebrow: string;
  time: string;
  body: string;
  bullets: string[];
  screen: 'home' | 'desire' | 'photo' | 'recipe' | 'cook' | 'pantry' | 'library';
};

const STEPS: TutorialStep[] = [
  {
    eyebrow: 'VISTA GENERAL',
    title: 'La app se organiza como una cocina completa',
    time: 'Lectura 45 s',
    body: '¡A la mesa! reúne inspiración, biblioteca, cocina paso a paso y organización. Empieza siempre en Inicio y utiliza el botón Volver para deshacer el recorrido pantalla a pantalla.',
    bullets: ['Inicio concentra las acciones habituales.', 'El menú del chef te lleva a cada zona.', 'Volver regresa siempre a la pantalla anterior.', 'Cada receta conecta cocinar, guardar, PDF y lista.'],
    screen: 'home'
  },
  {
    eyebrow: 'INICIO Y NAVEGACIÓN',
    title: 'Elige el punto de entrada que necesitas',
    time: 'Lectura 40 s',
    body: 'En Inicio encontrarás los accesos rápidos a Favoritos, Mis recetas, Técnicas, Lista de compra y Ajustes. Los paneles inferiores llevan directamente a Alta cocina, Postres y Cócteles filtrados en Mis recetas.',
    bullets: ['Toca el panel que corresponda a tu intención.', 'El avatar abre el menú de navegación.', 'La ruta se conserva aunque avances por varias pantallas.', 'Puedes volver hasta llegar de nuevo a Inicio.'],
    screen: 'home'
  },
  {
    eyebrow: 'PEDIR UNA RECETA',
    title: 'Dices lo que te apetece y ajustas las condiciones',
    time: 'Lectura 55 s',
    body: 'Escribe o dicta una petición normal: “algo rápido con pollo”, “cena ligera” o “pasta para cuatro”. Después ajusta comensales, tiempo, estilo, dificultad, cocina y restricciones.',
    bullets: ['La biblioteca se consulta antes de usar IA.', 'Si hay una receta adecuada, se abre directamente.', 'Solo al pedirlo se genera una receta nueva.', 'Las opciones se aplican a la búsqueda y al resultado.'],
    screen: 'desire'
  },
  {
    eyebrow: 'COCINAR CON INGREDIENTES',
    title: 'Escribe lo que tienes o fotografía tu despensa',
    time: 'Lectura 50 s',
    body: 'En “Abre la despensa” introduces ingredientes por texto, voz o fotografía. La app interpreta lo que aparece, busca una receta compatible en Mis recetas y solo crea una nueva si no hay encaje.',
    bullets: ['Corrige los ingredientes detectados antes de continuar.', 'La búsqueda prioriza tus recetas guardadas y la biblioteca.', 'La IA se reserva para el botón de generar.', 'Los faltantes pueden pasar a la lista de compra.'],
    screen: 'pantry'
  },
  {
    eyebrow: 'FOTO / VIDEO RECETA',
    title: 'La foto pregunta solo lo necesario',
    time: 'Lectura 55 s',
    body: 'Sube una foto, vídeo o captura. La IA identifica el plato y te pregunta “¿Es este plato?”. Si confirmas, genera directamente la receta en el formato de ¡A la mesa!; si corriges el nombre o ingredientes, usa esa corrección.',
    bullets: ['La confirmación sirve para corregir la identificación, no para revisar un borrador interminable.', 'Puedes aportar una foto, un vídeo o varios fotogramas.', 'La receta final incluye foto, ingredientes, elaboración y nutrición estimada.', 'Si faltan datos visibles, se señalan como estimaciones.'],
    screen: 'photo'
  },
  {
    eyebrow: 'IMPORTAR RECETA',
    title: 'Enlace, texto, PDF o documento: mismo resultado',
    time: 'Lectura 60 s',
    body: 'En Importar receta puedes pegar un enlace, texto, PDF o DOC. La app lee la fuente, conserva sus ingredientes y pasos, calcula la nutrición cuando es posible y la convierte directamente al formato de receta de ¡A la mesa! sin una pantalla intermedia de datos técnicos.',
    bullets: ['Los enlaces de páginas de recetas se leen desde su texto estructurado.', 'Si una web bloquea el contenido, importa el archivo o pega el texto.', 'La fuente original queda registrada en la ficha.', 'La receta importada se puede guardar, clasificar y editar después.'],
    screen: 'photo'
  },
  {
    eyebrow: 'FICHA DE RECETA',
    title: 'La receta reúne foto, resumen, nutrición y opciones',
    time: 'Lectura 50 s',
    body: 'La ficha te permite decidir y preparar: título visible, tipo de plato, foto, descripción, tiempo, dificultad, comensales, nutrición, ingredientes y accesos a cada bloque de ayuda.',
    bullets: ['Ingredientes muestra cantidades escalables.', 'Mise en place prepara utensilios y tareas previas.', 'Recomendaciones y puntos críticos explican cómo acertar.', 'Guardar, favorito, PDF y lista quedan en la misma pantalla.'],
    screen: 'recipe'
  },
  {
    eyebrow: 'COCINAR PASO A PASO',
    title: 'El modo cocinar se lee como un atril de cocina',
    time: 'Lectura 60 s',
    body: 'Al pulsar “Ver elaboración”, cada paso aparece limpio y grande, con tiempo, temperatura, señales de punto y técnica relacionada. El temporizador se puede iniciar, pausar y recuperar aunque cambies de pantalla.',
    bullets: ['Avanza y vuelve entre pasos sin perder la posición.', 'Lee la señal de éxito antes de pasar al siguiente paso.', 'Abre la técnica completa si necesitas aprenderla.', 'Al terminar puedes fotografiar el resultado y compartir el PDF.'],
    screen: 'cook'
  },
  {
    eyebrow: 'BIBLIOTECA CULINARIA',
    title: 'Las técnicas se consultan antes y durante la receta',
    time: 'Lectura 55 s',
    body: 'La biblioteca de técnicas explica qué necesitas, mise en place, pasos, recomendaciones, puntos críticos y señales de éxito. Desde un paso de cocinar puedes abrir la ficha de la técnica sin perder la receta.',
    bullets: ['Busca por nombre, alias, uso o familia.', 'Lee utensilios y preparación antes de empezar.', 'La ficha explica errores frecuentes y cómo corregirlos.', 'La técnica se reutiliza en distintas recetas.'],
    screen: 'library'
  },
  {
    eyebrow: 'MIS RECETAS',
    title: 'Guarda, clasifica y vuelve a encontrar lo que funciona',
    time: 'Lectura 50 s',
    body: 'Mis recetas reúne la biblioteca, tus recetas guardadas, favoritas e historial. Puedes filtrar por tipo —incluidos panes, postres, cócteles y alta cocina— y abrir cualquier ficha de nuevo.',
    bullets: ['El corazón marca una receta como favorita.', 'Guardar conserva recetas importadas o generadas.', 'El historial permite repetir búsquedas y volver a platos vistos.', 'Tus datos se asocian a tu cuenta para usarlos en móvil y ordenador.'],
    screen: 'library'
  },
  {
    eyebrow: 'COMPRA Y AJUSTES',
    title: 'Termina la receta organizando tu cocina',
    time: 'Lectura 45 s',
    body: 'La lista de compra reúne faltantes de una receta y admite productos manuales. En Ajustes eliges idioma, tamaño de texto, nivel de cocina, avatar, micrófono y revisas tu plan beta.',
    bullets: ['Marca lo comprado y elimina lo que ya no necesitas.', 'La lista puede compartirse como PDF.', 'Ajustes conserva tus preferencias entre dispositivos.', 'Desde Ajustes accedes a la encuesta beta.'],
    screen: 'library'
  },
  {
    eyebrow: 'IA Y COSTE',
    title: 'La IA se usa cuando hace falta y queda contabilizada',
    time: 'Lectura 50 s',
    body: 'La búsqueda de biblioteca no consume una generación de IA. Se contabilizan las propuestas, recetas nuevas, revisiones e imágenes generadas para conocer el coste real de uso y ajustar futuros planes.',
    bullets: ['La prueba sin tarjeta permite explorar la biblioteca y las funciones sin IA.', 'La IA requiere una suscripción de pago activa y créditos disponibles por cuenta.', 'La encuesta no concede usos de IA ni activa cobros.', 'La aplicación conserva métricas de uso sin bloquear la cocina.'],
    screen: 'library'
  },
  {
    eyebrow: 'COMPARTIR',
    title: 'Comparte la receta completa, no una captura',
    time: 'Lectura 35 s',
    body: 'Desde la ficha pulsa Compartir PDF. Se prepara un documento con la foto, ingredientes, elaboración, nutrición y tu identidad de Chef para enviarlo por WhatsApp, Instagram, Facebook, TikTok o cualquier otra aplicación compatible.',
    bullets: ['El PDF mantiene la receta completa y legible.', 'La hoja de compartir la gestiona el móvil.', 'Puedes volver a generar el PDF cuando cambies las raciones.', 'En ordenador puedes descargarlo o compartirlo desde el navegador.'],
    screen: 'recipe'
  }
];

const overview = [
  ['Inicio', 'Pedir plato, acceder rápido y abrir menú'],
  ['Navegación', 'Volver siempre a la pantalla anterior'],
  ['Despensa', 'Texto, voz o foto de ingredientes'],
  ['Foto-receta', 'Leer foto, vídeo, archivo o enlace'],
  ['Importar', 'Convertir enlace, texto, PDF o DOC'],
  ['Receta', 'Resumen, nutrición, opciones y PDF'],
  ['Cocinar', 'Pasos grandes, señales y temporizador'],
  ['Técnicas', 'Utensilios, pasos y puntos críticos'],
  ['Compra', 'Lista revisable para completar faltantes'],
  ['Mis recetas', 'Favoritos, importadas e historial'],
  ['Ajustes', 'Cuenta, preferencias, IA y encuesta'],
  ['Compartir', 'PDF completo desde la receta']
];

export function TutorialPage() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const current = STEPS[index];

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setIndex(value => (value + 1) % STEPS.length), 9000);
    return () => window.clearTimeout(timer);
  }, [index, playing]);

  const go = (next: number) => setIndex((next + STEPS.length) % STEPS.length);

  return (
    <AppShell>
      <AlmPageHeader eyebrow="GUÍA" title="Tutorial visual de ¡A la mesa!" subtitle="Una visita pausada por la app, como si la estuvieras usando paso a paso." accent="Mira, lee y avanza a tu ritmo" />
      <div className="page-content nav-safe tutorial-page">
        <section className="tutorial-hero-card">
          <div>
            <span className="tutorial-kicker"><ChefHat size={17}/> Vistazo general</span>
            <h2>Todo el recorrido en una sola guía</h2>
            <p>Esta pantalla explica la app desde el primer toque hasta compartir una receta: cómo buscar, importar, cocinar, aprender técnicas, organizar la compra, controlar el uso de IA y conservar tus datos.</p>
          </div>
          <div className="tutorial-stats" aria-label="Resumen del tutorial">
            <strong>{STEPS.length}</strong>
            <span>escenas guiadas</span>
          </div>
        </section>

        <section className="tutorial-map" aria-label="Mapa general de la aplicación">
          <div className="section-label"><span>Pantallazo general</span><small>qué hay en la app</small></div>
          <div className="tutorial-map-grid">
            {overview.map(([title, text], itemIndex) => (
              <article key={title} className="tutorial-map-item">
                <span>{String(itemIndex + 1).padStart(2, '0')}</span>
                <strong>{title}</strong>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="tutorial-player" aria-label="Tutorial paso a paso">
          <div className="tutorial-player-top">
            <div>
              <span>{current.eyebrow}</span>
              <h2>{current.title}</h2>
              <small><Clock size={14}/> {current.time}</small>
            </div>
            <button type="button" className="tutorial-play" onClick={() => setPlaying(value => !value)} aria-label={playing ? 'Pausar tutorial' : 'Reproducir tutorial'}>
              {playing ? <Pause size={20}/> : <Play size={20}/>}
            </button>
          </div>

          <div className="tutorial-stage">
            <MockScreen kind={current.screen} />
            <div className="tutorial-copy-panel">
              <p>{current.body}</p>
              <ul>
                {current.bullets.map(item => <li key={item}><CheckCircle2 size={17}/><span>{item}</span></li>)}
              </ul>
            </div>
          </div>

          <div className="tutorial-controls">
            <button type="button" onClick={() => go(index - 1)}><SkipBack size={18}/> Anterior</button>
            <div className="tutorial-dots" aria-label={`Escena ${index + 1} de ${STEPS.length}`}>
              {STEPS.map((step, stepIndex) => (
                <button key={step.title} type="button" className={stepIndex === index ? 'active' : ''} onClick={() => setIndex(stepIndex)} aria-label={`Abrir escena ${stepIndex + 1}`} />
              ))}
            </div>
            <button type="button" onClick={() => go(index + 1)}>Siguiente <SkipForward size={18}/></button>
          </div>
        </section>

        <section className="tutorial-final-card">
          <Sparkles size={24}/>
          <div>
            <h2>Primer recorrido recomendado</h2>
            <p>Regístrate, pide una receta sencilla por voz o texto, abre su elaboración y guarda el resultado. Después importa una receta de una página, prueba “Abre la despensa” con tres ingredientes y revisa Ajustes para conocer tu cuota de IA y responder la encuesta cuando corresponda.</p>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

function MockScreen({ kind }: { kind: TutorialStep['screen'] }) {
  return (
    <div className={`tutorial-phone tutorial-${kind}`} aria-hidden="true">
      <div className="tutorial-phone-top"><span/><strong>¡A la mesa!</strong><span/></div>
      {kind === 'home' && <ScreenHome />}
      {kind === 'desire' && <ScreenDesire />}
      {kind === 'photo' && <ScreenPhoto />}
      {kind === 'recipe' && <ScreenRecipe />}
      {kind === 'cook' && <ScreenCook />}
      {kind === 'pantry' && <ScreenPantry />}
      {kind === 'library' && <ScreenLibrary />}
    </div>
  );
}

function ScreenHome() {
  return <div className="mock-home">
    <div className="mock-logo">¡A la mesa!</div>
    <div className="mock-action-row"><div><Sparkles size={20}/><b>¿Qué quieres que te prepare?</b></div><div><Camera size={20}/><b>Foto-receta</b></div></div>
    <div className="mock-quick"><span>Favoritos</span><span>Mis recetas</span><span>Técnicas</span><span>Compra</span></div>
  </div>;
}

function ScreenDesire() {
  return <div className="mock-flow">
    <div className="mock-search"><Search size={16}/> Algo rápido con pollo y verduras</div>
    <div className="mock-chip-row"><span>4 personas</span><span>30 min</span><span>Saludable</span></div>
    <div className="mock-result"><b>Wok de pollo y verduras</b><small>Receta directa · ajustada a tu petición</small></div>
    <button>Generar receta</button>
  </div>;
}

function ScreenPhoto() {
  return <div className="mock-flow">
    <div className="mock-photo"><Camera size={34}/><span>Foto del plato o receta</span></div>
    <div className="mock-result"><b>Detectado: pasta al horno</b><small>Ingredientes reconocidos: pasta, tomate, queso</small></div>
    <div className="mock-confirm"><ListChecks size={16}/> Revisar y confirmar datos</div>
  </div>;
}

function ScreenRecipe() {
  return <div className="mock-recipe">
    <div className="mock-dish">🍝</div>
    <b>Pasta gratinada ligera</b>
    <p>Resumen, foto, tiempo y dificultad antes de cocinar.</p>
    <div className="mock-nutrition"><span>520 kcal</span><span>32 g prot.</span><span>45 min</span></div>
    <button>Opciones</button>
  </div>;
}

function ScreenCook() {
  return <div className="mock-cook">
    <span>Paso 3 de 8</span>
    <strong>03</strong>
    <p>Sofríe la cebolla hasta que esté transparente y huela dulce.</p>
    <div className="mock-timer"><TimerReset size={17}/> Temporizador · 6:00</div>
  </div>;
}

function ScreenPantry() {
  return <div className="mock-flow">
    <div className="mock-search"><AlmIcon name="pantry" size={17}/> leche, huevos, arroz, yogures</div>
    <div className="mock-stock"><b>Ingredientes</b><span>Huevos · Arroz · Queso</span></div>
    <div className="mock-stock"><b>Resultado</b><span>Busca en Mis recetas antes de crear con IA</span></div>
    <div className="mock-confirm"><ShoppingBasket size={16}/> Añadir faltantes a compra</div>
  </div>;
}

function ScreenLibrary() {
  return <div className="mock-flow">
    <div className="mock-tabs"><span>Recetas</span><span>Técnicas</span><span>Tips</span></div>
    <div className="mock-result"><b>Emulsionar una salsa</b><small>Qué buscar, errores frecuentes y señales de éxito</small></div>
    <div className="mock-result"><b>Mis recetas</b><small>Favoritas, importadas e historial reciente</small></div>
  </div>;
}
