import {BrandMark} from './BrandMark';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { isRegistrationOpen } from '../config/privacy';
import { ChefAvatar } from './ChefAvatar';
import '../entry-flow.css';
import { FoodCollage } from './FoodCollage';
import './WelcomeSplash.css';

export function WelcomeSplash({ children, greeting, onComplete, onChoose, notice }: { children: ReactNode; avatar?: string; greeting?: string; onComplete?:(mode:'login'|'register')=>void; onChoose?:(mode:'login'|'register')=>void; notice?:string }) {
  const [ready, setReady] = useState(false);
  const registrationOpen = isRegistrationOpen();
  const choose = (mode: 'login' | 'register') => {
    const allowedMode = mode === 'register' && !isRegistrationOpen() ? 'login' : mode;
    if (onComplete) { onComplete(allowedMode); return; }
    onChoose?.(allowedMode);
    setReady(true);
  };
  return (
    <main className={`entry-page welcome-entry ${ready ? 'welcome-ready' : ''}`} aria-label="Acceso a ¡A la mesa!">
      <FoodCollage/><div className="welcome-content">
        <div className="welcome-brand"><BrandMark variant="light"/></div>
        <div className="welcome-character"><ChefAvatar avatar="chef-man" size={220} showHat={false} /></div>
        <h1 key={greeting}>{greeting || '¿Qué comemos hoy?'}</h1>
        <p className="welcome-tagline">Buenas recetas, mejores momentos</p>
        {!registrationOpen && <div className="entry-privacy-note" role="status"><strong>Nuevas altas pausadas</strong><p>Las nuevas cuentas están temporalmente pausadas. Si ya tienes cuenta, puedes entrar o recuperar el acceso.</p><Link to="/privacidad">Información de privacidad</Link></div>}
        {!ready && <div className={`welcome-entry-actions${registrationOpen ? '' : ' registration-paused'}`}>{registrationOpen && <button className="entry-secondary" type="button" onClick={()=>choose('register')}>Regístrate</button>}<button className="entry-primary" type="button" onClick={()=>choose('login')}>Entrar con mi cuenta</button></div>}
        {notice&&<p role="status" className="welcome-notice">{notice}</p>}
        <div className="welcome-fields" hidden={!ready}>{children}</div>
      </div>
    </main>
  );
}
