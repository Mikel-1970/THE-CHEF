import { ChefHat } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../entry-flow.css';

type Props = { onContinue: () => void };

const ENTRY_TUTORIAL_HIDDEN_KEY = 'chef:entry-tutorial:hidden:v1';
const ENTRY_TUTORIAL_SESSION_KEY = 'chef:entry-tutorial:seen-session:v1';
const INVITE_DISMISSED_SESSION_KEY = 'chef:tutorial:invite-dismissed-session:v2';

export function TutorialWelcomePage({ onContinue }: Props) {
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const navigate = useNavigate();

  const start = () => {
    try {
      sessionStorage.setItem(ENTRY_TUTORIAL_SESSION_KEY, '1');
      sessionStorage.setItem(INVITE_DISMISSED_SESSION_KEY, '1');
    } catch { /* sin persistencia */ }
    onContinue();
    navigate('/tutorial');
  };

  const skip = () => {
    try {
      sessionStorage.setItem(ENTRY_TUTORIAL_SESSION_KEY, '1');
      sessionStorage.setItem(INVITE_DISMISSED_SESSION_KEY, '1');
      if (dontShowAgain) localStorage.setItem(ENTRY_TUTORIAL_HIDDEN_KEY, '1');
    } catch { /* sin persistencia */ }
    onContinue();
    // «Ahora no» significa continuar directamente en la aplicación. Si la
    // autenticación dejó la URL en una ruta de entrada, no debemos mantener
    // al usuario en esa pantalla ni obligarle a iniciar sesión otra vez.
    navigate('/', { replace: true });
  };

  return (
    <div className="entry-page">
      <section className="entry-card tutorial-welcome-card">
        <div className="entry-brand-mark"><BrandMark/></div>
        <div className="entry-round-icon"><ChefHat size={36} /></div>
        <span className="entry-eyebrow">GUÍA / TUTORIAL</span>
        <h1>¿Quieres que ¡A la mesa! te enseñe la app?</h1>
        <p>La guía te irá explicando cada zona mientras navegas. Puedes iniciarla ahora, dejarla para otro momento o hacer que no vuelva a aparecer.</p>
        <label className="tutorial-welcome-check"><input type="checkbox" checked={dontShowAgain} onChange={event => setDontShowAgain(event.target.checked)} /><span>No volver a mostrar esta pantalla</span></label>
        <div className="entry-actions stacked">
          <button type="button" className="entry-primary" onClick={start}>Iniciar guía</button>
          <button type="button" className="entry-secondary" onClick={skip}>Ahora no</button>
        </div>
      </section>
    </div>
  );
}
