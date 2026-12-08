/** Representative compatibility checks reuse existing behavioral assertions and isolated fixtures. */
import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/frontend',
  testMatch: [
    'public-auth.spec.js',
    'student-workspace.spec.js',
    'student-refinement.spec.js',
    'staff-workspace.spec.js',
    'component-interactions.spec.js',
    'responsive-accessibility.spec.js',
  ],
  grep: /existing .* authentication submits|public mobile navigation locks|auth retains native password|student dialogs lock|timer progress uses actual|notes keep plain text|daily blocks validate times|mobile inbox opens and returns|admin filter draft and focus survive|self-protection, read-only student|report export follows|reminder uses real 15-second|guide image zoom keeps|guide zoom region|08.1 .* user form presents/,
  outputDir: './test-results/phase-10-compatibility',
  workers: 1,
  timeout: 60000,
  use: { baseURL: 'http://127.0.0.1:5174', headless: true },
  projects: [
    { name: 'Edge', use: { browserName: 'chromium', channel: 'msedge' } },
    { name: 'Firefox', use: { browserName: 'firefox' } },
    { name: 'WebKit', use: { browserName: 'webkit' } },
  ],
  webServer: {
    command: 'node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5174 --strictPort',
    url: 'http://127.0.0.1:5174',
    reuseExistingServer: true,
  },
});
