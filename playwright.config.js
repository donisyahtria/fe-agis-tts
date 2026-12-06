/**
 * TUJUAN: Menguji browser pada repo frontend tanpa mengimpor file dari repo backend.
 * DIPANGGIL DARI: npm run test:ui. Jalankan npm run dev:e2e di backend pada terminal terpisah dahulu.
 * TERHUBUNG KE: Vite memakai BACKEND_URL; fixture akun/pesan dibuat lewat HTTP oleh tests/e2e.
 */
import { defineConfig } from '@playwright/test';

const port = Number(process.env.E2E_FRONTEND_PORT || 5173);
export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './test-results/e2e',
  workers: 1,
  use: { baseURL: `http://localhost:${port}`, channel: 'msedge', headless: true },
  webServer: {
    // Jalankan Vite langsung agar Playwright dapat menghentikan proses server tanpa lapisan npm tambahan.
    command: `node node_modules/vite/bin/vite.js --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    timeout: 60000,
    reuseExistingServer: !!process.env.E2E_REUSE_FRONTEND,
    env: { BACKEND_URL: process.env.BACKEND_URL || 'http://127.0.0.1:3001' },
  },
});
