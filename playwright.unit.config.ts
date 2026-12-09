import { defineConfig } from '@playwright/test';
export default defineConfig({testDir:'./tests',testMatch:['preview-session.spec.ts','culinary-api.spec.ts','dish-categories.spec.ts'],workers:1,reporter:[['list'],['json',{outputFile:'../audit-unit-results.json'}]],outputDir:'../audit-unit-artifacts'});
