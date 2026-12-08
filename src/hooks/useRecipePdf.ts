import {useEffect,useRef,useState} from 'react';
import type {Recipe} from '../domain/types';
import {prepareRecipePdf} from '../services/recipePdf';
/** Prepare locally before the click so the native share sheet keeps user activation. */
export function useRecipePdf(recipe:Recipe|undefined,servings:number,avatarId:string,userName:string,ready:boolean,imageVersion?:string){
 const key=JSON.stringify([recipe,servings,avatarId,userName,ready,imageVersion]);
 const [result,setResult]=useState<{key:string;file?:File;error?:string}>();
 const [attempt,setAttempt]=useState(0);
 const queue=useRef<Promise<void>>(Promise.resolve());
 useEffect(()=>{
  if(!recipe||!ready)return;
  let disposed=false;
  const timer=window.setTimeout(()=>{
   // Finish an in-flight render before starting the latest requested version.
   queue.current=queue.current.catch(()=>{}).then(async()=>{
    if(disposed)return;
    try{
     const file=await prepareRecipePdf(recipe,servings,{avatarId,userName});
     if(!disposed)setResult({key,file});
    }catch(error){if(!disposed)setResult({key,error:error instanceof Error?error.message:'No se ha podido preparar el PDF.'});}
   });
  },300);
  return()=>{disposed=true;window.clearTimeout(timer);};
  // key includes the recipe content and every export option, not object identity.
 },[key,attempt]);
 const current=result?.key===key?result:undefined;
 return {file:current?.file,error:current?.error,preparing:Boolean(recipe)&&(!ready||!current),retry:()=>{setResult(undefined);setAttempt(value=>value+1)}};
}
