import {useEffect,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import './BetaQuotaPrompt.css';
export function BetaQuotaPrompt(){
 const [message,setMessage]=useState('');const navigate=useNavigate();
 useEffect(()=>{const listener=(e:Event)=>setMessage((e as CustomEvent<{message:string}>).detail.message);window.addEventListener('chef:payment-required',listener);return()=>window.removeEventListener('chef:payment-required',listener)},[]);
 if(!message)return null;
 return <div className="beta-quota-backdrop"><section className="beta-quota-dialog" role="dialog" aria-modal="true" aria-labelledby="paid-plan-title"><button className="beta-quota-close" aria-label="Cerrar aviso" onClick={()=>setMessage('')}>×</button><h2 id="paid-plan-title">IA con tu plan de pago</h2><p>{message}</p><div className="beta-quota-actions"><button className="beta-quota-primary" onClick={()=>{setMessage('');navigate('/mi-plan')}}>Consultar mi plan</button><button className="beta-quota-secondary" onClick={()=>setMessage('')}>Seguir con la biblioteca</button></div></section></div>;
}
