/**
 * TUJUAN: Menampilkan pesan singkat serta status penyimpanan/koneksi.
 * DIPANGGIL DARI: Bootstrap, layanan sync, dan aksi fitur.
 * TERHUBUNG KE: toast membuat elemen sementara di body; syncStatus memperbarui #sync-status yang tetap berada di index.html.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { appState } from '../app/state.js';
/**
 * Tampilkan pesan teks m selama 2,5 detik; toast sebelumnya dihapus. Pesan fitur bisa muncul saat simpan masih mengantre: status final ada di #sync-status.
 */
function toast(m) {
  document.querySelectorAll('.toast').forEach((el) => el.remove());
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = m;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2500);
}
/**
 * Perbarui teks dan data-state pada #sync-status yang berada di luar #root. Tambahkan tombol retry hanya bila callback onRetry diberikan.
 */
function syncStatus(message, state = 'ok', onRetry) {
  const element = document.getElementById('sync-status');
  element.dataset.state = state;
  element.textContent = message;
  if (onRetry) {
    const button = document.createElement('button');
    button.textContent = appState.language === 'id' ? 'Coba lagi' : 'Retry';
    button.onclick = onRetry;
    element.appendChild(button);
  }
}
export { toast, syncStatus };
