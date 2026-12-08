import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { RecipePanelDialog } from '../../src/components/RecipePanelDialog';
import '../../src/recipe-enhancements.css';

function Fixture() {
  const [ingredients, setIngredients] = useState(false);
  const [revision, setRevision] = useState(false);
  return <main style={{ padding: 24, fontFamily: 'sans-serif' }}>
    <h1>Prueba de paneles de receta</h1>
    <p>Componente real de la app; datos sintéticos, sin servicios externos.</p>
    <button id="open-ingredients" onClick={() => setIngredients(true)}>Abrir ingredientes</button>
    <button id="background-button">Botón de fondo</button>
    {ingredients && <RecipePanelDialog labelledBy="fixture-ingredients-title" onClose={() => setIngredients(false)}>
      <section className="recipe-panel-sheet"><header className="recipe-panel-header"><h2 id="fixture-ingredients-title">Ingredientes</h2><button aria-label="Cerrar Ingredientes" onClick={() => setIngredients(false)}>×</button></header>
        <div className="recipe-panel-body"><label>Comensales <select defaultValue="4"><option>2</option><option>4</option></select></label><p>Arroz · 300 g</p><button id="open-revision" onClick={() => setRevision(true)}>Usar sustituto</button><button onClick={() => setIngredients(false)}>Cerrar panel</button></div>
      </section>
    </RecipePanelDialog>}
    {revision && <RecipePanelDialog labelledBy="fixture-revision-title" onClose={() => setRevision(false)} revision>
      <section className="recipe-panel-sheet recipe-revision-sheet"><header className="recipe-panel-header"><h2 id="fixture-revision-title">Personalizar receta</h2><button aria-label="Cerrar personalización" onClick={() => setRevision(false)}>×</button></header><div className="recipe-panel-body"><label>Instrucciones <textarea defaultValue="Cambiar arroz por quinoa" /></label><button aria-label="Borrar instrucciones adicionales">×</button><button aria-label="Dictar instrucciones de personalización">Micrófono</button><button onClick={() => setRevision(false)}>Crear versión de prueba</button></div></section>
    </RecipePanelDialog>}
  </main>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><Fixture /></React.StrictMode>);
