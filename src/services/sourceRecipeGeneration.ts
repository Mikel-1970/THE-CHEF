import type {CookingRequest,Proposal,Recipe} from '../domain/types';
import {generateAiRecipe} from './aiProposalGateway';
import {checkSourceRecipe,type SourceEvidence} from './mediaGateway';

/** One bounded repair; never save a recipe whose source check still fails. */
export async function generateFaithfulSourceRecipe(request:CookingRequest,proposal:Proposal,facts:SourceEvidence|undefined,correction:string,signal:AbortSignal,progress:(text:string)=>void):Promise<Recipe>{
 const sourceRules=facts?`\nREGISTRO DE LA FUENTE (autoridad culinaria):\n${JSON.stringify(facts)}\nConserva todos los ingredientes observados, sus variedades y formas, las técnicas y su orden en los pasos ejecutables. No añadas ingredientes por costumbre ni conviertas una hipótesis en hecho. La corrección explícita del usuario prevalece solo sobre los aspectos que modifica. Cantidades, tiempos y temperaturas no documentados pueden estimarse, pero debes indicarlo expresamente en la descripción. Ese aviso general permite usar valores concretos en ingredientes y pasos; no atribuyas esos valores al vídeo. Los consejos culinarios complementarios son admisibles y no deben sustituir técnicas principales. No cambies el plato para encajar un límite de tiempo; si es incompatible, indícalo.`:'';
 let activeRequest={...request,sourceFidelity:true,desireText:(request.desireText||'')+sourceRules};
 for(let attempt=0;attempt<2;attempt++){
  const recipe=await generateAiRecipe(activeRequest,proposal,signal);
  if(signal.aborted)throw signal.reason;
  if(!facts)return recipe;
  progress('Comprobando ingredientes y elaboración frente a la fuente…');
  const issues=await checkSourceRecipe(facts,recipe,correction,signal);
  if(signal.aborted)throw signal.reason;
  if(!issues.length)return recipe;
  if(attempt===1)throw Error('No he podido conservar los ingredientes o la elaboración de la fuente con suficiente fiabilidad. La receta no se ha guardado. Puedes reintentar el análisis.');
  progress('Corrigiendo las diferencias con la fuente…');
  activeRequest={...request,sourceFidelity:true,desireText:(request.desireText||'')+sourceRules+'\nLa primera generación ha fallado la comprobación de fidelidad. Genera una receta completa corregida. Diferencias que debes resolver:\n'+issues.join('\n')};
 }
 throw Error('No se ha podido comprobar la receta.');
}
