import {test,expect} from './fixtures/browser-account';
import {chefLibrary} from '../src/data/library';
import {mockRecipes} from '../src/data/mockRecipes';
import {getMyRecipes} from '../src/services/recipeCatalog';

const curry=mockRecipes.find(recipe=>recipe.id==='pollo-curry-arroz')!;
const risotto=mockRecipes.find(recipe=>recipe.id==='risotto-setas')!;

test('Mis recetas excludes demo recipes unless saved or favorited and respects removals',()=>{
  const defaults=getMyRecipes([],[],[]);
  expect(defaults.map(recipe=>recipe.id)).toEqual(chefLibrary.map(recipe=>recipe.id));
  const personalized=getMyRecipes([curry.id],[risotto.id,curry.id],[chefLibrary[0].id]);
  expect(personalized.filter(recipe=>recipe.id===curry.id)).toHaveLength(1);
  expect(personalized.some(recipe=>recipe.id===risotto.id)).toBe(true);
  expect(personalized.some(recipe=>recipe.id===chefLibrary[0].id)).toBe(false);
});

test('home categories open the corresponding library filter with a representative photo', async ({ page }) => {
  for (const category of ['Alta cocina', 'Postres', 'Cócteles']) {
    await page.goto('./');
    const link = page.getByRole('button', { name: 'Abrir ' + category, exact: true });
    const image = link.getByRole('img');
    await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await link.click();
    await expect(page.getByLabel('Tipo de receta')).toHaveValue(category);
    expect(await page.locator('.library-photo-card').count()).toBeGreaterThan(0);
  }
});

test('missing photos stay neutral and a cached photo belongs to its own recipe', async ({ page }) => {
  await page.addInitScript(ids => localStorage.setItem('chef:saved-recipes', JSON.stringify(ids)), [curry.id, risotto.id]);
  await page.goto('./#/mis-recetas?tab=saved');
  const cards = page.locator('.library-photo-card');
  await expect(cards).toHaveCount(2);
  await expect(cards.locator('.recipe-photo-unavailable')).toHaveCount(2);

  await page.evaluate(async id => {
    const cache = await caches.open('chef-recipe-thumbnails-v1:' + localStorage.getItem('alm:active-account'));
    const photo = await fetch('/home-photo-recipe.png');
    if (!photo.ok) throw Error('Fixture photo unavailable');
    await cache.put('https://the-chef.local/recipe-thumbnails/' + id, photo);
  }, curry.id);
  await page.reload();
  const curryCard = cards.filter({ has: page.getByRole('button', { name: 'Abrir ' + curry.title, exact: true }) });
  await expect(curryCard.locator('img')).toHaveAttribute('src', /^blob:/);
  await expect.poll(() => curryCard.locator('img').evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(cards.locator('.recipe-photo-unavailable')).toHaveCount(1);
});

test('an empty library renders an empty state without inventing recipes', async ({ page }) => {
  await page.addInitScript(ids => localStorage.setItem('chef:removed-library-recipes:v1', JSON.stringify(ids)), chefLibrary.map(recipe => recipe.id));
  await page.goto('./#/mis-recetas');
  await expect(page.getByText('No hay recetas con estos filtros. Prueba otra categoría o cocina.')).toBeVisible();
  await expect(page.locator('.library-photo-card')).toHaveCount(0);
});
