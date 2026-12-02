/**
 * TUJUAN: Konfigurasi alat pengembangan/build frontend, dijalankan oleh Node saat Vite dipanggil.
 * DIPANGGIL DARI: Script dev/build/preview pada package.json repo frontend.
 * TERHUBUNG KE: Proxy /api memakai BACKEND_URL (default port 3001); hasil build berada di dist/.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  // BACKEND_URL dibaca hanya oleh konfigurasi Node/Vite, tidak dibundel ke kode browser.
  const env = loadEnv(mode, process.cwd(), '');
  const backendUrl = process.env.BACKEND_URL || env.BACKEND_URL || 'http://127.0.0.1:3001';
  const proxy = { '/api': { target: backendUrl, changeOrigin: false } };
  return {
    server: {
      host: 'localhost',
      port: 5173,
      // Gagal jika 5173 terpakai supaya origin tidak diam-diam berganti dan ditolak backend.
      strictPort: true,
      // Pertahankan header Origin asli agar backend dapat membandingkannya dengan APP_ORIGIN.
      proxy,
    },
    // Preview hasil build lokal juga bisa mengakses backend; Vercel memakai vercel.json tersendiri.
    preview: { host: 'localhost', port: 5173, strictPort: true, proxy },
  };
});
