import { Mail, Share2, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DeviceDataRemoval } from './DeviceDataRemoval';
const ADMIN_EMAIL = 'admin@example.invalid';
export function SettingsAbout({url}:{url:string}){
 const [panel,setPanel]=useState(''),[comment,setComment]=useState(''),[status,setStatus]=useState('');
 const [rating,setRating]=useState(()=>{try{return Number(localStorage.getItem('chef:beta-rating'))||0}catch{return 0}});
 const share=async(text:string,link?:string)=>{try{if(navigator.share)await navigator.share({title:'¡A la mesa!',text,...(link?{url:link}:{})});else{await navigator.clipboard.writeText([text,link].filter(Boolean).join('\n'));setStatus('Copiado. Ya puedes compartirlo.')}}catch(e){if(!(e instanceof Error&&e.name==='AbortError'))setStatus('No se pudo compartir. Puedes copiar el texto manualmente.')}};
 const feedbackBody=`Comentarios sobre ¡A la mesa!\n\n${comment.trim()}\n\nEnviado desde: ${url}`;
 const feedbackUrl=`mailto:${ADMIN_EMAIL}?subject=${encodeURIComponent('Comentarios sobre ¡A la mesa!')}&body=${encodeURIComponent(feedbackBody)}`;
 const copyFeedback=async()=>{
  try{await navigator.clipboard.writeText(`Para: ${ADMIN_EMAIL}\nAsunto: Comentarios sobre ¡A la mesa!\n\n${feedbackBody}`);setStatus('Destinatario y comentario copiados. Pégalos en tu aplicación de correo. Todavía no se ha enviado.');}
  catch{setStatus('No se ha podido copiar. Selecciona el comentario y cópialo manualmente; el destinatario aparece arriba.');}
 };

 return <section className="settings-about" aria-label="Acerca de"><h2>Acerca de</h2>
 <button onClick={()=>{setPanel(panel==='feedback'?'':'feedback');setStatus('')}}><Mail/>Enviar comentarios</button>
 {panel==='feedback'&&<div className="settings-card settings-feedback"><p>Para el administrador: <strong className="feedback-recipient">{ADMIN_EMAIL}</strong></p><label htmlFor="beta-comment">¿Qué mejorarías?</label><textarea id="beta-comment" value={comment} onChange={e=>{setComment(e.target.value);setStatus('')}}/><a className="secondary-button feedback-mail-link" href={comment.trim()?feedbackUrl:undefined} aria-disabled={!comment.trim()} onClick={e=>{if(!comment.trim()){e.preventDefault();return;}setStatus('Si no se abre el correo, usa «Copiar comentario». El envío se completa en tu aplicación de correo.');}}>Abrir correo al administrador</a><button className="secondary-button" disabled={!comment.trim()} onClick={()=>void copyFeedback()}>Copiar comentario</button><small>Necesitas una aplicación de correo configurada. Revisa el borrador y pulsa Enviar allí. El comentario se conserva aquí.</small></div>}
 <button onClick={()=>{setPanel(panel==='rating'?'':'rating');setStatus('')}}><Star/>Calificar la app</button>
 {panel==='rating'&&<div className="settings-card"><strong>Tu valoración de esta beta</strong><div className="rating-stars">{[1,2,3,4,5].map(n=><button key={n} aria-label={`${n} estrellas`} aria-pressed={rating===n} onClick={()=>{setRating(n);localStorage.setItem('chef:beta-rating',String(n));setStatus('Valoración guardada en este dispositivo.')}}><Star fill={n<=rating?'currentColor':'none'}/></button>)}</div><small>La app todavía no está publicada en una tienda.</small></div>}
 <button onClick={()=>void share('Prueba ¡A la mesa! Tu asistente de cocina, siempre contigo.',url)}><Share2/>Compartir la app</button>
 <button className="settings-danger" onClick={()=>setPanel(panel==='delete'?'':'delete')}><Trash2/>Eliminar datos de este dispositivo</button>
 {panel==='delete'&&<DeviceDataRemoval onClose={()=>setPanel('')}/>}
 <Link className="secondary-button" to="/privacidad">Información de privacidad</Link>
 {status&&<p role="status">{status}</p>}
 </section>
}
