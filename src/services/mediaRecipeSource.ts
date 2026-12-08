import {mediaOperation} from './mediaOperation';
import {analyseRecipeSource,prepareSourcePhoto,transcribeCookingAudio, type SourceEvidence} from './mediaGateway';
import {textFromRecipeHtml} from './importHtml';
import {normalizeImportUrl} from '../utils/importSourceUrl';
import {fetchImportSource} from './importSourceGateway';
import {assertMediaSize, VIDEO_MAX_BYTES, VIDEO_MAX_SECONDS} from './mediaLimits';
import {prepareVideoAudio} from './videoAudio';
export type MediaEvidence={summary:string;image?:string;note:string;sourceUrl?:string;kind?:'media'|'recipe-text';title?:string;author?:string;facts?:SourceEvidence};
function waitFor(video:HTMLVideoElement,event:string,signal?:AbortSignal){return new Promise<void>((resolve,reject)=>{const timer=setTimeout(()=>finish(new Error('El vídeo no se ha podido leer. Prueba MP4 o WebM.')),15000);const cancel=()=>finish(new Error('Análisis cancelado.'));signal?.addEventListener('abort',cancel,{once:true});const done=()=>finish();const fail=()=>finish(new Error('Formato de vídeo no compatible con este navegador.'));function finish(error?:Error){clearTimeout(timer);signal?.removeEventListener('abort',cancel);video.removeEventListener(event,done);video.removeEventListener('error',fail);error?reject(error):resolve();}video.addEventListener(event,done,{once:true});video.addEventListener('error',fail,{once:true});if(signal?.aborted)cancel();});}
async function sampleVideo(file:File,signal?:AbortSignal){
 const url=URL.createObjectURL(file),video=document.createElement('video');video.muted=true;video.preload='auto';video.playsInline=true;
 try{
 const loaded=waitFor(video,'loadeddata',signal);video.src=url;video.load();await loaded;
 if(!Number.isFinite(video.duration)||video.duration<=0||video.duration>VIDEO_MAX_SECONDS)throw Error('Selecciona un vídeo de hasta 5 minutos.');
 const count=Math.min(18,Math.max(12,Math.ceil(video.duration/2)));
 const frames:{time:number;image:string}[]=[];let image='';
 for(let i=0;i<count;i++){
 const time=Math.min(video.duration-.01,Math.max(.01,video.duration*(i+.5)/count));
 const sought=waitFor(video,'seeked',signal);video.currentTime=time;await sought;
 const frame=document.createElement('canvas'),ratio=Math.min(1,1280/Math.max(video.videoWidth,video.videoHeight));
 frame.width=Math.round(video.videoWidth*ratio);frame.height=Math.round(video.videoHeight*ratio);
 frame.getContext('2d')!.drawImage(video,0,0,frame.width,frame.height);
 image=frame.toDataURL('image/jpeg',.85);frames.push({time:Number(time.toFixed(2)),image});
 }
 return {frames,image};
 }finally{video.removeAttribute('src');video.load();URL.revokeObjectURL(url);}
}
export async function analyseMediaFile(file:File,progress:(text:string)=>void,signal?:AbortSignal):Promise<MediaEvidence>{
 return mediaOperation(async signal=>{
 assertMediaSize(file);
 if(file.type.startsWith('image/')){
 progress('Leyendo los ingredientes y el texto de la fotografía…');
 const image=await prepareSourcePhoto(file);
 const facts=await analyseRecipeSource([{time:0,image}],'',signal);
 return {summary:JSON.stringify(facts),facts,image,note:'Fuente: fotografía. Las cantidades no visibles son estimadas.',kind:'media'};
 }
 if(!file.type.startsWith('video/'))throw Error('Selecciona una fotografía o un vídeo MP4/WebM.');
 progress('Leyendo la secuencia del vídeo…');const frames=await sampleVideo(file,signal);
 progress('Transcribiendo el audio…');
 const audio=await mediaOperation(audioSignal=>prepareVideoAudio(file,audioSignal),30000,signal,'No se ha podido extraer el audio en 30 segundos.').then(audio=>transcribeCookingAudio(audio,signal)).catch(error=>{if(signal.aborted)throw error;return '';});
 progress('Extrayendo ingredientes, subtítulos y técnicas del vídeo…');
 const facts=await analyseRecipeSource(frames.frames,audio,signal);
 return {summary:JSON.stringify(facts),facts,image:frames.image,note:`Fuente: ${frames.frames.length} fotogramas con resolución conservada y orden temporal. ${audio?'Audio transcrito.':'Audio no disponible; se ha utilizado la secuencia visual.'} Los datos no indicados en la fuente son estimados.`,kind:'media'};

 },150000,signal);
}
export async function analyseMediaLink(value:string,progress:(text:string)=>void,signal?:AbortSignal):Promise<MediaEvidence>{
 return mediaOperation(async signal=>{
 let url:URL;try{url=new URL(normalizeImportUrl(value));}catch{throw Error('No reconozco ese enlace. Copia la URL completa de la receta, empezando por https://.');}
 if(url.protocol!=='https:'||url.username||url.password)throw Error('Usa un enlace HTTPS público.');
 if(/\.(mp4|webm|mov)$/i.test(url.pathname)){
 progress('Leyendo el vídeo del enlace…');
 const response=await fetch(url.href,{signal});
 if(!response.ok||Number(response.headers.get('content-length'))>VIDEO_MAX_BYTES)throw Error('No se puede leer ese vídeo. Sube el archivo (máximo 100 MB).');
 const reader=response.body?.getReader();if(!reader)throw Error('El vídeo está vacío.');const chunks:Uint8Array[]=[];let size=0;
 try{for(;;){const next=await reader.read();if(next.done)break;size+=next.value.byteLength;if(size>VIDEO_MAX_BYTES)throw Error('El vídeo supera 100 MB.');chunks.push(next.value);}}finally{await reader.cancel();}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
 const result=await analyseMediaFile(new File([bytes],url.pathname.split('/').pop()||'video.mp4',{type:response.headers.get('content-type')?.startsWith('video/')?response.headers.get('content-type')!:'video/mp4'}),progress,signal);
 return {...result,sourceUrl:url.href};
 }
 progress('Leyendo la receta o descripción del enlace…');
 const result=await fetchImportSource(url.href,true);
 const extracted=textFromRecipeHtml(result.html,result.url);
 if(extracted.text.length>20000)throw Error('Hay demasiado contenido. Importa solo el texto de la receta.');
 if(!/ingrediente|\b\d+\s*(g|ml|kg|min)|corta|mezcla|hornea|cocer|bate/i.test(extracted.text))throw Error('El enlace no expone una receta suficiente. Sube el vídeo o importa su transcripción.');
 return {summary:extracted.text,image:extracted.image,note:'Receta leída desde texto accesible de la página. Se adaptará el contenido al formato de ¡A la mesa!; no se han visto ni oído vídeos incrustados.',sourceUrl:result.url,kind:'recipe-text',title:firstMeaningfulLine(extracted.text),author:extracted.author};
 },150000,signal);
}
function firstMeaningfulLine(text:string){return text.split(/\r?\n/).map(line=>line.trim()).find(Boolean)}
