import {getRecipeNutrition} from '../utils/recipeNutrition';
import {getStepImage} from './recipeStepImages';
import {formatRecipeDuration} from '../utils/recipeTime';
import {pdfContentFits} from './pdfLayoutBounds';
import {jsPDF} from 'jspdf';
import html2canvas from 'html2canvas';
import type {Recipe} from '../domain/types';
import {avatarName} from '../data/avatarNames';
import {getRecipeImage,getOriginalRecipeImage} from './mediaGateway';
import {formatQuantity,scaleQuantity} from '../utils/scaling';
import {scaleStepInstruction} from '../utils/scaleStepInstruction';
import {getTechniquesForRecipe} from './techniqueResolver';
import './recipePdf.css';
type PdfOptions={avatarId?:string;userName?:string;imageChoice?:'ai'|'result';resultPhotoUrl?:string};
function element(tag:string,className='',text?:string){const el=document.createElement(tag);el.className=className;if(text!==undefined)el.textContent=text;return el;}
// Rasterise the approved SVG marks before capture: PDF renderers can omit linked SVGs.
async function exportLogo(path:string,width=1200){const image=new Image();image.src=path;await image.decode();const canvas=document.createElement('canvas');canvas.width=width;canvas.height=Math.round(width*image.naturalHeight/image.naturalWidth);const ctx=canvas.getContext('2d');if(!ctx)throw new Error('No se ha podido preparar el logotipo.');ctx.drawImage(image,0,0,canvas.width,canvas.height);return canvas.toDataURL('image/png');}
/** Set real dimensions: html2canvas does not reliably preserve CSS object-fit. */
function sizePhoto(image:HTMLImageElement,maxWidth:number,maxHeight:number){
 const scale=Math.min(1,maxWidth/image.naturalWidth,maxHeight/image.naturalHeight);
 image.style.width=image.naturalWidth*scale+'px';image.style.height=image.naturalHeight*scale+'px';
}
/** Render with the app's fonts, colours and cards; paginate whole blocks before rasterising. */
export async function prepareRecipePdf(recipe:Recipe,servings:number,options:PdfOptions={}):Promise<File>{
 const ownedUrls:string[]=[];
 const host=element('div','recipe-export-host');
 host.setAttribute('aria-hidden','true');
 host.inert=true;
 document.body.append(host);
 try{
  await Promise.all([document.fonts.load('400 16px "DM Sans"'),document.fonts.load('700 16px "DM Sans"'),document.fonts.load('700 27px "Fraunces"'),document.fonts.load('400 16px "Inter"'),document.fonts.load('600 18px "Caveat"')]).catch(()=>undefined);
  await document.fonts.ready;
  const regularLogo=await exportLogo('/brand/a-la-mesa-logo.svg');
  const blocks:HTMLElement[]=[];
  const imageUrl=options.imageChoice==='result'&&options.resultPhotoUrl?options.resultPhotoUrl:await (options.imageChoice==='ai'?getOriginalRecipeImage(recipe):getRecipeImage(recipe)).catch(()=>undefined);
  if(imageUrl?.startsWith('blob:')&&imageUrl!==options.resultPhotoUrl)ownedUrls.push(imageUrl);
  // App-native icon paths, rasterised for reliable html2canvas PDF output.
  const iconPaths:Record<string,string>={tomato:'<circle cx="12" cy="13" r="7"/><path d="M12 6V3M12 6l-3-2M12 6l3-2M5.7 10.5c1.7.1 2.8-.5 3.6-1.5.8.8 1.7 1.2 2.7 1.2 1.1 0 2-.4 2.8-1.2.8 1 1.9 1.6 3.5 1.5"/>',prep:'<path d="M5 8h14l-1 11H6ZM9 8 8 5h8l-1 3M10 12h4M10 15h4"/>',bulb:'<path d="M9 17h6M10 20h4M8.4 14.5A6 6 0 1 1 15.6 14.5c-1 .8-1.6 1.5-1.6 2.5h-4c0-1-.6-1.7-1.6-2.5Z"/>',warning:'<path d="M12 3 22 20H2ZM12 9v5M12 17h.01"/>'};
  Object.assign(iconPaths,{
   clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
   chef:'<path d="M7.3 9.2c-1.9-.4-3-1.7-2.9-3.4.1-1.8 1.6-3 3.3-2.7.8-1.5 2.6-2.2 4.3-1.4 1.7-.8 3.5-.1 4.3 1.4 1.7-.3 3.2.9 3.3 2.7.1 1.7-1 3-2.9 3.4M7.2 9.2h9.6v8.4H7.2zM8.2 20h7.6M10 12.5v2.5M14 12.5v2.5"/>',
   leaf:'<path d="M4 17c8 1 13-3 16-12-9 1-14 5-16 12ZM6 16c3-3 6-5 10-7"/>',
   globe:'<circle cx="12" cy="12" r="9"/><path d="M3.5 12h17M12 3c2.5 2.7 3.7 5.7 3.7 9S14.5 18.3 12 21M12 3C9.5 5.7 8.3 8.7 8.3 12S9.5 18.3 12 21"/>',
   users:'<circle cx="9" cy="9" r="3"/><path d="M3.5 19c.4-3.5 2.4-5.3 5.5-5.3s5.1 1.8 5.5 5.3"/><circle cx="17" cy="10" r="2.3"/><path d="M15.3 14.2c2.8-.5 4.8 1 5.2 4.1"/>',
   heart:'<path d="M12 20.2 4.3 12.8C.4 9.1 2.4 3.8 7.2 4.1c2 .1 3.3 1.2 4.8 3 1.5-1.8 2.8-2.9 4.8-3 4.8-.3 6.8 5 2.9 8.7L12 20.2Z"/>',
   share:'<circle cx="18" cy="5" r="2"/><circle cx="6" cy="12" r="2"/><circle cx="18" cy="19" r="2"/><path d="m8 11 8-5M8 13l8 5"/>'
  });
  const icons=Object.fromEntries(await Promise.all(Object.entries(iconPaths).map(async([name,paths])=>{const color=name==='bulb'?'#a96f18':['tomato','warning','clock','chef'].includes(name)?'#c95731':'#174b35';const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;return [name,await exportLogo('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg),96)];})));
  const icon=(name:string)=>{const image=document.createElement('img');image.src=icons[name];image.alt='';return image;};
  const heading=element('section','recipe-export-cover-layout');
  const top=element('div','recipe-export-cover-top');const brand=document.createElement('img');brand.src=regularLogo;brand.alt='¡A la mesa!';top.append(brand);const actions=element('div','recipe-export-cover-actions');actions.append(icon('heart'),icon('share'));top.append(actions);heading.append(top);
  const intro=element('div','recipe-export-cover-intro');const titleRow=element('div','recipe-export-cover-title');titleRow.append(element('h1','',recipe.title),element('span','recipe-export-hand',`${recipe.cuisine}, tradición y sabores que siempre unen ♡`));intro.append(titleRow,element('p','recipe-export-description',recipe.description));
  const tags=element('div','recipe-export-cover-tags');for(const label of [recipe.cuisine,recipe.style,recipe.mealType])tags.append(element('span','',label));intro.append(tags);heading.append(intro);
  const photo=element('div','recipe-export-cover-photo');
  if(imageUrl){const img=document.createElement('img');img.alt=recipe.title;img.src=imageUrl;await img.decode().catch(()=>undefined);if(img.naturalWidth)photo.append(img);}
  if(photo.children.length){photo.append(element('span','recipe-export-photo-note recipe-export-note-left','Cocina lo auténtico, disfruta el momento ♡'),element('span','recipe-export-photo-note recipe-export-note-right','Una buena receta, mejores momentos ♡'));}
  else photo.append(element('span','recipe-export-photo-missing','Imagen no disponible'));
  heading.append(photo);
  const metrics=element('div','recipe-export-cover-metrics');
  for(const [name,value,label] of [['clock',formatRecipeDuration(recipe),'Tiempo total'],['chef',recipe.difficulty,'Dificultad'],['leaf',recipe.style,'Estilo'],['globe',recipe.cuisine,'Cocina']]){const cell=element('div');cell.append(icon(name),element('strong','',value),element('small','',label));metrics.append(cell);}heading.append(metrics);
  const bottom=element('div','recipe-export-cover-bottom');const nutrition=element('section','recipe-export-cover-nutrition');nutrition.append(element('small','recipe-export-eyebrow','VALORES NUTRICIONALES ESTIMADOS'),element('h2','','Por ración'));
  const nutritionView=getRecipeNutrition(recipe,servings);
  const n=nutritionView.values;
  if(n){const grid=element('div','recipe-export-cover-nutrients');for(const [value,label,unit]of [[n.kcal,'kcal',''],[n.proteinG,'proteína',' g'],[n.carbsG,'hidratos',' g'],[n.fatG,'grasas',' g']] as [number,string,string][]){const cell=element('div');cell.append(element('strong','',`${Math.round(value)}${unit}`),element('span','',label));grid.append(cell);}nutrition.append(grid);}
  else nutrition.append(element('p','recipe-export-nutrition-unavailable',nutritionView.note));
  const portions=element('section','recipe-export-cover-servings');const portionsTitle=element('div');portionsTitle.append(icon('users'),element('h2','',recipe.recipeKind==='cocktail'?'Copas':'Raciones'));portions.append(portionsTitle,element('small','','Cantidades de esta receta'));const count=element('div','recipe-export-serving-value');count.append(element('span','','−'),element('strong','',String(servings)),element('span','','+'));portions.append(count);bottom.append(nutrition,portions);heading.append(bottom);blocks.push(heading);
  const makeCard=(title:string,kind:string,subtitle:string,icon?:string)=>{
   const card=element('section',`recipe-export-card recipe-export-${kind}`);card.dataset.chapter=kind;
   const header=element('header','recipe-export-card-heading');const badge=element('span','recipe-export-badge');
   if(icon){const img=document.createElement('img');img.src=icons[icon];img.alt='';badge.append(img);}else badge.textContent=title.match(/\d+/)?.[0]??'•';
   const labels=element('div');labels.append(element('small','',subtitle),element('h2','',title));header.append(badge,labels);
   const body=element('div','recipe-export-card-body');card.append(header,body);return {card,body};
  };
  const ingredientCard=makeCard('Ingredientes','ingredients',`${servings} ${recipe.recipeKind==='cocktail'?'copas':'comensales'} · Lo que necesitas`,'tomato');
  let ingredientSection='';
  for(const ingredient of recipe.ingredients){
   if(ingredient.section&&ingredient.section!==ingredientSection){ingredientSection=ingredient.section;ingredientCard.body.append(element('h3','recipe-export-ingredient-section',ingredientSection));}
   const row=element('div','recipe-export-ingredient-row');const name=element('div');name.append(element('span','',ingredient.name));if(ingredient.optional)name.append(element('small','','Opcional'));
   row.append(name,element('strong','recipe-export-quantity',`${formatQuantity(scaleQuantity(ingredient,recipe.baseServings,servings))} ${ingredient.unit}`.trim()));ingredientCard.body.append(row);
  }
  if(n){ingredientCard.body.append(element('p','recipe-export-nutrition-footnote',nutritionView.note+(n.fiberG!==undefined?` Fibra por ración: ${Math.round(n.fiberG)} g.`:'')));}
  if(recipe.ingredients.length)blocks.push(ingredientCard.card);
  const addAdvice=(title:string,kind:string,subtitle:string,rows:string[],icon:string)=>{
   if(!rows.length)return;const {card,body}=makeCard(title,kind,subtitle,icon);
   rows.forEach((text,index)=>{const row=element('div','recipe-export-advice-row');row.append(element('span','recipe-export-list-mark',kind==='prep'?String(index+1):kind==='critical'?'!':'•'),element('p','',text));body.append(row);});blocks.push(card);
  };
  addAdvice('Mise en place','prep','Antes de encender los fogones',recipe.miseEnPlace,'prep');
  addAdvice('Tiempos de espera','prep','Fermentación, reposo y enfriado',recipe.timingNotes??[],'prep');
  addAdvice('Recomendaciones','recommendations','Consejos útiles',recipe.substitutions,'bulb');
  addAdvice('Puntos críticos','critical','Lo importante',recipe.criticalPoints,'warning');
  if(recipe.storage)addAdvice('Conservación','storage','Para disfrutarlo después',[recipe.storage],'prep');
  const techniques=getTechniquesForRecipe(recipe).filter(t=>/emulsion|sous.vide|vacío|ferment|esferific|confit|atemper|clarific/i.test(t.title));
  if(techniques.length){const {card,body}=makeCard('Técnicas utilizadas','prep','Tu cocina, paso a paso','prep');const chips=element('div','recipe-export-chips');techniques.forEach(t=>chips.append(element('span','',t.title)));body.append(chips);blocks.push(card);}
  for(const step of recipe.steps){
   const {card,body}=makeCard(`Paso ${step.number}`,'steps','A cocinar');
   const stepImage=await getStepImage(recipe.id,step.number).catch(()=>undefined);if(stepImage){if(stepImage.startsWith('blob:'))ownedUrls.push(stepImage);const picture=document.createElement('img');picture.className='recipe-export-step-photo';picture.alt=`Paso ${step.number}`;picture.src=stepImage;await picture.decode().catch(()=>undefined);if(picture.naturalWidth){sizePhoto(picture,546,200);body.append(picture);}}
   body.append(element('p','recipe-export-step-instruction',scaleStepInstruction(recipe,step.instruction,servings)));
   if(step.minutes||step.temperatureC){const chips=element('div','recipe-export-step-meta');if(step.minutes)chips.append(element('span','',`${step.minutes} min`));if(step.temperatureC)chips.append(element('span','',`${step.temperatureC} °C`));body.append(chips);}
   if(step.cue){const cue=element('div','recipe-export-step-cue');cue.append(element('strong','','Fíjate en esto'),element('p','',step.cue));body.append(cue);}blocks.push(card);
  }
  const pages:HTMLElement[]=[];let content:HTMLElement;
  const newPage=()=>{
   const page=element('article','recipe-export-page');
   const header=element('header','recipe-export-repeat-header');header.append(top.cloneNode(true),intro.cloneNode(true));
   if(recipe.title.length>65)header.classList.add('recipe-export-cover-compact');
   content=element('main','recipe-export-content');page.append(header,content,element('footer','recipe-export-footer'));host.append(page);pages.push(page);
   if(pages.length===1)page.classList.add('recipe-export-cover');
   else{
    const available=()=>{const style=getComputedStyle(page);return page.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)-header.getBoundingClientRect().height-24-24;};
    if(available()<220)header.classList.add('recipe-export-cover-tight');
    const height=Math.floor(available());if(height<180)throw Error('El título o la descripción son demasiado largos para la cabecera del PDF.');content.style.height=height+'px';
   }
  };newPage();
  const fitCoverPhoto=()=>{const image=photo.querySelector('img');if(image){sizePhoto(image,photo.clientWidth,photo.clientHeight);image.style.left=(photo.clientWidth-parseFloat(image.style.width))/2+'px';image.style.top=(photo.clientHeight-parseFloat(image.style.height))/2+'px';}};
  const overflows=()=>{if(content!.contains(heading))fitCoverPhoto();return !pdfContentFits(content!);};
  const continuation=(original:HTMLElement)=>{const card=original.cloneNode(true) as HTMLElement;card.querySelector('.recipe-export-card-body')!.replaceChildren();const title=card.querySelector('h2')!;title.textContent=(original.querySelector('h2')?.textContent??'Receta')+' · continuación';return card;};
  const firstStepBlock=blocks.find(block=>block.dataset.chapter==='steps');
  for(const block of blocks){
   if(block===ingredientCard.card||block===firstStepBlock)newPage(); // Separate the cover and start cooking on a fresh page.
   content!.dataset.chapter=block.dataset.chapter??'cover';content!.append(block);
   if(block===heading&&overflows()){heading.classList.add('recipe-export-cover-compact');if(overflows())heading.classList.add('recipe-export-cover-tight');}
   if(!overflows())continue;
   block.remove();if(content!.children.length)newPage();content!.dataset.chapter=block.dataset.chapter??'cover';content!.append(block);
   if(!overflows())continue;
   const originalRows=Array.from(block.querySelector('.recipe-export-card-body')?.children??[]);const body=block.querySelector('.recipe-export-card-body');
   if(!body)throw new Error('La portada no cabe en el PDF. Revisa el título o la descripción.');
   body.replaceChildren();let currentCard=block,currentBody=body;
   for(const originalRow of originalRows){
    currentBody.append(originalRow);
    if(!overflows())continue;
    originalRow.remove();
    if(currentBody.children.length===0)currentCard.remove();
    else newPage();
    currentCard=continuation(block);currentBody=currentCard.querySelector('.recipe-export-card-body')!;content!.append(currentCard);currentBody.append(originalRow);
    if(!overflows())continue;
    // Extremely long text rows are split with their full text preserved.
    originalRow.remove();const words=(originalRow.textContent??'').split(/\s+/);let paragraph=element('p',originalRow.classList.contains('recipe-export-step-instruction')?'recipe-export-step-instruction':'');currentBody.append(paragraph);
    for(const word of words){const before=paragraph.textContent??'';paragraph.textContent=before+(before?' ':'')+word;if(overflows()){paragraph.textContent=before;newPage();currentCard=continuation(block);currentBody=currentCard.querySelector('.recipe-export-card-body')!;content!.append(currentCard);paragraph=element('p','',word);currentBody.append(paragraph);if(overflows())throw new Error('El contenido de esta receta no cabe en el PDF.');}}
   }
  }
  fitCoverPhoto();
  for(const page of pages){const main=page.querySelector<HTMLElement>('.recipe-export-content')!;if(!pdfContentFits(main))throw new Error('No se ha podido maquetar el PDF sin recortar contenido.');}
  const doc=new jsPDF({unit:'mm',format:'a5',orientation:'portrait'});
  for(let i=0;i<pages.length;i++){pages[i].querySelector('footer')!.textContent=`${avatarName(options.avatarId)} · ${options.userName?.trim()||'¡A la mesa! by VollDium'} · ${i+1} / ${pages.length}`;await Promise.all(Array.from(pages[i].querySelectorAll('img')).map(img=>img.decode().catch(()=>undefined)));const canvas=await html2canvas(pages[i],{scale:3,backgroundColor:'#fffdf8',logging:false,useCORS:true,onclone:cloned=>{cloned.querySelectorAll<HTMLElement>('.recipe-export-nutrition h2,.recipe-export-hero-copy h1').forEach(el=>el.style.setProperty('color','#ffffff','important'));}});if(i)doc.addPage();doc.addImage(canvas.toDataURL('image/jpeg',.97),'JPEG',0,0,148,210,undefined,'NONE');}
  const blob=doc.output('blob'),safe=recipe.title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-|-$/g,'').toLowerCase()||'receta';const file=new File([blob],`${safe}.pdf`,{type:'application/pdf'});
  return file;
 }finally{host.remove();ownedUrls.forEach(url=>URL.revokeObjectURL(url));}
}
