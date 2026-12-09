import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const browserTest = mode === 'browser-test';
  const isHostedPreview = true;
  const base = '/';
  const buildCommit = env.CF_PAGES_COMMIT_SHA || env.GITHUB_SHA || '';
  const buildBranch = env.CF_PAGES_BRANCH || env.GITHUB_REF_NAME || '';

  return {
    base,
    build: browserTest ? {
      outDir: 'dist-browser-test',
      rollupOptions: { input: ['index.html', 'tests/fixtures/social-share.html'] },
    } : undefined,
    server: { allowedHosts: ['terminal.local'] },
    define: {
      ...(browserTest ? {
        'import.meta.env.VITE_SUPABASE_URL': JSON.stringify('https://browser-backend.example.test'),
        'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify('browser-test-public-key'),
        'import.meta.env.VITE_RECIPE_API_URL': JSON.stringify('https://browser-backend.example.test/functions/v1'),
        'import.meta.env.VITE_RECIPE_API_KEY': JSON.stringify('browser-test-public-key'),
      } : {}),
      __PRIVATE_PREVIEW__: JSON.stringify(isHostedPreview),
      __BUILD_COMMIT__: JSON.stringify(buildCommit),
      __BUILD_BRANCH__: JSON.stringify(buildBranch)
    },
    plugins: [
      react(),
      ...(buildCommit && buildBranch ? [{
        name: 'cloudflare-preview-version',
        generateBundle() {
          this.emitFile({
            type: 'asset',
            fileName: 'version.json',
            source: JSON.stringify({ commit: env.CF_PAGES_COMMIT_SHA, branch: env.CF_PAGES_BRANCH }, null, 2) + '\n'
          });
        }
      }] : []),
      VitePWA({
        registerType: 'autoUpdate',
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.js',
        injectManifest: { injectionPoint: undefined },
        includeAssets: ['favicon.svg', 'home-pantry.jpg', 'home-desire.jpg'],
        manifest: {
          name: '¡A la mesa! · Cocina inteligente',
          short_name: 'A la mesa',
          description: '¿Qué comemos hoy? Recetas, despensa, foto/vídeo y cocina paso a paso.',
          theme_color: '#fbf7ee',
          background_color: '#fbf7ee',
          display: 'standalone',
          orientation: 'portrait-primary',
          scope: base,
          start_url: base,
          lang: 'es',
          icons: [
            { src: `${base}favicon.svg`, sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }
          ]
        }
      })
    ]
  };
});
