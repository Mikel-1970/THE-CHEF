import { BarChart3, LockKeyhole, MessageSquareText, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppShell } from '../components/AppShell';
import { AlmPageHeader } from '../components/AlmPageHeader';
import { loadBetaFeedbackDashboard, type BetaFeedbackRecord } from '../services/userStateSync';
import './BetaSurveyDashboardPage.css';

const ratingOrder = ['1', '2', '3', '4', '5'];
const experienceOrder = ['Muy fácil', 'Fácil', 'Normal', 'Difícil', 'Muy difícil'];
const deviceOrder = ['Móvil', 'Ordenador', 'Ambos'];
const payOrder = ['Sí', 'No', 'Depende del precio y de lo que incluya', 'No lo sé todavía'];

export function BetaSurveyDashboardPage() {
  const [records, setRecords] = useState<BetaFeedbackRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true); else setLoading(true);
    setError('');
    try {
      setRecords(await loadBetaFeedbackDashboard());
    } catch (caught) {
      setError(caught instanceof Error && /not_authorized/i.test(caught.message) ? 'Esta pantalla está reservada para el administrador de la beta.' : 'No se han podido cargar los resultados. Comprueba la conexión e inténtalo de nuevo.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const averageRating = useMemo(() => {
    const values = records.map(record => Number(answer(record, 'rating'))).filter(Number.isFinite);
    return values.length ? (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1) : '—';
  }, [records]);
  const payPositive = useMemo(() => percentage(records, 'wouldPay', ['Sí', 'Depende del precio y de lo que incluya']), [records]);
  const latest = records[0]?.submitted_at ? formatDate(records[0].submitted_at) : 'Sin respuestas';

  return <AppShell>
    <AlmPageHeader eyebrow="PANEL DE LA BETA" title="Resultados de la encuesta" subtitle="Una lectura rápida de la experiencia, el valor percibido y el modelo de pago." accent="Escuchar, mejorar, volver a probar" />
    <div className="page-content nav-safe beta-dashboard-page">
      <div className="beta-dashboard-toolbar"><div className="beta-dashboard-private"><LockKeyhole size={16} /> Solo administrador</div><button type="button" className="beta-dashboard-refresh" onClick={() => void load(true)} disabled={loading || refreshing}><RefreshCw size={16} className={refreshing ? 'is-spinning' : ''} /> {refreshing ? 'Actualizando…' : 'Actualizar resultados'}</button></div>
      {loading && <section className="beta-dashboard-state" role="status">Cargando respuestas…</section>}
      {error && <section className="beta-dashboard-state is-error" role="alert">{error}</section>}
      {!loading && !error && <>
        <section className="beta-dashboard-metrics" aria-label="Resumen de resultados">
          <Metric label="Respuestas" value={String(records.length)} detail="formularios recibidos" />
          <Metric label="Valoración media" value={averageRating} detail={records.length ? 'sobre 5' : 'aún sin datos'} />
          <Metric label="Pagarían o valorarían pagar" value={`${payPositive}%`} detail="respuesta sí o depende" />
          <Metric label="Última respuesta" value={latest} detail="fecha de envío" />
        </section>
        {records.length === 0 ? <section className="beta-dashboard-empty"><BarChart3 size={30} /><h2>Aún no hay respuestas guardadas</h2><p>Cuando alguien complete la encuesta, sus resultados aparecerán aquí automáticamente. La estructura de almacenamiento ya está preparada.</p></section> : <>
          <section className="beta-dashboard-grid">
            <DashboardCard title="Valoración de la experiencia" icon={<BarChart3 size={20} />}><Distribution title="Nota de la app" records={records} field="rating" order={ratingOrder.map(value => `${value} / 5`)} normalize={value => `${value} / 5`} /><Distribution title="Facilidad de uso" records={records} field="ease" order={experienceOrder} /></DashboardCard>
            <DashboardCard title="Quién y cómo la ha probado" icon={<BarChart3 size={20} />}><Distribution title="Dispositivo" records={records} field="device" order={deviceOrder} /></DashboardCard>
          </section>
          <section className="beta-dashboard-grid">
            <DashboardCard title="Valor percibido y monetización" icon={<BarChart3 size={20} />}><Distribution title="¿Pagaría por utilizarla?" records={records} field="wouldPay" order={payOrder} /><Distribution title="Modelo preferido" records={records} field="planModel" order={[]} /><Distribution title="Cuota mensual razonable" records={records} field="monthlyPrice" order={[]} /><Distribution title="Precio por generación IA" records={records} field="aiPrice" order={[]} /></DashboardCard>
            <DashboardCard title="Funciones más valoradas" icon={<BarChart3 size={20} />}><Distribution title="Parte favorita" records={records} field="favorite" order={[]} /></DashboardCard>
          </section>
          <section className="beta-dashboard-comments"><div className="beta-dashboard-section-heading"><MessageSquareText size={20} /><div><h2>Comentarios recibidos</h2><p>Texto libre enviado por los participantes.</p></div></div><div className="beta-comment-list">{records.map(record => <CommentCard key={record.id} record={record} />)}</div></section>
        </>}
      </>}
    </div>
  </AppShell>;
}

function Metric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <div className="beta-dashboard-metric"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>;
}

function DashboardCard({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return <section className="beta-dashboard-card"><div className="beta-dashboard-section-heading">{icon}<div><h2>{title}</h2><p>Distribución de las respuestas</p></div></div><div className="beta-dashboard-card-body">{children}</div></section>;
}

function Distribution({ title, records, field, order, normalize }: { title: string; records: BetaFeedbackRecord[]; field: string; order: string[]; normalize?: (value: string) => string }) {
  const counts = new Map<string, number>();
  records.forEach(record => { const value = answer(record, field); if (value && value !== '—') counts.set(value, (counts.get(value) || 0) + 1); });
  const values = [...new Set([...order, ...counts.keys()])].filter(Boolean);
  const total = [...counts.values()].reduce((sum, value) => sum + value, 0);
  return <div className="beta-distribution"><h3>{title}</h3>{values.length ? values.map(value => { const count = counts.get(value) || 0; const percent = total ? Math.round(count / total * 100) : 0; return <div className="beta-distribution-row" key={value}><div className="beta-distribution-label"><span>{normalize ? normalize(value) : value}</span><strong>{count} <small>({percent}%)</small></strong></div><div className="beta-distribution-track"><i style={{ width: `${percent}%` }} /></div></div> }) : <p className="beta-dashboard-no-data">Sin respuestas en esta pregunta.</p>}</div>;
}

function CommentCard({ record }: { record: BetaFeedbackRecord }) {
  const liked = answer(record, 'liked');
  const issues = answer(record, 'issues');
  const missing = answer(record, 'missing');
  if ([liked, issues, missing].every(value => value === '—')) return null;
  return <article className="beta-comment-card"><div className="beta-comment-meta"><strong>{record.display_name}</strong><small>{formatDate(record.submitted_at)}</small></div>{liked !== '—' && <p><b>Lo mejor:</b> {liked}</p>}{issues !== '—' && <p><b>Problemas o ausencias:</b> {issues}</p>}{missing !== '—' && <p><b>Ideas:</b> {missing}</p>}</article>;
}

function answer(record: BetaFeedbackRecord, field: string) {
  const value = record.answers?.[field];
  return typeof value === 'string' && value.trim() ? value.trim() : value === undefined || value === null ? '—' : String(value);
}

function percentage(records: BetaFeedbackRecord[], field: string, accepted: string[]) {
  if (!records.length) return 0;
  const count = records.filter(record => accepted.includes(answer(record, field))).length;
  return Math.round(count / records.length * 100);
}

function formatDate(value: string) {
  try { return new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(value)); } catch { return '—'; }
}
