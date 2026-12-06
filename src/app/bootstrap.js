/**
 * TUJUAN: Mengambil data awal dan memilih halaman pertama sesuai session yang dikenali backend.
 * DIPANGGIL DARI: main.js saat startup; tombol Hubungkan ulang memanggilnya lagi jika startup gagal.
 * TERHUBUNG KE: services/sync.js mengambil /api/state; navigation.js meminta router menggambar halaman.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { renderApp, navigate } from './navigation.js';
import { appState } from './state.js';
import { syncStatus } from '../components/feedback.js';
import { query } from '../lib/dom.js';
import { refreshData } from '../services/sync.js';
import { homeForRole } from './access.js';
import { publicEntryView, isPublicInfoPath } from '../lib/entry-route.js';
/**
 * Ambil /state, pilih home/beranda/g-dasbor berdasarkan user, lalu render. Jika gagal, tampilkan status dan tombol mencoba ulang.
 */
async function bootstrap() {
  try {
    await refreshData();
    const initialView =
      appState.user && !isPublicInfoPath(location.pathname)
        ? homeForRole(appState.user.role)
        : publicEntryView(location.pathname);
    syncStatus(
      appState.user
        ? (appState.language === 'id' ? 'Terhubung ke akun ' : 'Connected as ') + appState.user.name
        : appState.language === 'id'
          ? 'Siap digunakan'
          : 'Ready to use',
    );
    navigate(initialView, { replace: true });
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
