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
import { invalidateResources } from '../services/resources.js';
import { label as L } from '../components/resource-ui.js';
/**
 * Konfirmasi jika textarea berisi teks, selesaikan simpan melalui refreshData(), ambil state terbaru, lalu render. Penggambaran ulang dapat mengosongkan input yang belum masuk state.
 */
export async function manualRefresh() {
  if (
    [...document.querySelectorAll('textarea')].some((input) => input.value.trim()) &&
    !confirm(
      L(
        'Muat ulang data? Teks formulir yang belum dikirim akan dikosongkan.',
        'Refresh data? Unsent form text will be cleared.',
      ),
    )
  )
    return;
  try {
    if (!(await refreshData())) return;
    // Tombol global juga memperbarui resource baru, bukan hanya JSON /state lama.
    invalidateResources();
    renderApp();
    syncStatus(L('Data diperbarui.', 'Data refreshed.'));
    return true;
  } catch (error) {
    syncStatus(error.message, 'error');
    return error;
  }
}
