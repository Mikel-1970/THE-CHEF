import { useEffect, useRef, useState } from 'react';
import { useApp } from '../AppContext';
import { useAuth } from '../services/AuthContext';
import { signOutExpectedAccount, supabase } from '../services/supabaseClient';
import { commitAccountCleanup, renewAccountCleanup, resumeAccountCleanup } from '../services/accountStorage';
import { clearAccountDeviceData, collectAccountDeviceBackup, serializeDeviceBackup } from '../services/deviceDataCleanup';
import { setDeviceCleanupProgress } from '../services/deviceCleanupProgress';
import { RecipePanelDialog } from './RecipePanelDialog';
import '../recipe-enhancements.css';

export function DeviceDataRemoval({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const { pauseDeviceSync, resumeDeviceSync } = useApp();
  const [backup, setBackup] = useState('');
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [downloadRequested, setDownloadRequested] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const deleting = useRef(false);
  const ownsPause = useRef(false);
  const mounted = useRef(false);
  const preparation = useRef<Promise<string>>();
  const initial = useRef({ pauseDeviceSync, resumeDeviceSync, userId: user?.id });
  const blocking = busy && Boolean(backup);
  useEffect(() => {
    let active = true;
    mounted.current = true;
    const { userId, pauseDeviceSync } = initial.current;
    if (!preparation.current) preparation.current = (async () => {
      if (!userId) throw Error('Inicia sesión antes de preparar la limpieza.');
      await pauseDeviceSync(); ownsPause.current = true;
      return serializeDeviceBackup(await collectAccountDeviceBackup(userId));
    })();
    void (async () => {
      try {
        const data = await preparation.current;
        if (active) setBackup(data!);
      } catch (caught) { if (active) setError(caught instanceof Error ? caught.message : 'No se ha podido preparar la copia.'); }
      finally { if (active) setBusy(false); else if (!mounted.current && ownsPause.current && !deleting.current) initial.current.resumeDeviceSync(); }
    })();
    const release = () => { if (ownsPause.current && !deleting.current) initial.current.resumeDeviceSync(); };
    const heartbeat = window.setInterval(() => { if (userId && ownsPause.current && !deleting.current) renewAccountCleanup(userId); }, 15000);
    window.addEventListener('pagehide', release);
    return () => { active = false; mounted.current = false; window.clearInterval(heartbeat); window.removeEventListener('pagehide', release); void Promise.resolve().then(() => { if (!mounted.current) release(); }); };
  }, []);
  const download = () => {
    const url = URL.createObjectURL(new Blob([backup], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = 'a-la-mesa-copia-dispositivo.json'; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000); setDownloadRequested(true);
  };
  const remove = async () => {
    const userId = initial.current.userId;
    if (!userId || !backup || !downloadRequested || !confirmed || busy) return;
    setBusy(true); setError('');
    try {
      // Recheck after the user's review; a stale export must never authorize loss.
      const current = serializeDeviceBackup(await collectAccountDeviceBackup(userId));
      if (current !== backup) { setBackup(current); setDownloadRequested(false); setConfirmed(false); throw Error('La copia local ha cambiado. Descarga y comprueba la copia actualizada antes de continuar.'); }
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || session?.user.id !== userId) throw Error('La cuenta activa ha cambiado. No se ha eliminado ningún dato.');
      renewAccountCleanup(userId);
      commitAccountCleanup(userId);
      deleting.current = true;
      setDeviceCleanupProgress({ phase: 'working', message: 'Cerrando esta sesión y eliminando las copias locales de tu cuenta…' });
      // Let AccountContent unmount the provider before auth events can rehydrate it.
      await new Promise(resolve => window.setTimeout(resolve, 0));
      await signOutExpectedAccount(userId,session.access_token,()=>clearAccountDeviceData(userId));
      sessionStorage.setItem('alm:device-cleanup-complete', '1');
      window.location.hash = '/';
      window.location.reload();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'No se ha podido completar la limpieza local. Conserva la copia descargada.';
      if (deleting.current) {
        resumeAccountCleanup(userId);
        setDeviceCleanupProgress({ phase: 'error', message });
      } else { setError(message); setBusy(false); }
    }
  };
  return <RecipePanelDialog labelledBy="device-cleanup-title" onClose={onClose} busy={blocking}>
    <section className="recipe-panel-sheet">
      <header className="recipe-panel-header"><h2 id="device-cleanup-title">Eliminar datos de esta cuenta en el dispositivo</h2><button type="button" aria-label="Cerrar limpieza local" disabled={blocking} onClick={onClose}>×</button></header>
      <div className="recipe-panel-body">
        <p>Se cerrará esta sesión y se borrarán las copias de esta cuenta en este navegador: recetas, preferencias, historial, fotos, cambios pendientes y copias de recuperación.</p>
        <p>Tu cuenta y lo que ya está guardado en la nube seguirán existiendo. Los datos de otras cuentas y la biblioteca común se conservarán. Si vuelves a iniciar sesión, la app descargará de nuevo tus datos de la nube.</p>
        <p>Antes de continuar, descarga la copia local. Incluye las fotos y los cambios que podrían no estar sincronizados; guárdala en un lugar privado. La copia permite conservar esos datos, pero esta pantalla no ofrece importación automática.</p>
        {busy && <p role="status">Preparando y comprobando la copia completa…</p>}
        {error && <p role="alert">{error}</p>}
        <button type="button" className="secondary-button" onClick={download} disabled={!backup || busy}>Descargar copia local completa</button>
        {downloadRequested && <label style={{ display: 'flex', gap: 12, margin: '18px 0' }}><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />He comprobado que la copia se ha descargado. Entiendo que también se eliminarán de este navegador los cambios que no estaban sincronizados.</label>}
        <div className="entry-actions stacked"><button type="button" className="secondary-button" onClick={onClose} disabled={blocking}>Cancelar y conservar los datos</button><button type="button" className="secondary-button settings-danger" disabled={busy || !confirmed || !downloadRequested} onClick={() => void remove()}>Cerrar sesión y eliminar copias locales</button></div>
      </div>
    </section>
  </RecipePanelDialog>;
}
