import {useEffect,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {AppShell} from '../components/AppShell';
import {AlmPageHeader} from '../components/AlmPageHeader';
import {getAccessStatus,type AccessStatus} from '../services/paidAccess';
import {MEMBERSHIP_PLANS,formatPrice} from '../services/membershipPlans';
import './MembershipPage.css';
export function MembershipPage(){
 const [annual,setAnnual]=useState(false),[access,setAccess]=useState<AccessStatus>(),[error,setError]=useState('');const navigate=useNavigate();
 useEffect(()=>{let active=true;void getAccessStatus().then(value=>{if(active)setAccess(value)}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[]);
 return <AppShell><AlmPageHeader eyebrow="TU COCINA" title="Tu plan" subtitle="Elige cómo quieres cocinar. Tus recetas guardadas siguen siendo tuyas."/><div className="page-content nav-safe">
 <section className="settings-guide-card"><h2>{access?.plan==='admin'?'Cuenta administradora':'Tu cuenta'}</h2>{error&&<p role="alert">{error}</p>}{!access&&!error&&<p role="status">Comprobando tu plan…</p>}<p>Planes en preparación. Todavía no se realizan cobros ni se aplican estos nuevos límites comerciales.</p>{access?.plan==='admin'&&<p>La cuenta administradora conserva su acceso de pruebas.</p>}</section>
 <div className="membership-period" role="group" aria-label="Periodo de pago"><button className={!annual?'primary-button':'secondary-button'} aria-pressed={!annual} onClick={()=>setAnnual(false)}>Mensual</button><button className={annual?'primary-button':'secondary-button'} aria-pressed={annual} onClick={()=>setAnnual(true)}>Anual</button></div>
 <div className="membership-grid">{MEMBERSHIP_PLANS.map(plan=><section className="settings-guide-card" key={plan.code}><h2>{plan.name}</h2><strong className="membership-price">{plan.monthlyCents===null?'En desarrollo':formatPrice((annual?plan.annualCents:plan.monthlyCents)!)}{plan.monthlyCents!==null&&plan.monthlyCents>0&&<small> / {annual?'año':'mes'}</small>}</strong><p>{plan.features}</p>{annual&&plan.monthlyCents!==null&&plan.monthlyCents>0&&<p>Ahorra {formatPrice(plan.monthlyCents*12-plan.annualCents!)} frente a doce mensualidades. El cupo de IA se renueva mensualmente.</p>}<button className="secondary-button" disabled>{plan.code==='plus'?'No disponible':plan.code==='free'?'Selección de recetas pendiente':'Contratación próximamente'}</button></section>)}</div><button className="settings-secondary-action" onClick={()=>navigate('/mis-recetas')}>Ir a mis recetas</button></div></AppShell>;
}
