/**
 * TUJUAN: Mengatur pergantian halaman dan menjadi pintu bersama untuk menggambar ulang tampilan.
 * DIPANGGIL DARI: main.js memasang renderer; fitur dan komponen memanggil navigate() atau renderApp().
 * TERHUBUNG KE: appState.view dan focusTimer dari state.js; callback renderer mengarah ke router.js tanpa import balik.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { appState, focusTimer } from './state.js';
import { ADMIN_LOGIN_PATH, isAdminLoginPath, publicEntryView } from '../lib/entry-route.js';
import { homeForRole } from './access.js';
let renderPage;
/**
 * Terima callback renderer dari main.js dan simpan untuk renderApp(). Injeksi ini menghindari navigation mengimpor router yang sudah bergantung pada fitur.
 */
export function initializeNavigation(renderer) {
  renderPage = renderer;
  // Back/Forward pada URL login admin tetap mengikuti session dan pemeriksaan peran router.
  window.addEventListener('popstate', () => {
    navigate(
      isAdminLoginPath(location.pathname)
        ? publicEntryView(location.pathname)
        : homeForRole(appState.user?.role),
      { updateUrl: false },
    );
  });
}
/**
 * Minta renderer yang didaftarkan main.js menggambar ulang halaman aktif. Fungsi ini tidak mengirim data ke server.
 */
export function renderApp() {
  renderPage?.();
}
/**
 * Ganti view dan hentikan timer fokus. Hanya pintu masuk admin memakai path tersendiri;
 * ketika meninggalkan form admin (termasuk setelah login), URL kembali ke root aplikasi.
 */
export function navigate(v, { updateUrl = true, replace = false } = {}) {
  if (updateUrl) {
    const nextPath =
      v === 'login-admin'
        ? ADMIN_LOGIN_PATH
        : isAdminLoginPath(location.pathname)
          ? '/'
          : location.pathname;
    if (nextPath !== location.pathname)
      history[replace ? 'replaceState' : 'pushState'](
        null,
        '',
        nextPath + location.search + location.hash,
      );
  }
  appState.view = v;
  clearInterval(focusTimer.i);
  focusTimer.run = false;
  renderApp();
  scrollTo({
    top: 0,
    behavior: 'smooth',
  });
}
