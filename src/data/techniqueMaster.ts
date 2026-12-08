import master from './theChefTechniquesMaster.json' with { type: 'json' };
import type { Technique } from '../services/techniqueGateway';
import { buildTechniqueEditorial } from './techniqueEditorialV2';
import { techniqueBasics } from './techniqueBasics';

type RawTechnique = {
  id: string;
  legacy_id?: string | null;
  nombre: string;
  alias?: string[];
  familia: string;
  subfamilia?: string;
  nivel: 'Básico' | 'Intermedio' | 'Avanzado';
  definicion_corta: string;
  definicion_completa?: string;
  objetivo_culinario?: string;
  cuando_usarla?: string;
  cuando_no_usarla?: string;
  ingredientes_habituales?: string[];
  elaboraciones_frecuentes?: string[];
  tecnicas_relacionadas?: string[];
  utensilios?: string[];
  temperatura_orientativa?: string;
  tiempo_orientativo?: string;
  punto_clave?: string;
  senales_de_exito?: string[];
  pasos_base?: string[];
  errores_frecuentes?: string[];
  como_corregir?: string[];
  seguridad_e_higiene?: string[];
  requiere_receta_validada?: boolean;
  temporizador_recomendado?: boolean;
  titulo_temporizador?: string;
  tip_chef?: string;
  truco_profesional?: string;
  palabras_clave?: string[];
  resumen_app?: string;
  microcopy_modo_cocina?: string;
  image_prompt?: string;
};

const raw = master.tecnicas as RawTechnique[];

const difficulty = (value: RawTechnique['nivel']): Technique['difficulty'] =>
  value === 'Avanzado' ? 'Avanzada' : value === 'Intermedio' ? 'Media' : 'Fácil';

const relatedNameToId = new Map(raw.map(item => [normalize(item.nombre), item.id]));
const curatedIds: Record<string,string> = {
  'Huevo duro': 'base-huevo-duro',
  'Baño María': 'base-bano-maria',
  'Cocer marisco': 'base-marisco',
  Fumet: 'base-fumet',
  'Fondo oscuro': 'base-fondo-oscuro',
  'Sous-vide': 'base-baja-temperatura',
  'Esferificación directa': 'base-esferificacion',
  'Esferificación inversa': 'base-esferificacion-inversa',
  'Espuma con sifón': 'base-espuma-fria'
};
const curatedById = new Map(techniqueBasics.map(item => [item.id,item]));
const editorialFirst = new Set(['Sous-vide', 'Esferificación directa', 'Esferificación inversa', 'Espuma con sifón']);

const editorialEquipment: Record<string,string[]> = {
  'Sous-vide': ['Circulador térmico o Roner.', 'Recipiente profundo con agua suficiente para cubrir la bolsa.', 'Bolsas aptas para cocción y sistema de vacío o desplazamiento de agua.', 'Termómetro y baño de hielo para enfriado rápido.'],
  'Compresión al vacío': ['Envasadora de campana o recipiente de vacío compatible.', 'Bolsas o recipientes aptos para vacío.', 'Balanza y pinzas limpias.'],
  'Confitar en aceite': ['Cazo estrecho o recipiente que permita cubrir el alimento.', 'Termómetro de cocina.', 'Pinzas y rejilla para escurrir.'],
  'Confitar en grasa': ['Olla o cazuela de fondo grueso.', 'Termómetro de cocina.', 'Rejilla o bandeja para escurrir y terminar al horno o plancha.'],
  'Esferificación directa': ['Balanza de precisión de 0,1 g.', 'Batidora y colador fino.', 'Pipeta, cucharilla dosificadora o jeringa.', 'Dos baños: calcio y aclarado.'],
  'Esferificación inversa': ['Balanza de precisión de 0,1 g.', 'Baño de alginato profundo.', 'Cuchara perforada y baño de aclarado.', 'Moldes o cucharas medidoras para porciones regulares.'],
  Gelificación: ['Balanza de precisión.', 'Cazo y varilla.', 'Bandeja o molde de grosor uniforme.', 'Cuchillo limpio y húmedo para cortar.'],
  'Espuma con sifón': ['Sifón alimentario compatible con frío o caliente.', 'Colador fino o superbag.', 'Cargas de N₂O y cámara frigorífica si la base lo requiere.'],
  'Aire con lecitina': ['Batidora de mano.', 'Recipiente ancho y bajo.', 'Cuchara perforada para recoger la espuma.'],
  'Clarificar consomé': ['Olla alta de fondo grueso.', 'Termómetro.', 'Cucharón y paño o superbag de filtrado.', 'Recipiente ancho para enfriar.'],
  'Beurre blanc': ['Cazo pequeño.', 'Varilla.', 'Colador fino y recipiente templado.', 'Termómetro opcional para mantener 55–60 °C.'],
  Reducir: ['Cazo o sauté ancho.', 'Espátula y cuchara de prueba.', 'Colador fino y recipiente para reservar.'],
  Brasear: ['Cazuela con tapa o cocotte.', 'Pinzas y cuchara.', 'Horno o fuego regulable.', 'Colador y cazo para reducir el jugo.'],
  'Ahumado frío': ['Cámara o recipiente de ahumado ventilado.', 'Generador de humo frío.', 'Termómetro ambiental y rejilla.', 'Guantes y recipiente de conservación.'],
  Asar: ['Horno precalentado.', 'Bandeja y rejilla.', 'Termómetro de sonda.', 'Pinzas y rejilla de reposo.'],
  Napar: ['Cazo para mantener la salsa.', 'Cuchara, biberón o jarra pequeña.', 'Plato o pieza caliente y superficie seca.'],
  Lacar: ['Brocha o pincel de cocina.', 'Sartén, parrilla u horno para fijar capas.', 'Rejilla de reposo y pinzas.']
};

export const techniqueMaster: Technique[] = raw.map(item => {
  const curated = curatedIds[item.nombre] ? curatedById.get(curatedIds[item.nombre]) : undefined;
  const editorial = buildTechniqueEditorial({
    title: item.nombre,
    family: item.familia,
    definition: item.definicion_corta,
    objective: item.objetivo_culinario,
    pointKey: item.punto_clave,
    equipment: item.utensilios || [],
    commonIngredients: item.ingredientes_habituales || [],
    requiresValidatedRecipe: Boolean(item.requiere_receta_validada)
  });
  const stepSource: Technique['steps'] = !editorialFirst.has(item.nombre) && curated?.steps?.length
    ? curated.steps
    : editorial.steps.map((instruction,index)=>({number:index+1,instruction}));
  return ({
  id: item.id,
  title: item.nombre,
  description: curated?.description || item.resumen_app || item.definicion_corta,
  category: item.familia,
  family: item.familia,
  subfamily: item.subfamilia,
  timeMinutes: 0,
  timeLabel: curated?.timeLabel || editorial.timeLabel || item.tiempo_orientativo || 'Según producto y método',
  difficulty: difficulty(item.nivel),
  equipment: editorialEquipment[item.nombre] || (curated?.equipment?.length ? curated.equipment : (item.utensilios || [])),
  miseEnPlace: curated?.miseEnPlace?.length ? curated.miseEnPlace : editorial.miseEnPlace,
  ingredients: curated?.ingredients?.length ? curated.ingredients : editorial.ingredients.map(name => ({ name })),
  steps: stepSource.map((step, index) => ({
    number: index + 1,
    instruction: step.instruction,
    minutes: step.minutes,
    temperatureC: step.temperatureC,
    cue: step.cue || (index === (curated?.steps?.length || editorial.steps.length) - 1 ? item.senales_de_exito?.[0] : index === 1 ? item.punto_clave : undefined)
  })),
  criticalPoints: [...(curated?.criticalPoints || []), item.punto_clave, ...(item.seguridad_e_higiene || [])].filter((value,index,array): value is string => Boolean(value) && array.indexOf(value)===index),
  storage: curated?.storage || ((item.seguridad_e_higiene || []).length ? (item.seguridad_e_higiene || []).join('. ') + '.' : ''),
  uses: [...(curated?.uses || []), ...(item.elaboraciones_frecuentes || [])].filter(Boolean),
  createdAt: '2026-09-23T00:00:00Z',
  builtin: true,
  aliases: item.alias || [],
  keywords: item.palabras_clave || [],
  shortDefinition: item.definicion_corta,
  fullDefinition: item.definicion_completa,
  objective: item.objetivo_culinario,
  whenToUse: editorial.whenToUse,
  whenNotToUse: editorial.whenNotToUse,
  successSignals: item.senales_de_exito || [],
  frequentErrors: item.errores_frecuentes || [],
  corrections: item.como_corregir || [],
  safety: item.seguridad_e_higiene || [],
  timerRecommended: Boolean(item.temporizador_recomendado),
  timerTitle: item.titulo_temporizador || item.nombre,
  requiresValidatedRecipe: Boolean(item.requiere_receta_validada),
  chefTip: editorial.chefTip,
  professionalTip: item.truco_profesional,
  relatedTechniqueIds: (item.tecnicas_relacionadas || []).map(name => relatedNameToId.get(normalize(name))).filter((value): value is string => Boolean(value)),
  legacyId: item.legacy_id || undefined,
  imagePrompt: item.image_prompt,
  sources: curated?.sources,
  temperatureGuide: curated?.temperatureGuide
  });
});

export const techniqueMasterById = new Map(techniqueMaster.map(item => [item.id, item]));

function normalize(value: string) {
  return value.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}
