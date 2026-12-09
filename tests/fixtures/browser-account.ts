import { test as base, type Page } from '@playwright/test';

const user = {
  id: '00000000-0000-4000-8000-000000000001',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'browser-test@example.test',
  user_metadata: {},
  app_metadata: {},
};

const storageKeys = {
  favorites: 'chef:favorites',
  savedRecipes: 'chef:saved-recipes',
  history: 'chef:history',
  settings: 'chef:settings',
  shoppingList: 'chef:shopping-list',
  activeSearch: 'chef:active-search',
  externalRecipes: 'the-chef:external-recipes:v1',
  librarySnapshots: 'the-chef:library-recipe-snapshots:v1',
  removedLibraryRecipeIds: 'chef:removed-library-recipes:v1',
  customDishTypes: 'chef:custom-dish-types:v1',
  recipeTypeOverrides: 'chef:recipe-type-overrides:v1',
  tipReviews: 'chef:tip-reviews:v2',
};

const access = { paid: true, plan: 'test', creditsRemaining: 100, billingEnabled: false };

export async function mockBrowserAccount(page: Page, { signedIn = true } = {}) {
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  const payload = Buffer.from(JSON.stringify({
    sub: user.id,
    session_id: '00000000-0000-4000-8000-000000000002',
    exp: expiresAt,
  })).toString('base64url');
  const session = {
    access_token: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.${payload}.fixture`,
    refresh_token: 'browser-test-refresh',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: expiresAt,
    user,
  };
  if (signedIn) await page.addInitScript(({ session }) => {
    if (location.hostname !== '127.0.0.1') return;
    localStorage.setItem('alm:active-account', session.user.id);
    if (!localStorage.getItem('sb-browser-backend-auth-token')) {
      localStorage.setItem('sb-browser-backend-auth-token', JSON.stringify(session));
    }
    sessionStorage.setItem('chef:entry-tutorial:seen-session:v1', '1');
    sessionStorage.setItem('chef:tutorial:invite-dismissed-session:v2', '1');
    sessionStorage.setItem('chef:home-greeted:v2', '1');
  }, { session });

  let revision = 0;
  let cloudState: Record<string, unknown> | undefined;
  await page.context().route('**/*', route =>
    new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await page.context().route('https://browser-backend.example.test/**', async route => {
    const path = new URL(route.request().url()).pathname;
    switch (path) {
      case '/auth/v1/user':
        return route.fulfill({ json: user });
      case '/auth/v1/token': {
        const { email, password } = route.request().postDataJSON();
        return email === user.email && password === 'browser-test-password'
          ? route.fulfill({ json: session })
          : route.fulfill({ status: 400, json: { code: 'invalid_credentials', msg: 'Invalid login credentials' } });
      }
      case '/rest/v1/rpc/ensure_user_profile':
        return route.fulfill({ json: {} });
      case '/rest/v1/rpc/get_access_status':
        return route.fulfill({ json: access });
      case '/rest/v1/rpc/save_user_state':
        cloudState = route.request().postDataJSON().p_state;
        revision += 1;
        return route.fulfill({ json: revision });
      case '/rest/v1/user_states': {
        cloudState ??= await route.request().frame().evaluate(keys =>
          Object.fromEntries(Object.entries(keys).flatMap(([field, key]) => {
            const value = localStorage.getItem(key);
            return value === null ? [] : [[field, JSON.parse(value)]];
          })), storageKeys);
        return route.fulfill({ json: [{ state: cloudState, revision }] });
      }
      case '/rest/v1/registered_catalog_recipes':
      case '/rest/v1/recipe_photos':
      case '/rest/v1/recipe_photo_choices':
        return route.fulfill({ json: [] });
      default:
        return route.abort();
    }
  });
}

export const test = base.extend({
  page: async ({ page }, use) => {
    await mockBrowserAccount(page);
    await use(page);
  },
});

export { expect } from '@playwright/test';
