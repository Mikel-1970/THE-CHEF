/** Bounds even browser APIs that cannot be aborted; late results are ignored. */
export async function mediaOperation<T>(work:(signal:AbortSignal)=>Promise<T>,milliseconds:number,parent?:AbortSignal,message='El análisis ha superado el tiempo máximo. El archivo sigue seleccionado.'):Promise<T>{
 const controller=new AbortController();
 const cancel=()=>controller.abort(parent?.reason??new Error('Análisis cancelado. El archivo sigue seleccionado.'));
 let timer:ReturnType<typeof setTimeout>|undefined;
 let rejectAbort:()=>void=()=>{};
 const aborted=new Promise<never>((_,reject)=>{rejectAbort=()=>reject(controller.signal.reason);controller.signal.addEventListener('abort',rejectAbort,{once:true});});
 parent?.addEventListener('abort',cancel,{once:true});
 if(parent?.aborted)cancel();
 else timer=setTimeout(()=>controller.abort(new Error(message)),milliseconds);
 try{return await Promise.race([controller.signal.aborted?Promise.reject(controller.signal.reason):work(controller.signal),aborted]);}
 finally{clearTimeout(timer);parent?.removeEventListener('abort',cancel);controller.signal.removeEventListener('abort',rejectAbort);}
}
