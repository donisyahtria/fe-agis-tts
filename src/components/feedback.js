/**
 * TUJUAN: Menampilkan pesan singkat serta status penyimpanan/koneksi.
 * DIPANGGIL DARI: Bootstrap, layanan sync, dan aksi fitur.
 * TERHUBUNG KE: router memasang ulang pesan di dalam halaman. Status siap/koneksi hanya dibaca pembaca layar; tidak ada bubble melayang.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { appState } from '../app/state.js';
import { currentAccessOwner } from '../services/access-state.js';
// Simpan referensi karena router mengganti isi #root; status/retry tidak boleh hilang saat render.
const statusElement = document.getElementById('sync-status');
let activeToast = null;
export function clearAccessFeedback() {
  activeToast?.remove();
  activeToast = null;
  statusElement.textContent = '';
  statusElement.dataset.state = 'ok';
}
const pageTarget = () =>
  document.querySelector('.main, .auth .card') || document.getElementById('root');

/** Dipanggil router setelah render. Hanya status simpan/error yang ditampilkan sebagai teks di halaman. */
function mountFeedback() {
  const show =
    statusElement.dataset.state === 'error' ||
    (appState.user && ['pending', 'saved'].includes(statusElement.dataset.state));
  statusElement.classList.toggle('inline-status', Boolean(show));
  if (show) pageTarget()?.prepend(statusElement);
  else document.body.appendChild(statusElement);
  if (activeToast) {
    const target = document.querySelector('.modal .card') || pageTarget();
    target?.prepend(activeToast);
  }
}
/**
 * Tampilkan pesan singkat di dalam halaman/dialog selama 2,5 detik, tanpa overlay atau posisi fixed.
 */
function toast(m) {
  currentAccessOwner();
  activeToast?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = m;
  activeToast = el;
  mountFeedback();
  setTimeout(() => {
    el.remove();
    if (activeToast === el) activeToast = null;
  }, 2500);
}
/**
 * Perbarui teks dan data-state. Tombol retry tetap berada pada pesan error di halaman.
 */
function syncStatus(message, state = 'ok', onRetry) {
  currentAccessOwner();
  const element = statusElement;
  element.dataset.state = state;
  element.textContent = message;
  if (onRetry) {
    const button = document.createElement('button');
    button.textContent = appState.language === 'id' ? 'Coba lagi' : 'Retry';
    button.onclick = onRetry;
    element.appendChild(button);
  }
  mountFeedback();
}
export { toast, syncStatus, mountFeedback };
