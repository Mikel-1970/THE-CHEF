import {test,expect} from './fixtures/browser-account';
import {mockRecipes} from '../src/data/mockRecipes';
test.beforeEach(async({page})=>{
 await page.addInitScript(()=>{for(const key of ['chef:entry-tutorial:seen-session:v1','chef:tutorial:invite-dismissed-session:v2'])sessionStorage.setItem(key,'1')});
 await page.route('**/*',r=>{
 const path=new URL(r.request().url()).pathname;
 if(path.endsWith('/analyse-source'))return r.fulfill({json:{evidence:{
   title:'Arroz con verduras',summary:'Arroz visible. Cantidades desconocidas.',
   ingredients:[{name:'Arroz',evidence:'Visible',certainty:'observed'}],
   steps:[{instruction:'Cocer el arroz',evidence:'Preparación visible'}],
   statedQuantities:[],unknowns:['cantidad de arroz']
 }}});
 if(path.endsWith('/check-source'))return r.fulfill({json:{issues:[]}});
 if(path.endsWith('/chef-media/image'))return r.fulfill({json:{imageUrl:'/home-photo-recipe.png'}});
 if(path.endsWith('/transcribe'))return r.fulfill({json:{text:'Añade 200 gramos de arroz y cocina veinte minutos.'}});
 if(path.endsWith('/recipes-preview/suggest'))return r.fulfill({json:{proposals:[{id:'source',recipeId:'source',title:'Arroz con verduras',subtitle:'Arroz visible, sal propuesta.',emoji:'🍚',minutes:30,difficulty:'Fácil',usedIngredients:['Arroz'],missingIngredients:['Sal'],reason:'Fuente aportada'}]}});
 if(path.endsWith('/recipes-preview/generate'))return r.fulfill({json:{recipes:[{...mockRecipes[0],id:'ai-media-reviewed',title:'Arroz con verduras',source:{kind:'ai',label:'Prueba'}}]}});
 if(path.endsWith('/recipes-preview/import-source'))return r.fulfill({json:{url:'https://example.com/receta',html:'<article><h1>Arroz con verduras</h1><p>Ingredientes: 200 g de arroz, verduras y aceite.</p><p>Mezcla y cocina 20 minutos a fuego suave hasta que esté tierno.</p></article>'}});
 return new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.fallback();
 });
});
for(const source of ['foto','vídeo','enlace'])test(source+' only saves after explicit recipe generation',async({page},info)=>{
 await page.goto('./#/foto');
 if(source==='foto')await page.locator('input[type=file]').last().setInputFiles('public/home-photo-recipe.png');
 if(source==='enlace')await page.getByLabel('Enlace de vídeo o receta').fill('https://www.directoalpaladar.com/recetas-de-sopas-y-cremas/receta-de-gazpacho-andaluz-tradicional/amp');
 if(source==='vídeo')await page.locator('input[type=file]').last().setInputFiles('tests/fixtures/cooking-source.webm');
 const readStored=()=>page.evaluate(()=>Object.values(localStorage).join('').includes('ai-source-'));
 expect(await readStored()).toBe(false);
 if(source==='enlace'){
  await page.getByRole('button',{name:'Generar receta',exact:true}).click();
 }else{
  await page.getByRole('button',{name:'Analizar el plato',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Arroz con verduras',exact:true})).toBeVisible();
  expect(await readStored()).toBe(false);
  if(source==='vídeo')await expect(page.getByRole('status').filter({hasText:'fotogramas'})).toContainText('orden temporal');
  await page.screenshot({path:info.outputPath('identificacion.png'),fullPage:true});
  await page.getByRole('button',{name:'Sí, generar receta',exact:true}).click();
 }
 await page.getByRole('button',{name:'Conservar selección',exact:true}).click();
 await expect(page).toHaveURL(/receta\/ai-source-/);
 await expect(page.getByRole('heading',{name:'Arroz con verduras',exact:true})).toBeVisible();
 expect(await readStored()).toBe(true);
});
