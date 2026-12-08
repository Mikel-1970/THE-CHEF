import type { CookingRequest, Proposal } from '../domain/types';
import { fetchAiProposals } from './aiProposalGateway';
import { prepareDesireRequest } from '../utils/chefChoice';
import { proposalCompatibleWithRequest } from '../utils/recipeCompatibility';
import { proposalMatchesDesireIntent } from '../utils/desireIntent';
import { normalizeFoodText } from '../utils/recipeSearch';
import { getRecipeById } from './recipeCatalog';
import { accountCacheName } from './accountStorage';

const inFlight=new Map<string,Promise<Proposal[]>>();

/** The deployed suggest endpoints return one or two options per request.
 * Collect up to three distinct proposals, without generating any full recipe. */
export function getAiRecipeChoices(request:CookingRequest):Promise<Proposal[]>{
  const key=accountCacheName('chef-ai-proposals')+JSON.stringify(request);
  let task=inFlight.get(key);
  if(!task){task=collectAiRecipeChoices(request).finally(()=>inFlight.delete(key));inFlight.set(key,task);}
  return task;
}

async function collectAiRecipeChoices(request: CookingRequest): Promise<Proposal[]> {
  const prepared = prepareDesireRequest({ ...request, generationMode: 'ai' });
  const choices: Proposal[] = [];
  const excludedTitles=(request.excludeRecipeIds??[]).map(id=>getRecipeById(id)?.title).filter((title):title is string=>Boolean(title));
  for (let attempt = 0; attempt < 2 && choices.length < 3; attempt++) {
    const previous = [...excludedTitles,...choices.map(choice => choice.title)];
    const desireText = [prepared.desireText,
      'Propón un plato que conserve el producto principal como protagonista del título y del plato.',
      previous.length ? 'Ofrece otra propuesta diferente. No repitas estos títulos ni sus paráfrasis: ' + previous.join('; ') : ''
    ].filter(Boolean).join('\n');
    const candidates = await fetchAiProposals({ ...prepared, desireText });
    for (const candidate of candidates) {
      if (!proposalCompatibleWithRequest(candidate, prepared) || !proposalMatchesDesireIntent(candidate, prepared)) continue;
      if(excludedTitles.some(title=>normalizeFoodText(title)===normalizeFoodText(candidate.title)))continue;
      if (choices.some(choice => normalizeFoodText(choice.title) === normalizeFoodText(candidate.title))) continue;
      choices.push(candidate);
      if (choices.length === 3) break;
    }
  }
  if (choices.length < 2) throw new Error('No hemos conseguido dos propuestas diferentes que cumplan tu petición. Puedes volver a buscar; todavía no se ha generado ninguna receta.');
  return choices;
}
