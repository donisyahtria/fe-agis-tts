/**
 * TUJUAN: Utility memilih elemen DOM dan mengubah teks menjadi teks aman di dalam template HTML.
 * DIPANGGIL DARI: Komponen dan fitur yang membaca formulir atau menampilkan teks pengguna.
 * TERHUBUNG KE: query memakai document.querySelector; escapeHtml dipakai sebelum teks dinamis dimasukkan ke innerHTML.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
/**
 * Singkatan document.querySelector(s): mengambil elemen pertama yang cocok, atau null jika elemen tidak ada.
 */
const query = (s) => document.querySelector(s);
/**
 * Ubah karakter khusus menjadi entity HTML sebelum teks pengguna disisipkan ke template. Ini pelolosan teks/atribut, bukan pemeriksaan protokol URL.
 */
const escapeHtml = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[c],
  );
export { query, escapeHtml };
