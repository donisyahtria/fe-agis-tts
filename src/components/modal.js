/**
 * TUJUAN: Membuka dan menutup dialog terpisah dari #root aplikasi.
 * DIPANGGIL DARI: Panduan, form kelas baru, bantuan akun, dan alarm pengingat.
 * TERHUBUNG KE: openModal memasukkan HTML ke document.body lalu mountEvents memasang callback dari lib/events.js.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { query } from '../lib/dom.js';
import { mountEvents } from '../lib/events.js';
/**
 * Buat overlay di document.body, isi kartu dengan HTML h, lalu mountEvents untuk aksi di dalamnya. Klik latar overlay menutup dialog.
 */
function openModal(h) {
  const m = document.createElement('div');
  m.className = 'modal';
  m.id = 'md';
  m.onclick = (e) => {
    if (e.target === m) closeModal();
  };
  m.innerHTML = `<div class="card fade">${h}</div>`;
  document.body.appendChild(m);
  mountEvents(m);
}
/**
 * Hapus elemen #md jika ada. Ini tidak memanggil renderApp() atau menyimpan perubahan.
 */
function closeModal() {
  query('#md')?.remove();
}
export { openModal, closeModal };
