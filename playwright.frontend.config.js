/** Tes frontend menggunakan transport fixture; tidak membutuhkan database/backend dan tidak mengubah data asli. */
import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/frontend',
  outputDir: './test-results/frontend',
  workers: 1,
  timeout: 60000,
  use: { baseURL: 'http://127.0.0.1:5174', channel: 'msedge', headless: true },
  webServer: {
    command: 'node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5174 --strictPort',
    url: 'http://127.0.0.1:5174',
    reuseExistingServer: true,
    timeout: 60000,
  },
});
