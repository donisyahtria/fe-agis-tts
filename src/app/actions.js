/**
 * TUJUAN: Menangani tombol Perbarui data yang meminta state terbaru dari backend.
 * DIPANGGIL DARI: components/navigation.js melalui tombol pada beberapa halaman konsultasi/dasbor.
 * TERHUBUNG KE: refreshData() menyelesaikan antrean simpan lalu mengambil /state; renderApp() menggambar hasilnya.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { refreshData } from '../services/sync.js';
import { syncStatus } from '../components/feedback.js';
import { renderApp } from './navigation.js';
/**
 * Konfirmasi jika textarea berisi teks, selesaikan simpan melalui refreshData(), ambil state terbaru, lalu render. Penggambaran ulang dapat mengosongkan input yang belum masuk state.
 */
export async function manualRefresh() {
  if (
    [...document.querySelectorAll('textarea')].some((input) => input.value.trim()) &&
    !confirm('Muat ulang data? Teks formulir yang belum dikirim akan dikosongkan.')
  )
    return;
  try {
    await refreshData();
    renderApp();
    syncStatus('Data diperbarui.');
  } catch (error) {
    syncStatus(error.message, 'error');
  }
}
