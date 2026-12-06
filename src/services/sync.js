/**
 * TUJUAN: Mengantrekan penyimpanan data siswa/sekolah dan memuat state dari server.
 * DIPANGGIL DARI: bootstrap, aksi fitur, logout, dan main.js yang memasang listener browser.
 * TERHUBUNG KE: appState menyimpan data tampilan; api.js mengirim /state, /student, /school; feedback.js menampilkan status.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { appState, getCurrentStudent } from '../app/state.js';
import { syncStatus } from '../components/feedback.js';
import { requestApi } from './api.js';
// Revision data siswa dan sekolah terpisah; angka berasal dari backend dan naik setelah PUT berhasil.
let revision = 0;
let schoolRevision = 0;
// dirty=ada perubahan belum dikirim; saving=request simpan sedang berlangsung. Semuanya hanya di memori tab.
let dirty = false;
let saving = false;
let saveTimer = null;
let savePromise = null;
let saveError = null;
/**
 * Selesaikan antrean simpan sebelum GET /state. Ganti user/db dan revision hanya jika tidak ada perubahan baru selama request berlangsung; hasil true berarti state berhasil diganti.
 */
async function refreshData() {
  if (dirty || saving) await flushChanges();
  const result = await requestApi('/state');
  // Pengguna bisa mengedit saat GET berlangsung. Jangan timpa perubahan baru dengan respons yang lebih lama.
  if (dirty || saving) return false;
  appState.user = result.user;
  appState.db = result.db;
  appState.capabilities = result.capabilities || {};
  revision = result.revision;
  schoolRevision = result.schoolRevision;
  document.documentElement.lang = appState.language;
  return true;
}
/**
 * Tandai data sebagai dirty dan jadwalkan flushChanges setelah 300 ms. Panggilan berulang mereset waktu tunggu; ini belum berarti perubahan telah tersimpan.
 */
function saveChanges() {
  if (!['siswa', 'guru'].includes(appState.user?.role)) return;
  dirty = true;
  syncStatus(appState.language === 'id' ? 'Menyimpan perubahan…' : 'Saving…', 'pending');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => flushChanges().catch(() => {}), 300);
}
/**
 * Kirim antrean penyimpanan secara berurutan, memilih /student atau /school sesuai peran. Perubahan baru selama request akan diproses pada putaran berikutnya; kegagalan mempertahankan dirty.
 */
async function flushChanges() {
  clearTimeout(saveTimer);
  if (saving) {
    await savePromise;
    if (dirty) return flushChanges();
    return;
  }
  if (!dirty) {
    if (saveError) throw saveError;
    return;
  }
  // Konflik versi tidak boleh diam-diam ditimpa. Retry biasa juga tidak mengambil versi server terbaru.
  if (saveError?.status === 409) throw saveError;
  saving = true;
  savePromise = (async () => {
    // Perubahan saat request sebelumnya berjalan menyalakan dirty lagi dan dikirim pada putaran selanjutnya.
    while (dirty && appState.user) {
      dirty = false;
      const isTeacher = appState.user.role === 'guru';
      const body = isTeacher
        ? {
            revision: schoolRevision,
            classes: appState.db.classes,
            content: appState.db.content,
            follow: appState.db.follow,
            guruReminders: appState.db.guruReminders,
          }
        : {
            revision,
            data: getCurrentStudent(),
          };
      try {
        const result = await requestApi(isTeacher ? '/school' : '/student', {
          method: 'PUT',
          // Snapshot payload memisahkan data yang dikirim dari perubahan objek state berikutnya.
          body: structuredClone(body),
        });
        if (isTeacher) schoolRevision = result.revision;
        else revision = result.revision;
        saveError = null;
      } catch (error) {
        dirty = true;
        saveError = error;
        syncStatus(
          error.message,
          'error',
          error.status !== 409 ? () => retrySync().catch(() => {}) : undefined,
        );
        throw error;
      }
    }
    syncStatus(
      appState.language === 'id' ? 'Semua perubahan tersimpan' : 'All changes saved',
      'saved',
    );
  })();
  try {
    await savePromise;
  } finally {
    saving = false;
  }
}
/**
 * Pasang peringatan sebelum tab ditutup jika ada perubahan belum selesai dan coba simpan saat event online muncul. Listener ini tidak menyimpan antrean ke localStorage.
 */
function startSyncListeners() {
  window.addEventListener('beforeunload', (event) => {
    if (dirty || saving) {
      event.preventDefault();
      event.returnValue = '';
    }
  });
  // Event online mengizinkan percobaan lagi; koneksi server masih bisa gagal meskipun browser sudah online.
  window.addEventListener('online', () => {
    if (dirty) {
      saveError = null;
      flushChanges().catch(() => {});
    }
  });
}
/**
 * Hapus error yang tercatat lalu coba flush lagi. Ini tidak mengambil revision terbaru dan tidak menyelesaikan konflik versi dengan sendirinya.
 */
function retrySync() {
  saveError = null;
  return flushChanges();
}
export { refreshData, saveChanges, flushChanges, startSyncListeners, retrySync };
