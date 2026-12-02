/**
 * TUJUAN: Menghasilkan nama hari berbahasa Indonesia dari tanggal formulir.
 * DIPANGGIL DARI: planner dan konsultasi saat membuat tugas/pengingat baru.
 * TERHUBUNG KE: Hasil menjadi field day; tanggal dan jam yang disimpan tetap field date/time terpisah.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
/**
 * Ubah YYYY-MM-DD menjadi nama hari Indonesia. Waktu 12:00 lokal menghindari perlakuan tanggal input sebagai tengah malam UTC.
 */
function dayName(value) {
  return new Date(value + 'T12:00:00').toLocaleDateString('id-ID', {
    weekday: 'long',
  });
}
export { dayName };
