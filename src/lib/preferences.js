/**
 * TUJUAN: Menyimpan/membaca preferensi browser dengan fallback jika localStorage tidak tersedia.
 * DIPANGGIL DARI: app/state.js membaca preferensi; i18n dan reminders menyimpannya.
 * TERHUBUNG KE: Key tts_lang untuk bahasa dan tts_notif_on untuk preferensi notifikasi; data belajar tetap disimpan lewat API.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
/**
 * Baca JSON dari localStorage key k; kembalikan default d jika key kosong, JSON rusak, atau akses storage ditolak browser.
 */
const loadPreference = (k, d) => {
  try {
    const v = localStorage.getItem(k);
    return v ? JSON.parse(v) : d;
  } catch (e) {
    return d;
  }
};
/**
 * Simpan nilai v sebagai JSON pada key k. Jika storage ditolak, abaikan kegagalannya agar aplikasi tetap berjalan dengan state saat ini.
 */
const savePreference = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {}
};
export { loadPreference, savePreference };
