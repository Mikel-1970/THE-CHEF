import type { Recipe, RecipeStep } from '../domain/types';

type EditorialPatch = {
  miseEnPlace: string[];
  steps: RecipeStep[];
  criticalPoints: string[];
  techniqueIds: string[];
  storage?: string;
};

const step = (instruction: string, minutes?: number, extra: Partial<RecipeStep> = {}): RecipeStep => ({
  number: 0,
  instruction,
  ...(minutes ? { minutes } : {}),
  ...extra
});

/*
 * Alta cocina is deliberately written as a component-by-component method.
 * These are original editorial adaptations: they explain the execution the
 * app expects without reproducing a publisher's complete recipe text.
 */
export const HAUTE_RECIPE_EDITORIAL: Record<string, EditorialPatch> = {
  'lib-171': {
    miseEnPlace: [
      'Pesa y separa los guisantes para la crema y para el salteado; prepara un cazo de caldo caliente y un baño de hielo.',
      'Coloca el jamón entre dos papeles de horno y prepara una bandeja con peso ligero para que quede plano.',
      'Lava y seca la hierbabuena; ten batidora, colador fino y platos templados listos para el pase.'
    ],
    steps: [
      step('Calienta el horno a 150 °C. Coloca el jamón entre papeles, pon una bandeja encima y hornéalo hasta que pierda humedad y quede rígido. Enfría antes de romperlo en lascas.', 18, { temperatureC: 150, techniqueIds: ['TEC-FUEG-002'], cue: 'Debe romperse con un crujido seco, sin oscurecerse en exceso.' }),
      step('Escalda la mitad de los guisantes 60–90 segundos en agua hirviendo con sal y pásalos al baño de hielo. Escúrrelos; este paso fija el color antes de triturar.', 4, { techniqueIds: ['TEC-AGUA-006'], successSignals: ['verde brillante', 'piel tierna pero no rota'] }),
      step('Suda la chalota en aceite sin dorarla. Añade los guisantes escaldados y el caldo justo para cubrir; cuece 2–3 minutos, tritura con la mantequilla y la mitad de la menta y cuela fino.', 10, { techniqueIds: ['TEC-SART-002', 'TEC-SALS-019'], cue: 'La crema debe caer en cinta y no contener pieles.' }),
      step('Saltea el resto de guisantes a fuego alto durante 1–2 minutos. Añade una cucharada de crema solo para abrillantarlos y retira antes de que pierdan mordida.', 3, { techniqueIds: ['TEC-SART-002'], successSignals: ['guisante firme', 'color vivo'] }),
      step('Sirve la crema caliente en el plato, coloca los guisantes, el jamón crujiente y la menta. Si usas campana, ahúma únicamente 15–20 segundos y destapa en mesa.', 3, { techniqueIds: ['TEC-PREL-019', 'TEC-ALTA-011'], cue: 'El humo debe llegar como un aroma final, no como sabor dominante.' })
    ],
    criticalPoints: ['El baño de hielo detiene la cocción y conserva el verde.', 'No hiervas la crema después de añadir mantequilla: puede separarse.', 'El ahumado es opcional y siempre debe ser breve.'],
    techniqueIds: ['TEC-AGUA-006', 'TEC-SART-002', 'TEC-PREL-019', 'TEC-ALTA-011']
  },
  'lib-172': {
    miseEnPlace: [
      'Mantén el caldo de setas a 80–90 °C en un cazo aparte; pesa el arroz y corta la chalota en brunoise.',
      'Limpia las setas con brocha o paño, separa las puntas de espárrago y ralla el parmesano.',
      'Corta la mantequilla en dados fríos y prepara una bandeja caliente para el reposo corto del arroz.'
    ],
    steps: [
      step('Dora las setas en una sartén amplia, sin amontonarlas. Sazona al final y reserva las piezas más bonitas para el acabado; conserva el jugo que hayan soltado.', 6, { techniqueIds: ['TEC-SART-009'], cue: 'La sartén debe estar caliente: la seta debe dorarse, no cocerse en su agua.' }),
      step('Suda la chalota con aceite. Añade el carnaroli y remueve hasta que cada grano esté translúcido por fuera. Moja con vino y reduce por completo.', 6, { techniqueIds: ['TEC-SART-002', 'TEC-SALS-007'], successSignals: ['aroma de vino integrado', 'grano brillante'] }),
      step('Añade el caldo caliente en cazos, esperando a que se absorba parcialmente antes de añadir el siguiente. Remueve lo justo para liberar almidón y cocina hasta que el centro del grano conserve una ligera resistencia.', 18, { techniqueIds: ['TEC-AGUA-001'], cue: 'El arroz debe quedar fluido: al mover la sartén, la onda debe cerrarse lentamente.' }),
      step('Saltea las puntas de espárrago y las setas reservadas durante 2–3 minutos; añade una cucharada de caldo si necesitan terminarse sin quemarse.', 4, { techniqueIds: ['TEC-SART-002'], successSignals: ['espárrago verde y firme'] }),
      step('Apaga el fuego, incorpora mantequilla fría y parmesano y mueve la sartén hasta emulsionar. Reposa 1 minuto y sirve extendido, con las setas y el espárrago encima.', 4, { techniqueIds: ['TEC-SALS-009', 'TEC-ALTA-011'], cue: 'La mantecatta se hace fuera del fuego para que la grasa no se separe.' })
    ],
    criticalPoints: ['Añade el caldo caliente poco a poco; un exceso de líquido corta la textura.', 'La mantecatta siempre va fuera del fuego.', 'Sirve inmediatamente: el arroz sigue absorbiendo líquido en el plato.'],
    techniqueIds: ['TEC-SART-002', 'TEC-SALS-007', 'TEC-SALS-009', 'TEC-ALTA-011']
  },
  'lib-173': {
    miseEnPlace: [
      'Pela los espárragos desde debajo de la yema y corta la base fibrosa; pesa una ración uniforme.',
      'Corta la chalota, prepara vino, vinagre y zumo de lima, y mantén la mantequilla fría en dados.',
      'Enfría un vaso alto con aceite de girasol durante al menos 30 minutos para las perlas.'
    ],
    steps: [
      step('Cuece los espárragos en agua salada a hervor suave hasta que una puntilla entre con resistencia ligera. Escurre y enfría brevemente para detener la cocción.', 8, { techniqueIds: ['TEC-AGUA-006'], successSignals: ['tiernos pero rectos', 'color limpio'] }),
      step('Reduce vino, vinagre y chalota hasta que queden unas dos cucharadas de líquido aromático. Cuela si buscas una salsa completamente lisa.', 8, { techniqueIds: ['TEC-SALS-007'], cue: 'La reducción debe concentrar acidez sin caramelizar la chalota.' }),
      step('Retira el cazo del fuego y monta la reducción con mantequilla fría, dado a dado, moviendo continuamente. Mantén la beurre blanc a 55–60 °C: nunca debe hervir.', 6, { temperatureC: 58, techniqueIds: ['TEC-SALS-015'], criticalPoint: 'Si hierve, la emulsión se separa.' }),
      step('Mezcla el zumo de lima con el agar, hierve 30 segundos y carga una pipeta o biberón. Gotea sobre el aceite muy frío, deja cuajar unos segundos y escurre las perlas.', 8, { techniqueIds: ['TEC-ALTA-005'], successSignals: ['perlas redondas', 'interior tierno'] }),
      step('Marca los espárragos en sartén con una película de grasa, napa con la beurre blanc y termina con las perlas y ralladura de lima.', 4, { techniqueIds: ['TEC-SART-002', 'TEC-ALTA-011'] })
    ],
    criticalPoints: ['La beurre blanc se conserva templada, no caliente.', 'El aceite debe estar frío para que las gotas gelifiquen al contacto.', 'Seca los espárragos antes de marcarlos para que doren.'],
    techniqueIds: ['TEC-AGUA-006', 'TEC-SALS-007', 'TEC-SALS-015', 'TEC-ALTA-005', 'TEC-ALTA-011']
  },
  'lib-174': {
    miseEnPlace: [
      'Cuece patatas del mismo tamaño con piel; calienta la leche y el fondo oscuro en cazos separados.',
      'Pesa mantequilla fría, prepara pasapurés o tamiz y seca la piel de pollo entre papeles.',
      'Ten una sartén pequeña para la mantequilla noisette y platos calientes para servir.'
    ],
    steps: [
      step('Hornea la piel de pollo entre papeles a 170 °C hasta que quede completamente crujiente. Escurre la grasa y reserva en seco.', 20, { temperatureC: 170, techniqueIds: ['TEC-FUEG-002'], cue: 'Debe quedar quebradiza, no flexible.' }),
      step('Reduce el fondo oscuro con el vino oloroso hasta que cubra el dorso de una cuchara. Cuela y mantén caliente sin hervir fuerte.', 12, { techniqueIds: ['TEC-SALS-002', 'TEC-SALS-007'], successSignals: ['brillo', 'napado ligero'] }),
      step('Pela las patatas aún calientes y pásalas dos veces por el pasapurés. Sécalas en cazo a fuego bajo, removiendo, hasta que no desprendan vapor húmedo.', 8, { techniqueIds: ['TEC-AGUA-001'], cue: 'No uses batidora: el almidón se vuelve elástico.' }),
      step('Añade la mantequilla fría poco a poco y después la leche caliente, ajustando la cantidad hasta obtener un puré sedoso que mantenga un surco suave.', 8, { techniqueIds: ['TEC-SALS-009'], successSignals: ['liso', 'brillante', 'sin grumos'] }),
      step('Dora la mantequilla hasta que huela a avellana, sin quemar los sólidos. Sirve el puré, añade unas gotas de noisette, el jugo reducido, la piel crujiente y el cebollino picado fino.', 5, { techniqueIds: ['TEC-SART-009', 'TEC-ALTA-011'] })
    ],
    criticalPoints: ['La patata debe trabajarse caliente.', 'No tritures el puré con batidora.', 'La mantequilla noisette se retira en cuanto los sólidos toman color avellana.'],
    techniqueIds: ['TEC-FUEG-002', 'TEC-SALS-002', 'TEC-SALS-007', 'TEC-SALS-009', 'TEC-ALTA-011']
  },
  'lib-175': {
    miseEnPlace: [
      'Divide la coliflor en ramilletes pequeños para asar y en trozos para cocer; reserva unas flores para el acabado.',
      'Tuesta la almendra y tritúrala en granillo; prepara batidora potente, colador fino y nuez moscada.',
      'Calienta el caldo vegetal y mantén el mascarpone a temperatura ambiente para incorporarlo sin grumos.'
    ],
    steps: [
      step('Asa un tercio de la coliflor con mantequilla y sal a 190 °C hasta que los bordes estén dorados. Reserva unas flores enteras para el plato.', 18, { temperatureC: 190, techniqueIds: ['TEC-FUEG-002'], cue: 'Dorado profundo, nunca negro: el amargor no se corrige después.' }),
      step('Cuece el resto de la coliflor en caldo vegetal hasta que esté muy tierna. Escurre reservando parte del líquido.', 12, { techniqueIds: ['TEC-AGUA-001'] }),
      step('Tritura la coliflor cocida y la asada con nata y mascarpone, añadiendo caldo solo si hace falta. Pasa por colador fino para eliminar fibras.', 8, { techniqueIds: ['TEC-SALS-009'], successSignals: ['crema completamente lisa', 'caída continua'] }),
      step('Ajusta sal y una punta de nuez moscada. Mantén la crema a 65–70 °C sin hervir para que el lácteo no se corte.', 5, { temperatureC: 68, criticalPoint: 'No hiervas la crema láctea.' }),
      step('Sirve la crema, coloca los ramilletes tostados, el granillo de almendra y termina con gotas muy pequeñas de aceite de trufa.', 3, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['La parte asada aporta profundidad; la parte cocida aporta textura.', 'Cuela la crema antes de emplatar.', 'El aceite de trufa es un perfume final, no una salsa.'],
    techniqueIds: ['TEC-FUEG-002', 'TEC-AGUA-001', 'TEC-SALS-009', 'TEC-ALTA-011']
  },
  'lib-176': {
    miseEnPlace: [
      'Seca los lomos de merluza, revisa espinas y sala 15 minutos; sécalos de nuevo antes de cocinar.',
      'Escalda el perejil 15 segundos y enfríalo en hielo; tritúralo con parte del caldo y cuela para obtener una base verde.',
      'Corta el hinojo en láminas de 1–2 mm; prepara una bandeja plana, gelatina y una espátula para extender el velo.'
    ],
    steps: [
      step('Pon el aceite suave a 80–90 °C con los ajos laminados. Mantén 6–8 minutos sin que el ajo llegue a dorarse; retira los ajos y reserva el aceite aromático.', 8, { temperatureC: 85, techniqueIds: ['TEC-SART-021'], cue: 'El ajo debe quedar tierno y pálido; si se dora, amarga.' }),
      step('Reduce el caldo de pescado a la mitad. Disuelve la gelatina hidratada en una pequeña parte caliente y extiende el líquido sobre una bandeja fría formando una capa fina; refrigera hasta que sea flexible.', 12, { techniqueIds: ['TEC-ALTA-005'], successSignals: ['velo flexible', 'se despega sin romper'] }),
      step('Calienta el caldo reducido a fuego muy bajo y emulsiona con el aceite de ajo, incorporándolo en hilo mientras mueves el cazo. Añade la base de perejil y cuela el pilpil verde.', 10, { techniqueIds: ['TEC-SALS-009'], temperatureC: 55, cue: 'La emulsión debe cubrir la cuchara y permanecer brillante.' }),
      step('Cocina la merluza al vapor suave o a 60–62 °C hasta que el centro esté nacarado y las lascas se separen. Retira y deja reposar 1 minuto.', 10, { temperatureC: 61, techniqueIds: ['TEC-ALTA-001'], successSignals: ['centro nacarado', 'lascas húmedas'] }),
      step('Saltea los espárragos 2–3 minutos. Corta el velo de hinojo en piezas del tamaño del lomo y monta merluza, pilpil, espárragos y velo; termina con unas gotas del aceite de ajo.', 5, { techniqueIds: ['TEC-SART-002', 'TEC-ALTA-011'] })
    ],
    criticalPoints: ['El velo no se improvisa: caldo reducido, gelatina bien hidratada, capa fina y frío hasta que sea flexible.', 'El ajo se confita sin tomar color.', 'La merluza se retira antes de que el centro pase de nacarado a seco.', 'El pilpil se emulsiona templado, nunca hirviendo.'],
    techniqueIds: ['TEC-SART-021', 'TEC-ALTA-005', 'TEC-SALS-009', 'TEC-ALTA-001', 'TEC-ALTA-011'],
    storage: 'Conserva el velo y el pilpil por separado hasta 24 horas a 4 °C; cocina la merluza y monta el plato al momento.'
  },
  'lib-haute-007': {
    miseEnPlace: [
      'Congela la vieira si la vas a servir cruda y descongélala de forma controlada; seca y pesa antes de laminar.',
      'Remoja pan y almendra; enfría el agua y prepara batidora, colador fino y aceite de eneldo.',
      'Corta las uvas limpias en mitades y ten sal, vinagre y una bandeja fría para el montaje.'
    ],
    steps: [
      step('Mezcla sal, vinagre y unas gotas de aceite. Pasa la vieira por la mezcla durante 8 minutos, seca completamente y córtala en láminas finas justo antes del pase.', 10, { techniqueIds: ['TEC-PROT-008'], cue: 'La superficie debe estar sazonada, no cocida ni blanda.' }),
      step('Tritura almendra, pan escurrido, ajo, agua fría, vinagre y aceite hasta emulsionar. Cuela y ajusta de sal; reserva en frío.', 8, { techniqueIds: ['TEC-SALS-008'], successSignals: ['crema blanca', 'textura sedosa'] }),
      step('Aliña las uvas con una gota de vinagre y una pizca de sal durante 10 minutos. Escúrrelas para que no diluyan el ajoblanco.', 10, { techniqueIds: ['TEC-PROT-008'] }),
      step('Tritura el eneldo con aceite frío, deja reposar y filtra por paño o filtro de café para obtener un aceite limpio.', 6, { techniqueIds: ['TEC-PREL-011'] }),
      step('Vierte el ajoblanco frío, dispone la vieira y la uva y termina con el aceite de eneldo. Sirve inmediatamente.', 3, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['La seguridad de la vieira cruda depende de producto y cadena de frío.', 'El ajo debe quedar aromático, no dominante.', 'Escurre la uva antes de emplatar.'],
    techniqueIds: ['TEC-PROT-008', 'TEC-SALS-008', 'TEC-PREL-011', 'TEC-ALTA-011']
  },
  'lib-haute-008': {
    miseEnPlace: [
      'Separa cabezas y colas de las cigalas; conserva las cáscaras y seca muy bien las colas.',
      'Tuesta el maíz en seco y mantén mantequilla fría en dados para la beurre blanc.',
      'Prepara una reducción de manzanilla, chalota picada y un colador fino.'
    ],
    steps: [
      step('Dora las cabezas y cáscaras con una película de aceite, presionando para extraer coral. Añade caldo, cuece 15 minutos, cuela y reduce hasta obtener un jugo concentrado.', 20, { techniqueIds: ['TEC-SALS-003', 'TEC-SALS-007'], cue: 'Presiona las cabezas, pero cuela después para evitar partículas.' }),
      step('Tritura el maíz tostado con parte del jugo de cigala y cuela. Ajusta la textura con más jugo hasta obtener una crema que cubra la cuchara.', 10, { techniqueIds: ['TEC-SALS-009'] }),
      step('Reduce manzanilla y chalota hasta una cucharada. Retira del fuego y monta con mantequilla fría; termina con una cucharada del jugo de cigala.', 8, { techniqueIds: ['TEC-SALS-015'], temperatureC: 58, criticalPoint: 'No dejes hervir la beurre blanc.' }),
      step('Marca las colas de cigala en sartén muy caliente 30–40 segundos por lado. Retira cuando el centro aún sea nacarado y deja reposar 30 segundos.', 2, { techniqueIds: ['TEC-SART-002'], successSignals: ['superficie dorada', 'centro nacarado'] }),
      step('Extiende la crema de maíz, coloca la cigala, napa con beurre blanc y termina con ralladura mínima de lima.', 3, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['La cigala continúa cocinándose fuera del fuego.', 'La beurre blanc se emulsiona y se sirve templada.', 'La crema debe saber a maíz tostado, no a caldo salado.'],
    techniqueIds: ['TEC-SALS-003', 'TEC-SALS-007', 'TEC-SALS-009', 'TEC-SALS-015', 'TEC-SART-002', 'TEC-ALTA-011']
  },
  'lib-haute-009': {
    miseEnPlace: [
      'Separa pechugas, muslos y carcasas del pichón; reserva todo por separado y mantén la carne fría.',
      'Cuece la remolacha, prepara batidora, colador y una fuente para el reposo de la carne.',
      'Ten vino tinto, fondo oscuro, cacao y miel medidos antes de empezar la salsa.'
    ],
    steps: [
      step('Dora carcasas y muslos en una olla. Añade vino tinto y reduce casi a seco; cubre con fondo oscuro y cuece a fuego bajo hasta que el jugo tenga cuerpo. Cuela.', 35, { techniqueIds: ['TEC-SALS-002', 'TEC-SALS-007'], cue: 'La salsa se concentra sin quemarse en el fondo.' }),
      step('Tritura la remolacha con mantequilla y unas gotas de vinagre hasta obtener un puré liso. Si ahúmas, hazlo en recipiente cerrado durante pocos minutos y ventila después.', 12, { techniqueIds: ['TEC-PREL-019', 'TEC-SALS-009'] }),
      step('Marca las pechugas por la piel en sartén fría para que la grasa funda poco a poco. Termina en horno a 180 °C hasta el punto rosado que permita tu producto y deja reposar.', 10, { temperatureC: 180, techniqueIds: ['TEC-SART-002', 'TEC-FUEG-002'], cue: 'La piel debe estar crujiente antes de entrar al horno.' }),
      step('Reduce el jugo colado hasta que nape la cuchara. Fuera del fuego incorpora cacao y miel en pequeñas cantidades, probando para que el amargor quede elegante.', 8, { techniqueIds: ['TEC-SALS-007'], successSignals: ['brillo', 'amargor equilibrado'] }),
      step('Corta el pichón tras el reposo, pinta con el jugo de cacao y sirve con el puré de remolacha y unas gotas adicionales de salsa.', 4, { techniqueIds: ['TEC-SALS-020', 'TEC-ALTA-011'] })
    ],
    criticalPoints: ['El pichón debe reposar antes de cortar.', 'El cacao se añade al final para no amargar el fondo.', 'La remolacha ahumada debe conservar dulzor y acidez.'],
    techniqueIds: ['TEC-SALS-002', 'TEC-SALS-007', 'TEC-PREL-019', 'TEC-SART-002', 'TEC-FUEG-002', 'TEC-SALS-020', 'TEC-ALTA-011']
  },
  'lib-haute-010': {
    miseEnPlace: [
      'Cura las yemas cubiertas con sal y azúcar durante 45 minutos en frío; enjuágalas y sécalas.',
      'Cuece las láminas de pasta al dente, enfríalas y úntalas con una película de aceite.',
      'Limpia las setas con brocha; ten caldo frío, clara de huevo y paño fino para el consomé.'
    ],
    steps: [
      step('Suda chalota, añade las setas y saltea a fuego vivo hasta evaporar el agua. Glasea con mantequilla, rectifica de sal y reserva caliente.', 10, { techniqueIds: ['TEC-SART-002'], cue: 'No llenes la sartén: la seta debe dorarse.' }),
      step('Para el consomé, mezcla el caldo frío con clara de huevo y aromáticos. Calienta muy lentamente sin remover cuando empiece a subir la “balsa”; cuela por paño fino.', 25, { techniqueIds: ['TEC-SALS-006'], cue: 'El consomé limpio debe ser transparente y no arrastrar espuma.' }),
      step('Calienta la pasta 20–30 segundos en agua o caldo, escúrrela y forma un canelón abierto con las setas en el centro. No la sobrecuezas.', 3, { techniqueIds: ['TEC-AGUA-001'] }),
      step('Ralla sobre el canelón la yema curada con sal y azúcar en la mise en place y perfuma el consomé con una pequeña cantidad de trufa o aceite de trufa.', 2, { techniqueIds: ['TEC-PROT-008'] }),
      step('Sirve el canelón en plato hondo y vierte el consomé caliente en mesa para conservar el aroma.', 2, { temperatureC: 70, techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['La clarificación se hace sin hervir violentamente.', 'La pasta debe llegar flexible, no blanda.', 'La trufa se dosifica al final.'],
    techniqueIds: ['TEC-SART-002', 'TEC-SALS-006', 'TEC-AGUA-001', 'TEC-PROT-008', 'TEC-ALTA-011']
  },
  'lib-haute-011': {
    miseEnPlace: [
      'Seca el bacalao desalado y comprueba su punto de sal; limpia los puerros conservando el corazón blanco.',
      'Lamina ajo y guindilla; mide el aceite y prepara un colador para recoger la gelatina.',
      'Ten una sartén o plancha muy caliente para el acabado del puerro y un cazo bajo para emulsionar.'
    ],
    steps: [
      step('Calienta el aceite a 80–90 °C con ajo y guindilla durante 6–8 minutos. Retira los aromáticos cuando estén tiernos y mantén el aceite templado.', 8, { temperatureC: 85, techniqueIds: ['TEC-SART-021'], cue: 'El ajo confitado es pálido y tierno, no tostado.' }),
      step('Introduce el bacalao en el aceite a 60–62 °C y confítalo hasta que las lascas se separen y haya soltado gelatina. Retira el pescado y recoge la gelatina del recipiente.', 15, { temperatureC: 61, techniqueIds: ['TEC-FUEG-021'], successSignals: ['lascas húmedas', 'gelatina visible'] }),
      step('Carboniza los puerros enteros en plancha o llama hasta ennegrecer la piel exterior. Retira las capas quemadas, corta el corazón en trozos y templa con unas gotas de aceite.', 12, { techniqueIds: ['TEC-PREL-019'], cue: 'La capa exterior protege un interior dulce y tierno.' }),
      step('Emulsiona la gelatina y el caldo con el aceite aromático, incorporándolo poco a poco a 50–55 °C hasta obtener un pilpil brillante. Ajusta de sal al final.', 8, { temperatureC: 53, techniqueIds: ['TEC-SALS-009'], criticalPoint: 'No hiervas la emulsión.' }),
      step('Sirve el bacalao, napa con el pilpil, añade el puerro carbonizado y termina con perejil picado muy fino.', 3, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['La temperatura del aceite se controla con termómetro.', 'El bacalao desalado puede no necesitar sal adicional.', 'La gelatina se incorpora poco a poco para no romper la emulsión.'],
    techniqueIds: ['TEC-SART-021', 'TEC-FUEG-021', 'TEC-PREL-019', 'TEC-SALS-009', 'TEC-ALTA-011']
  },
  'lib-haute-012': {
    miseEnPlace: [
      'Pela las gambas y reserva cabezas y cáscaras; pesa el arroz y ten el fumet caliente.',
      'Disuelve el plancton en una pequeña cantidad de fumet templado justo antes de usarlo.',
      'Prepara un alioli de azafrán suave y mantén las colas de gamba frías hasta el último momento.'
    ],
    steps: [
      step('Dora cabezas y cáscaras en aceite, añade fumet y cuece 15 minutos. Presiona, cuela fino y mantén el fumet de gamba caliente.', 20, { techniqueIds: ['TEC-SALS-003'], cue: 'El fumet debe concentrar mar, no amargor de las cabezas.' }),
      step('Sofríe el arroz con el sofrito hasta que los granos estén brillantes. Añade fumet caliente en varias veces y cocina hasta textura melosa.', 18, { techniqueIds: ['TEC-SART-002', 'TEC-AGUA-001'], successSignals: ['grano tierno con centro leve', 'caldo ligado'] }),
      step('Incorpora el plancton disuelto durante el último minuto, fuera del hervor fuerte, para preservar color y aroma. Ajusta la sal.', 2, { techniqueIds: ['TEC-SALS-009'], cue: 'El plancton no debe hervir durante minutos.' }),
      step('Marca las colas de gamba por una sola cara en sartén muy caliente y retíralas cuando el centro sea translúcido.', 2, { techniqueIds: ['TEC-SART-002'], successSignals: ['borde dorado', 'centro jugoso'] }),
      step('Sirve el arroz extendido, coloca la gamba, añade puntos de la emulsión de azafrán preparada con el huevo y el aceite indicados y termina con ralladura de limón.', 3, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['El plancton se pesa: una cantidad excesiva domina el plato.', 'El fumet se añade caliente.', 'La gamba roja se termina con el calor residual.'],
    techniqueIds: ['TEC-SALS-003', 'TEC-SART-002', 'TEC-AGUA-001', 'TEC-SALS-009', 'TEC-ALTA-011']
  },
  'lib-haute-013': {
    miseEnPlace: [
      'Ralla la mitad del tomate sobre un paño y deja escurrir sin presionar para obtener agua clara; pela el resto con escaldado breve.',
      'Prepara una bandeja plana para el velo, agar pesado con precisión y un baño de hielo.',
      'Blanquea la albahaca, enfría y seca completamente antes de triturarla con aceite.'
    ],
    steps: [
      step('Coloca los tomates pelados en una bandeja con aceite, sal y azúcar. Confita a 105–110 °C hasta que estén tiernos y concentrados, sin perder la forma.', 75, { temperatureC: 108, techniqueIds: ['TEC-SART-021'], cue: 'El tomate debe quedar tierno y brillante, no deshecho.' }),
      step('Pesa el agua de tomate, mezcla el agar en frío y hierve 30–45 segundos batiendo. Extiende una capa fina sobre bandeja fría y refrigera hasta que sea flexible; corta el velo.', 12, { techniqueIds: ['TEC-ALTA-005'], successSignals: ['lámina transparente', 'flexible al doblar'] }),
      step('Tritura la albahaca blanqueada con aceite, deja decantar y filtra para obtener un aceite verde limpio.', 6, { techniqueIds: ['TEC-AGUA-006', 'TEC-PREL-011'] }),
      step('Ahúma la burrata en recipiente cerrado durante 30–60 segundos o perfúmala con una mínima cantidad de aceite ahumado. Mantén fría.', 3, { techniqueIds: ['TEC-PREL-019'], cue: 'El humo debe ser perceptible al acercar el plato, no al primer bocado.' }),
      step('Coloca el tomate confitado, el velo, la burrata y el aceite de albahaca. Añade unas gotas de vinagre balsámico blanco y sirve.', 3, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['El agar debe hervir para activarse.', 'Una capa gruesa produce una gelatina rígida, no un velo.', 'El ahumado se hace corto y en frío.'],
    techniqueIds: ['TEC-SART-021', 'TEC-ALTA-005', 'TEC-AGUA-006', 'TEC-PREL-011', 'TEC-PREL-019', 'TEC-ALTA-011']
  },
  'lib-haute-014': {
    miseEnPlace: [
      'Limpia las carrilleras, retira exceso de grasa y sécalas; corta cebolla y zanahoria en mirepoix.',
      'Corta el apionabo en dados iguales y ten mantequilla y fondo oscuro preparados.',
      'Prepara una olla de fondo grueso, colador y una bandeja para reposar la carne.'
    ],
    steps: [
      step('Dora las carrilleras por todas sus caras en aceite. Retira, rehoga la mirepoix de cebolla y zanahoria y devuelve la carne.', 10, { techniqueIds: ['TEC-SART-002'], cue: 'El dorado crea la base del jugo.' }),
      step('Añade Oporto, reduce a la mitad y cubre casi por completo con fondo. Tapa y cocina a fuego bajo hasta que la carrillera ceda al pincharla.', 150, { temperatureC: 95, techniqueIds: ['TEC-FUEG-020'], successSignals: ['pincho entra sin resistencia', 'salsa gelatinosa'] }),
      step('Cuece el apionabo en agua salada hasta muy tierno. Escurre, tritura con mantequilla y pasa por colador fino; ajusta la textura con un poco de agua de cocción.', 20, { techniqueIds: ['TEC-AGUA-001', 'TEC-SALS-009'] }),
      step('Cuela el líquido de cocción, desgrasa y reduce lentamente hasta que nape la cuchara. Incorpora unas gotas de vinagre de Jerez para equilibrar.', 15, { techniqueIds: ['TEC-SALS-007'], cue: 'Reduce sin salar en exceso: la concentración aumenta la salinidad.' }),
      step('Glasea la carrillera en el jugo reducido, sirve sobre el apionabo y termina con unas gotas de vinagre y hojas tiernas.', 4, { techniqueIds: ['TEC-SALS-020', 'TEC-ALTA-011'] })
    ],
    criticalPoints: ['La carrillera se cocina por textura, no solo por tiempo.', 'Desgrasa antes de reducir el jugo.', 'El apionabo debe quedar sedoso, sin fibras.'],
    techniqueIds: ['TEC-SART-002', 'TEC-FUEG-020', 'TEC-AGUA-001', 'TEC-SALS-007', 'TEC-SALS-020', 'TEC-ALTA-011']
  },
  'lib-haute-015': {
    miseEnPlace: [
      'Desescama el salmonete, retira espinas y seca especialmente la piel; corta zanahoria y cebolla.',
      'Infusiona el azafrán en el caldo templado y mide por separado aceite y vinagre.',
      'Prepara una sartén antiadherente, una espátula fina y una bandeja de reposo.'
    ],
    steps: [
      step('Suda cebolla y zanahoria en aceite sin dorar. Añade vinagre y caldo con azafrán, cuece suavemente y ajusta la acidez. Reserva parte de la zanahoria.', 15, { techniqueIds: ['TEC-FUEG-020', 'TEC-PREL-011'], cue: 'El escabeche debe ser redondo, no agresivamente avinagrado.' }),
      step('Tritura la zanahoria reservada con parte del líquido hasta obtener una crema fina; cuela si hace falta y mantén tibia.', 8, { techniqueIds: ['TEC-SALS-009'] }),
      step('Sala el salmonete justo antes de cocinar. Ponlo con la piel hacia abajo en sartén caliente, presiona suavemente los primeros segundos y cocina casi todo por ese lado.', 4, { techniqueIds: ['TEC-SART-002'], cue: 'La piel se despega sola cuando está crujiente.' }),
      step('Gira el pescado solo unos segundos para terminar la carne y retira. Deja reposar 30 segundos sin cubrir para no ablandar la piel.', 1, { techniqueIds: ['TEC-SART-002'], successSignals: ['piel crujiente', 'carne jugosa'] }),
      step('Sirve la crema, coloca el salmonete con la piel arriba y vierte el escabeche tibio alrededor, nunca encima de la piel.', 3, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['La piel debe estar completamente seca.', 'El escabeche se sirve tibio para no cocinar de nuevo el pescado.', 'No mojes la piel crujiente con la salsa.'],
    techniqueIds: ['TEC-FUEG-020', 'TEC-PREL-011', 'TEC-SALS-009', 'TEC-SART-002', 'TEC-ALTA-011']
  },
  'lib-haute-016': {
    miseEnPlace: [
      'Abre las ostras, recupera su agua, cuélala y conserva las conchas limpias sobre hielo.',
      'Corta la manzana en brunoise y mézclala con unas gotas de limón justo antes del montaje.',
      'Corta mantequilla fría en dados y prepara la reducción de cava y chalota.'
    ],
    steps: [
      step('Reduce cava, chalota y agua de ostra hasta concentrar el sabor. Cuela y prueba antes de añadir sal: el agua de ostra ya es salina.', 10, { techniqueIds: ['TEC-SALS-007'], cue: 'La reducción debe ser intensa, pero no salada.' }),
      step('Retira del fuego y monta con mantequilla fría, dado a dado, manteniendo la salsa entre 55 y 60 °C. Cuela si buscas una textura fina.', 6, { temperatureC: 58, techniqueIds: ['TEC-SALS-015'] }),
      step('Templa las ostras 15–20 segundos en su propia agua a unos 50 °C. Deben calentarse y relajarse, no cuajarse.', 2, { temperatureC: 50, techniqueIds: ['TEC-AGUA-003'], successSignals: ['cálidas', 'brillantes', 'sin bordes opacos'] }),
      step('Coloca cada ostra en su concha, añade beurre blanc, la manzana mezclada con limón en la mise en place y cebollino. Sirve de inmediato sobre hielo o sal gruesa.', 3, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['Mantén cadena de frío y producto vivo/fresco.', 'No salgas de la ventana de templado: la ostra se endurece enseguida.', 'La salsa nunca debe hervir.'],
    techniqueIds: ['TEC-SALS-007', 'TEC-SALS-015', 'TEC-AGUA-003', 'TEC-ALTA-011']
  },
  'lib-haute-017': {
    miseEnPlace: [
      'Usa atún apto para consumo en crudo y previamente congelado según la recomendación sanitaria; mantenlo muy frío.',
      'Filtra el agua de tomate con paño, tuesta ligeramente el kombu y enfría aceite para las perlas.',
      'Corta el atún y la manzana/cebollino solo cuando el resto de componentes esté listo.'
    ],
    steps: [
      step('Calienta el agua de tomate con kombu sin hervir; apaga cuando esté aromática, deja infusionar y cuela para un dashi transparente. Enfría rápidamente.', 12, { temperatureC: 75, techniqueIds: ['TEC-PREL-011'], cue: 'El kombu no debe hervir: aporta amargor.' }),
      step('Corta el atún a cuchillo en dados regulares y aliña con soja, lima y sal justo antes de servir para no macerar la carne.', 4, { techniqueIds: ['TEC-PROT-008'], successSignals: ['dados definidos', 'brillo fresco'] }),
      step('Tritura aguacate con lima y sal hasta crema lisa; mantén la superficie cubierta para evitar oxidación.', 4, { techniqueIds: ['TEC-SALS-008'] }),
      step('Mezcla zumo de lima y agar, hierve 30 segundos y deja caer gotas en aceite frío. Espera a que formen membrana, escurre y aclara.', 8, { techniqueIds: ['TEC-ALTA-005'], successSignals: ['perlas firmes por fuera', 'sin exceso de gel interior'] }),
      step('Dispón la crema de aguacate, el tartar y las perlas. Sirve el dashi de tomate frío alrededor en el último momento.', 3, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['El atún crudo exige producto y cadena de frío adecuados.', 'El dashi no debe hervir.', 'Las perlas se preparan al final porque siguen gelificando.'],
    techniqueIds: ['TEC-PREL-011', 'TEC-PROT-008', 'TEC-SALS-008', 'TEC-ALTA-005', 'TEC-ALTA-011']
  },
  'lib-haute-018': {
    miseEnPlace: [
      'Limpia las alcachofas hasta el corazón y mantenlas sumergidas en agua con limón; separa hojas finas para freír.',
      'Tuesta las avellanas y prepara aceite suave, mantequilla, caldo vegetal y un colador fino.',
      'Seca muy bien las hojas antes de freír para evitar salpicaduras.'
    ],
    steps: [
      step('Escurre y seca los corazones de alcachofa que has mantenido en agua con limón. Confítalos en aceite suave a 85–90 °C hasta que una puntilla entre sin resistencia. Escurre y reserva parte del aceite.', 20, { temperatureC: 88, techniqueIds: ['TEC-SART-021'], cue: 'El aceite no debe burbujear con violencia.' }),
      step('Fríe las hojas finas en aceite más caliente hasta que estén crujientes. Escurre sobre papel y sala inmediatamente.', 5, { techniqueIds: ['TEC-SART-003'], successSignals: ['crujiente', 'sin humedad interior'] }),
      step('Tritura parte de los corazones con avellana, mantequilla y caldo hasta una crema lisa; pasa por colador fino y mantén caliente.', 10, { techniqueIds: ['TEC-SALS-009'] }),
      step('Reduce un caldo vegetal oscuro hasta textura de jugo. Prueba antes de salar porque la reducción concentra rápidamente.', 15, { techniqueIds: ['TEC-SALS-007'], cue: 'Debe aportar profundidad sin cubrir el dulzor de la alcachofa.' }),
      step('Sirve la crema, añade corazones confitados, hojas crujientes, jugo reducido y perejil. Termina con gotas del aceite de confitado.', 4, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['La alcachofa se oxida en minutos: limpia y protege con limón.', 'Confitar no es freír: temperatura baja y burbuja suave.', 'El jugo se reduce sin prisa.'],
    techniqueIds: ['TEC-SART-021', 'TEC-SART-003', 'TEC-SALS-009', 'TEC-SALS-007', 'TEC-ALTA-011']
  },
  'lib-haute-019': {
    miseEnPlace: [
      'Atempera el cordero 30 minutos, seca la superficie y prepara romero, aceite y fondo.',
      'Asa las berenjenas enteras hasta que la piel esté quemada y el interior colapse; mezcla el yogur con comino y limón.',
      'Ten una rejilla o bandeja para que el cordero repose sin quedar en sus jugos.'
    ],
    steps: [
      step('Sella el cordero y colócalo en horno a 150 °C con romero y aceite. Cocina hasta que el centro alcance el punto previsto para el corte; deja reposar sin cubrir en exceso.', 55, { temperatureC: 150, techniqueIds: ['TEC-FUEG-002'], cue: 'Mide el centro: el color exterior no indica por sí solo el punto.' }),
      step('Sube el horno a 210 °C durante los últimos minutos para dorar la superficie. Retira y deja reposar al menos 8 minutos.', 8, { temperatureC: 210, techniqueIds: ['TEC-FUEG-002'] }),
      step('Pela las berenjenas, escurre el exceso de líquido y tritura la mitad con aceite y sal. Deshilacha la otra mitad para conservar una textura más rústica.', 10, { techniqueIds: ['TEC-PREL-019', 'TEC-SALS-009'] }),
      step('Reduce el fondo de cordero con los jugos del asado hasta salsa corta; perfuma con romero y cuela.', 12, { techniqueIds: ['TEC-SALS-007', 'TEC-SALS-002'] }),
      step('Corta el cordero después del reposo. Sirve con berenjena en dos texturas, una cucharada del yogur mezclado con comino y limón en la mise en place y el jugo de romero.', 4, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['El yogur se añade frío y nunca se hierve.', 'El reposo evita perder jugos al cortar.', 'La berenjena ahumada debe saber dulce, no a ceniza.'],
    techniqueIds: ['TEC-FUEG-002', 'TEC-PREL-019', 'TEC-SALS-009', 'TEC-SALS-007', 'TEC-SALS-002', 'TEC-ALTA-011']
  },
  'lib-haute-020': {
    miseEnPlace: [
      'Extrae la carne del bogavante, conserva cáscaras y pinzas para la bisque y corta la pasta en láminas iguales.',
      'Pica cebolla y tomate concentrado; mide brandy y caldo antes de encender el fuego.',
      'Pica el estragón justo antes del pase y mantén la carne fría hasta templarla.'
    ],
    steps: [
      step('Dora cáscaras y pinzas con aceite. Añade tomate concentrado, cocina 1 minuto, flambea con brandy y cubre con agua. Cuece 25 minutos y cuela presionando.', 30, { techniqueIds: ['TEC-SALS-003'], cue: 'El alcohol debe evaporarse antes de añadir el líquido.' }),
      step('Reduce la bisque colada hasta que concentre sabor y añade la nata solo al final. Sigue reduciendo hasta que nape la cuchara.', 15, { techniqueIds: ['TEC-SALS-007'], successSignals: ['salsa brillante', 'sabor de marisco intenso'] }),
      step('Templa la carne de bogavante con mantequilla a fuego bajo; incorpora estragón y retira antes de que hierva. La carne ya cocida no debe recalentarse en exceso.', 4, { temperatureC: 55, techniqueIds: ['TEC-SALS-009'], criticalPoint: 'Calor suave para no endurecer el bogavante.' }),
      step('Cuece las láminas de pasta al dente, enfría, recalienta brevemente y monta un ravioli abierto alternando pasta y carne.', 5, { techniqueIds: ['TEC-AGUA-001', 'TEC-ALTA-011'] }),
      step('Napa con la bisque reducida y termina con estragón fresco y, si se desea, unas gotas de aceite de crustáceos.', 2, { techniqueIds: ['TEC-SALS-019', 'TEC-ALTA-011'] })
    ],
    criticalPoints: ['La bisque se reduce antes de incorporar nata.', 'La carne de bogavante se templa, no se cuece de nuevo.', 'La pasta debe mantenerse flexible para que el montaje no se rompa.'],
    techniqueIds: ['TEC-SALS-003', 'TEC-SALS-007', 'TEC-SALS-009', 'TEC-AGUA-001', 'TEC-SALS-019', 'TEC-ALTA-011']
  },
  'lib-haute-source-001': {
    miseEnPlace: ['Seca el pato y marca porciones iguales; prepara baño de hielo si usas vacío.', 'Limpia las coles, corta la manzana y ten el trigo sarraceno ya tostado.', 'Calienta el fondo oscuro y prepara una sartén para el acabado de la piel.'],
    steps: [
      step('Sazona el pato y envásalo en bolsa apta. Cocina al vacío con temperatura definida por el grosor y el punto deseado; enfría rápidamente si no lo vas a terminar de inmediato.', 60, { techniqueIds: ['TEC-ALTA-001'], cue: 'La bolsa debe quedar sumergida y sin fugas.' }),
      step('Reduce manzana con una cucharada de fondo hasta compota ácida; cuece las coles 3–4 minutos y enfríalas para conservar color.', 15, { techniqueIds: ['TEC-AGUA-006', 'TEC-SALS-007'] }),
      step('Tuesta el trigo sarraceno en sartén seca hasta que huela a nuez. Reserva en seco para que conserve crujiente.', 5, { techniqueIds: ['TEC-SART-009'] }),
      step('Sella el pato por la piel en sartén muy caliente, deja reposar y glasea con el fondo reducido. Sirve con compota, coles y trigo sarraceno.', 8, { techniqueIds: ['TEC-SART-002', 'TEC-SALS-020', 'TEC-ALTA-011'] })
    ],
    criticalPoints: ['La combinación tiempo/temperatura del vacío depende del grosor y de la seguridad alimentaria.', 'Enfría rápido cualquier pieza cocinada que no sirvas de inmediato.', 'La piel se dora al final, nunca dentro de la bolsa.'],
    techniqueIds: ['TEC-ALTA-001', 'TEC-AGUA-006', 'TEC-SALS-007', 'TEC-SART-009', 'TEC-SART-002', 'TEC-SALS-020', 'TEC-ALTA-011']
  },
  'lib-haute-source-002': {
    miseEnPlace: ['Atempera el rib-eye y sécalo; limpia las setas y corta la patata en dados.', 'Mantén el caldo de carne caliente y prepara colador fino para el beef tea.', 'Pesa la mantequilla y prepara una rejilla de reposo para la carne.'],
    steps: [
      step('Saltea las setas en tandas hasta dorarlas. Cuece la patata aparte, mezcla con parte de las setas y tritura con mantequilla hasta obtener un puré liso; cuela.', 25, { techniqueIds: ['TEC-SART-002', 'TEC-SALS-009'] }),
      step('Calienta el caldo de carne con recortes de seta, deja infusionar 15 minutos y filtra sin presionar para obtener un beef tea limpio.', 20, { techniqueIds: ['TEC-PREL-011', 'TEC-SALS-006'], cue: 'Debe ser intenso pero transparente y sin grasa flotante.' }),
      step('Sella el rib-eye en sartén caliente por todas sus caras y termina al punto deseado. Reposa al menos 5 minutos antes de cortar.', 10, { techniqueIds: ['TEC-SART-002'], successSignals: ['costra uniforme', 'interior jugoso'] }),
      step('Corta la carne contra la fibra, sirve con el puré de setas y vierte el beef tea caliente alrededor.', 3, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['La carne se comprueba con temperatura interior, no solo por color.', 'El beef tea se filtra sin presionar.', 'El reposo evita que el jugo inunde el plato.'],
    techniqueIds: ['TEC-SART-002', 'TEC-SALS-009', 'TEC-PREL-011', 'TEC-SALS-006', 'TEC-ALTA-011']
  },
  'lib-haute-source-003': {
    miseEnPlace: ['Porciona el salmón y mantenlo refrigerado; lava patata, tupinambo y vegetales marinos.', 'Prepara termómetro, colador fino y bandeja de enfriado.', 'Ralla limón solo al final para no perder aroma.'],
    steps: [
      step('Sala ligeramente el salmón y cocínalo a 40 °C solo si el producto y el control sanitario son adecuados; si no, usa una temperatura segura alternativa. Retira cuando el centro sea brillante.', 25, { temperatureC: 40, techniqueIds: ['TEC-ALTA-001'], cue: 'A baja temperatura la medida es crítica: no improvises sin termómetro.' }),
      step('Cuece patata en agua salada, tritura con parte del agua de cocción y cuela para obtener un jugo ligero, no un puré espeso.', 20, { techniqueIds: ['TEC-AGUA-001', 'TEC-SALS-009'] }),
      step('Cuece el tupinambo hasta tierno, tritura y cuela. Blanquea los vegetales marinos 20–30 segundos y enfría para fijar textura.', 15, { techniqueIds: ['TEC-AGUA-006', 'TEC-SALS-009'] }),
      step('Sirve el salmón con jugo de patata, una quenelle de tupinambo, vegetales marinos y ralladura de limón.', 3, { techniqueIds: ['TEC-ALTA-010', 'TEC-ALTA-011'] })
    ],
    criticalPoints: ['40 °C no es un parámetro universal de seguridad: valida producto, grosor y cadena de frío.', 'Filtra los jugos para que el plato sea limpio.', 'Los vegetales marinos aportan sal: prueba antes de sazonar.'],
    techniqueIds: ['TEC-ALTA-001', 'TEC-AGUA-001', 'TEC-AGUA-006', 'TEC-SALS-009', 'TEC-ALTA-010', 'TEC-ALTA-011']
  },
  'lib-haute-source-004': {
    miseEnPlace: ['Deshuesa o abre los contramuslos de forma uniforme; seca, sazona y prepara bolsas aptas.', 'Ten baño térmico, hielo, parrilla caliente y termómetro.', 'Corta chorizo y prepara maíz y tomillo limón para la guarnición.'],
    steps: [
      step('Envasa cada contramuslo con tomillo limón y cocina sous-vide con la combinación tiempo/temperatura validada para pollo. Enfría en hielo si vas a esperar.', 60, { techniqueIds: ['TEC-ALTA-001'], cue: 'El pollo debe alcanzar una combinación segura de temperatura y tiempo.' }),
      step('Saltea el chorizo, añade el maíz y cocina hasta que esté tierno pero entero. Ajusta con limón y tomillo.', 8, { techniqueIds: ['TEC-SART-002'] }),
      step('Seca el pollo, pinta con su jugo y termina en brasa o plancha muy fuerte hasta formar una costra tostada. No lo mantengas más de lo necesario.', 5, { techniqueIds: ['TEC-SART-002'], cue: 'La superficie se tuesta; el interior ya está cocinado.' }),
      step('Sirve con la guarnición de maíz, jugo de limón y hojas de tomillo limón.', 2, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['El vacío no sustituye el control sanitario del pollo.', 'Seca la pieza antes de marcar para que dore.', 'La brasa es un acabado, no una segunda cocción larga.'],
    techniqueIds: ['TEC-ALTA-001', 'TEC-SART-002', 'TEC-ALTA-011']
  },
  'lib-haute-source-005': {
    miseEnPlace: ['Sazona la panceta con la sal medida y deja reposar en frío.', 'Envasa con tomillo y prepara baño térmico, hielo y una bandeja con peso.', 'Corta cebollas tiernas y mezcla la salsa herbácea antes del acabado.'],
    steps: [
      step('Envasa la panceta con tomillo y cocina a baja temperatura hasta que el colágeno esté fundente. Enfría en hielo y prensa entre bandejas para obtener porciones rectas.', 180, { techniqueIds: ['TEC-ALTA-001'], cue: 'La pieza debe enfriarse antes de porcionar para no romperse.' }),
      step('Corta porciones iguales y marca primero la cara de la grasa en plancha hasta que quede crujiente. Gira solo para calentar la carne.', 8, { techniqueIds: ['TEC-SART-002'], successSignals: ['grasa crujiente', 'interior jugoso'] }),
      step('Saltea o asa las cebollas tiernas hasta que estén tiernas y tostadas. Aliña con limón para equilibrar la grasa.', 8, { techniqueIds: ['TEC-SART-002'] }),
      step('Pinta la panceta con salsa barbacoa o herbácea, glasea 30–60 segundos y sirve con cebollas y acidez.', 3, { techniqueIds: ['TEC-SALS-020', 'TEC-ALTA-011'] })
    ],
    criticalPoints: ['La panceta necesita enfriarse antes de cortarse.', 'El acabado debe caramelizar sin quemar la salsa.', 'La acidez es necesaria para equilibrar la grasa.'],
    techniqueIds: ['TEC-ALTA-001', 'TEC-SART-002', 'TEC-SALS-020', 'TEC-ALTA-011']
  },
  'lib-haute-source-006': {
    miseEnPlace: ['Corta el cordero en piezas iguales y pela las patatas en láminas finas.', 'Lava los berberechos y descarta los que estén abiertos y no reaccionen al tocarse.', 'Prepara la lombarda: parte para guarnición, parte para gel o lámina si dispones de agar.'],
    steps: [
      step('Dora el cordero, añade cerveza y fondo y cocina tapado hasta que esté tierno. Separa la carne, cuela el jugo y reduce la salsa.', 90, { techniqueIds: ['TEC-FUEG-020', 'TEC-SALS-007'], cue: 'La carne debe ceder, pero conservar forma para el montaje.' }),
      step('Coloca las patatas en capas finas con un poco de jugo, tapa y hornea hasta que estén tiernas; destapa al final para dorar la superficie.', 45, { temperatureC: 180, techniqueIds: ['TEC-FUEG-002'] }),
      step('Abre los berberechos con cerveza caliente, retíralos en cuanto se abran y filtra su jugo por paño fino.', 4, { techniqueIds: ['TEC-AGUA-003'], cue: 'No cocines de más el molusco.' }),
      step('Cuece la lombarda, tritura una parte con su jugo y gelifica con agar para formar una lámina o puntos firmes; saltea el resto brevemente.', 12, { techniqueIds: ['TEC-ALTA-005', 'TEC-SART-002'] }),
      step('Monta patata, cordero, berberechos y lombarda. Termina con el jugo reducido y sirve caliente.', 5, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['Filtra siempre el jugo de los berberechos por posibles restos.', 'El agar debe hervir para activarse.', 'Separa componentes para que la patata no absorba toda la salsa antes del pase.'],
    techniqueIds: ['TEC-FUEG-020', 'TEC-SALS-007', 'TEC-FUEG-002', 'TEC-AGUA-003', 'TEC-ALTA-005', 'TEC-SART-002', 'TEC-ALTA-011']
  },
  'lib-haute-source-007': {
    miseEnPlace: ['Porciona las codornices y reserva carcasas; pesa el foie y hierve los huevos de codorniz.', 'Prepara crema de ajo negro y miso, fondo reducido y el componente frío elegido.', 'Trabaja con tabla y cuchillo separados para ave cruda y alimentos listos.'],
    steps: [
      step('Dora carcasas y recortes, cubre con fondo y reduce para obtener un jugo corto. Cuela y reserva caliente.', 30, { techniqueIds: ['TEC-SALS-002', 'TEC-SALS-007'] }),
      step('Cocina la codorniz a temperatura controlada o en sartén con acabado de horno hasta que quede jugosa. Deja reposar antes de deshuesar o cortar.', 15, { techniqueIds: ['TEC-ALTA-001', 'TEC-FUEG-002'], cue: 'La pechuga no debe secarse mientras el muslo termina.' }),
      step('Tritura ajo negro con miso y unas gotas de fondo hasta una pasta lisa; rectifica con grasa o vinagre si resulta demasiado salada.', 5, { techniqueIds: ['TEC-SALS-009'] }),
      step('Prepara el elemento de “bosque” —gel de fondo, tierra de setas o aire— con el equipo disponible y mantenlo separado hasta el emplatado.', 15, { techniqueIds: ['TEC-ALTA-005', 'TEC-ALTA-007'] }),
      step('Marca el foie brevemente, cuece y pela los huevos de codorniz y monta una ración pequeña con codorniz, foie, crema, huevo y jugo.', 8, { techniqueIds: ['TEC-SART-002', 'TEC-ALTA-011'] })
    ],
    criticalPoints: ['La codorniz es pequeña y pierde humedad muy deprisa.', 'El miso y el foie ya aportan sal y grasa.', 'El componente técnico debe ser comestible, estable y seguro; no uses nitrógeno sin equipo profesional.'],
    techniqueIds: ['TEC-SALS-002', 'TEC-SALS-007', 'TEC-ALTA-001', 'TEC-FUEG-002', 'TEC-SALS-009', 'TEC-ALTA-005', 'TEC-ALTA-007', 'TEC-SART-002', 'TEC-ALTA-011']
  },
  'lib-haute-source-008': {
    miseEnPlace: ['Exprime limones, ralla parte de la piel y prepara jengibre, miel y whisky por separado.', 'Decide qué parte será gel/pâte de fruit y qué parte será sorbete o granizado.', 'Ten bandeja plana, colador y recipientes fríos para el montaje.'],
    steps: [
      step('Infusiona jengibre en una parte del zumo caliente, cuela y mezcla con miel. Añade whisky fuera del fuego para conservar el aroma.', 10, { techniqueIds: ['TEC-PREL-011'], cue: 'El alcohol se incorpora fuera del hervor.' }),
      step('Mezcla otra parte del zumo con pectina o gelificante, activa según el producto y extiende una capa fina. Enfría y corta cubos o tiras.', 15, { techniqueIds: ['TEC-ALTA-005'], successSignals: ['gel limpio', 'corte definido'] }),
      step('Congela la base cítrica restante y raspa cada 30–40 minutos para crear un granizado suelto, o manteca en máquina si quieres sorbete.', 90, { techniqueIds: ['TEC-PAST-015'] }),
      step('Monta gel, granizado, piel de limón y unas gotas de miel y whisky. Sirve en plato frío, con cada elemento en pequeña cantidad.', 5, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['La pectina y el agar no se comportan igual: sigue la activación del producto.', 'El whisky no debe evaporarse por hervor.', 'El granizado se sirve recién raspado para conservar textura.'],
    techniqueIds: ['TEC-PREL-011', 'TEC-ALTA-005', 'TEC-PAST-015', 'TEC-ALTA-011']
  },
  'lib-haute-source-009': {
    miseEnPlace: ['Corta patata fina y prepara agua fría para retirar almidón; seca con paños o centrifugadora.', 'Reduce vinagre balsámico con azúcar hasta textura de jarabe y enfría.', 'Carga el sifón solo con una base compatible y usa la boquilla indicada.'],
    steps: [
      step('Lava las láminas de patata hasta que el agua salga casi clara. Sécalas completamente y fríelas en tandas pequeñas para que no baje la temperatura.', 15, { techniqueIds: ['TEC-SART-003'], cue: 'La patata húmeda salpica y queda blanda.' }),
      step('Reduce el balsámico con el azúcar a fuego bajo hasta que cubra la cuchara. Enfría y mezcla con la base estabilizante de espuma siguiendo la dosis del fabricante.', 8, { techniqueIds: ['TEC-SALS-007'] }),
      step('Cuela la base, cárgala en el sifón, presuriza según el modelo y enfría o mantén templada según la base. Haz una prueba antes del servicio.', 10, { techniqueIds: ['TEC-ALTA-006'], cue: 'Nunca abras un sifón presurizado ni uses una base con grumos.' }),
      step('Sala las chips al salir de la fritura, dispón la espuma justo antes de servir y añade unas gotas de reducción balsámica.', 2, { techniqueIds: ['TEC-SART-003', 'TEC-ALTA-011'] })
    ],
    criticalPoints: ['La espuma de sifón necesita una base filtrada y estable.', 'La temperatura del aceite debe recuperarse entre tandas.', 'La espuma se añade al final porque pierde volumen.'],
    techniqueIds: ['TEC-SART-003', 'TEC-SALS-007', 'TEC-ALTA-006', 'TEC-ALTA-011']
  },
  'lib-haute-source-010': {
    miseEnPlace: ['Pesa chocolate y prepara nata y leche en un cazo; separa yemas y ten un colador fino.', 'Prepara sifón apto para temperatura, cápsula y baño María si vas a mantener la emulsión.', 'Ten los platos templados y un contraste crujiente opcional.'],
    steps: [
      step('Funde el chocolate al baño María o en microondas a intervalos cortos, removiendo entre cada uno para no superar su temperatura de trabajo.', 8, { temperatureC: 45, techniqueIds: ['TEC-PREL-011'], cue: 'El chocolate debe estar liso y sin gotas de agua.' }),
      step('Calienta leche y nata. Vierte sobre las yemas batiendo y devuelve al cazo; cocina suavemente hasta que la crema cubra la espátula sin hervir.', 8, { temperatureC: 82, techniqueIds: ['TEC-SALS-009'], criticalPoint: 'No superes el punto de coagulación de la yema.' }),
      step('Emulsiona la crema caliente con el chocolate, cuela y ajusta una pizca de sal. Carga en sifón, presuriza y mantén a la temperatura recomendada por el fabricante.', 10, { techniqueIds: ['TEC-ALTA-006'], cue: 'Una base lisa evita obstrucciones en la boquilla.' }),
      step('Dispensa la emulsión tibia en pequeña cantidad y sirve de inmediato con el contraste elegido.', 2, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['La yema se coagula si hierve.', 'Cuela antes de cargar el sifón.', 'No calientes un sifón que no esté diseñado para ello.'],
    techniqueIds: ['TEC-PREL-011', 'TEC-SALS-009', 'TEC-ALTA-006', 'TEC-ALTA-011']
  },
  'lib-haute-source-011': {
    miseEnPlace: ['Pesa chocolate, nata y gelatina; hidrata la gelatina en agua fría.', 'Machaca el cardamomo y exprime las clementinas; prepara sifón y máquina de helado o bandeja para granizado.', 'Enfría recipientes y platos antes de montar.'],
    steps: [
      step('Funde el chocolate blanco y mezcla con parte de la nata caliente y la gelatina escurrida. Añade el resto de la nata fría, emulsiona y deja madurar en frío.', 20, { techniqueIds: ['TEC-SALS-009'], cue: 'La gelatina se disuelve con calor, pero la mezcla debe enfriarse antes de montar.' }),
      step('Infusiona cardamomo en nata caliente 10 minutos, cuela, ajusta una pizca de sal y mezcla con estabilizante. Carga el sifón y enfría al menos 2 horas.', 15, { techniqueIds: ['TEC-PREL-011', 'TEC-ALTA-006'] }),
      step('Exprime y cuela las clementinas, ajusta acidez y congela la base. Manteca o raspa periódicamente hasta lograr un sorbete fino.', 60, { techniqueIds: ['TEC-PAST-015'], successSignals: ['cristal pequeño', 'textura cucharable'] }),
      step('Monta la mousse con varillas o sifón, coloca el sorbete y termina con la espuma de cardamomo justo antes del pase.', 8, { techniqueIds: ['TEC-ALTA-006', 'TEC-ALTA-011'] })
    ],
    criticalPoints: ['El chocolate blanco aporta mucho azúcar: ajusta acidez y cantidad.', 'La base del sifón debe estar completamente fría.', 'El sorbete se sirve antes de que funda.'],
    techniqueIds: ['TEC-SALS-009', 'TEC-PREL-011', 'TEC-ALTA-006', 'TEC-PAST-015', 'TEC-ALTA-011']
  },
  'lib-haute-source-012': {
    miseEnPlace: ['Limpia la caballa, retira espinas y seca la piel; mantenla refrigerada.', 'Prepara pepino, manzana y rábano; congela una bandeja metálica para la nieve.', 'Ten batidora, colador y una espátula para el acabado de la piel.'],
    steps: [
      step('Tritura pepino con un poco de manzana, cuela y ajusta sal y acidez. Si quieres un puré estable, activa el agar, hierve brevemente y deja cuajar antes de triturar de nuevo.', 15, { techniqueIds: ['TEC-ALTA-005', 'TEC-SALS-009'], cue: 'El puré debe sostenerse, pero seguir siendo fresco.' }),
      step('Mezcla rábano picante con una base líquida ligera, congela en una bandeja fina y raspa con tenedor para formar nieve justo antes de servir.', 45, { techniqueIds: ['TEC-ALTA-005'], successSignals: ['escamas sueltas', 'aroma fresco'] }),
      step('Marca la caballa por la piel en sartén caliente hasta que quede crujiente; gira solo unos segundos para terminar la carne.', 4, { techniqueIds: ['TEC-SART-002'], cue: 'No tapes la sartén: el vapor ablanda la piel.' }),
      step('Dispón el puré, la caballa, nieve de rábano, manzana crujiente y unas gotas de jugo ácido. Sirve inmediatamente.', 3, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['La caballa debe mantenerse fría hasta cocinar.', 'La nieve se raspa en el último momento.', 'La piel no debe tocar salsa al emplatar.'],
    techniqueIds: ['TEC-ALTA-005', 'TEC-SALS-009', 'TEC-SART-002', 'TEC-ALTA-011']
  },
  'lib-haute-source-013': {
    miseEnPlace: ['Porciona el pichón y reserva carcasas; cuece remolachas de tamaños similares.', 'Prepara un puré, vinagreta de encurtido y láminas finas para chips.', 'Ten baño de hielo, sartén y fondo de ave listos.'],
    steps: [
      step('Envasa el pichón o cocina a temperatura controlada hasta que la pechuga quede rosada y segura para el producto. Enfría si no lo vas a marcar enseguida.', 45, { techniqueIds: ['TEC-ALTA-001'], cue: 'La pechuga y el muslo requieren atención distinta; no sacrifiques la primera por el segundo.' }),
      step('Convierte la remolacha en puré liso, dados encurtidos en vinagre suave y chips deshidratadas o fritas. Mantén cada textura separada.', 35, { techniqueIds: ['TEC-SALS-009', 'TEC-SART-003'] }),
      step('Reduce el fondo de ave con recortes y una nota ahumada muy ligera. Cuela y ajusta acidez.', 15, { techniqueIds: ['TEC-SALS-002', 'TEC-SALS-007', 'TEC-PREL-019'] }),
      step('Marca el pichón por la piel, reposa y corta. Sirve con las tres texturas de remolacha, pera ácida y el jugo.', 8, { techniqueIds: ['TEC-SART-002', 'TEC-ALTA-011'] })
    ],
    criticalPoints: ['El vacío requiere control sanitario y enfriado rápido si se guarda.', 'La remolacha necesita acidez para no resultar plana.', 'El jugo no debe tapar el sabor del pichón.'],
    techniqueIds: ['TEC-ALTA-001', 'TEC-SALS-009', 'TEC-SART-003', 'TEC-SALS-002', 'TEC-SALS-007', 'TEC-PREL-019', 'TEC-SART-002', 'TEC-ALTA-011']
  },
  'lib-haute-source-014': {
    miseEnPlace: ['Ralla la tonka solo si su uso está permitido y pesa una cantidad mínima; prepara nata y gelatina/gelificante.', 'Tritura las palomitas para el crumble y forra una bandeja.', 'Mide la soja y prepara una bandeja pequeña para el gel.'],
    steps: [
      step('Infusiona nata con tonka o vainilla a fuego bajo, cuela y ajusta dulzor. Añade gelatina hidratada fuera del hervor y vierte en moldes.', 12, { techniqueIds: ['TEC-PREL-011', 'TEC-ALTA-005'], cue: 'La tonka se dosifica con prudencia y no debe hervir largo tiempo.' }),
      step('Enfría la panna cotta hasta que tiemble al mover el molde, pero no quede gomosa.', 120, { techniqueIds: ['TEC-ALTA-005'], successSignals: ['temblor suave', 'corte limpio'] }),
      step('Mezcla palomitas trituradas con la base de crumble, hornea hasta dorar y enfría completamente para recuperar crujiente.', 15, { temperatureC: 170, techniqueIds: ['TEC-FUEG-002'] }),
      step('Mezcla la salsa de soja con gelificante, hierve el tiempo indicado y deja cuajar. Tritura o corta en dados pequeños.', 10, { techniqueIds: ['TEC-ALTA-005'] }),
      step('Sirve la panna cotta fría con crumble y puntos de gel de soja; la salinidad debe aparecer en pequeñas dosis.', 3, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['La tonka puede estar regulada: sustitúyela por vainilla si procede.', 'No cuajes en exceso la panna cotta.', 'El gel de soja es un condimento, no una salsa abundante.'],
    techniqueIds: ['TEC-PREL-011', 'TEC-ALTA-005', 'TEC-FUEG-002', 'TEC-ALTA-011']
  },
  'lib-haute-source-015': {
    miseEnPlace: ['Limpia y corta setas; reserva unas para saltear al final.', 'Mantén el caldo caliente y mide el orzo y la salsa de soja.', 'Prepara una bandeja para gelificar la soja y perejil picado.'],
    steps: [
      step('Dora recortes de setas, cubre con caldo, infusiona y cuela. Mantén el fondo caliente y ajusta de sal solo al final.', 20, { techniqueIds: ['TEC-PREL-011', 'TEC-SALS-006'] }),
      step('Sofríe el orzo y añade el fondo poco a poco como un risotto. Remueve hasta que quede tierno y ligado.', 18, { techniqueIds: ['TEC-SART-002', 'TEC-AGUA-001'] }),
      step('Mezcla la soja con agar, hierve brevemente, extiende en capa fina y enfría. Corta la gelatina en dados pequeños.', 10, { techniqueIds: ['TEC-ALTA-005'], cue: 'Una capa fina facilita un dado limpio y no gomoso.' }),
      step('Saltea las setas reservadas a fuego fuerte y añade el perejil fuera del fuego.', 4, { techniqueIds: ['TEC-SART-002'] }),
      step('Sirve el orzo, añade setas y dados de gel de soja y termina con unas gotas de aceite de oliva.', 3, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['La soja concentra sal al reducirse y al gelificar.', 'El orzo se comporta como pasta: no lo dejes seco.', 'Añade el gel al final para que conserve forma.'],
    techniqueIds: ['TEC-PREL-011', 'TEC-SALS-006', 'TEC-SART-002', 'TEC-AGUA-001', 'TEC-ALTA-005', 'TEC-ALTA-011']
  },
  'lib-haute-source-016': {
    miseEnPlace: ['Prepara una plancha fina de bizcocho y forra un molde o paño para enrollar.', 'Enfría la crema inglesa antes de mantecarla; limpia fresas y reserva parte para el coulis.', 'Ten congelador despejado, cuchillo caliente y ralladura de lima.'],
    steps: [
      step('Bate huevos con harina, extiende una plancha fina y hornea hasta que sea flexible. Enrolla en caliente con papel para fijar la forma.', 12, { temperatureC: 180, techniqueIds: ['TEC-FUEG-002'], cue: 'El bizcocho se enrolla caliente; frío se quiebra.' }),
      step('Cuela la crema inglesa y enfríala rápidamente. Mantecala hasta textura cremosa y firme; conserva en congelación.', 30, { techniqueIds: ['TEC-PAST-015'], successSignals: ['helado liso', 'sin cristales grandes'] }),
      step('Tritura fresas con lima, cuela y reduce ligeramente o gelifica con una pequeña cantidad de gelificante para obtener un coulis que no se desparrame.', 10, { techniqueIds: ['TEC-ALTA-005', 'TEC-SALS-007'] }),
      step('Rellena el bizcocho con el helado, enrolla y congela hasta poder cortar. Templa 3–5 minutos antes de servir.', 30, { techniqueIds: ['TEC-PAST-015'] }),
      step('Corta con cuchillo caliente, sirve con coulis de fresa y termina con ralladura de lima.', 3, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['El rollo debe congelarse antes de cortar.', 'No sirvas el helado pétreo: necesita un breve atemperado.', 'El coulis debe aportar acidez, no solo azúcar.'],
    techniqueIds: ['TEC-FUEG-002', 'TEC-PAST-015', 'TEC-ALTA-005', 'TEC-SALS-007', 'TEC-ALTA-011']
  },
  'lib-haute-source-017': {
    miseEnPlace: ['Mantén el cangrejo refrigerado y aliña solo al final; prepara zanahoria en trozos y láminas.', 'Filtra el espino amarillo o cítrico para retirar semillas y ajusta acidez.', 'Tuesta el pan de centeno y pesa el agar con precisión.'],
    steps: [
      step('Tritura zanahoria cocida con su jugo hasta crema y cuela. Corta parte en láminas finas y blanquea o encurte brevemente.', 18, { techniqueIds: ['TEC-AGUA-006', 'TEC-SALS-009'] }),
      step('Mezcla el espino amarillo con agar, hierve 30 segundos y extiende una capa fina o forma puntos tras cuajar.', 8, { techniqueIds: ['TEC-ALTA-005'], successSignals: ['acidez limpia', 'gel flexible'] }),
      step('Desmiga el pan de centeno y tuéstalo hasta crujiente. Enfría para que no humedezca el cangrejo.', 6, { techniqueIds: ['TEC-SART-009'] }),
      step('Aliña el cangrejo con aceite, limón y una pizca de sal; monta crema, carne, zanahoria, gel ácido y crujiente de centeno.', 4, { techniqueIds: ['TEC-PROT-008', 'TEC-ALTA-011'] })
    ],
    criticalPoints: ['El cangrejo se mantiene frío y se aliña al final.', 'El gel ácido se dosifica en puntos pequeños.', 'El crujiente se añade en el último momento.'],
    techniqueIds: ['TEC-AGUA-006', 'TEC-SALS-009', 'TEC-ALTA-005', 'TEC-SART-009', 'TEC-PROT-008', 'TEC-ALTA-011']
  },
  'lib-haute-source-018': {
    miseEnPlace: ['Filtra por separado el caldo claro de parmesano y el agua de tomate; trabaja con líquidos sin partículas.', 'Pesa agar, alginato y lactato cálcico con báscula de precisión.', 'Prepara baño de alginato, baño de aclarado, molde de cubo y una zona fría de montaje.'],
    steps: [
      step('Calienta el caldo de parmesano, cuélalo y comprueba que esté completamente transparente. Mantén una parte caliente para disolver el agar.', 20, { techniqueIds: ['TEC-SALS-006'], cue: 'La transparencia empieza por una base bien filtrada.' }),
      step('Mezcla agua de tomate con lactato cálcico y deja reposar para eliminar burbujas. Deposita cucharadas en baño de alginato, forma la membrana y aclara en agua.', 20, { techniqueIds: ['TEC-ALTA-004'], cue: 'La esfera se manipula con cuchara perforada, sin presionarla.' }),
      step('Hierve el caldo con agar el tiempo necesario, deja bajar ligeramente la temperatura y vierte una primera capa en el molde. Coloca la esfera y cubre con el resto.', 15, { techniqueIds: ['TEC-ALTA-005'], successSignals: ['cubo firme', 'esfera visible y centrada'] }),
      step('Enfría por completo, desmolda con una espátula fina y sirve de inmediato con salinidad equilibrada.', 30, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['La esfera debe estar bien aclarada antes de encerrarla en el gel.', 'El agar se activa con hervor y cuaja al enfriar.', 'Trabaja con moldes fríos y movimientos mínimos.'],
    techniqueIds: ['TEC-SALS-006', 'TEC-ALTA-004', 'TEC-ALTA-005', 'TEC-ALTA-011']
  },
  'lib-haute-source-019': {
    miseEnPlace: ['Filtra el jugo de aceituna y comprueba su salinidad; prepara baño de alginato y baño de aclarado.', 'Pesa gluconato/lactato y alginato por separado; deja reposar ambas bases para eliminar burbujas.', 'Ten cucharas perforadas, agua mineral y aceite de oliva para el pase.'],
    steps: [
      step('Mezcla el jugo de aceituna con gluconato o lactato cálcico y deja hidratar. Ajusta la textura para que una cucharada mantenga forma.', 10, { techniqueIds: ['TEC-ALTA-004'], cue: 'La base debe estar lisa y sin espuma.' }),
      step('Prepara el baño de alginato con agua mineral y deja reposar hasta que desaparezcan las burbujas.', 20, { techniqueIds: ['TEC-ALTA-004'] }),
      step('Deposita cucharadas de base en el baño durante el tiempo necesario para formar membrana. Retira con cuchara perforada y aclara en agua limpia.', 8, { techniqueIds: ['TEC-ALTA-004'], successSignals: ['piel fina', 'interior líquido'] }),
      step('Sirve una esfera por cuchara con aceite de oliva. Hazlo inmediatamente: la membrana continúa espesando con el tiempo.', 2, { techniqueIds: ['TEC-ALTA-011'] })
    ],
    criticalPoints: ['La salinidad del jugo determina el resultado final.', 'La esferificación inversa es más estable, pero no debe almacenarse durante horas.', 'Nunca sirvas una esfera rota con baño de alginato residual.'],
    techniqueIds: ['TEC-ALTA-004', 'TEC-ALTA-011']
  },
  'lib-haute-source-020': {
    miseEnPlace: ['Filtra Aperol o zumo y ajusta azúcar y acidez; enfría el líquido.', 'Disuelve el alginato con batidora y deja reposar hasta eliminar espuma.', 'Prepara baño de cloruro cálcico, baño de aclarado y pipeta o cucharilla dosificadora.'],
    steps: [
      step('Mezcla el líquido con alginato, bate sin incorporar aire y deja reposar hasta que la base sea completamente lisa.', 20, { techniqueIds: ['TEC-ALTA-003'], cue: 'Las burbujas deforman las perlas.' }),
      step('Disuelve el cloruro cálcico en agua mineral. Haz una prueba con una gota y ajusta el tiempo de baño según el tamaño de perla buscado.', 5, { techniqueIds: ['TEC-ALTA-003'] }),
      step('Gotea la base en el baño cálcico, deja formar una membrana fina y retira con cuchara perforada. Aclara inmediatamente en agua limpia.', 8, { techniqueIds: ['TEC-ALTA-003'], successSignals: ['perla redonda', 'membrana fina', 'centro líquido'] }),
      step('Usa las perlas al momento sobre postres, cócteles o aperitivos; no las dejes en el baño porque siguen gelificando.', 2, { techniqueIds: ['TEC-ALTA-003', 'TEC-ALTA-011'] })
    ],
    criticalPoints: ['La acidez y el calcio del líquido pueden impedir la esferificación directa.', 'Haz siempre una prueba pequeña antes de producir toda la tanda.', 'La aclaración elimina restos de calcio y detiene el proceso superficial.'],
    techniqueIds: ['TEC-ALTA-003', 'TEC-ALTA-011']
  }
};

export function applyHauteRecipeEditorial(recipe: Recipe): Recipe {
  const patch = HAUTE_RECIPE_EDITORIAL[recipe.id];
  if (!patch) return recipe;
  return {
    ...recipe,
    miseEnPlace: patch.miseEnPlace,
    steps: patch.steps.map((item, index) => ({ ...item, number: index + 1 })),
    criticalPoints: patch.criticalPoints,
    techniqueIds: patch.techniqueIds,
    storage: patch.storage ?? recipe.storage
  };
}
