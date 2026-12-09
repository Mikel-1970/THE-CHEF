import { AlertTriangle, Check, ChevronLeft, ChevronRight, Home, Leaf, Mic, MicOff, Play, Save, Sparkles, Trash2, Wrench, X } from 'lucide-react';
import { AlmIcon } from '../components/AlmIcon';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { StepTimer } from '../components/StepTimer';
import { ChefLoadingOverlay } from '../components/ChefLoadingOverlay';
import { TechniqueThumbnail } from '../components/TechniqueThumbnail';
import { PrimaryButton } from '../components/PrimaryButton';
import { AlmPageHeader } from '../components/AlmPageHeader';
import { useAiDictation } from '../hooks/useAiDictation';
import { getTechniqueLibrary, removeTechnique, saveTechnique } from '../services/techniqueCatalog';
import { generateTechnique, type Technique } from '../services/techniqueGateway';
import '../techniques.css';
import '../voice-input.css';
import { navigateBackOrHome } from '../utils/navigation';

const suggestions = ['Aceite de perejil', 'Caviar de tomate', 'Verduras marinadas', 'Cocción a baja temperatura', 'Esferificación básica', 'Fondo oscuro'];
type TechniquePanel = 'ingredients' | 'prep' | 'recommendations' | 'critical' | null;

export function TechniquesPage() {
  const [params,setParams] = useSearchParams();
  const location=useLocation(),navigate=useNavigate();
  const filter=params.get('q')||'',category=params.get('category')||'Todas',level=params.get('level')||'Todos';
  const updateFilter=(key:string,value:string)=>{const next=new URLSearchParams(params);next.set(key,value);setParams(next,{replace:true,state:location.state});};
  const setFilter=(value:string)=>updateFilter('q',value),setCategory=(value:string)=>updateFilter('category',value),setLevel=(value:string)=>updateFilter('level',value);
  const [draft, setDraft] = useState('');
  const [current, setCurrent] = useState<Technique>();
  const [saved, setSaved] = useState<Technique[]>(() => getTechniqueLibrary());
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string>();
  const [validated, setValidated] = useState(false);
  const [panel, setPanel] = useState<TechniquePanel>(null);
  const [guided, setGuided] = useState<Technique>();
  const [guidedStep, setGuidedStep] = useState(0);
  const [completedTechnique, setCompletedTechnique] = useState<string>();
  const voice = useAiDictation(transcript => { setDraft(existing => appendSentence(existing, transcript)); setValidated(false); });

  useEffect(() => {
    const openId = params.get('open');
    if (!openId) {setCurrent(undefined);return;}
    const technique = getTechniqueLibrary().find(item => item.id === openId);
    setCurrent(technique);
  }, [params]);

  const submit = async () => {
    const request = draft.trim();
    if (!request || isGenerating || voice.isListening || voice.isTranscribing) return;
    setIsGenerating(true); setError(undefined); setCompletedTechnique(undefined);
    try {
      const technique = await generateTechnique(request);
      saveTechnique(technique); setSaved(getTechniqueLibrary()); selectTechnique(technique); setDraft(''); setPanel(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se ha podido generar la técnica.');
    } finally { setIsGenerating(false); }
  };

  const selectTechnique = (technique: Technique) => { const next=new URLSearchParams(params);next.set('open',technique.id);setParams(next,{state:location.state});setCurrent(technique); setPanel(null); setCompletedTechnique(undefined); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const closeCard=()=>{const next=new URLSearchParams(params);next.delete('open');setParams(next,{replace:true});setCurrent(undefined);setPanel(null);};
  const returnTo=typeof location.state?.returnTo==='string'&&/^\/(receta|cocinar)\//.test(location.state.returnTo)?location.state.returnTo:undefined;
  const back=()=>{if(guided){setGuided(undefined);return;}if(panel){setPanel(null);return;}if(current){if(typeof window.history.state?.idx==='number'&&window.history.state.idx>0){navigateBackOrHome(navigate);return;}if(returnTo){navigate(returnTo,{replace:true});return;}closeCard();return;}navigateBackOrHome(navigate)};
  const startTechnique = (technique: Technique) => { setCompletedTechnique(undefined); setGuided(technique); setGuidedStep(0); };
  const finishTechnique = (technique: Technique) => { setGuided(undefined); setGuidedStep(0); setCurrent(technique); setCompletedTechnique(technique.id); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const visibleTechniques=saved.filter(t=>
    (category==='Todas'||t.category===category)&&
    (level==='Todos'||t.difficulty===level)&&
    [t.title,t.category,...t.uses,...(t.aliases||[]),...(t.keywords||[])].join(' ').toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(filter.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,''))
  );

  return (
    <AppShell onBack={back}>
      <ChefLoadingOverlay active={isGenerating} title="Preparando la técnica" messages={['Afinando la técnica…']} />
      <AlmPageHeader eyebrow="BASE CULINARIA" title="Técnicas" subtitle="Aprende, consulta y aplica técnicas de cocina dentro de tus recetas." accent="La técnica también se cocina"/>
      <div className="page-content nav-safe techniques-page">
        <nav className="culinary-tabs" aria-label="Técnicas y tips"><Link aria-current="page" className="active" replace to="/tecnicas">Técnicas</Link><Link replace to="/consejos">Tips</Link></nav>
        {!current&&<section className="editorial-card olive-intro"><span className="eyebrow">BIBLIOTECA DE TÉCNICAS</span><h2>{saved.length} técnicas para cocinar y aprender.</h2><p>Preparación, cortes, cocciones, salsas, panadería, pastelería y alta cocina. La misma ficha se reutiliza en recetas y en Elaboración.</p></section>}

        {current && completedTechnique === current.id && <section className="editorial-card technique-completed-card"><Check size={26} /><div><span className="eyebrow">TÉCNICA TERMINADA</span><h2>{current.title}</h2><p>Has completado todos los pasos. Puedes consultar de nuevo la ficha, repetir la técnica o seguir navegando desde el menú del avatar.</p></div></section>}

        {!current&&<details><summary>Consultar al Chef una técnica adicional</summary><section className="form-section">
          <div className="section-label"><span>¿Qué quieres aprender o preparar?</span></div>
          <div className="technique-input-box"><textarea rows={4} value={draft} onChange={event => { setDraft(event.target.value); setValidated(false); }} placeholder="Ej. ¿Cómo hago un aceite verde de perejil?" /><div className="voice-action-stack"><button type="button" className="clear-input-button" onClick={() => { voice.stop(); setDraft(''); setValidated(false); }} disabled={!draft.trim() && !voice.isListening} aria-label="Borrar"><X size={18} /></button><button type="button" className={`voice-button ${voice.isListening ? 'listening' : ''}`} onClick={voice.toggle} disabled={!voice.isSupported || voice.isTranscribing || isGenerating} aria-label={voice.isListening ? 'Detener dictado' : 'Dictar técnica'}>{voice.isListening ? <MicOff size={19} /> : <Mic size={19} />}</button><button type="button" className={`voice-confirm-button ${validated ? 'confirmed' : ''}`} onClick={() => setValidated(true)} disabled={!draft.trim() || voice.isListening || voice.isTranscribing || isGenerating} aria-label="Validar técnica"><Check size={19} /></button></div></div>
          {voice.isListening && <div className="voice-status listening"><Mic size={14} /> Escuchando…</div>}{voice.isTranscribing && <div className="voice-status listening"><Sparkles size={14} /> Interpretando el dictado…</div>}{voice.error && <div className="voice-status error">{voice.error}</div>}{validated && <div className="voice-status confirmed"><Check size={14} /> Texto validado.</div>}{error && <div className="voice-status error">{error}</div>}
          <div className="suggestion-row">{suggestions.map(item => <button type="button" key={item} onClick={() => { setDraft(item); setValidated(false); }}>{item}</button>)}</div>
          <div className="technique-generate-action"><PrimaryButton onClick={() => void submit()} disabled={!draft.trim() || voice.isListening || voice.isTranscribing || isGenerating}>{isGenerating ? 'Preparando técnica…' : 'Generar técnica'}</PrimaryButton></div>
        </section>

        </details>}{current && <div className="technique-return-actions"><button className="secondary-button" onClick={back}>{returnTo?.startsWith('/cocinar/')?'Volver a elaboración':returnTo?'Volver a la receta':'Volver a la biblioteca'}</button>{returnTo&&<button className="secondary-button" onClick={closeCard}>Ver biblioteca</button>}</div>}{current && <TechniqueCard technique={current} onPanel={setPanel} onStart={() => startTechnique(current)} />}

        {!current&&<section className="library-section techniques-library">
          <div className="section-heading-row"><div><span className="eyebrow">BIBLIOTECA MAESTRA</span><h2>{saved.length ? `${saved.length} técnicas disponibles` : 'Todavía vacío'}</h2></div></div>
          <input aria-label="Buscar técnica o uso" placeholder="Buscar técnica, alias o uso: saltear, wok, salsas…" value={filter} onChange={e=>setFilter(e.target.value)}/>
          <div className="technique-filter-row">
            <select aria-label="Categoría de técnica" value={category} onChange={e=>setCategory(e.target.value)}><option>Todas</option>{Array.from(new Set(saved.map(t=>t.category))).map(name=><option key={name}>{name}</option>)}</select>
            <select aria-label="Nivel de técnica" value={level} onChange={e=>setLevel(e.target.value)}><option>Todos</option><option>Fácil</option><option>Media</option><option>Avanzada</option></select>
          </div>
          <div className="technique-photo-grid">
            {visibleTechniques.map(technique=><article className="technique-photo-card" key={technique.id}>
              <button type="button" className="technique-photo-open" onClick={()=>selectTechnique(technique)} aria-label={`Abrir técnica ${technique.title}`}>
                <TechniqueThumbnail technique={technique}/>
                <div className="technique-photo-caption">
                  <span>{technique.category}</span>
                  <strong>{technique.title}</strong>
                  <small>{technique.difficulty} · {technique.timeLabel??`${technique.timeMinutes} min`}</small>
                </div>
              </button>
              {!technique.builtin&&<button type="button" className="technique-photo-delete" onClick={()=>{removeTechnique(technique.id);setSaved(getTechniqueLibrary())}} aria-label={`Eliminar ${technique.title}`}><Trash2 size={17}/></button>}
            </article>)}
            {!visibleTechniques.length&&<div className="empty-card technique-empty">No hay técnicas que coincidan con estos filtros.</div>}
          </div>
        </section>}
      </div>

      {current && panel && <TechniqueSheet technique={current} panel={panel} onClose={() => setPanel(null)} />}
      {guided && <TechniqueGuide technique={guided} step={guidedStep} onStep={setGuidedStep} onClose={() => setGuided(undefined)} onFinish={() => finishTechnique(guided)} />}
    </AppShell>
  );
}

function TechniqueCard({ technique, onPanel, onStart }: { technique: Technique; onPanel: (panel: TechniquePanel) => void; onStart: () => void }) {
  return <section className="technique-card"><div className="technique-detail-photo"><TechniqueThumbnail technique={technique} eager/></div><div className="technique-title-row"><div><span className="eyebrow">{technique.category.toUpperCase()}</span><h2>{technique.title}</h2><p>{technique.description}</p></div><Save size={20} /></div><div className="technique-meta"><span><AlmIcon name="clock" size={16}/> {technique.timeLabel??`${technique.timeMinutes} min`}</span><span>{technique.difficulty}</span>{technique.timerRecommended&&<span>Temporizador opcional</span>}{technique.requiresValidatedRecipe&&<span>Parámetros de receta</span>}</div>{technique.chefTip&&<aside className="technique-chef-tip"><strong>Tip Chef</strong><span>{technique.chefTip}</span></aside>}<section className="recipe-action-grid" aria-label="Información de la técnica"><button type="button" onClick={() => onPanel('ingredients')}><AlmIcon name="sparkles" size={27}/><strong>Qué necesitas</strong><span>Producto y material</span></button><button type="button" onClick={() => onPanel('prep')}><AlmIcon name="prep" size={27}/><strong>Mise en place</strong><span>Utensilios y preparación</span></button><button type="button" onClick={() => onPanel('recommendations')}><AlmIcon name="bulb" size={27}/><strong>Recomendaciones</strong><span>Uso y conservación</span></button><button type="button" onClick={() => onPanel('critical')}><AlmIcon name="warning" size={27}/><strong>Puntos críticos</strong><span>Claves para acertar</span></button></section>{technique.temperatureGuide&&<section className="temperature-guide"><h3>Tiempo y temperatura</h3><p>{technique.temperatureGuide.conditions}</p><table><thead><tr><th>Producto</th><th>Baño</th><th>Tiempo</th></tr></thead><tbody>{technique.temperatureGuide.rows.map(row=><tr key={row.product}><td>{row.product}</td><td>{row.temperatureC} °C</td><td>{row.minutes} min</td></tr>)}</tbody></table></section>}{technique.sources&&<div className="technique-sources">{technique.sources.map(s=><p key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.label}</a></p>)}</div>}<PrimaryButton onClick={onStart}><Play size={18} /> Empezar técnica</PrimaryButton></section>;
}

function TechniqueSheet({ technique, panel, onClose }: { technique: Technique; panel: Exclude<TechniquePanel, null>; onClose: () => void }) {
  const prepItems = technique.miseEnPlace?.length ? technique.miseEnPlace : (technique.equipment.length ? ['Prepara: ' + technique.equipment.join(' · ') + '.'] : ['Organiza el puesto de trabajo antes de empezar.']);
  const needs = techniqueNeeds(technique);
  const ingredientContent = <div className="technique-needs-layout">
    <div className="panel-intro"><p>En una técnica las cantidades finales dependen de la receta, pero la ficha debe servir para ponerse a trabajar. Usa esta base como punto de partida y ajusta al producto real.</p></div>
    {!!needs.equipment.length&&<section><h3>Utensilios</h3><div className="technique-need-grid">{needs.equipment.map((item,index)=><p key={'equipment-'+index}><Wrench size={17}/><span>{item}</span></p>)}</div></section>}
    <section><h3>Base de trabajo</h3><div className="technique-need-grid">{needs.ingredients.map((item,index)=><p key={'ingredient-'+index}><Sparkles size={17}/><span>{item}</span></p>)}</div></section>
  </div>;
  const prepContent = <ol className="expanded-list">{prepItems.map((item,index)=><li key={item+'-'+index}><strong>{index+1}.</strong> {item}</li>)}</ol>;
  const recommendations = [
    ...techniqueRecommendations(technique),
    technique.whenToUse ? 'Cuándo usarla: ' + technique.whenToUse : '',
    technique.whenNotToUse ? 'Cuándo no usarla: ' + technique.whenNotToUse : '',
    technique.storage ? 'Seguridad / conservación: ' + technique.storage : '',
    ...(technique.uses || [])
  ].filter((item,index,array): item is string => Boolean(item) && array.indexOf(item)===index);
  const recommendationContent = <div className="panel-advice">{recommendations.map((item,index)=><p key={item+'-'+index}><Leaf size={17}/><span>{item}</span></p>)}</div>;
  const criticalContent = <div className="technique-critical-groups">
    <div className="panel-advice warning">{technique.criticalPoints.map((item,index)=><p key={'critical-'+index}><AlertTriangle size={17}/><span>{item}</span></p>)}</div>
    {!!technique.successSignals?.length&&<section><h3>Señales de éxito</h3><ol className="expanded-list">{technique.successSignals.map((item,index)=><li key={'success-'+index}><strong>✓</strong> {item}</li>)}</ol></section>}
    {!!technique.frequentErrors?.length&&<section><h3>Errores frecuentes</h3><ol className="expanded-list">{technique.frequentErrors.map((item,index)=><li key={'error-'+index}><strong>•</strong> {item}</li>)}</ol></section>}
    {!!technique.corrections?.length&&<section><h3>Cómo corregir</h3><ol className="expanded-list">{technique.corrections.map((item,index)=><li key={'fix-'+index}><strong>{index+1}.</strong> {item}</li>)}</ol></section>}
    {technique.requiresValidatedRecipe&&<div className="panel-intro"><p><strong>Control obligatorio:</strong> tiempo, temperatura, concentración o conservación deben venir de la receta o procedimiento concreto.</p></div>}
  </div>;
  const config: Record<Exclude<TechniquePanel, null>, { title: string; eyebrow: string; content: ReactNode }> = {
    ingredients: { title: 'Qué necesitas', eyebrow: 'BASE DE TRABAJO', content: ingredientContent },
    prep: { title: 'Mise en place', eyebrow: 'PREPARACIÓN PREVIA', content: prepContent },
    recommendations: { title: 'Recomendaciones', eyebrow: 'USO Y CONSERVACIÓN', content: recommendationContent },
    critical: { title: 'Puntos críticos', eyebrow: 'PARA QUE SALGA BIEN', content: criticalContent }
  };
  const current = config[panel];
  return <div className="recipe-panel-backdrop" role="presentation" onClick={onClose}><section className="recipe-panel-sheet" role="dialog" aria-modal="true" aria-label={current.title} onClick={event => event.stopPropagation()}><header className="recipe-panel-header"><div><span className="eyebrow">{current.eyebrow}</span><h2>{current.title}</h2></div><button type="button" onClick={onClose} aria-label="Cerrar"><X size={22} /></button></header><div className="recipe-panel-body">{current.content}<div className="recipe-panel-end-spacer" /></div></section></div>;
}

function TechniqueGuide({ technique, step, onStep, onClose, onFinish }: { technique: Technique; step: number; onStep: (value: number) => void; onClose: () => void; onFinish: () => void }) {
  const current = technique.steps[step];
  return <div className="technique-guide" role="dialog" aria-modal="true" aria-label={`Elaboración de ${technique.title}`}><header><button type="button" onClick={onClose} aria-label="Cerrar técnica"><X size={21} /></button><div><span>PASO A PASO</span><strong>{technique.title}</strong></div><span /></header><main><div className="technique-guide-progress"><span style={{ width: `${((step + 1) / technique.steps.length) * 100}%` }} /></div><small>PASO {step + 1} DE {technique.steps.length}</small><div className="technique-guide-number">{String(step + 1).padStart(2, '0')}</div><p>{current.instruction}</p>{(current.minutes || current.temperatureC) && <div className="technique-guide-facts">{current.minutes && <span><AlmIcon name="clock" size={18}/> {current.minutes} min</span>}{current.temperatureC && <span>{current.temperatureC} °C</span>}</div>}{current.cue && <aside><strong>Fíjate en esto</strong>{current.cue}</aside>}<StepTimer timerId={'technique:'+technique.id+':step:'+step} suggestedSeconds={(current.minutes??0)*60} label={technique.title+' · paso '+(step+1)}/></main><footer className="technique-guide-footer-safe"><button type="button" disabled={step === 0} onClick={() => onStep(Math.max(0, step - 1))}><ChevronLeft size={20} /> Anterior</button>{step < technique.steps.length - 1 ? <button type="button" className="primary" onClick={() => onStep(step + 1)}>Siguiente <ChevronRight size={20} /></button> : <button type="button" className="primary" onClick={onFinish}><Check size={20} /> Terminar</button>}</footer></div>;
}

function appendSentence(current: string, transcript: string) { const base = current.trimEnd(); const clean = transcript.trim(); return base ? `${base}${/[.!?…]$/.test(base) ? ' ' : '. '}${clean}` : clean; }
function formatNumber(value: number) { return Number.isInteger(value) ? String(value) : value.toLocaleString('es-ES', { maximumFractionDigits: 1 }); }

function norm(value:string){return value.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'');}

function techniqueNeeds(technique:Technique){
  const title=norm(technique.title);
  const family=technique.family||technique.category;
  const equipment=technique.equipment.length?technique.equipment:[];
  const equipmentDetails=equipment.map(item=>equipmentDetail(item,technique));
  const base=technique.ingredients.length?technique.ingredients.map(item=>{
    const amount=item.quantity!==undefined?` · ${formatNumber(item.quantity)} ${item.unit??''}`:'';
    const optional=item.optional?' · opcional':'';
    return `${item.name}${amount}${optional}`;
  }):[];
  const additions:string[]=[];
  if(title.includes('hervir')||title.includes('coccion inglesa')||title.includes('escaldar')||title.includes('blanquear')) additions.push('Agua abundante: 2-3 l por cada 500 g de producto para que recupere rápido el hervor.','Sal: 8-10 g por litro si la receta permite sazonar el agua.','Bol con agua y hielo si necesitas cortar la cocción o fijar color.');
  else if(title.includes('vapor')) additions.push('Agua para generar vapor: 2-3 cm en el fondo, sin tocar el alimento.','Alimento en una sola capa, con espacio para que circule el vapor.');
  else if(title.includes('presion')) additions.push('Líquido mínimo indicado por el fabricante de la olla.','Producto cortado regular, sin superar la marca máxima de llenado.');
  else if(title.includes('sous')||title.includes('baja temperatura')) additions.push('Bolsa apta para cocción y alimento medido por grosor.','Baño de agua suficiente para cubrir totalmente las bolsas y permitir circulación.','Tabla validada de tiempo y temperatura para el producto concreto.');
  else if(title.includes('freir')||title.includes('fritura')) additions.push('Aceite limpio suficiente para cubrir o bañar el producto según la fritura.','Producto bien seco y porciones pequeñas para no bajar la temperatura.');
  else if(title.includes('saltear')) additions.push('Producto cortado en piezas pequeñas y regulares.','Grasa mínima: solo la necesaria para lubricar la sartén.','Sartén amplia para que el alimento dore y no se cueza.');
  else if(title.includes('emulsion')) additions.push('Fase acuosa y fase grasa medidas.','Varilla, batidora o mortero según la emulsión.','Todos los ingredientes a temperatura compatible para que liguen.');
  else if(title.includes('fondo')||title.includes('caldo')||title.includes('fumet')||title.includes('consome')) additions.push('Huesos, espinas, verduras o base aromática limpia.','Agua fría para cubrir, normalmente sin sal fuerte al inicio.','Colador fino y recipiente ancho para enfriar rápido si no se usa al momento.');
  else if(title.includes('esferificacion')||title.includes('gelificacion')||title.includes('agar')||title.includes('gel')) additions.push('Balanza de precisión de 0,1 g o mejor.','Fórmula validada con gelificante, calcio, alginato u otro texturizante compatible.','Agua de aclarado o recipiente de cuajado preparado antes de empezar.');
  else if(title.includes('sifon')||title.includes('espuma')) additions.push('Sifón alimentario compatible con frío o caliente según la receta.','Base muy fina y colada, sin partículas que obstruyan la válvula.','Cargas y llenado exactos según el manual del equipo.');
  else if(family==='Preparación y corte') additions.push('Ingrediente limpio, seco y estable sobre la tabla.','Cuchillo afilado o herramienta específica adecuada al corte.','Recipiente para separar merma, producto útil y piezas ya cortadas.');
  else if(family==='Panadería, pastelería y heladería') additions.push('Balanza, rasqueta o espátula y recipientes limpios.','Ingredientes pesados antes de empezar, con temperatura indicada por la fórmula.');
  else if(family==='Carnes, pescados y mariscos') additions.push('Producto frío, tabla estable y cuchillo específico bien afilado.','Papel para secar y recipiente limpio para las piezas terminadas.');
  else additions.push('Producto principal preparado como indique la receta.','Condimentos, líquido, grasa o aromáticos ya medidos antes de aplicar la técnica.');
  return {
    equipment: equipmentDetails.length?equipmentDetails:defaultEquipment(technique),
    ingredients:[...base,...additions].filter((item,index,array)=>array.indexOf(item)===index)
  };
}

function equipmentDetail(item:string,technique:Technique){
  const value=norm(item);
  if(value.includes('olla'))return `${item}: tamaño suficiente para que el producto quede cubierto y el hervor no desborde.`;
  if(value.includes('cazo'))return `${item}: estable y con margen para remover o controlar el líquido.`;
  if(value.includes('sarten'))return `${item}: amplia y de fondo grueso para repartir el calor.`;
  if(value.includes('termometro'))return `${item}: comprueba baño, aceite, horno o centro del alimento según la técnica.`;
  if(value.includes('colador'))return `${item}: fino si buscas textura limpia; grande si vas a escurrir producto.`;
  if(value.includes('balanza'))return `${item}: imprescindible para fórmulas, geles, masas y técnicas de precisión.`;
  if(value.includes('sifon'))return `${item}: revisa junta, carga, capacidad máxima y temperatura admitida por el fabricante.`;
  if(value.includes('circulador'))return `${item}: controla que el agua circule y mantenga temperatura estable.`;
  if(value.includes('bol'))return `${item}: suficientemente amplio para mezclar, enfriar o montar sin salpicar.`;
  if(value.includes('cuchillo'))return `${item}: afilado y adecuado al tamaño del producto.`;
  return item;
}

function defaultEquipment(technique:Technique){
  const family=technique.family||technique.category;
  if(family==='Agua, vapor y presión')return ['Olla o cazo con tapa según volumen.','Espumadera, pinzas o colador para retirar el alimento.','Temporizador y, si procede, bol con agua y hielo.'];
  if(family==='Sartén y fritura')return ['Sartén amplia, plancha o cazo de fritura según técnica.','Pinzas o espumadera.','Papel absorbente o rejilla para reposo.'];
  if(family==='Preparación y corte')return ['Tabla estable.','Cuchillo afilado o herramienta específica.','Recipiente para producto preparado.'];
  if(family==='Alta cocina y emplatado')return ['Balanza de precisión.','Recipientes limpios.','Equipo específico de la técnica.'];
  return ['Recipiente de trabajo adecuado.','Utensilio principal de la técnica.','Temporizador o control visual del punto.'];
}

function techniqueRecommendations(technique:Technique){
  const title=norm(technique.title);
  const family=technique.family||technique.category;
  const rec:string[]=[];
  if(title.includes('hervir')) rec.push('Empieza con fuego fuerte hasta ebullición franca; después ajusta para mantener burbuja estable sin que el agua se salga.','No llenes la olla hasta arriba: deja margen para el alimento y la espuma.');
  else if(title.includes('cocer a fuego lento')) rec.push('Busca burbuja pequeña y regular, no hervor violento; así el producto se cocina sin romperse ni enturbiar el líquido.');
  else if(title.includes('vapor')) rec.push('No abras la tapa continuamente: cada apertura baja la temperatura y alarga la cocción.','Comprueba que el agua no toque el alimento; debe cocinarlo el vapor, no hervirse.');
  else if(title.includes('saltear')) rec.push('Trabaja por tandas si la sartén se llena: demasiada cantidad baja la temperatura y el alimento suelta agua.','Seca muy bien el producto antes de entrar en la sartén para favorecer dorado.');
  else if(title.includes('freir')||title.includes('fritura')) rec.push('Controla temperatura del aceite y cantidad por tanda; una fritura fría engrasa y una excesiva quema por fuera.','Escurre sobre rejilla o papel, sala al final si quieres conservar crujiente.');
  else if(title.includes('sous')||title.includes('baja temperatura')) rec.push('Mide grosor, no solo peso: el tiempo de baja temperatura depende mucho del espesor.','Si no se sirve al momento, enfría rápido antes de refrigerar; no dejes bolsas templadas.');
  else if(title.includes('esferificacion')) rec.push('Haz una prueba con una esfera antes de producir toda la tanda: pH, calcio y viscosidad cambian el resultado.','Sirve pronto si buscas interior líquido; algunas esferificaciones siguen gelificando con el tiempo.');
  else if(title.includes('sifon')||title.includes('espuma')) rec.push('Cuela siempre la base antes de llenar el sifón. Una partícula pequeña puede bloquear la válvula.','No fuerces ni abras un sifón presurizado; libera presión siguiendo el manual.');
  else if(family==='Preparación y corte') rec.push('Prioriza estabilidad y regularidad antes que velocidad; piezas iguales cocinan mejor y se presentan mejor.','Detente y reajusta agarre o herramienta si el producto resbala.');
  else if(family==='Panadería, pastelería y heladería') rec.push('Pesa, no midas a ojo: pequeñas variaciones cambian textura, fermentación o cristalización.','Controla temperatura de masa, crema o chocolate antes de corregir la fórmula.');
  else if(family==='Salsas y fondos') rec.push('Prueba y ajusta al final: fondos y reducciones concentran sal y aromas.','Cuela o espuma cuando busques una textura limpia.');
  else rec.push('Trabaja con una señal de punto concreta: textura, color, temperatura, aroma o densidad; el tiempo solo orienta.');
  return rec;
}
