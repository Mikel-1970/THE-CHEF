import { Mic, MicOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { AlmPageHeader } from '../components/AlmPageHeader';
import { useAiDictation } from '../hooks/useAiDictation';
import { submitBetaFeedback } from '../services/userStateSync';
import './BetaSurveyPage.css';

const ratingOptions = ['1', '2', '3', '4', '5'];
const featureOptions = ['Recetas de biblioteca', 'Abre la despensa', 'Foto/Video receta', 'Importar receta', 'Técnicas', 'Lista de la compra'];
const planOptions = ['Biblioteca gratis + pagar solo cuando use la IA', 'Cuota mensual con usos de IA incluidos', 'Cuota fija baja + pagar aparte cada uso de IA', 'Pagar solo por cada uso de IA, sin cuota', 'No lo sé todavía'];

export function BetaSurveyPage() {
  const navigate = useNavigate();
  const [rating, setRating] = useState('');
  const [favorite, setFavorite] = useState('');
  const [ease, setEase] = useState('');
  const [device, setDevice] = useState('');
  const [liked, setLiked] = useState('');
  const [issues, setIssues] = useState('');
  const [missing, setMissing] = useState('');
  const [wouldUse, setWouldUse] = useState('');
  const [wouldPay, setWouldPay] = useState('');
  const [monthlyPrice, setMonthlyPrice] = useState('');
  const [aiPrice, setAiPrice] = useState('');
  const [planModel, setPlanModel] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [voiceField, setVoiceField] = useState<'liked' | 'issues' | 'missing'>();
  const voice = useAiDictation(transcript => {
    if (voiceField === 'liked') setLiked(current => appendSurveyText(current, transcript));
    if (voiceField === 'issues') setIssues(current => appendSurveyText(current, transcript));
    if (voiceField === 'missing') setMissing(current => appendSurveyText(current, transcript));
    setVoiceField(undefined);
  });

  const toggleVoice = (field: 'liked' | 'issues' | 'missing') => {
    if (voice.isListening) {
      voice.stop();
      return;
    }
    setVoiceField(field);
    void voice.start(true);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const numericRating = Number(rating);
    if (!/^[1-5]$/.test(rating) || !Number.isInteger(numericRating) || !favorite || !ease || !device || !wouldUse || !wouldPay || !planModel) {
      setError('Completa las preguntas obligatorias para enviar la encuesta.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await submitBetaFeedback({ rating: numericRating, favorite, ease, device, liked, issues, missing, wouldUse, wouldPay, monthlyPrice, aiPrice, planModel });
      setDone(true);
    } catch (submissionError) {
      setError(getSurveySubmissionMessage(submissionError));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return <AppShell><div className="page-content nav-safe beta-survey-page"><section className="settings-guide-card beta-survey-success"><span className="eyebrow">BETA ¡A LA MESA!</span><h1>¡Gracias por ayudarnos a mejorar!</h1><p>Hemos recibido tus respuestas. Gracias por ayudarnos a mejorar. La encuesta no activa una suscripción ni concede consumo de IA.</p><button type="button" className="settings-primary-action" onClick={() => navigate('/')}>Volver a la app</button></section></div></AppShell>;
  }

  return <AppShell>
    <AlmPageHeader eyebrow="BETA ¡A LA MESA!" title="Cuéntanos cómo te ha ido" subtitle="Tus respuestas nos ayudarán a pulir la app antes del lanzamiento." accent="Tu opinión nos pone a punto" />
    <div className="page-content nav-safe beta-survey-page">
      <div className="beta-survey-intro">Puedes responder en menos de dos minutos. Las preguntas marcadas con * son obligatorias y los campos abiertos admiten escritura o dictado.</div>
      <p className="beta-survey-intro">Participar es voluntario. Tus respuestas se guardan asociadas a tu cuenta para evaluar y mejorar la beta. Evita incluir datos de salud o información personal de otras personas. Si usas el dictado, el audio se envía al servicio de IA para transcribirlo. <Link to="/privacidad">Consulta cómo se tratan tus datos.</Link></p>
      <form className="settings-guide-card beta-survey-form" onSubmit={submit}>
        <ChoiceQuestion question="¿Qué nota le das a la app?" required value={rating} onChange={setRating} options={ratingOptions.map(value => ({ value, label: `${value} / 5` }))} placeholder="Selecciona una nota" />
        <ChoiceQuestion question="¿Qué parte has disfrutado más?" required value={favorite} onChange={setFavorite} options={[...featureOptions, 'Otra']} placeholder="Selecciona una opción" />
        <ChoiceQuestion question="¿Te ha resultado fácil de usar?" required value={ease} onChange={setEase} options={['Muy fácil', 'Fácil', 'Normal', 'Difícil', 'Muy difícil']} placeholder="Selecciona una opción" />
        <ChoiceQuestion question="¿Desde dónde la has probado?" required value={device} onChange={setDevice} options={['Móvil', 'Ordenador', 'Ambos']} placeholder="Selecciona una opción" />
        <TextQuestion question="¿Qué te ha gustado?" value={liked} onChange={setLiked} placeholder="Cuéntanos lo mejor de tu experiencia…" field="liked" voice={voice} voiceField={voiceField} onVoice={toggleVoice} />
        <TextQuestion question="¿Qué no funciona bien o has echado en falta?" value={issues} onChange={setIssues} placeholder="Puedes describir un error o una mejora…" field="issues" voice={voice} voiceField={voiceField} onVoice={toggleVoice} />
        <TextQuestion question="¿Qué función te gustaría ver?" value={missing} onChange={setMissing} placeholder="Una idea, integración o receta que añadirías…" field="missing" voice={voice} voiceField={voiceField} onVoice={toggleVoice} />
        <ChoiceQuestion question="¿Seguirías usando ¡A la mesa!?" required value={wouldUse} onChange={setWouldUse} options={['Sí, varias veces por semana', 'Sí, de vez en cuando', 'No lo sé todavía', 'No']} placeholder="Selecciona una opción" />
        <div className="beta-survey-section-heading"><span className="eyebrow">MODELO DE ACCESO</span><strong>Ayúdanos a encontrar un precio justo</strong><p>Queremos saber qué fórmula te parecería clara y razonable, sin compromiso de compra.</p></div>
        <ChoiceQuestion question="¿Pagarías por utilizar la app?" required value={wouldPay} onChange={setWouldPay} options={['Sí', 'No', 'Depende del precio y de lo que incluya', 'No lo sé todavía']} placeholder="Selecciona una opción" />
        <ChoiceQuestion question="¿Qué modelo te encajaría mejor?" required value={planModel} onChange={setPlanModel} options={planOptions} placeholder="Selecciona una opción" />
        <ChoiceQuestion question="Si hubiera una cuota fija mensual, ¿qué precio te parecería razonable?" value={monthlyPrice} onChange={setMonthlyPrice} options={['Gratis / solo biblioteca', '1–3 € al mes', '4–6 € al mes', '7–10 € al mes', 'Más de 10 € al mes', 'Prefiero pagar solo por uso']} placeholder="Selecciona un rango" />
        <ChoiceQuestion question="Si la IA se pagara por uso, ¿qué pagarías por generar una receta?" value={aiPrice} onChange={setAiPrice} options={['No pagaría por uso', '0,10–0,30 €', '0,31–0,75 €', '0,76–1,50 €', 'Más de 1,50 €', 'No lo sé todavía']} placeholder="Selecciona un rango" />
        {error && <p role="alert" className="settings-error">{error}</p>}
        {voice.error && <p role="status" className="beta-survey-voice-status">{voice.error}</p>}
        <button type="submit" className="settings-primary-action footer" disabled={busy}>{busy ? 'Enviando…' : 'Enviar encuesta'}</button>
      </form>
    </div>
  </AppShell>;
}

function getSurveySubmissionMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? '');
  if (/not_authenticated|JWT|session/i.test(message)) return 'Tu sesión ha caducado. Vuelve a entrar en la app y podrás enviar la encuesta.';
  if (/schema cache|submit_beta_feedback/i.test(message)) return 'Estamos actualizando el servicio de encuestas. Recarga la página e inténtalo de nuevo.';
  if (/profile_not_found/i.test(message)) return 'No hemos podido preparar tu acceso beta. Recarga la página e inténtalo de nuevo.';
  return 'No se ha podido enviar la encuesta. Comprueba tu conexión e inténtalo de nuevo.';
}

function ChoiceQuestion({ question, required, value, onChange, options, placeholder }: { question: string; required?: boolean; value: string; onChange: (value: string) => void; options: Array<string | { value: string; label: string }>; placeholder: string }) {
  return <label className="beta-survey-question beta-survey-choice"><span className="beta-survey-question-copy"><strong>{question}{required ? ' *' : ''}</strong>{required && <small>Respuesta obligatoria</small>}</span><select className="beta-survey-select" required={required} value={value} onChange={event => onChange(event.target.value)}><option value="">{placeholder}</option>{options.map(option => { const choice = typeof option === 'string' ? { value: option, label: option } : option; return <option key={choice.value} value={choice.value}>{choice.label}</option>; })}</select></label>;
}

function TextQuestion({ question, value, onChange, placeholder, field, voice, voiceField, onVoice }: { question: string; value: string; onChange: (value: string) => void; placeholder: string; field: 'liked' | 'issues' | 'missing'; voice: ReturnType<typeof useAiDictation>; voiceField?: 'liked' | 'issues' | 'missing'; onVoice: (field: 'liked' | 'issues' | 'missing') => void }) {
  const listening = voiceField === field && voice.isListening;
  return <label className="beta-survey-question beta-survey-text"><span className="beta-survey-question-copy"><strong>{question}</strong><small>Escribe o dicta tu respuesta</small></span><div className="beta-survey-textbox"><textarea rows={4} value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} /><div className="beta-survey-text-actions"><span>{listening ? 'Escuchando… pulsa para parar' : voiceField === field && voice.isTranscribing ? 'Transcribiendo…' : 'Respuesta abierta'}</span><button type="button" className={`beta-survey-mic ${listening ? 'is-listening' : ''}`} aria-label={listening ? 'Parar dictado' : `Dictar respuesta: ${question}`} aria-pressed={listening} disabled={!voice.isSupported || voice.isTranscribing} onClick={() => onVoice(field)}>{listening ? <MicOff size={19} /> : <Mic size={19} />}</button></div></div></label>;
}

function appendSurveyText(current: string, transcript: string) {
  const next = transcript.trim();
  if (!next) return current;
  return current.trim() ? `${current.trim()} ${next}` : next;
}
