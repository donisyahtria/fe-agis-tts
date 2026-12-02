/**
 * TUJUAN: Mengambil data awal dan memilih halaman pertama sesuai session yang dikenali backend.
 * DIPANGGIL DARI: main.js saat startup; tombol Hubungkan ulang memanggilnya lagi jika startup gagal.
 * TERHUBUNG KE: services/sync.js mengambil /api/state; navigation.js meminta router menggambar halaman.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { renderApp } from './navigation.js';
import { appState } from './state.js';
import { syncStatus } from '../components/feedback.js';
import { query } from '../lib/dom.js';
import { refreshData } from '../services/sync.js';
/**
 * Ambil /state, pilih home/beranda/g-dasbor berdasarkan user, lalu render. Jika gagal, tampilkan status dan tombol mencoba ulang.
 */
async function bootstrap() {
  try {
    await refreshData();
    appState.view = appState.user
      ? appState.user.role === 'guru'
        ? 'g-dasbor'
        : 'beranda'
      : 'home';
    syncStatus(appState.user ? 'Terhubung ke akun ' + appState.user.name : 'Siap digunakan');
    renderApp();
  } catch (error) {
    renderApp();
    syncStatus(error.message, 'error');
    const button = document.createElement('button');
    button.textContent = 'Hubungkan ulang';
    button.onclick = bootstrap;
    query('#sync-status').appendChild(button);
  }
}
export { bootstrap };
