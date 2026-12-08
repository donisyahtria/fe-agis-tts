/**
 * TUJUAN: Membuka dan menutup dialog terpisah dari #root aplikasi.
 * DIPANGGIL DARI: Panduan, form kelas baru, bantuan akun, dan alarm pengingat.
 * TERHUBUNG KE: openModal memasukkan HTML ke document.body lalu mountEvents memasang callback dari lib/events.js.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { query } from '../lib/dom.js';
import { mountEvents, currentActionTrigger } from '../lib/events.js';
import { closeActiveDialog } from './ui/interactions.js';
let returnFocus = null;
let savedOverflow;
let inertRoot = null;
let savedInert = false;
let restoreMainFocus = false;
/**
 * Buat overlay di document.body, isi kartu dengan HTML h, lalu mountEvents untuk aksi di dalamnya. Klik latar overlay menutup dialog.
 */
function openModal(
  h,
  { className = '', lockScroll = false, inertBackground = false, initialFocus } = {},
) {
  closeActiveDialog();
  closeModal();
  returnFocus = currentActionTrigger() || document.activeElement;
  restoreMainFocus = inertBackground;
  const m = document.createElement('div');
  m.className = `modal ${className}`.trim();
  if (lockScroll) {
    savedOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  m.id = 'md';
  if (inertBackground) {
    inertRoot = document.getElementById('root');
    savedInert = inertRoot?.inert || false;
    if (inertRoot) inertRoot.inert = true;
  }
  m.onclick = (e) => {
    if (e.target === m) closeModal();
  };
  m.innerHTML = `<div class="card fade">${h}</div>`;
  const card = m.firstElementChild;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.tabIndex = -1;
  const heading = card.querySelector('h2,h3');
  if (heading) {
    heading.id = 'dialog-title';
    card.setAttribute('aria-labelledby', heading.id);
  }
  m.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
    }
    if (event.key === 'Tab') {
      const elements = [
        ...card.querySelectorAll(
          'button:not(:disabled),input:not(:disabled):not([type="hidden"]),select:not(:disabled),textarea:not(:disabled),a[href],[tabindex]:not([tabindex="-1"])',
        ),
      ].filter((el) => el.getClientRects().length && el.tabIndex >= 0);
      if (!elements.length) {
        event.preventDefault();
        card.focus();
        return;
      }
      const first = elements[0],
        last = elements.at(-1);
      if (event.shiftKey && (document.activeElement === first || document.activeElement === card)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  document.body.appendChild(m);
  mountEvents(m);
  if (initialFocus === 'container') {
    card.focus({ preventScroll: true });
    card.scrollTop = 0;
  } else (card.querySelector(initialFocus || 'input,select,textarea,button') || card).focus();
}
/**
 * Hapus elemen #md jika ada. Ini tidak memanggil renderApp() atau menyimpan perubahan.
 */
function closeModal() {
  query('#md')?.remove();
  if (inertRoot) inertRoot.inert = savedInert;
  inertRoot = null;
  if (savedOverflow !== undefined) {
    document.body.style.overflow = savedOverflow;
    savedOverflow = undefined;
  }
  if (returnFocus?.isConnected) returnFocus.focus();
  else if (restoreMainFocus) {
    const fallback = query('.cp-main h1') || query('.cp-main');
    if (fallback) {
      fallback.tabIndex = -1;
      fallback.focus({ preventScroll: true });
    }
  }
  restoreMainFocus = false;
  returnFocus = null;
}
export { openModal, closeModal };
