import {
  reflectionPrivacy,
  reviewReflectionButton,
} from '../../components/student-interactions.js';
import { presentLegacyValidation } from '../../components/student-validation.js';
import {
  studentPage,
  section,
  draft,
  discardStudentDraft,
} from '../../components/student-workspace.js';
import { checkbox, badge, button as uiButton } from '../../components/ui/components.js';
import { label as L } from '../../components/resource-ui.js';
/**
 * TUJUAN: Mengelola refleksi siswa serta menampilkan entri yang dibagikan kepada guru.
 * DIPANGGIL DARI: Router untuk refleksi dan g-refl.
 * TERHUBUNG KE: refl pada data siswa memakai saveChanges; daftar db.shared berasal dari /state; guru dapat menambahkan tindak lanjut lewat addFollow().
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { renderApp } from '../../app/navigation.js';
import { appState, getCurrentStudent } from '../../app/state.js';
import { toast } from '../../components/feedback.js';
import { appShell, pageHeader, staffEmpty } from '../../components/staff-workspace.js';
import { addFollow } from '../follow-up/follow-up.js';
import { translate } from '../../i18n/index.js';
import { escapeHtml, query } from '../../lib/dom.js';
import { bindAction } from '../../lib/events.js';
import { saveChanges } from '../../services/sync.js';
import { renderQuestionnaire } from '../questions/questions.js';
const reflectionQuestionsId = [
  'Strategi belajar apa yang berhasil minggu ini?',
  'Hambatan apa yang paling sering muncul?',
  'Satu perbaikan kecil apa yang akan kamu coba pekan depan?',
];
const reflectionQuestionsEn = [
  'Which study strategy worked well this week?',
  'What obstacle appeared most frequently?',
  'What one small improvement will you try next week?',
];
/**
 * Tampilkan tiga jawaban refl yang tersimpan atau isian kosong, berikut checkbox izin berbagi.
 */
function renderReflectionPage() {
  if (appState.capabilities.questionnairesV2) return renderQuestionnaire('reflection');
  const r = getCurrentStudent().refl || { a: ['', '', ''], share: false };
  const questions = appState.language === 'id' ? reflectionQuestionsId : reflectionQuestionsEn;
  return studentPage(
    translate('navRefleksi'),
    L(
      'Ambil jeda. Lihat yang berhasil, lalu pilih satu langkah berikutnya.',
      'Pause. Notice what worked, then choose your next small step.',
    ),
    `<div class="sw-read">${reflectionPrivacy()}${section(L('Jurnal pekan ini', 'This week’s journal'), draft(questions.map((question, i) => `<div class="sw-journal"><label for="r${i}">${i + 1}. ${question}</label><textarea id="r${i}" rows="5">${escapeHtml(r.a[i])}</textarea></div>`).join('') + `<div class="sw-consent">${badge({ label: !getCurrentStudent().refl ? L('Belum ada refleksi tersimpan', 'No saved reflection yet') : r.share ? L('Tersimpan sebagai dibagikan', 'Saved as shared') : L('Tersimpan sebagai pribadi', 'Saved as private'), icon: 'shield-check' })}${checkbox({ id: 'rsh', label: L('Bagikan refleksi ini ke guru BK (tanpa nama lengkap)', 'Share this reflection with school counselor (without full name)'), checked: r.share })}<p class="ds-help">${L('Pilihan berlaku setelah disimpan. Nama disamarkan; kelas dan isi tulisan masih mungkin dikenali. Lampiran refleksi pada pesan sebelumnya tidak ikut berubah.', 'Your choice applies after saving. Names are hidden; class and writing may still identify you. Reflection attachments in earlier messages remain unchanged.')}</p></div><div class="sw-spaced">${uiButton({ label: L('Simpan Refleksi', 'Save Reflection'), onClick: presentLegacyValidation(saveReflection, [{ messages: ['Isi minimal satu jawaban.', 'Enter at least one answer.'], fields: ['r0', 'r1', 'r2'] }]) })}</div>`, 'reflection'))}</div>`,
    reviewReflectionButton(),
    'reflection',
  );
}
/**
 * Wajibkan minimal satu jawaban, simpan tiga teks beserta share ke data siswa, lalu antrekan simpan. Salinan refleksi pada pesan terdahulu tidak diubah oleh fungsi ini.
 */
function saveReflection() {
  const m = getCurrentStudent();
  const a = [0, 1, 2].map((i) => query('#r' + i).value.trim());
  if (a.every((x) => !x))
    return toast(L('Isi minimal satu jawaban.', 'Enter at least one answer.'));
  m.refl = {
    a,
    share: query('#rsh').checked,
  };
  saveChanges();
  discardStudentDraft('reflection');
  renderApp();
  toast(L('Refleksi diperbarui.', 'Reflection queued for saving.'));
}
/**
 * Tampilkan db.shared yang sudah disaring backend untuk guru; tombol tindak lanjut meneruskan indeks entri ke addFollow().
 */
function renderSharedReflections() {
  return appShell(
    pageHeader(
      translate('gRefl'),
      appState.language === 'id'
        ? 'Hanya catatan dan refleksi yang dibagikan secara sukarela. Nama disamarkan; isi tulisan atau kelas mungkin masih dapat dikenali.'
        : 'Only voluntarily shared entries. Names are hidden; writing or class may still identify someone.',
    ) +
      (appState.db.shared
        .map(
          (s, i) =>
            `<article class="card mw-shared"><header class="mw-section-head"><h2>${escapeHtml(s.from)}</h2><span class="chip t">${L('Dibagikan kepada guru', 'Shared with counselor')}</span></header><p class="mw-shared-text">${escapeHtml(s.text)}</p><p class="ds-help">${L('Periode tidak disertakan pada entri ini. Izin berbagi kepada guru terpisah dari izin rekap kelas.', 'This entry does not include a period. Sharing with a counselor is separate from class aggregation consent.')}</p><button class="btn g sm" style="margin-top:10px" ${bindAction(
              'click',
              function (event) {
                addFollow(i);
              },
            )}>${appState.language === 'id' ? 'Tindak lanjut' : 'Follow up'}</button></article>`,
        )
        .join('') ||
        staffEmpty(
          L('Belum ada refleksi yang dibagikan', 'No shared reflections yet'),
          L(
            'Hanya entri yang diizinkan siswa dan tersedia melalui layanan yang tampil di sini.',
            'Only entries permitted by students and provided by the service appear here.',
          ),
        )),
  );
}
export { renderReflectionPage, renderSharedReflections };
