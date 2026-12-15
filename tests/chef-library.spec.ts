import {test,expect} from './fixtures/browser-account';
import {chefLibrary} from '../src/data/library';
import {validateRecipe} from '../src/services/recipeValidator';
import {getMockProposals} from '../src/services/mockRecommendationEngine';
import {recipeViolatesRestrictions} from '../src/services/restrictionGuard';
import {mockRecipes} from '../src/data/mockRecipes';
import fs from 'node:fs';
import {createHash} from 'node:crypto';

test('chef additions are attributed domestic adaptations with separate baking categories',()=>{
 const added=chefLibrary.filter(r=>/^lib-17[1-9]$|^lib-180$/.test(r.id));
 expect(added).toHaveLength(10);
 expect(added.filter(r=>r.libraryCategory==='Alta cocina')).toHaveLength(6);
 expect(added.filter(r=>r.libraryCategory==='Bizcochos, muffins y donuts')).toHaveLength(4);
 for(const r of added){expect(r.source?.label).toBeTruthy();if(r.source?.url)expect(new URL(r.source.url).protocol).toBe('https:');}
});

test('haute cuisine recipes can be found by title and open without AI', async ({ page }) => {
  let calls = 0;
  await page.route('**/recipes-preview/**', route => {
    calls++;
    return route.abort();
  });
  await page.goto('./#/mis-recetas');
  await page.getByLabel('Tipo de receta').selectOption('Alta cocina');
  await page.getByPlaceholder('Buscar recetas y cócteles…').fill('Coliflor tostada');
  await expect(page.locator('.library-photo-card')).toHaveCount(1);
  const title = 'Coliflor tostada, mascarpone, almendra y aceite de trufa';
  await page.getByRole('button', { name: 'Abrir ' + title, exact: true }).click();
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
  expect(calls).toBe(0);
});

test('every library item has a distinct lightweight thumbnail and detail image',()=>{
 const hashes=new Set<string>();
 for(const recipe of chefLibrary){for(const suffix of ['','_min']){const bytes=fs.readFileSync(`public/library/${recipe.id}${suffix}.webp`);expect(bytes.subarray(0,4).toString()).toBe('RIFF');expect(bytes.subarray(8,12).toString()).toBe('WEBP');expect(bytes.length).toBeGreaterThan(1000);expect(bytes.length).toBeLessThan(suffix?60000:220000);hashes.add(createHash('sha256').update(bytes).digest('hex'));}}
 expect(hashes.size).toBe(chefLibrary.length*2);
});

test('editorial catalogue has 244 complete unique recipes and explicit nutrition availability', () => {
  expect(chefLibrary).toHaveLength(244);
  expect(new Set(chefLibrary.map(recipe => recipe.id)).size).toBe(244);
  expect(new Set(chefLibrary.map(recipe => recipe.steps.map(step => step.instruction).join(' '))).size).toBe(244);
  expect(chefLibrary.filter(recipe => recipe.recipeKind === 'cocktail')).toHaveLength(20);
  expect(chefLibrary.filter(recipe => recipe.nutritionStatus === 'estimated')).toHaveLength(174);
  expect(chefLibrary.filter(recipe => recipe.nutritionStatus === 'unavailable')).toHaveLength(70);
  for (const recipe of chefLibrary) {
    expect(validateRecipe(recipe).errors, recipe.title).toEqual([]);
    expect(recipe.steps.length).toBeGreaterThanOrEqual(4);
    expect(recipe.ingredients.length).toBeGreaterThan(1);
    if (recipe.nutritionStatus === 'estimated') expect(recipe.nutritionPerServing!.kcal).toBeGreaterThan(0);
    else expect(recipe.nutritionPerServing).toBeUndefined();
  }
});
test('catalog selection respects cuisine, limits, exclusions and unknown dishes',()=>{
 const request={mode:'desire' as const,servings:5,cuisine:'Peruana',desireText:''};
 const results=getMockProposals(request,[],true);expect(results.length).toBeGreaterThan(0);
 for(const p of results)expect(chefLibrary.find(r=>r.id===p.recipeId)?.cuisine).toBe('Peruana');
 expect(getMockProposals({...request,maxMinutes:1},[],true)).toHaveLength(0);
 expect(getMockProposals({...request,desireText:'Un plato de unicornio con plutonio'},[],true)).toHaveLength(0);
 const vegan=getMockProposals({...request,cuisine:'Española',restrictions:['Vegana']},[],true);expect(vegan.length).toBeGreaterThan(0);
 for(const p of vegan){const r=chefLibrary.find(r=>r.id===p.recipeId)!;expect(recipeViolatesRestrictions(r,['Vegana'])).toBeUndefined();expect(r.ingredients.some(i=>/pollo|huevo|leche|jamón/.test(i.name))).toBe(false);}
 expect(recipeViolatesRestrictions(chefLibrary.find(r=>r.title==='Espaguetis a la carbonara')!,['Sin gluten'])).toBeTruthy();
 expect(recipeViolatesRestrictions(chefLibrary.find(r=>r.title==='Palak paneer')!,['Sin lácteos'])).toBeTruthy();
});
test.beforeEach(async({page})=>{await page.addInitScript(()=>{for(const key of ['chef:entry-tutorial:seen-session:v1','chef:tutorial:invite-dismissed-session:v2'])sessionStorage.setItem(key,'1')});});
test('general library includes personal recipes once and keeps saved and favorite views separate',async({page})=>{
 const own={...chefLibrary[0],id:'import-family',title:'Arroz de mi familia',cuisine:'Familiar',source:{kind:'user',label:'Receta familiar'}};
 await page.addInitScript(r=>{
  localStorage.setItem('the-chef:library-recipe-snapshots:v1',JSON.stringify([r]));
  localStorage.setItem('chef:saved-recipes',JSON.stringify([r.id,'lib-001']));
  localStorage.setItem('chef:favorites',JSON.stringify([r.id,'lib-002']));
 },own);
 await page.goto('./#/mis-recetas');
 await expect(page.locator('.library-tabs button')).toHaveText(['Favoritos','Historial']);
 await expect(page.locator('.library-photo-card')).toHaveCount(chefLibrary.length+1);
 await expect(page.getByRole('button',{name:'Abrir Arroz de mi familia',exact:true})).toBeVisible();
 await page.getByLabel('Filtrar por cocina').selectOption('');
 await page.goto('./#/mis-recetas?tab=all');
 await expect(page.locator('.library-photo-card')).toHaveCount(2);
 await expect(page.getByRole('button',{name:'Abrir Arroz del senyoret',exact:true})).toHaveCount(0);
 await page.locator('.library-tabs').getByRole('button',{name:'Favoritos',exact:true}).click();
 await expect(page.locator('.library-photo-card')).toHaveCount(2);
 await page.getByRole('button',{name:'Abrir menú',exact:true}).click();
 await expect(page.locator('.chef-menu-grid').getByRole('button',{name:'Favoritos',exact:true})).toHaveCount(1);
});
test('library filters, photo, servings and saved recipes work without AI',async({page},info)=>{
 let ai=0;await page.route('**/*',r=>{const url=new URL(r.request().url());if(url.hostname==='127.0.0.1')return r.continue();if(url.pathname.includes('/recipes-preview/')||url.pathname.includes('/chef-media/'))ai++;return r.fallback()});
 await page.goto('./#/mis-recetas');await expect(page.locator('.library-photo-card')).toHaveCount(chefLibrary.length);
 await page.screenshot({path:info.outputPath('library-home.png')});
 await page.getByLabel('Filtrar por cocina').selectOption('Peruana');await expect(page.locator('.library-photo-card')).toHaveCount(5);
 await page.getByLabel('Filtrar por cocina').selectOption('');await page.getByLabel('Tipo de receta').selectOption('Cócteles');await expect(page.locator('.library-photo-card')).toHaveCount(20);
 await page.getByLabel('Filtrar por alcohol').selectOption('no');await expect(page.locator('.library-photo-card')).toHaveCount(3);
 await page.getByLabel('Tipo de receta').selectOption('Todos');await page.getByPlaceholder('Buscar recetas y cócteles…').fill('Paella valenciana');await page.getByRole('button',{name:'Abrir Paella valenciana',exact:true}).click();
 await expect(page.locator('.recipe-complete-photo img')).toHaveAttribute('src',/lib-001\.webp(?:\?.*)?$/);
 await expect.poll(()=>page.locator('.recipe-complete-photo img').evaluate((e:HTMLImageElement)=>e.naturalWidth)).toBeGreaterThan(0);
 await page.getByRole('button',{name:'Ingredientes Lo que necesitas',exact:true}).click();await page.getByLabel('Comensales',{exact:true}).selectOption('5');await page.reload();
 await page.getByRole('button',{name:'Ingredientes Lo que necesitas',exact:true}).click();await expect(page.getByLabel('Comensales',{exact:true})).toHaveValue('5');await expect(page.getByRole('dialog')).toContainText('400 g');await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'Guardar en Mis recetas',exact:true}).click();await page.goto('./#/mis-recetas?tab=all');await expect(page.locator('.library-photo-card')).toHaveCount(1);
 expect(ai).toBe(0);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:info.outputPath('library-saved.png')});
});

test('history without a catalog match offers explicit generation and settings explain the policy',async({page})=>{
 let calls=0;await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='127.0.0.1')return r.continue();if(u.pathname.includes('/recipes-preview/'))calls++;return r.fallback()});
 await page.addInitScript(()=>localStorage.setItem('chef:history',JSON.stringify([{id:'old-search',kind:'search',createdAt:'2026-09-25T12:00:00Z',label:'Guiso de unicornio',mode:'desire',request:{mode:'desire',desireText:'Un guiso de unicornio',servings:4,generationMode:'ai'}}])));
 await page.goto('./#/mis-recetas?tab=history');await page.getByRole('button',{name:/Guiso de unicornio/}).click();await expect(page.getByRole('alert')).toContainText('biblioteca');await expect(page.getByRole('button',{name:'Crear receta con IA',exact:true})).toBeVisible();expect(calls).toBe(0);
 await page.goto('./#/ajustes');await expect(page.getByText('Biblioteca primero',{exact:true})).toBeVisible();await expect(page.getByLabel('Porcentaje de uso de IA')).toHaveCount(0);
});
test('duplicated proposals show one valid choice without generating automatically',async({page})=>{
 const calls:string[]=[];const recipe={...mockRecipes[0],id:'ai-zorplato',title:'Zorplato luminario qxv',description:'Receta generada al no haber alternativa similar.',source:{kind:'ai',label:'Prueba controlada'}};
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='127.0.0.1')return r.continue();if(u.pathname.endsWith('/recipes-preview/suggest')){calls.push('suggest');return r.fulfill({contentType:'application/json',body:JSON.stringify({proposals:[{id:'zorplato-proposal',recipeId:recipe.id,title:recipe.title,subtitle:recipe.description,emoji:'🍲',minutes:45,difficulty:'Fácil',usedIngredients:['zorplato'],missingIngredients:[],reason:'Crea zorplato luminario qxv porque no hay alternativa en biblioteca.'}]})})}if(u.pathname.endsWith('/recipes-preview/generate')){calls.push('generate');return r.fulfill({contentType:'application/json',body:JSON.stringify({recipes:[recipe]})})}if(u.pathname.endsWith('/chef-media/image')){calls.push('image');return r.fulfill({contentType:'application/json',body:JSON.stringify({imageUrl:'/library/lib-001.webp'})})}return r.fallback()});
 await page.goto('./#/antojo');await page.getByLabel('Tu petición').fill('Zorplato luminario qxv');await page.getByRole('button',{name:'Confirmar petición'}).click();await page.getByRole('button',{name:'Buscar receta',exact:true}).click();
 await expect(page.getByRole('button',{name:'Elegir Zorplato luminario qxv',exact:true})).toHaveCount(1);
 await expect(page.getByRole('status').filter({hasText:'Solo hemos encontrado una propuesta compatible'})).toBeVisible();
 expect(calls).toEqual(['suggest','suggest']);
});

test('another recipe uses AI only after clicking and keeps diners and cuisine',async({page})=>{
 const calls:string[]=[];let request:any;
 const recipe={...mockRecipes[0],id:'ai-library-alternative',title:'Arroz de verduras del chef',cuisine:'Española',source:{kind:'ai',label:'Prueba controlada'}};
 await page.route('**/*',r=>{const url=new URL(r.request().url());if(url.hostname==='127.0.0.1')return r.continue();if(url.pathname.endsWith('/recipes-preview/suggest')){calls.push('suggest');request=r.request().postDataJSON().request;return r.fulfill({contentType:'application/json',body:JSON.stringify({proposals:[{id:'alt-'+calls.length,recipeId:recipe.id+'-'+calls.length,title:calls.filter(call=>call==='suggest').length===1?recipe.title:'Arroz cremoso con setas de temporada',subtitle:'Una alternativa de arroz',emoji:'🍚',minutes:35,difficulty:'Fácil',usedIngredients:['arroz'],missingIngredients:[],reason:'Alternativa a la paella'}]})})}if(url.pathname.endsWith('/recipes-preview/generate')){calls.push('generate');return r.fulfill({contentType:'application/json',body:JSON.stringify({recipes:[recipe]})})}if(url.pathname.endsWith('/chef-media/image')){calls.push('image');return r.fulfill({contentType:'application/json',body:JSON.stringify({imageUrl:'/library/lib-001.webp'})})}return r.fallback()});
 await page.goto('./#/receta/lib-001?servings=5');await expect(page.getByRole('button',{name:'Crear otra con IA',exact:true})).toBeVisible();expect(calls).toEqual([]);
 await page.getByRole('button',{name:'Crear otra con IA',exact:true}).click();await page.getByRole('button',{name:'Elegir Arroz de verduras del chef',exact:true}).click();await expect(page).toHaveURL(/receta\/ai-library-alternative\?servings=5/);expect(request.cuisine).toBe('Española');expect(request.servings).toBe(5);expect(request.desireText).toMatch(/No repitas[^\n]*Paella valenciana/);expect(calls.filter(c=>c==='suggest')).toHaveLength(2);expect(calls.filter(c=>c==='generate')).toHaveLength(1);
});

test('reviewed library layout and menu keep every group accessible',async({page},info)=>{
 await page.goto('./#/mis-recetas');await expect(page.getByText('Revisar tips de cocina',{exact:true})).toHaveCount(0);
 await expect(page.locator('.library-tabs button')).toHaveCount(2);
 await page.getByLabel('Tipo de receta').selectOption('Cócteles');await expect(page.locator('.library-photo-card')).toHaveCount(20);
 await page.getByRole('button',{name:'Abrir menú',exact:true}).click();await expect(page.locator('.chef-menu-grid button')).toHaveText(['Inicio','Favoritos','Mis recetas','Técnicas','Lista de la compra','Ajustes','Tutorial']);
 await expect(page.getByRole('button',{name:'Mi plan de comidas',exact:true})).toHaveCount(0);await page.screenshot({path:info.outputPath('review-menu.png')});
});

test('history combines food filters, text and approximate dates',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('chef:history',JSON.stringify([
 {id:'recent',kind:'recipe',recipeId:'lib-001',label:'Paella valenciana',createdAt:new Date().toISOString()},
 {id:'old',kind:'recipe',recipeId:'lib-002',label:'Arroz del senyoret',createdAt:new Date(Date.now()-120*86400000).toISOString()},
 {id:'drink',kind:'recipe',recipeId:'lib-151',label:'Negroni',createdAt:new Date().toISOString()}
 ])));
 await page.goto('./#/mis-recetas?tab=history');await expect(page.locator('.history-card')).toHaveCount(3);
 await page.getByLabel('Tipo de receta').selectOption('Arroces');await expect(page.locator('.history-card')).toHaveCount(2);
 await page.getByLabel('Periodo del historial').selectOption('7');await expect(page.locator('.history-card')).toHaveCount(1);await expect(page.locator('.history-card')).toContainText('Paella');
 await page.getByPlaceholder('Buscar recetas y cócteles…').fill('negroni');await expect(page.locator('.history-card')).toHaveCount(0);
 await page.getByLabel('Tipo de receta').selectOption('Cócteles');await expect(page.locator('.history-card')).toHaveCount(1);
});

test('diners belong to ingredients and changing them does not request AI',async({page},info)=>{
 await page.goto('./#/receta/lib-001');await expect(page.getByLabel('Comensales',{exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Ingredientes Lo que necesitas',exact:true}).click();await page.getByLabel('Comensales',{exact:true}).selectOption('5');await expect(page.getByRole('dialog')).toContainText('400 g');
 await page.keyboard.press('Escape');await page.getByRole('button',{name:'Personalizar receta',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'Personalizar receta'});await expect(dialog.getByText('Comensales',{exact:true})).toHaveCount(0);await expect(dialog.getByText('Tiempo máximo',{exact:true})).toHaveCount(0);await expect(dialog.getByRole('button',{name:'Crear versión',exact:true})).toBeDisabled();
 await page.getByLabel('Cerrar personalización').click();await expect(page.locator('.nutrition-card')).toBeVisible();await expect(page.getByText('Cómo se estima la nutrición',{exact:true})).toHaveCount(0);await expect(page.locator('.library-nutrition-note')).toHaveCount(0);await page.screenshot({path:info.outputPath('review-recipe.png'),fullPage:true});
});

 test('custom types persist and recipes can be removed and restored',async({page},info)=>{
 await page.goto('./#/mis-recetas');
 await page.getByLabel('Tipo de receta',{exact:true}).selectOption('__add_type__');
 await expect(page.getByRole('dialog',{name:'Nuevo tipo de comida'})).toBeVisible();
 await page.getByLabel('Nombre del tipo').fill('Celebraciones');
 await page.getByText('Incluir recetas (opcional)',{exact:true}).click();
 await page.getByRole('checkbox',{name:'Paella valenciana',exact:true}).check();
 await page.getByRole('button',{name:'Guardar tipo',exact:true}).click();
 await expect(page.locator('.library-photo-card')).toHaveCount(1);
 await page.reload();await page.getByLabel('Tipo de receta').selectOption('Celebraciones');
 await expect(page.locator('.library-photo-card')).toHaveCount(1);
 await page.getByRole('button',{name:'Quitar Paella valenciana de Mis recetas',exact:true}).click();
 await page.getByRole('dialog',{name:'¿Quitar esta receta?'}).getByRole('button',{name:'Mover a la papelera',exact:true}).click();
 await expect(page.locator('.library-photo-card')).toHaveCount(0);
 await page.reload();await page.getByLabel('Tipo de receta').selectOption('Celebraciones');
 await expect(page.locator('.library-photo-card')).toHaveCount(0);
 await page.getByRole('button',{name:'Papelera (1)',exact:true}).click();
 await page.getByRole('region',{name:'Papelera de recetas'}).getByRole('checkbox',{name:'Paella valenciana',exact:true}).check();
 await page.getByRole('button',{name:'Restaurar seleccionadas',exact:true}).click();
 await expect(page.locator('.library-photo-card')).toHaveCount(1);
 await page.getByLabel('Cambiar tipo de Paella valenciana',{exact:true}).selectOption('Pastas y pizzas');
 await expect(page.locator('.library-photo-card')).toHaveCount(0);
 await page.reload();await page.getByLabel('Tipo de receta').selectOption('Pastas y pizzas');
 await expect(page.getByLabel('Cambiar tipo de Paella valenciana',{exact:true})).toHaveValue('Pastas y pizzas');
 await page.getByLabel('Tipo de receta').selectOption('Todos');
 await page.getByPlaceholder('Buscar recetas y cócteles…').fill('bacalao al pil pil');
 await expect(page.getByRole('button',{name:'Abrir Bacalao al pilpil',exact:true})).toBeVisible();
 await page.screenshot({path:info.outputPath('library-reordered.png'),fullPage:true});
 });

test('recipe nutrition and servings occupy the full row in a 75/25 ratio',async({page})=>{
 for(const width of [320,390,430,760]){
  await page.setViewportSize({width,height:900});
  await page.goto('./#/receta/lib-117?servings=4');
  const grid=page.locator('.recipe-nutrition-serving-grid');
  await expect(grid.locator('.nutrition-card')).toBeVisible();
  const geometry=await grid.evaluate(el=>{
    const nutrition=el.querySelector('.nutrition-card')!.getBoundingClientRect();
    const servings=el.querySelector('.alm-recipe-servings')!.getBoundingClientRect();
    const row=el.getBoundingClientRect(), parent=el.parentElement!;
    const p=parent.getBoundingClientRect(), style=getComputedStyle(parent);
    const available=p.width-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)-parseFloat(style.borderLeftWidth)-parseFloat(style.borderRightWidth);
    const buttons=Array.from(el.querySelectorAll('.alm-serving-stepper button')).map(b=>b.getBoundingClientRect());
    return {ratio:nutrition.width/(nutrition.width+servings.width),rowWidth:row.width,available,
      aligned:Math.abs(nutrition.top-servings.top)<2&&Math.abs(nutrition.height-servings.height)<2,
      buttonsFit:buttons.every(b=>b.left>=servings.left&&b.right<=servings.right),
      noOverflow:document.documentElement.scrollWidth<=innerWidth};
  });
  expect(geometry.ratio).toBeCloseTo(.75,2);
  expect(Math.abs(geometry.rowWidth-geometry.available)).toBeLessThan(3);
  expect(geometry.aligned).toBeTruthy();
  expect(geometry.buttonsFit).toBeTruthy();
  expect(geometry.noOverflow).toBeTruthy();
  await page.getByRole('button',{name:'Aumentar raciones'}).click();
  await expect(grid.locator('.alm-serving-stepper strong')).toHaveText('5');
  await page.getByRole('button',{name:'Reducir raciones'}).click();
  await expect(grid.locator('.alm-serving-stepper strong')).toHaveText('4');
 }
});

test('new photo compression reduces full photos and thumbnails with real browser encoding',async({page})=>{
 await page.goto('./#/mis-recetas');
 const ts=await import('typescript');
 const compiled=ts.transpileModule(fs.readFileSync('src/services/imageCompression.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const result=await page.evaluate(async code=>{
  const api:any={};new Function('exports',code)(api);
  const canvas=document.createElement('canvas');canvas.width=2400;canvas.height=1200;
  const context=canvas.getContext('2d')!;
  const gradient=context.createLinearGradient(0,0,2400,1200);gradient.addColorStop(0,'#e89434');gradient.addColorStop(1,'#194831');
  context.fillStyle=gradient;context.fillRect(0,0,2400,1200);
  const original=await new Promise<Blob>(resolve=>canvas.toBlob(blob=>resolve(blob!),'image/png'));
  const dimensions=async(blob:Blob)=>{const u=URL.createObjectURL(blob);try{const image=new Image();image.src=u;await image.decode();return [image.naturalWidth,image.naturalHeight]}finally{URL.revokeObjectURL(u)}};
  const full=await api.compressRecipePhoto(original),thumb=await api.compressRecipePhoto(original,true);
  let invalidRejected=false;try{await api.compressRecipePhoto(new Blob(['invalid'],{type:'image/png'}))}catch{invalidRejected=true}
  const small=new Blob([await thumb.arrayBuffer()],{type:thumb.type});
  const repeat=await api.compressRecipePhoto(small);
  return {full:await dimensions(full),thumb:await dimensions(thumb),sizes:[original.size,full.size,thumb.size],mime:full.type,invalidRejected,smallNotInflated:repeat.size<=small.size};
 },compiled);
 expect(result.full).toEqual([1024,512]);expect(result.thumb).toEqual([384,192]);
 expect(result.mime).toBe('image/webp');expect(result.sizes[1]).toBeLessThan(result.sizes[0]);expect(result.sizes[2]).toBeLessThan(result.sizes[1]);
 expect(result.invalidRejected).toBe(true);expect(result.smallNotInflated).toBe(true);
});
