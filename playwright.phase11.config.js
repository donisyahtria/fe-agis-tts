/** Existing real E2E suite with the Phase 11 local-only safety gate. */
import { defineConfig } from '@playwright/test';
import existing from './playwright.config.js';
export default defineConfig({
  ...existing,
  globalSetup: './scripts/phase-11-integration-gate.mjs',
});
