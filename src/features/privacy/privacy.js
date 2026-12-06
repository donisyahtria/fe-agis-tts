/** Privasi siswa: menjelaskan akses/cakupan penghapusan; riwayat persetujuan berasal dari layanan baru. */
import { renderApp } from '../../app/navigation.js';
import { appState, getCurrentStudent } from '../../app/state.js';
import { toast } from '../../components/feedback.js';
import { appShell, pageHeader } from '../../components/navigation.js';
import { label as L, safe, table, notice } from '../../components/resource-ui.js';
import { bindAction } from '../../lib/events.js';
import { requestApi } from '../../services/api.js';
import { flushChanges, refreshData } from '../../services/sync.js';
import { resource, resourceStatus, invalidateResources } from '../../services/resources.js';

/** Jangan menjanjikan penghapusan salinan tindak lanjut sampai layanan menyatakan dukungannya. */
function renderPrivacyPage() {
  const m = getCurrentStudent(),
    r = appState.capabilities.privacyV2 ? resource('/student/privacy') : null;
  const cascade = appState.capabilities.privacyCascade === true;
  return appShell(
    pageHeader(
      L('Privasi Saya', 'My Privacy'),
      L(
        'Pahami siapa yang melihat data dan atur izin berbagi melalui masing-masing fitur.',
        'Understand who can access data and manage sharing in each feature.',
      ),
    ) +
      `<section class="card"><h2>${L('Data dan akses', 'Data and access')}</h2><ul class="guide-steps"><li>${L('Rencana, jawaban kebiasaan, dan catatan pribadi tersedia untuk akunmu. Guru menerima konten yang kamu bagikan dan ringkasan kelas yang diizinkan.', 'Plans, habit answers, and private notes belong to your account. Counselors receive what you share and permitted class summaries.')}</li><li>${L('Pesan konsultasi menampilkan nama dan kelas. Refleksi yang dilampirkan ke pesan juga terkait identitas pengirim.', 'Consultation messages show your name and class. Attached reflections are also linked to the sender.')}</li><li>${L('Refleksi dari halaman refleksi menyamarkan nama; kelas dan isi tulisan masih dapat mengenalkanmu.', 'Reflections shared from the reflection page hide your name; the class and writing may still identify you.')}</li><li>${L('Persetujuan rekap kelas terpisah dari izin berbagi isi refleksi. Admin mengelola akun dan ringkasan layanan; pengelola teknis memiliki akses administrasi penyimpanan.', 'Consent for class summaries is separate from sharing reflection content. Administrators manage accounts and service totals; technical operators administer storage.')}</li></ul></section>` +
      (r
        ? `<section class="card section-gap"><h2>${L('Riwayat persetujuan', 'Consent history')}</h2>${resourceStatus(r)}${table(
            [L('Tujuan', 'Purpose'), L('Izin', 'Permission'), L('Waktu / versi', 'Time / version')],
            (r.data?.consents || []).map((c) => [
              safe(appState.language === 'en' ? c.purposeEn : c.purposeId),
              safe(c.allowed ? L('Diizinkan', 'Allowed') : L('Tidak diizinkan', 'Not allowed')),
              `${safe(c.recordedAt)} · ${safe(c.version)}`,
            ]),
          )}</section>`
        : '') +
      `<section class="card section-gap"><h2>${L('Hapus data belajar dan pesan', 'Clear study data and messages')}</h2><p>${m.notes.length} ${L('catatan', 'notes')} · ${m.outbox.length} ${L('pesan', 'messages')}</p>${notice(r?.data?.deleteScopeDescription ? L(r.data.deleteScopeDescription, r.data.deleteScopeDescriptionEn || r.data.deleteScopeDescription) : cascade ? L('Layanan mendukung penghapusan data belajar beserta salinan internal terkait sesuai cakupan yang dijelaskan. Akun tetap tersedia.', 'The service supports deleting study data and related internal copies within the stated scope. Your account remains available.') : L('Penghapusan saat ini mereset data belajar dan pesan. Kutipan yang sudah disalin guru ke Tindak Lanjut belum otomatis ikut dihapus; hubungi guru untuk menarik salinan tersebut. Akun tetap tersedia.', 'Deletion currently resets study data and messages. Excerpts copied into counselor follow-ups are not automatically removed; contact your counselor to withdraw those copies. Your account remains available.'))}<p class="muted">${L('Salinan yang sudah dibuat di luar aplikasi tidak ikut terhapus.', 'Copies made outside the application cannot be removed.')}</p><button class="btn d section-gap" ${bindAction('click', clearMyData)}>${L('Hapus data belajar dan pesan saya', 'Clear my study data and messages')}</button></section>`,
  );
}
/** Setelah konfirmasi: selesaikan simpan lama, hapus, kosongkan cache resource baru, kemudian muat state. */
async function clearMyData() {
  if (
    !confirm(
      L(
        'Hapus data belajar dan pesan sesuai cakupan yang dijelaskan? Akun tetap tersedia.',
        'Clear study data and messages within the stated scope? Your account will remain available.',
      ),
    )
  )
    return;
  try {
    await flushChanges();
    await requestApi('/student/data', { method: 'DELETE' });
    invalidateResources();
    await refreshData();
    renderApp();
    toast(L('Data belajar dan pesan dihapus.', 'Study data and messages cleared.'));
  } catch (error) {
    toast(error.message);
  }
}
export { renderPrivacyPage };
