import {CUISINES} from '../data/cookingOptions';

const normalized=(value:string)=>value.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const spanishRegions=/^(?:(?:vasc|galleg|asturian|catalan|andaluz|valencian|cantabr|madrilen|castellan|murcian|riojan|navarr|aragones|balear|canari|extremen|mancheg|leones)[oa]?|euskadi|euskera|galicia|asturias|andalucia|cataluna|pais vasco|comunidad valenciana|cantabria|madrid|murcia|la rioja|navarra|aragon|baleares|canarias|extremadura|castilla y leon|castilla la mancha)(?:\s|$)/;

export function canonicalCuisine(value:string):string|undefined{
 const name=normalized(value).replace(/^cocina\s+/,'');
 if(spanishRegions.test(name))return 'Española';
 if(/^(?:thai|thailandesa)(?:\s|$)/.test(name))return 'Tailandesa';
 if(/^(?:pasteleria )?(?:britanica|inglesa|escocesa|galesa|reino unido)(?:\s|$)/.test(name))return 'Británica';
 return CUISINES.find(c=>name===normalized(c)||name.startsWith(normalized(c)+' '));
}

export function matchesCuisineFilter(actual:string,filter:string){
 return !filter||canonicalCuisine(actual)===filter;
}
