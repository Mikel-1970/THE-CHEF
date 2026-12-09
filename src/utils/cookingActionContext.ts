/** Text used for action matching must not turn a prohibited action into a cue.
 * Keep affirmative clauses ("dora el pollo") while removing local negative
 * clauses ("sin que llegue a dorarse", "no debe hervir"). */
export function affirmativeCookingText(value:string):string{
  return value.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .split(/[.;,:!?]|\b(?:pero|sino)\b/)
    .map(clause=>clause.replace(/\b(?:sin|evita(?:r|ndo)?|impide|impedir|no(?!\s+solo\b))\b[\s\S]*$/,' '))
    .join(' ').replace(/\s+/g,' ').trim();
}

export function prohibitsBrowning(value:string):boolean{
  const text=value.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  return text.split(/[.;,:!?]|\b(?:pero|sino)\b/).some(clause=>
    /\b(?:sin|no(?!\s+solo\b)|evita(?:r|ndo)?|impide)\b/.test(clause)
    && /dora|dore|tosta|tuest|costra|maillard|tomar\s+color/.test(clause));
}

export function hasAffirmativeBrowning(value:string):boolean{
  return /\b(?:dor(?:a|ar|e|en|ad|ando)|tost(?:ar|ad|ando)|tuest(?:a|e|en))(?:lo|la|los|las|le|les|se)?\b/.test(affirmativeCookingText(value));
}

export function mentionsAffirmativeBrowning(value:string):boolean{
  return /\b(?:dora\w*|dore\w*|tosta\w*|tuest\w*|maillard|costra)\b/.test(affirmativeCookingText(value));
}

export function hasCurrentHeatAction(value:string):boolean{
  return /\b(?:cocin\w*|cuec\w*|cocer|cociendo|hierve|herv\w*|calient\w*|calentar|dora\w*|dore\w*|sofri\w*|sofre\w*|rehog\w*|saltea\w*|hornea\w*|asa|asar|frie|frian?|freir|friendo|confit\w*|pocha\w*|cuaja\w*|cuaje\w*|gratina\w*)\b|\b(?:al|a|sobre el) fuego\b/.test(affirmativeCookingText(value));
}

/** Validate specialized method labels against the actual instruction, rather
 * than accepting an unrelated technique id or a shared descriptive noun. */
export function cookingMethodSupported(title:string,instruction:string):boolean{
  const method=title.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const text=affirmativeCookingText(instruction);
  if(method==='cremar')return /\b(?:crema(?:r)?|acrema\w*|bate|batir|batiendo)\b/.test(text)&&/mantequilla/.test(text)&&/azucar/.test(text);
  if(method.includes('inmersion'))return /sumerg\w*[^.;]*aceite|aceite[^.;]*sumerg\w*/.test(text)
    ||(/\b(?:frie|freir|friendo|fria|frian)\b/.test(text)&&/abundante aceite|aceite abundante|cubiert\w* de aceite|aceite[^.;]*cubr/.test(text));
  if(method==='dorar'||method==='tostar')return hasAffirmativeBrowning(text);
  return true;
}
