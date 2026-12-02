/**
 * TUJUAN: Menguji browser pada repo frontend tanpa mengimpor file dari repo backend.
 * DIPANGGIL DARI: npm run test:ui. Jalankan npm run dev:e2e di backend pada terminal terpisah dahulu.
 * TERHUBUNG KE: Vite memakai BACKEND_URL; fixture akun/pesan dibuat lewat HTTP oleh tests/e2e.
 */
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  use: { baseURL: 'http://localhost:5173', channel: 'msedge', headless: true },
  webServer: {
    // Jalankan Vite langsung agar Playwright dapat menghentikan proses server tanpa lapisan npm tambahan.
    command: 'node node_modules/vite/bin/vite.js',
    url: 'http://localhost:5173',
    timeout: 60000,
    reuseExistingServer: false,
    env: { BACKEND_URL: process.env.BACKEND_URL || 'http://127.0.0.1:3001' },
  },
});
