/**
 * TUJUAN: Menampilkan pesan singkat serta status penyimpanan/koneksi.
 * DIPANGGIL DARI: Bootstrap, layanan sync, dan aksi fitur.
 * TERHUBUNG KE: router memasang ulang pesan di dalam halaman. Status siap/koneksi hanya dibaca pembaca layar; tidak ada bubble melayang.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { appState } from '../app/state.js';
import { currentAccessOwner, subscribeAccessChanges } from '../services/access-state.js';
import { icon } from './ui/icons.js';
// Simpan referensi karena router mengganti isi #root; status/retry tidak boleh hilang saat render.
const statusElement = document.getElementById('sync-status');
let activeToast = null;
let toastOwner = null;
export function clearAccessFeedback() {
  activeToast?.remove();
  activeToast = null;
  toastOwner = null;
  statusElement.textContent = '';
  statusElement.dataset.state = 'ok';
  statusElement.setAttribute('aria-busy', 'false');
}
subscribeAccessChanges((change) => {
  if (['identity', 'session'].includes(change.type)) clearAccessFeedback();
  else if (change.type === 'resource') {
    activeToast?.remove();
    activeToast = null;
    toastOwner = null;
  }
});
const pageTarget = () =>
  document.querySelector('.main, .auth .card') || document.getElementById('root');

/** Dipanggil router setelah render. Hanya status simpan/error yang ditampilkan sebagai teks di halaman. */
function mountFeedback() {
  if (activeToast && toastOwner !== currentAccessOwner()) clearAccessFeedback();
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
function toast(m, { tone = m instanceof Error ? 'danger' : 'info' } = {}) {
  currentAccessOwner();
  // Request guards mark obsolete responses; their feedback must not follow a new account.
  if (m?.staleResponse) return;
  activeToast?.remove();
  const el = document.createElement('div');
  const kind = ['success', 'info', 'warning', 'danger'].includes(tone) ? tone : 'info';
  el.className = `toast cp-feedback ds-tone--${kind}`;
  el.setAttribute('role', kind === 'danger' ? 'alert' : 'status');
  el.innerHTML = icon(
    kind === 'success'
      ? 'circle-check'
      : kind === 'danger'
        ? 'circle-alert'
        : kind === 'warning'
          ? 'triangle-alert'
          : 'info',
  ).replace(/>\s+</g, '><');
  const text = document.createElement('span');
  text.textContent = m instanceof Error ? m.message : String(m ?? '');
  el.append(text);
  activeToast = el;
  toastOwner = currentAccessOwner();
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
  element.setAttribute('aria-busy', String(state === 'pending'));
  element.textContent = message;
  if (onRetry) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ds-button ds-button--ghost';
    button.textContent = appState.language === 'id' ? 'Coba lagi' : 'Retry';
    button.onclick = onRetry;
    element.appendChild(button);
  }
  mountFeedback();
}
export { toast, syncStatus, mountFeedback };
