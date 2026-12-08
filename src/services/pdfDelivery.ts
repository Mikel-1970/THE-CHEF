/** Called directly by a fresh click, after all PDF rendering has finished. */
export function canSharePdf(file: File): boolean {
 try { return typeof navigator.share==='function' && Boolean(navigator.canShare?.({files:[file]})); }
 catch { return false; }
}
export function sharePreparedPdf(file: File, title: string): Promise<void> {
 if(!canSharePdf(file))return Promise.reject(new Error('Este navegador no permite compartir archivos. Puedes guardar el PDF.'));
 // No await/render/fetch before share: retain the click's transient activation.
 return navigator.share({title,text:`Receta · ${title}`,files:[file]});
}
export function isShareCancelled(error: unknown): boolean {
 return Boolean(error&&typeof error==='object'&&'name' in error&&error.name==='AbortError');
}
export function downloadPreparedPdf(file: File): void {
 const url=URL.createObjectURL(file),link=document.createElement('a');
 link.href=url;link.download=file.name;document.body.append(link);
 try{link.click();}finally{link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),60000);}
}
