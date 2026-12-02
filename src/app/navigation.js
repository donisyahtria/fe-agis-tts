/**
 * TUJUAN: Mengatur pergantian halaman dan menjadi pintu bersama untuk menggambar ulang tampilan.
 * DIPANGGIL DARI: main.js memasang renderer; fitur dan komponen memanggil navigate() atau renderApp().
 * TERHUBUNG KE: appState.view dan focusTimer dari state.js; callback renderer mengarah ke router.js tanpa import balik.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { appState, focusTimer } from './state.js';
let renderPage;
/**
 * Terima callback renderer dari main.js dan simpan untuk renderApp(). Injeksi ini menghindari navigation mengimpor router yang sudah bergantung pada fitur.
 */
export function initializeNavigation(renderer) {
  renderPage = renderer;
}
/**
 * Minta renderer yang didaftarkan main.js menggambar ulang halaman aktif. Fungsi ini tidak mengirim data ke server.
 */
export function renderApp() {
  renderPage?.();
}
/**
 * Ganti appState.view dengan nama halaman v, hentikan timer fokus yang sedang berjalan, render halaman, lalu gulir ke atas. Navigasi tidak mengubah URL/history browser.
 */
export function navigate(v) {
  appState.view = v;
  clearInterval(focusTimer.i);
  focusTimer.run = false;
  renderApp();
  scrollTo({
    top: 0,
    behavior: 'smooth',
  });
}
