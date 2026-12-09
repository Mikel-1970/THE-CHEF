import { test, expect } from '@playwright/test';
import { mockBrowserAccount } from './fixtures/browser-account';

test.beforeEach(async ({ page }) => {
  await page.context().route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
});

test('first visit stays until the login form is opened', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  await page.goto('./');
  const splash = page.getByRole('main', { name: 'Acceso a ¡A la mesa!' });
  await expect(splash).toBeVisible();
  await expect(splash.locator('.welcome-character img')).toHaveAttribute('src', /avatars\/chef-man.png$/);
  await expect.poll(() => splash.locator('.welcome-character img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await page.clock.runFor(1400);
  const brand = await page.locator('.welcome-character').elementHandle();

  await page.clock.runFor(1100);
  await expect(splash).toBeVisible();
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeHidden();
  await page.clock.runFor(120000);
  await expect(splash).toBeVisible();
  expect(await brand!.evaluate(node => node.isConnected)).toBe(true);
  await expect(page.getByRole('button',{name:'Entrar',exact:true})).toBeHidden();
  await page.getByRole('button',{name:'Entrar con mi cuenta',exact:true}).click();
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible();
  await expect(page.getByPlaceholder('tu@correo.com', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Contraseña', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('animated entry and login render without clipping', async ({ page }, info) => {
  await page.goto('./');
  await expect(page.locator('.welcome-character')).toHaveCSS('opacity', '1');
  await expect(page.locator('.welcome-tagline')).toHaveCSS('opacity', '1');
  const image = await page.locator('.welcome-character .chef-avatar').boundingBox();
  const heading = await page.locator('.welcome-content h1').boundingBox();
  expect(image!.y + image!.height).toBeLessThanOrEqual(heading!.y);
  await page.screenshot({ path: info.outputPath('splash.png'), fullPage: true });
  await page.getByRole('button',{name:'Entrar con mi cuenta',exact:true}).click();
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible();
  await expect(page.locator('.welcome-fields')).toHaveCSS('opacity', '1');
  await expect(page.locator('.entry-primary')).toHaveCSS('opacity', '1');
  await page.screenshot({ path: info.outputPath('login.png'), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('registration is paused and account recovery remains available', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('Nuevas altas pausadas', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Regístrate', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Entrar con mi cuenta', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Crear cuenta', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: '¿Has olvidado la contraseña?', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Enviar enlace', exact: true })).toBeVisible();
});

test('login rejects invalid credentials and opens the app after valid credentials', async ({ page }) => {
  await mockBrowserAccount(page, { signedIn: false });
  await page.goto('./');
  await page.getByRole('button', { name: 'Entrar con mi cuenta', exact: true }).click();
  await page.getByLabel('Correo electrónico').fill('browser-test@example.test');
  await page.getByLabel('Contraseña', { exact: true }).fill('invalid-password');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByLabel('Contraseña', { exact: true }).fill('browser-test-password');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: '¿Quieres que ¡A la mesa! te enseñe la app?' })).toBeVisible();
  await page.getByRole('button', { name: 'Ahora no', exact: true }).click();
  await expect(page.getByRole('button', { name: '¿Qué comemos hoy? Abrir modo receta' })).toBeVisible();
});

test('avatar selected in settings persists into the next entry', async ({ page }) => {
  await mockBrowserAccount(page);
  await page.addInitScript(() => {
    sessionStorage.setItem('chef:home-greeted:v2','1');
    sessionStorage.setItem('chef:entry-tutorial:seen-session:v1', '1');
    sessionStorage.setItem('chef:tutorial:invite-dismissed-session:v2', '1');
  });
  await page.goto('./#/ajustes');
  await page.getByRole('button',{name:'Editar perfil',exact:true}).click();
  const saved = page.waitForResponse(response => response.url().endsWith('/rpc/save_user_state') && response.ok() && response.request().postDataJSON().p_state.settings.avatarEmoji === 'dachshund');
  await page.getByRole('button', { name: 'Elegir avatar Voldi', exact: true }).click();
  await saved;
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('chef:settings')!).avatarEmoji)).toBe('dachshund');
  await page.reload();
  await page.getByRole('button', { name: 'Editar perfil', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Elegir avatar Voldi', exact: true })).toHaveClass(/active/);
  const publicPage = await page.context().browser()!.newPage();
  await publicPage.goto('http://127.0.0.1:4175/');
  await expect(publicPage.locator('.welcome-character img')).toHaveAttribute('src', /chef-man\.png$/);
  await publicPage.close();
});

test('authenticated session goes directly to the requested route without splash or login', async ({ page }) => {
  await mockBrowserAccount(page);
  await page.addInitScript(() => {
    sessionStorage.setItem('chef:home-greeted:v2','1');
    sessionStorage.setItem('chef:entry-tutorial:seen-session:v1', '1');
  });
  await page.goto('./#/ajustes');
  await page.getByRole('button',{name:'Editar perfil',exact:true}).click();
  await expect(page.locator('.avatar-gallery')).toBeVisible();
  await expect(page.locator('.welcome-entry,.access-card')).toHaveCount(0);
  await expect(page.locator('.avatar-gallery img')).toHaveCount(16);
  await expect.poll(() => page.locator('.avatar-gallery img').evaluateAll(images => images.every(img => [1122,1448].includes((img as HTMLImageElement).naturalWidth)))).toBe(true);
});

test('reduced motion keeps manual entry without animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await expect(page.locator('.welcome-character')).toHaveCSS('animation-name', 'none');
  await page.getByRole('button',{name:'Entrar con mi cuenta',exact:true}).click();
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible();
});

test('invalid stored avatar safely defaults to El Chef', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('chef:settings', JSON.stringify({ avatarEmoji: 'unknown-avatar' })));
  await page.goto('./');
  await expect(page.locator('.welcome-character img')).toHaveAttribute('src', /chef-man.png$/);
});


test('home exposes pantry, photo and video, avatar menu and library categories', async ({ page }, info) => {
  await mockBrowserAccount(page);
  await page.addInitScript(() => {
    sessionStorage.setItem('chef:home-greeted:v2','1');
    sessionStorage.setItem('chef:entry-tutorial:seen-session:v1', '1');
    sessionStorage.setItem('chef:tutorial:invite-dismissed-session:v2', '1');
  });
  await page.goto('./');
  await expect(page.locator('.alm-primary-actions .alm-action-card')).toHaveCount(2);
  await expect(page.getByText('Crear tu receta', { exact:true })).toHaveCount(0);
  await expect(page.getByText('Abre la despensa', {exact:true})).toHaveCount(1);
  await expect(page.getByText('Foto/Video Receta', {exact:true})).toHaveCount(1);
  await expect(page.locator('.alm-quick-grid button')).toHaveCount(5);
  const categories = page.getByRole('region', { name: 'Categorías especiales' });
  await expect(categories.getByRole('button')).toHaveCount(3);
  await expect(categories.getByRole('button', { name: 'Abrir Alta cocina' })).toBeVisible();
  await page.getByRole('button',{name:'Abrir menú',exact:true}).click();
  await expect(page.locator('.chef-menu-grid')).not.toContainText('Despensa');
  await expect(page.locator('.chef-menu-grid')).toContainText('Lista de la compra');
  await page.getByRole('button',{name:'Cerrar menú de navegación'}).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({path:info.outputPath('home.png'),fullPage:true});
  await page.getByRole('button', { name:/Foto\/Video Receta/ }).click();
  await expect(page.getByRole('heading',{name:'Foto/Video Receta',exact:true})).toBeVisible();
});
