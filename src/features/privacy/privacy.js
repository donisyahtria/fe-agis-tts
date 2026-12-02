/**
 * TUJUAN: Menjelaskan berbagi data dan menyediakan penghapusan data belajar/pesan siswa.
 * DIPANGGIL DARI: Router untuk privasi; tombol hapus memanggil clearMyData().
 * TERHUBUNG KE: DELETE /student/data langsung ke backend setelah flushChanges; refreshData mengambil keadaan kosong tanpa menghapus akun.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { renderApp } from '../../app/navigation.js';
import { appState, getCurrentStudent } from '../../app/state.js';
import { toast } from '../../components/feedback.js';
import { appShell, pageHeader } from '../../components/navigation.js';
import { translate } from '../../i18n/index.js';
import { bindAction } from '../../lib/events.js';
import { requestApi } from '../../services/api.js';
import { flushChanges, refreshData } from '../../services/sync.js';
/**
 * Tampilkan batas berbagi dan jumlah catatan/pesan milik siswa; tombol hapus mengarah ke clearMyData().
 */
function renderPrivacyPage() {
  const m = getCurrentStudent();
  return appShell(
    pageHeader(
      translate('navPrivasi'),
      appState.language === 'id' ? 'Atur catatan dan data belajarmu.' : 'Manage your study data.',
    ) +
      `<div class="card"><h3>🔒 ${appState.language === 'id' ? 'Data di akunmu' : 'Data in your account'}</h3><p style="margin:12px 0">${appState.language === 'id' ? 'Jadwal, checklist, kebiasaan, dan catatan pribadi disimpan di database dan hanya tersedia untuk akunmu melalui aplikasi. Guru BK dapat membaca pesan konsultasi serta catatan dan refleksi yang kamu bagikan. Pengelola teknis memiliki akses administrasi database.' : 'Schedules, habits, and private notes are stored in the database and accessible through your account. Counselors can read consultation messages and entries you share. Technical operators have database administration access.'}</p><p class="note">${appState.language === 'id' ? 'Nama pada refleksi disamarkan, tetapi kelas dan isi tulisan bisa membuatmu dikenali. Pesan konsultasi menampilkan nama dan kelas. Hapus catatan atau nonaktifkan berbagi refleksi untuk menariknya dari tampilan guru. Refleksi yang dilampirkan ke pesan merupakan salinan; hapus data belajar untuk menarik semua salinan di aplikasi.' : 'Shared reflections hide your name, but the class and writing may identify you. Messages include your name and class. Reflections attached to messages are copies; clear study data to remove all copies from the app.'}</p><p style="margin:12px 0">${m.notes.length} ${appState.language === 'id' ? 'catatan' : 'notes'} · ${m.outbox.length} ${appState.language === 'id' ? 'pesan' : 'messages'}</p><button class="btn d" ${bindAction(
        'click',
        function (event) {
          clearMyData();
        },
      )}>${appState.language === 'id' ? 'Hapus data belajar dan pesan saya' : 'Clear my study data and messages'}</button><p class="muted" style="margin-top:10px">${appState.language === 'id' ? 'Akun tetap tersedia. Data yang sudah dibaca atau disalin di luar aplikasi tidak ikut terhapus.' : 'Your account remains available. Copies outside this app cannot be removed.'}</p></div>`,
  );
}
/**
 * Setelah konfirmasi pengguna, tunggu antrean simpan lalu DELETE /student/data dan refresh/render. Akun serta session tetap tersedia.
 */
async function clearMyData() {
  if (
    !confirm(
      'Hapus semua jadwal, catatan, refleksi, progres, dan pesan konsultasi saya? Akun tetap tersedia.',
    )
  )
    return;
  try {
    await flushChanges();
    await requestApi('/student/data', {
      method: 'DELETE',
    });
    await refreshData();
    renderApp();
    toast('Data belajar dan pesan dihapus.');
  } catch (error) {
    toast(error.message);
  }
}
export { renderPrivacyPage };
