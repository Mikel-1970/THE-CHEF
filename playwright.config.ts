import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests', workers: process.env.CI ? 2 : 1,
  reporter: [['list'], ['json', { outputFile: 'test-results/results.json' }]],
  use: {
    baseURL: 'http://127.0.0.1:4175/',
    screenshot: 'only-on-failure',
    serviceWorkers: 'block',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'node node_modules/vite/bin/vite.js preview --mode browser-test --host 127.0.0.1 --port 4175 --strictPort',
    url: 'http://127.0.0.1:4175/',
  },
});
