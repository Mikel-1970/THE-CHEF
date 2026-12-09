export function isYouTubeUrl(value: string): boolean {
  try {
    const host = new URL(normalizeImportUrl(value)).hostname.toLowerCase().replace(/\.$/, '');
    return ['youtube.com', 'youtu.be', 'youtube-nocookie.com'].some(domain => host === domain || host.endsWith('.' + domain));
  } catch { return false; }
}

export function normalizeImportUrl(value: string): string {
  const compact = value
    .trim()
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\s+/g, '');
  if (!compact) throw Error('Introduce un enlace.');
  const withProtocol = /^[a-z][a-z0-9+.-]*:\/\//i.test(compact) ? compact : `https://${compact}`;
  const url = new URL(withProtocol);
  url.hash = '';
  return url.href;
}

export const VIDEO_IMPORT_UNAVAILABLE = 'La importación de YouTube no está disponible. Usa una página con la receta escrita, pega el texto o importa un archivo.';

export function publicImportUrl(value:string,allowVideoPage=false){const normalized=normalizeImportUrl(value);if(!allowVideoPage&&isYouTubeUrl(normalized))throw Error(VIDEO_IMPORT_UNAVAILABLE);const u=new URL(normalized);const h=u.hostname.toLowerCase();if(u.protocol!=='https:'||u.username||u.password||(u.port&&u.port!=='443')||h.length>253||!h.includes('.')||!/[a-z]/.test(h)||!/^[a-z0-9.-]+$/.test(h)||/\.(localhost|local|internal|test|invalid|onion)$/.test(h)||h==='localhost'||h==='metadata.google.internal')throw Error('Usa un enlace HTTPS público, sin usuario ni contraseña.');return u;}
const privateIp=(ip:string)=>{if(ip.includes(':'))return !/^[23][0-9a-f]{3}:/i.test(ip)||/^2001:(db8|0*0):/i.test(ip)||ip.includes('.');const a=ip.split('.').map(Number);return a.length!==4||a.some(x=>!Number.isInteger(x)||x<0||x>255)||[0,10,127].includes(a[0])||a[0]>=224||(a[0]===169&&a[1]===254)||(a[0]===172&&a[1]>=16&&a[1]<=31)||(a[0]===192&&a[1]===168)||(a[0]===100&&a[1]>=64&&a[1]<=127)||a[0]===198;};
async function assertPublicDns(hostname:string,signal:AbortSignal){try{const answers=await Promise.all(['A','AAAA'].map(async type=>{const dns=await fetch('https://cloudflare-dns.com/dns-query?name='+encodeURIComponent(hostname)+'&type='+type,{headers:{Accept:'application/dns-json'},signal});if(!dns.ok)throw Error('dns_unavailable');const data=await dns.json() as {Answer?:{type:number;data:string}[]};return data.Answer?.filter(a=>a.type===1||a.type===28).map(a=>a.data)??[];}));const ips=answers.flat();if(!ips.length||ips.some(privateIp))throw Error('No se puede consultar ese destino.');}catch{throw Error('No se ha podido verificar que el destino sea público.');}}
export async function retrieveImportHtml(value:string,allowVideoPage=false):Promise<{html:string;url:string}>{let url=publicImportUrl(value,allowVideoPage);const signal=AbortSignal.timeout(15000);for(let hop=0;hop<4;hop++){
 await assertPublicDns(url.hostname,signal);
 const response=await fetch(url.href,{redirect:'manual',headers:{Accept:'text/html,application/xhtml+xml'},signal});if([301,302,303,307,308].includes(response.status)){const location=response.headers.get('location');await response.body?.cancel();if(!location)throw Error('Redirección no válida.');url=publicImportUrl(new URL(location,url).href,allowVideoPage);continue;}if(!response.ok)throw Error('La web no permite leer esta receta. Pega su texto o transcripción.');if(!/text\/html|application\/xhtml/.test(response.headers.get('content-type')??''))throw Error('Ese enlace no es una página. Descarga el archivo e impórtalo.');const reader=response.body?.getReader();if(!reader)throw Error('La página está vacía.');const chunks:Uint8Array[]=[];let length=0;try{for(;;){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>2000000)throw Error('La página es demasiado grande. Pega la receta o transcripción.');chunks.push(value);}}finally{await reader.cancel();}const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}return {html:new TextDecoder().decode(bytes),url:url.href};}throw Error('Demasiadas redirecciones. Pega el texto de la receta.');}

/** Bounded raster-image fetch; validate every redirect just like source HTML. */
export async function retrieveImportImage(value:string):Promise<Blob>{
 let url=publicImportUrl(value,true);const signal=AbortSignal.timeout(15000);
 for(let hop=0;hop<4;hop++){
  await assertPublicDns(url.hostname,signal);
  const response=await fetch(url.href,{redirect:'manual',headers:{Accept:'image/jpeg,image/png,image/webp'},signal});
  if([301,302,303,307,308].includes(response.status)){const next=response.headers.get('location');await response.body?.cancel();if(!next)throw Error('Redirección no válida.');url=publicImportUrl(new URL(next,url).href,true);continue;}
  const type=(response.headers.get('content-type')||'').split(';')[0].trim();
  if(!response.ok||!/^image\/(jpeg|png|webp)$/.test(type)){await response.body?.cancel();throw Error('La fuente no ofrece una fotografía compatible.');}
  const reader=response.body?.getReader();if(!reader)throw Error('Imagen vacía.');const chunks:Uint8Array[]=[];let size=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>8*1024*1024)throw Error('La imagen supera 8 MB.');chunks.push(value);}}finally{await reader.cancel();}
  const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
  if(!size)throw Error('Imagen vacía.');return new Blob([bytes],{type});
 }throw Error('Demasiadas redirecciones.');
}
