import { icon } from '../../components/ui/icons.js';
import {
  studentPage,
  section,
  empty,
  badge,
  linkTo,
  discardAllStudentDrafts,
} from '../../components/student-workspace.js'; /** Privasi siswa: menjelaskan akses/cakupan penghapusan; riwayat persetujuan berasal dari layanan baru. */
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

  const topics = [
    [
      'user',
      L('Data pribadi', 'Personal data'),
      L(
        'Rencana, jawaban kebiasaan, dan catatan pribadi tersedia untuk akunmu.',
        'Plans, habit answers, and private notes belong to your account.',
      ),
    ],
    [
      'book-open',
      L('Data yang dibagikan', 'Shared data'),
      L(
        'Guru menerima konten yang kamu bagikan dan ringkasan kelas yang diizinkan. Pilihan berbagi berada pada setiap fitur.',
        'Counselors receive what you share and permitted class summaries. Sharing choices are available in each feature.',
      ),
    ],
    [
      'mail',
      L('Pesan konsultasi', 'Consultation messages'),
      L(
        'Pesan konsultasi menampilkan nama dan kelas. Refleksi yang dilampirkan ke pesan juga terkait identitas pengirim.',
        'Consultation messages show your name and class. Attached reflections are also linked to the sender.',
      ),
    ],
    [
      'shield-check',
      L('Refleksi mingguan', 'Weekly reflection'),
      L(
        'Refleksi dari halaman refleksi menyamarkan nama; kelas dan isi tulisan masih dapat mengenalkanmu.',
        'Reflections shared from the reflection page hide your name; the class and writing may still identify you.',
      ),
    ],
    [
      'circle-check',
      L('Persetujuan rekap kelas', 'Class summary consent'),
      L(
        'Persetujuan rekap kelas terpisah dari izin berbagi isi refleksi.',
        'Consent for class summaries is separate from sharing reflection content.',
      ),
    ],
    [
      'settings-2',
      L('Akses administrator dan pengelola teknis', 'Administrator and technical access'),
      L(
        'Admin mengelola akun dan ringkasan layanan; pengelola teknis memiliki akses administrasi penyimpanan.',
        'Administrators manage accounts and service totals; technical operators administer storage.',
      ),
    ],
  ];
  const access = `<div class="sw-privacy-topics">${topics.map(([glyph, title, description]) => `<section class="sw-privacy-topic"><h3>${icon(glyph)}${title}</h3><p>${description}</p></section>`).join('')}</div>`;
  const consent = r
    ? section(
        L('Riwayat persetujuan', 'Consent history'),
        resourceStatus(r) +
          (r.status === 'ready'
            ? (r.data?.consents || [])
                .map(
                  (c) =>
                    `<div class="sw-note"><h3>${safe(appState.language === 'en' ? c.purposeEn : c.purposeId)}</h3>${badge({ label: c.allowed ? L('Diizinkan', 'Allowed') : L('Tidak diizinkan', 'Not allowed'), tone: c.allowed ? 'success' : 'neutral' })}<p class="ds-help">${safe(c.recordedAt)} · ${L('versi', 'version')} ${safe(c.version)}</p></div>`,
                )
                .join('') ||
              empty(
                L('Belum ada riwayat persetujuan', 'No consent history yet'),
                L(
                  'Riwayat akan ditampilkan sesuai data layanan.',
                  'History is displayed from the service data.',
                ),
              )
            : ''),
      )
    : '';
  const scope = r?.data?.deleteScopeDescription
    ? L(
        r.data.deleteScopeDescription,
        r.data.deleteScopeDescriptionEn || r.data.deleteScopeDescription,
      )
    : cascade
      ? L(
          'Layanan mendukung penghapusan data belajar beserta salinan internal terkait sesuai cakupan yang dijelaskan. Akun tetap tersedia.',
          'The service supports deleting study data and related internal copies within the stated scope. Your account remains available.',
        )
      : L(
          'Penghapusan saat ini mereset data belajar dan pesan. Kutipan yang sudah disalin guru ke Tindak Lanjut belum otomatis ikut dihapus; hubungi guru untuk menarik salinan tersebut. Akun tetap tersedia.',
          'Deletion currently resets study data and messages. Excerpts copied into counselor follow-ups are not automatically removed; contact your counselor to withdraw those copies. Your account remains available.',
        );
  return studentPage(
    L('Privasi Saya', 'My Privacy'),
    L(
      'Pahami siapa yang melihat data dan atur izin berbagi melalui masing-masing fitur.',
      'Understand who can access data and manage sharing in each feature.',
    ),
    `<div class="sw-layout"><div>${section(L('Data dan akses', 'Data and access'), access)}${consent}</div><aside>${section(L('Akunmu', 'Your account'), `<dl class="sw-details-list"><div><dt>${L('Nama', 'Name')}</dt><dd>${safe(appState.user.name)}</dd></div><div><dt>Email</dt><dd>${safe(appState.user.email)}</dd></div><div><dt>${L('Kelas', 'Class')}</dt><dd>${safe(appState.user.cls || '—')}</dd></div></dl><p class="ds-help">${L('Bahasa, pengingat, profil, dan keluar akun tersedia melalui header atau Menu.', 'Language, reminders, profile, and sign out are available in the header or Menu.')}</p>`)}${section(L('Atur pilihan berbagi', 'Manage sharing choices'), `<p>${L('Pilihan tetap berada di setiap fitur dan hanya berlaku setelah kamu menyimpan.', 'Choices remain in each feature and apply only after you save.')}</p><div class="sw-actions sw-spaced">${linkTo('rangkum', L('Catatan belajar', 'Study notes'))}${linkTo('refleksi', L('Refleksi mingguan', 'Weekly reflection'))}${linkTo('kenali', L('Izin rekap kelas', 'Class summary consent'))}</div>`)}</aside></div>${section(L('Hapus data belajar dan pesan', 'Clear study data and messages'), `<p class="ds-muted">${m.notes.length} ${L('catatan', 'notes')} · ${m.outbox.length} ${L('pesan', 'messages')}</p><p class="sw-spaced">${safe(scope)}</p><p class="ds-help">${L('Salinan yang sudah dibuat di luar aplikasi tidak ikut terhapus.', 'Copies made outside the application cannot be removed.')}</p><div class="sw-spaced"><button class="btn d" ${bindAction('click', clearMyData)}>${L('Hapus data belajar dan pesan saya', 'Clear my study data and messages')}</button></div>`, { className: 'sw-danger' })}`,
    '',
    'privacy',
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
    discardAllStudentDrafts();
    renderApp();
    toast(L('Data belajar dan pesan dihapus.', 'Study data and messages cleared.'), {
      tone: 'success',
    });
  } catch (error) {
    toast(error);
  }
}
export { renderPrivacyPage };
