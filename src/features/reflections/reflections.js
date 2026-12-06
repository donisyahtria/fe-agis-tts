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
import { appShell, pageHeader } from '../../components/navigation.js';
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
  const m = getCurrentStudent();
  const r = m.refl || {
    a: ['', '', ''],
    share: false,
  };
  const RQ = appState.language === 'id' ? reflectionQuestionsId : reflectionQuestionsEn;
  return appShell(
    pageHeader(
      translate('navRefleksi'),
      appState.language === 'id'
        ? 'Evaluasi diri singkat untuk menentukan perbaikan pekan depan.'
        : 'Short self-evaluation to plan improvements for next week.',
    ) +
      `<div class="card">${RQ.map((q, i) => `<label style="${i ? '' : 'margin-top:0'}">${i + 1}. ${q}</label><textarea id="r${i}">${escapeHtml(r.a[i])}</textarea>`).join('')}
    <label class="ck"><input type="checkbox" id="rsh" ${r.share ? 'checked' : ''}><span>${appState.language === 'id' ? 'Bagikan refleksi ini ke guru BK (tanpa nama lengkap)' : 'Share this reflection with school counselor (anonymously)'}</span></label>
    <button class="btn" ${bindAction('click', function (event) {
      saveReflection();
    })}>${appState.language === 'id' ? 'Simpan Refleksi' : 'Save Reflection'}</button></div>`,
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
            `<div class="card" style="margin-bottom:12px"><span class="chip t">${escapeHtml(s.from)}</span><p style="margin-top:8px;white-space:pre-wrap">${escapeHtml(s.text)}</p><button class="btn g sm" style="margin-top:10px" ${bindAction(
              'click',
              function (event) {
                addFollow(i);
              },
            )}>+ ${appState.language === 'id' ? 'Tindak lanjut' : 'Follow up'}</button></div>`,
        )
        .join('') || '<p class="muted">Belum ada refleksi yang dibagikan.</p>'),
  );
}
export { renderReflectionPage, renderSharedReflections };
