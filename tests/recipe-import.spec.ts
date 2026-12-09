import {test,expect} from './fixtures/browser-account';
import type {Page} from '@playwright/test';
import {publicImportUrl} from '../server/importSource';
import {parseImportText,buildImportedRecipe} from '../src/services/recipeImport';
import {reviewPhotoProposal} from '../src/utils/photoIngredients';
import {jsPDF} from 'jspdf';
const text='Arroz sencillo\nComensales: 2\nIngredientes\n200 g de arroz\n400 ml de agua\nElaboración\n1. Cocer el arroz en el agua.';
test('import parser preserves missing fields and rejects invalid sources',()=>{const d=parseImportText(text);expect(d.servings).toBe('2');expect(d.prep).toBe('');expect(d.ingredients[0]).toEqual({name:'arroz',quantity:'200',unit:'g'});expect(()=>buildImportedRecipe(d)).toThrow();expect(buildImportedRecipe({...d,prep:'0',cook:'20'}).nutritionStatus).toBe('unavailable');for(const url of ['http://example.com','https://127.0.0.1','https://[::1]','https://a.local','https://user:pass@example.com','file:///x'])expect(()=>publicImportUrl(url)).toThrow();for(const url of ['https://www.youtube.com/watch?v=test','https://youtu.be/test','https://m.youtube.com/shorts/test','https://www.youtube-nocookie.com/embed/test'])expect(()=>publicImportUrl(url)).toThrow('YouTube');expect(publicImportUrl('https://example.com/receta').hostname).toBe('example.com');});
test('photo dessert rejects unexplained pantry seasonings but respects explicit user ingredients',()=>{const p={id:'x',recipeId:'x',title:'Tarta tatin con chantilly',subtitle:'Postre',emoji:'🍰',minutes:30,difficulty:'Fácil' as const,reason:'Foto',usedIngredients:['Manzana','Ajo','Pimienta'],missingIngredients:['Nata','Cebolla']};expect(reviewPhotoProposal(p).usedIngredients).toEqual(['Manzana']);expect(reviewPhotoProposal(p).missingIngredients).toEqual(['Nata']);expect(reviewPhotoProposal(p,'Lleva ajo').usedIngredients).toContain('Ajo');});
test.beforeEach(async({page})=>{await page.addInitScript(()=>{for(const k of ['chef:home-greeted:v2','chef:entry-tutorial:seen-session:v1','chef:tutorial:invite-dismissed-session:v2'])sessionStorage.setItem(k,'1')});await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.fallback());});

async function mockImportGeneration(page: Page) {
  const sources: string[] = [];
  const recipe = { ...buildImportedRecipe({...parseImportText(text), prep:'0', cook:'20'}), source: { kind: 'ai', label: 'Prueba' } };
  await page.route('**/recipes-preview/generate', route => {
    sources.push(route.request().postDataJSON().request.desireText);
    return route.fulfill({ json: { recipes: [recipe] } });
  });
  await page.route('**/chef-media/image', route =>
    route.fulfill({ json: { imageUrl: '/home-photo-recipe.png' } }));
  return sources;
}

test('link import preserves the published source and refuses insecure links', async ({ page }) => {
  const sources = await mockImportGeneration(page);
  let reads = 0;
  await page.route('**/recipes-preview/import-source', route => {
    reads++;
    const recipe = {
      '@type': 'Recipe', name: 'Arroz sencillo', recipeYield: '2',
      recipeIngredient: ['200 g de arroz', '400 ml de agua'],
      recipeInstructions: [{ '@type': 'HowToStep', text: 'Cocer el arroz en agua durante 20 minutos.' }],
      author: { name: 'Autor de prueba' },
    };
    return route.fulfill({ json: { url: 'https://example.com/receta', html: '<script type="application/ld+json">' + JSON.stringify(recipe) + '</script>' } });
  });
  await page.goto('./#/importar-receta');
  const input = page.getByLabel('Enlace de vídeo o receta');
  const submit = page.getByRole('button', { name: 'Generar receta desde enlace', exact: true });
  await input.fill('http://example.com/receta');
  await submit.click();
  await expect(page.getByRole('alert')).toContainText('Usa un enlace HTTPS público');
  expect(reads).toBe(0);
  await input.fill('https://example.com/receta');
  await submit.click();
  await expect(page).toHaveURL(/receta\/ai-import-/);
  expect(reads).toBe(1);
  expect(sources).toHaveLength(1);
  expect(sources[0]).toContain('Autor de prueba');
  await expect(page.getByRole('link', { name: 'Ver fuente' })).toHaveAttribute('href', 'https://example.com/receta');
});

test('pasted text is only sent after confirmation and the resulting recipe persists', async ({ page }) => {
  const sources = await mockImportGeneration(page);
  await page.goto('./#/importar-receta');
  await page.getByLabel('Texto de la receta', { exact: true }).fill(text);
  expect(sources).toHaveLength(0);
  await page.getByRole('button', { name: 'Generar receta desde texto', exact: true }).click();
  await expect(page).toHaveURL(/receta\/ai-import-/);
  expect(sources).toHaveLength(1);
  expect(sources[0]).toContain(text);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Arroz sencillo', exact: true })).toBeVisible();
  const snapshots = await page.evaluate(() => JSON.parse(localStorage.getItem('the-chef:library-recipe-snapshots:v1')!));
  expect(snapshots[0].nutritionStatus).toBe('unavailable');
});

test('PDF import sends extracted recipe text instead of the original file', async ({ page }) => {
  const sources = await mockImportGeneration(page);
  const pdf = new jsPDF();
  pdf.text(text.split('\n'), 20, 20);
  await page.goto('./#/importar-receta');
  await page.getByLabel('Archivo de receta', { exact: true }).setInputFiles({
    name: 'receta.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdf.output('arraybuffer')),
  });
  await expect(page).toHaveURL(/receta\/ai-import-/);
  expect(sources).toHaveLength(1);
  expect(sources[0]).toContain('200 g de arroz');
  expect(sources[0]).not.toMatch(/data:application\/pdf|%PDF-/);
});

test('all four social networks offer honest instructions', async ({ page }) => {
  await page.goto('./tests/fixtures/social-share.html?recipe=lib-001');
  await page.getByRole('button', { name: 'Compartir', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Compartir receta' });
  const preview = dialog.getByRole('img', { name: 'Tarjeta de Paella valenciana' });
  // The card is inserted above the network buttons once rendering finishes.
  await expect(preview).toBeVisible();
  await expect.poll(() => preview.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  for (const network of ['Instagram', 'Facebook', 'TikTok', 'X']) {
    const button = dialog.getByRole('button', { name: network, exact: true });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(dialog).toContainText('La publicación se confirma dentro de la red social.');
  }
});

