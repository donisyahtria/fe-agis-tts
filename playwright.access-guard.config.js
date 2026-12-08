/** QA11-05: only the fallback matrix/recovery checks across existing browser engines. */
import { defineConfig } from '@playwright/test';
import existing from './playwright.phase10.config.js';

export default defineConfig({
  ...existing,
  testMatch: ['access-guard.spec.js'],
  grep: /QA11-05/,
  outputDir: './test-results/access-guard-compatibility',
});
