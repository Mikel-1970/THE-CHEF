import { changedStateFields, type StateConflict } from '../services/syncRecovery';

const labels: Record<string,string> = { favorites:'Favoritos',savedRecipes:'Recetas guardadas',history:'Historial',settings:'Preferencias y despensa',shoppingList:'Compra',activeSearch:'Búsqueda en curso',externalRecipes:'Recetas personales',librarySnapshots:'Fichas guardadas',removedLibraryRecipeIds:'Recetas retiradas',customDishTypes:'Categorías personales',recipeTypeOverrides:'Clasificación',tipReviews:'Consejos' };

export function SyncConflictPanel({ copies, busy, canResolve=true, onChoose, onExport }: { copies:StateConflict;busy:boolean;canResolve?:boolean;onChoose:(choice:'local'|'cloud')=>void;onExport:()=>void }) {
  const fields=changedStateFields(copies.local.state,copies.cloud.state);
  return <section aria-label="Comparar copias de la cuenta" className="settings-card">
    <h2>Revisa tus dos copias</h2>
    <p>Se conserva tu trabajo local. La sincronización está detenida hasta que elijas. Antes de sustituir una versión se guardan ambas en una copia de recuperación.</p>
    <p>Dispositivo: revisión {copies.local.revision}. Nube: revisión {copies.cloud.revision}.</p>
    {fields.length?fields.map(field=><details key={field}><summary>{labels[field]??field}</summary><h3>Este dispositivo</h3><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(copies.local.state[field as keyof typeof copies.local.state],null,2)??'Sin datos'}</pre><h3>Nube</h3><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(copies.cloud.state[field as keyof typeof copies.cloud.state],null,2)??'Sin datos'}</pre></details>):<p>Las dos copias contienen los mismos datos.</p>}
    <button type="button" className="secondary-button" onClick={onExport} disabled={busy}>Descargar ambas copias</button>
    <button type="button" className="secondary-button" onClick={()=>onChoose('local')} disabled={busy||!canResolve}>Conservar este dispositivo en la nube</button>
    <button type="button" className="secondary-button" onClick={()=>onChoose('cloud')} disabled={busy||!canResolve}>Usar la copia de nube</button>
    {!canResolve&&<p>Descarga ambas copias si lo necesitas y pulsa «Releer cuenta» para volver a preparar la recuperación antes de elegir.</p>}
    <small>La copia descargada contiene datos personales. Guárdala en un lugar privado. Las fotografías almacenadas aparte no están incluidas.</small>
  </section>;
}
