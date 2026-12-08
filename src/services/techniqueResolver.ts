import { techniqueMaster, techniqueMasterById } from '../data/techniqueMaster';
import type { Recipe, RecipeStep } from '../domain/types';
import type { Technique } from './techniqueGateway';
import { affirmativeCookingText, prohibitsBrowning, hasAffirmativeBrowning, cookingMethodSupported } from '../utils/cookingActionContext';

type SearchEntry={technique:Technique;terms:string[]};

const searchIndex:SearchEntry[]=techniqueMaster.map(technique=>({
  technique,
  terms:Array.from(new Set([technique.title,...(technique.aliases||[]),...(technique.keywords||[])].map(normalize).filter(Boolean))).sort((a,b)=>b.length-a.length)
}));

export function getTechniqueById(id?:string):Technique|undefined{
  return id?techniqueMasterById.get(id):undefined;
}

export function resolveTechnique(input:string):Technique|undefined{
  const value=normalize(input);
  if(!value)return undefined;
  const byId=techniqueMasterById.get(input);
  if(byId)return byId;
  const exact=searchIndex.find(entry=>entry.terms.includes(value));
  if(exact)return exact.technique;
  return searchIndex.find(entry=>entry.terms.some(term=>term.length>=4&&value.includes(term)))?.technique;
}

export function getTechniquesForStep(step:RecipeStep):Technique[]{
  const raw=[step.instruction,step.cue??''].join(' ');
  const noBrowning=prohibitsBrowning(raw)&&!hasAffirmativeBrowning(step.instruction);
  const explicit=(step.techniqueIds||[]).map(getTechniqueById).filter((value):value is Technique=>Boolean(value))
    .filter(technique=>(!noBrowning||!hasAffirmativeBrowning(technique.title))&&cookingMethodSupported(technique.title,step.instruction));
  if(explicit.length)return unique(explicit);
  return inferTechniquesFromText(step.instruction,3).filter(technique=>!noBrowning||!hasAffirmativeBrowning(technique.title));
}

export function getTechniquesForRecipe(recipe:Recipe):Technique[]{
  const explicit=[
    ...(recipe.techniqueIds||[]),
    ...recipe.steps.flatMap(step=>step.techniqueIds||[])
  ].map(getTechniqueById).filter((value):value is Technique=>Boolean(value));
  return unique([...explicit,...recipe.steps.flatMap(getTechniquesForStep)]).slice(0,10);
}

export function inferTechniqueIdsFromText(text:string,limit=3):string[]{
  return inferTechniquesFromText(text,limit).map(item=>item.id);
}

export function enrichRecipeTechniques(recipe:Recipe):Recipe{
  const steps=recipe.steps.map(step=>{
    const techniques=getTechniquesForStep(step);
    const techniqueIds=techniques.map(technique=>technique.id);
    return {
      ...step,
      techniqueIds,
      timerLabel:step.timerLabel||techniques.find(item=>item.timerRecommended)?.timerTitle,
      successSignals:step.successSignals?.length?step.successSignals:techniques.flatMap(item=>item.successSignals||[]).slice(0,3),
      criticalPoint:step.criticalPoint||techniques.map(item=>item.criticalPoints[0]).find(Boolean)
    };
  });
  const techniqueIds=Array.from(new Set([...(recipe.techniqueIds||[]),...steps.flatMap(step=>step.techniqueIds||[])]));
  return {...recipe,steps,techniqueIds};
}

export function inferTechniquesFromText(text:string,limit=3):Technique[]{
  const value=normalize(affirmativeCookingText(text));
  if(!value)return [];
  const verbs:Record<string,string>={sofrie:'sofreir',sofria:'sofreir',frie:'freir',fria:'freir',cuece:'cocer',cueza:'cocer',hierve:'hervir',hierva:'hervir',tuesta:'tostar',tueste:'tostar',muele:'moler',muela:'moler',bate:'batir'};
  const tokens=value.split(/[^a-z0-9]+/).filter(Boolean).map(token=>verbs[token]||token);
  // Ingredient keywords alone (water, oil, meat...) must not invent a technique.
  const matches=searchIndex.map(entry=>({technique:entry.technique,score:
    [entry.technique.title,...(entry.technique.aliases||[])].map(normalize)
      .filter(term=>matchesTerm(value,tokens,term)).reduce((score,term)=>Math.max(score,term.length),0)
  })).filter(entry=>entry.score>0&&cookingMethodSupported(entry.technique.title,text)).sort((a,b)=>b.score-a.score);
  return unique(matches.map(entry=>entry.technique)).slice(0,limit);
}

function matchesTerm(text:string,tokens:string[],term:string){
  if(term.length>=4&&(` ${tokens.join(' ')} `).includes(` ${term} `))return true;
  if(term.includes(' '))return false;
  const stem=infinitiveStem(term);
  return Boolean(stem&&tokens.some(token=>token.startsWith(stem)&&/^(?:a|e|en|an|ad|ed|id|ar|er|ir|ando|iendo)(?:lo|la|los|las|le|les|se)?$/.test(token.slice(stem.length))));
}

function infinitiveStem(term:string){
  if(term.length<5)return '';
  if(term.endsWith('ar')||term.endsWith('er')||term.endsWith('ir'))return term.slice(0,-2);
  return '';
}

function unique(items:Technique[]){
  const seen=new Set<string>();
  return items.filter(item=>!seen.has(item.id)&&(seen.add(item.id),true));
}

function normalize(value:string){
  return value.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[«»"'’]/g,'').trim();
}
