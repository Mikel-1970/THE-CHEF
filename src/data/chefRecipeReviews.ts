import type { Recipe, RecipeStep } from '../domain/types';

const s = (number: number, instruction: string, minutes?: number, temperatureC?: number, cue?: string): RecipeStep => ({ number, instruction, minutes, temperatureC, cue });

/** Editorial corrections for the high-cuisine fiches that needed executable detail. */
export const chefRecipeReviews: Record<string, Partial<Recipe>> = {
  'lib-176': {
    miseEnPlace: ['Seca y sala la merluza 15 minutos antes; retira la humedad superficial.', 'Escalda el perejil 10 segundos y enfríalo en agua con hielo antes de triturarlo.', 'Lamina el hinojo con mandolina y prepara un molde o bandeja plana para cuajar el velo.', 'Hidrata la gelatina en agua fría y ten un colador fino, termómetro y pinzas de emplatado.'],
    steps: [
      s(1, 'Cubre los ajos con el aceite suave en un cazo pequeño. Mantén entre 85 y 95 °C, sin burbujeo, durante 20–25 minutos hasta que estén tiernos. Retira los ajos y reserva el aceite aromático.', 25, 90, 'Confitar es cocinar suavemente en grasa, no freír.'),
      s(2, 'Calienta el caldo de pescado y redúcelo a unos 175 ml. Tritura el perejil escaldado con parte del caldo, cuela y mezcla con la reducción. Emulsiona incorporando el aceite de ajo templado en hilo hasta obtener un pilpil verde brillante.', 20, 70, 'La salsa debe estar templada; si hierve, la emulsión se separa.'),
      s(3, 'Cocina la merluza al vapor suave o en horno a 110 °C hasta que el centro alcance 48–50 °C y las lascas comiencen a separarse. Reposa 2 minutos y recoge la gelatina que libere.', 12, 50, 'La merluza continúa cocinándose durante el reposo.'),
      s(4, 'Blanquea el hinojo laminado 30 segundos y enfría. Calienta 120 ml de caldo, disuelve la gelatina hidratada, vierte una capa fina de 2–3 mm sobre la bandeja y refrigera 60–90 minutos. Corta el velo en piezas del tamaño del plato.', 90, 4, 'El velo debe sostenerse al levantarlo, pero fundirse en boca.'),
      s(5, 'Saltea los espárragos con una gota de aceite 2–3 minutos, manteniendo el centro firme. Calienta el pilpil sin hervir y rectifica de sal.', 3, 70),
      s(6, 'Extiende una base de pilpil, coloca la merluza y los espárragos, apoya el velo de hinojo sin doblarlo y termina con gotas del aceite de ajo y hojas pequeñas de perejil.', 5, undefined, 'Sirve inmediatamente y con el pescado nacarado.'),
    ],
    criticalPoints: ['El ajo se confita a baja temperatura: no debe dorarse.', 'La gelatina necesita hidratación y una disolución completa para que el velo no se rompa.', 'La merluza no debe superar aproximadamente 52 °C en el centro.', 'El pilpil y el velo se sirven templados, nunca hirviendo.'],
  },
  'lib-haute-011': {
    miseEnPlace: ['Seca el bacalao desalado y comprueba que todas las piezas tengan grosor similar.', 'Corta el ajo en láminas y limpia la guindilla retirando semillas si quieres menos picante.', 'Limpia los puerros conservando la parte blanca y prepara una sartén pesada o parrilla.', 'Ten un colador fino, varillas y un termómetro para controlar el aceite.'],
    steps: [
      s(1, 'Calienta el aceite con el ajo y la guindilla a 85–90 °C. Mantén 20 minutos sin que llegue a freír, retira los aromáticos y reserva el aceite templado.', 20, 88, 'El confitado busca ablandar y perfumar, no dorar.'),
      s(2, 'Introduce el bacalao en el aceite a 60–62 °C y confítalo hasta que sus lascas se separen y libere gelatina, aproximadamente 10–14 minutos según grosor. Retira con cuidado y conserva los jugos.', 14, 62, 'Controla el centro: debe quedar nacarado y jugoso.'),
      s(3, 'Marca los puerros enteros sobre parrilla muy caliente hasta carbonizar la capa exterior. Déjalos reposar, retira solo las hojas negras y corta el corazón tierno en tramos.', 12, 230, 'La carbonización es exterior; el interior debe seguir dulce y jugoso.'),
      s(4, 'Decanta la gelatina del bacalao y emulsiona con el aceite templado, incorporándolo poco a poco. Añade el caldo caliente en pequeñas cucharadas hasta obtener un pilpil ligado y brillante.', 8, 65, 'Si se corta, añade una cucharada de agua templada y vuelve a batir.'),
      s(5, 'Calienta suavemente el bacalao dentro de su salsa, coloca el puerro y napa con el pilpil. Termina con perejil picado muy fino y sirve sin demora.', 4, 60),
    ],
    criticalPoints: ['No añadas sal hasta probar el bacalao desalado.', 'El aceite de confitado no debe humear.', 'El pilpil se emulsiona con temperatura templada y adición gradual de grasa.', 'El puerro debe mostrar contraste entre exterior tostado e interior tierno.'],
  },
  'lib-haute-013': {
    miseEnPlace: ['Escalda y pela los tomates; pésalos ya limpios para ajustar la sal y el azúcar.', 'Prepara una bandeja plana, una espátula y una báscula de precisión para el agar.', 'Lava y seca la albahaca y prepara un paño o filtro fino para el aceite verde.', 'Ten la burrata fría y una campana de ahumado o aceite ahumado alimentario.'],
    steps: [
      s(1, 'Coloca los tomates pelados en una bandeja con aceite, sal y azúcar. Confítalos a 105–110 °C durante 60–90 minutos, regándolos a mitad, hasta concentrar sabor sin deshacerlos.', 90, 110, 'El tomate debe quedar tierno, brillante y aún reconocible.'),
      s(2, 'Clarifica el agua de tomate con una gasa si buscas transparencia. Pesa 1 g de agar por cada 250 ml, hierve un minuto removiendo y extiende una capa de 2 mm. Enfría hasta gelificar y corta el velo.', 20, 100, 'El agar necesita hervir para activarse.'),
      s(3, 'Tritura la albahaca con el aceite sin calentar, deja infusionar 20 minutos y filtra. Reserva el aceite verde en biberón.', 20),
      s(4, 'Atempera la burrata. Ahúmala durante 45–60 segundos con humo frío o perfúmala con una cantidad mínima de aceite ahumado; debe seguir láctica, no amarga.', 2),
      s(5, 'Dispón el tomate confitado, apoya el velo de agua de tomate, añade la burrata en el centro y termina con aceite de albahaca, sal en escamas y hojas pequeñas.', 5, undefined, 'Monta justo antes del pase para que el velo no se deforme.'),
    ],
    criticalPoints: ['Confitar no es asar: la temperatura baja concentra sin quemar el azúcar.', 'El agar se pesa y se hierve; una dosificación excesiva produce un gel quebradizo.', 'El ahumado debe ser breve para no tapar la burrata.', 'El velo se manipula con espátula fría y se monta al final.'],
  },
  'lib-haute-018': {
    miseEnPlace: ['Limpia las alcachofas retirando hojas duras y heno; conserva algunos corazones enteros y hojas tiernas para freír.', 'Mantén las alcachofas en agua fría con limón para frenar la oxidación.', 'Tuesta las avellanas, prepara una mandolina, un cazo de confitado y una sartén para las hojas.', 'Cuela el caldo vegetal y ten una batidora potente y un colador fino.'],
    steps: [
      s(1, 'Sumerge los corazones limpios en aceite a 90–95 °C y confítalos hasta que un cuchillo entre sin resistencia, unos 20–30 minutos según tamaño. Escurre y reserva algunos enteros.', 30, 92, 'No debe haber fritura ni color oscuro.'),
      s(2, 'Corta hojas tiernas muy finas y fríelas a 160–170 °C hasta crujientes. Escurre sobre papel y sala mientras están calientes.', 8, 165, 'Fríe en tandas para no bajar la temperatura.'),
      s(3, 'Tritura el resto de corazones con avellana tostada, mantequilla y caldo caliente. Pasa por colador fino y ajusta de sal hasta obtener una crema sedosa.', 12, 70),
      s(4, 'Reduce el caldo vegetal oscuro a fuego medio hasta que cubra el dorso de una cuchara. Monta con una nuez de mantequilla fuera del fuego para darle brillo.', 20, 90, 'La reducción debe concentrar sabor, no solo evaporar agua.'),
      s(5, 'Calienta los corazones enteros en su propio aceite. Sirve una base de crema, coloca las alcachofas, añade las hojas crujientes y termina con el jugo vegetal, perejil y avellana picada.', 6, 65, 'Busca contraste entre crema, corazón tierno y crujiente.'),
    ],
    criticalPoints: ['La alcachofa se oxida en minutos: límpiala y acidúlala inmediatamente.', 'El aceite de confitado no debe superar aproximadamente 95 °C.', 'La crema se cuela para retirar fibras.', 'Las hojas crujientes se añaden al pase para conservar textura.'],
  },
};

export function applyChefReview(recipe: Recipe): Recipe {
  const review = chefRecipeReviews[recipe.id];
  return review ? { ...recipe, ...review } : recipe;
}
