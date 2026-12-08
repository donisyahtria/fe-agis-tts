import {
  reflectionPrivacy,
  studentResourceStatus,
  reviewReflectionButton,
} from '../../components/student-interactions.js';
import {
  studentPage,
  section,
  empty,
  draft,
  discardStudentDraft,
} from '../../components/student-workspace.js';
import { badge } from '../../components/ui/components.js';
/** Guru mengelola pertanyaan berversi; siswa menjawab versi yang diterima dari layanan questionnaire. */
import { appState } from '../../app/state.js';
import { renderApp } from '../../app/navigation.js';
import {
  appShell,
  pageHeader,
  staffDraft,
  staffFilters,
  staffRefresh,
} from '../../components/staff-workspace.js';
import { subscribeAccessChanges } from '../../services/access-state.js';
import { openEditor } from '../../components/editor.js';
import {
  label as L,
  safe,
  input,
  select,
  button,
  table,
  notice,
} from '../../components/resource-ui.js';
import {
  resource,
  resourceStatus,
  writeResource,
  invalidateResources,
} from '../../services/resources.js';
import { bindAction } from '../../lib/events.js';
import { toast } from '../../components/feedback.js';
const kindOptions = () => [
  ['habit', L('Kebiasaan belajar', 'Study habits')],
  ['reflection', L('Refleksi', 'Reflection')],
];
let selectedKind = 'habit';
subscribeAccessChanges((change) => {
  if (['identity', 'session'].includes(change.type)) {
    selectedKind = 'habit';
    needsClass = '';
    needsFrom = '';
    needsTo = '';
  }
});
const questionText = (q) => (appState.language === 'en' ? q.textEn || q.textId : q.textId);

/** Perubahan pertanyaan dikirim ke server sebagai versi baru; jawaban lama tidak ditafsir ulang oleh browser. */
function editQuestion(q = {}) {
  openEditor(
    q.id ? L('Edit pertanyaan', 'Edit question') : L('Tambah pertanyaan', 'Add question'),
    select('kind', L('Kelompok', 'Group'), kindOptions(), q.kind || selectedKind) +
      input(
        'textId',
        L('Pertanyaan bahasa Indonesia', 'Indonesian question'),
        q.textId,
        'text',
        'required maxlength="500"',
      ) +
      input(
        'textEn',
        L('Pertanyaan bahasa Inggris', 'English question'),
        q.textEn,
        'text',
        'required maxlength="500"',
      ) +
      input('order', L('Urutan', 'Order'), q.order ?? 1, 'number', 'required min="1" max="100"'),
    (data) =>
      writeResource(
        '/teacher/questions' + (q.id ? '/' + encodeURIComponent(q.id) : ''),
        q.id ? 'PATCH' : 'POST',
        { ...data, order: Number(data.order) },
      ),
  );
}
export function renderQuestionsPage() {
  const r = resource('/teacher/questions?kind=' + selectedKind);
  return appShell(
    pageHeader(
      L('Kelola Pertanyaan', 'Manage Questions'),
      L(
        'Pertanyaan aktif digunakan pada isian siswa. Perubahan perlu mempertahankan versi jawaban sebelumnya.',
        'Active questions are shown to students. Changes must preserve earlier response versions.',
      ),
      button(
        L('Tambah pertanyaan', 'Add question'),
        () => editQuestion(),
        '',
        r.status !== 'ready' ? 'disabled' : '',
      ),
    ) +
      `<form class="filters" ${bindAction('change', function () {
        selectedKind = new FormData(this).get('kind');
        renderApp();
      })}>${select('kind', L('Kelompok pertanyaan', 'Question group'), kindOptions(), selectedKind)}</form>` +
      resourceStatus(r) +
      (r.status === 'ready'
        ? `<div class="card">${table(
            [
              L('Urutan', 'Order'),
              L('Pertanyaan', 'Question'),
              L('Versi', 'Version'),
              L('Status', 'Status'),
              L('Aksi', 'Actions'),
            ],
            (r.data?.items || []).map((q) => [
              safe(q.order),
              `${safe(questionText(q))}<p class="muted">${safe(appState.language === 'en' ? q.textId : q.textEn)}</p>`,
              safe(q.version),
              safe(q.active ? L('Aktif', 'Active') : L('Nonaktif', 'Inactive')),
              `<div class="page-tools">${button(L('Edit', 'Edit'), () => editQuestion(q))}${button(
                q.active ? L('Nonaktifkan', 'Deactivate') : L('Aktifkan', 'Activate'),
                async () => {
                  try {
                    await writeResource('/teacher/questions/' + encodeURIComponent(q.id), 'PATCH', {
                      active: !q.active,
                    });
                    renderApp();
                  } catch (e) {
                    toast(e);
                  }
                },
                q.active ? 'd' : 'g',
              )}</div>`,
            ]),
          )}<p class="ds-help">${L('Pengelolaan berlaku untuk pertanyaan sekolah ini. Versi jawaban terdahulu tetap mengikuti instrumen saat dijawab; tidak ada tindakan hapus pertanyaan.', 'Management applies to this school’s questions. Earlier answers retain the instrument version used at submission; questions cannot be deleted here.')}</p></div>`
        : ''),
  );
}

/** Form siswa menyertakan ID pertanyaan dan versi, bukan hanya indeks array yang mudah bergeser. */
export function renderQuestionnaire(kind) {
  const r = resource('/questionnaires?kind=' + kind),
    set = r.data;
  const title =
    kind === 'habit'
      ? L('Kenali Kebiasaan Belajar', 'Understand Your Study Habits')
      : L('Refleksi dan Evaluasi', 'Reflection and Evaluation');
  if (r.status !== 'ready')
    return studentPage(
      title,
      L(
        'Jawabanmu menjadi bahan refleksi, bukan diagnosis atau peringkat.',
        'Your answers support reflection, not diagnosis or rankings.',
      ),
      studentResourceStatus(r),
      '',
      kind,
    );
  const questions = set.questions || [],
    answers = set.answers || [];
  const feedback =
    kind === 'habit' && answers.length
      ? section(
          L('Satu kebiasaan yang bisa dilatih', 'One habit to practice'),
          `<ul class="guide-steps">${
            questions
              .filter((q) => Number(answers.find((a) => a.questionId === q.id)?.value) < 3)
              .map((q) => `<li>${safe(questionText(q))}</li>`)
              .join('') ||
            `<li>${L('Pertahankan kebiasaan yang sudah membantu dan sesuaikan bila keadaan berubah.', 'Keep the habits that help you and adjust when circumstances change.')}</li>`
          }</ul><p>${L('Pilih satu langkah kecil untuk target harianmu. Ini saran refleksi, bukan penilaian kemampuan.', 'Choose one small step for your daily goal. This is a reflection prompt, not an assessment of ability.')}</p>`,
        )
      : '';
  const previous = set.previousResponse
    ? section(
        L('Jawaban versi sebelumnya', 'Previous response'),
        `${notice(L('Pertanyaan sudah berubah. Isi jawaban untuk versi terbaru; jawaban sebelumnya ditampilkan dengan teks aslinya di bawah.', 'The questions have changed. Answer the latest version; your previous answers are shown below with their original wording.'))}<details><summary>${L('Jawaban versi sebelumnya', 'Previous response')} (${safe(set.previousResponse.version)})</summary><dl class="sw-details-list">${set.previousResponse.answers.map((a) => `<div><dt>${safe(questionText(a))}</dt><dd>${safe(a.value)}</dd></div>`).join('')}</dl></details>`,
      )
    : '';
  const form = !questions.length
    ? empty(
        L('Belum ada pertanyaan aktif.', 'No active questions yet.'),
        L(
          'Pertanyaan yang disediakan guru akan muncul di sini.',
          'Questions provided by your counselor will appear here.',
        ),
      )
    : `<form ${bindAction('submit', async function (event) {
        event.preventDefault();
        const submit = this.querySelector('[type=submit]');
        if (submit.disabled) return;
        submit.disabled = true;
        const form = new FormData(this),
          payload = {
            version: set.version,
            revision: set.revision ?? 0,
            answers: questions.map((q) => ({
              questionId: q.id,
              value:
                kind === 'habit' ? Number(form.get(q.id)) : String(form.get(q.id) || '').trim(),
            })),
            share: form.get('share') === 'on',
            allowAggregate: form.get('allowAggregate') === 'on',
          };
        try {
          await writeResource('/student/questionnaires/' + kind, 'PUT', payload);
          discardStudentDraft('questionnaire-' + kind);
          renderApp();
          toast(L('Jawaban tersimpan.', 'Responses saved.'), { tone: 'success' });
        } catch (e) {
          this.querySelector('[role=alert]').textContent = e.message;
          submit.disabled = false;
        }
      })}>${questions
        .map((q, i) => {
          const answer = answers.find((a) => a.questionId === q.id)?.value;
          return `<div class="question-card sw-question"><fieldset><legend>${i + 1}. ${safe(questionText(q))}</legend>${kind === 'habit' ? `<div class="opt">${[L('Tidak pernah', 'Never'), L('Kadang', 'Sometimes'), L('Sering', 'Often'), L('Selalu', 'Always')].map((text, index) => `<label><input type="radio" name="${safe(q.id)}" value="${index + 1}" ${Number(answer) === index + 1 ? 'checked' : ''} required><span>${text}</span></label>`).join('')}</div>` : `<textarea name="${safe(q.id)}" rows="5" maxlength="5000" aria-label="${safe(questionText(q))}" ${q.required ? 'required' : ''}>${safe(answer)}</textarea>`}</fieldset></div>`;
        })
        .join(
          '',
        )}<div class="sw-consent">${kind === 'reflection' ? `${badge({ label: answers.length ? (set.share ? L('Tersimpan sebagai dibagikan', 'Saved as shared') : L('Tersimpan sebagai pribadi', 'Saved as private')) : L('Belum ada jawaban tersimpan', 'No saved responses'), icon: 'shield-check' })}<label class="ck"><input type="checkbox" name="share" ${set.share ? 'checked' : ''}>${L('Bagikan jawaban refleksi ini kepada guru BK.', 'Share these reflection answers with your counselor.')}</label><p class="ds-help">${L('Pilihan berbagi berlaku setelah disimpan. Nama disamarkan; kelas atau tulisan masih mungkin dikenali.', 'Sharing applies after saving. Names are hidden; class or writing may still identify you.')}</p>` : ''}<label class="ck"><input type="checkbox" name="allowAggregate" ${set.allowAggregate ? 'checked' : ''}>${L('Izinkan jawaban digunakan dalam rekap kelas tanpa identitas.', 'Allow answers to contribute to class summaries without identifying me.')}</label><p class="ds-help">${L('Rekap kelas hanya ditampilkan jika jumlah respons memenuhi batas kerahasiaan.', 'Class summaries are displayed only when the response count meets the privacy threshold.')}</p></div><p class="field-error" role="alert"></p><button class="btn section-gap" type="submit">${L('Simpan jawaban', 'Save answers')}</button></form>`;
  return studentPage(
    title,
    L(
      'Jawabanmu menjadi bahan refleksi, bukan diagnosis atau peringkat.',
      'Your answers support reflection, not diagnosis or rankings.',
    ),
    `<div class="sw-read">${kind === 'reflection' ? reflectionPrivacy() : ''}${previous}${section(kind === 'habit' ? L('Kenali ritme belajarmu', 'Understand your study rhythm') : L('Ruang refleksi pribadi', 'Your reflection space'), draft(form, 'questionnaire-' + kind + ':' + set.version + ':' + (set.revision ?? 0)), { description: `${questions.length} ${L('pertanyaan · versi', 'questions · version')} ${set.version}` })}${feedback}</div>`,
    kind === 'reflection' ? reviewReflectionButton() : '',
    kind,
  );
}
let needsClass = '',
  needsFrom = '',
  needsTo = '';
/** Rekap hanya menerima agregat dari server; browser guru tidak menghitung dari jawaban pribadi siswa. */
export function needsSummary() {
  const path =
    '/teacher/needs?' +
    new URLSearchParams({ classroom: needsClass, from: needsFrom, to: needsTo });
  const r = resource(path),
    data = r.data || {};
  return `${staffFilters(
    staffDraft(
      `<form class="filters" ${bindAction('submit', function (event) {
        event.preventDefault();
        const f = new FormData(this);
        needsClass = f.get('classroom');
        needsFrom = f.get('from');
        needsTo = f.get('to');
        renderApp();
      })}>${select('classroom', L('Kelas', 'Class'), [['', L('Semua kelas', 'All classes')], ...appState.db.classes.map((c) => [c.n, c.n])], needsClass)}${input('from', L('Dari', 'From'), needsFrom, 'date')}${input('to', L('Sampai', 'To'), needsTo, 'date')}<button class="btn sm" type="submit">${L('Tampilkan', 'Show')}</button></form>`,
      'needs:' + appState.view + ':' + path,
    ),
    (needsClass || L('Semua kelas', 'All classes')) +
      ' \u00b7 ' +
      L('Periode', 'Period') +
      ': ' +
      (needsFrom || L('awal', 'start')) +
      ' \u2013 ' +
      (needsTo || L('kini', 'present')),
  )}${resourceStatus(r)}${r.status === 'ready' ? (data.suppressed ? notice(L('Respons belum cukup untuk menampilkan rekap tanpa berisiko mengenali siswa.', 'There are not enough responses to display a summary without risking student identification.')) : `<p class="muted">${safe(data.respondents ?? 0)} ${L('respons dengan izin agregasi', 'responses with aggregation consent')} · ${safe(data.periodLabel || '')}</p>${(data.themes || []).map((theme) => `<div class="hb"><div class="l"><span>${safe(appState.language === 'en' ? theme.labelEn : theme.labelId)}</span><span>${safe(theme.percent)}%</span></div><div class="bar2"><i style="width:${Math.min(100, Math.max(0, Number(theme.percent) || 0))}%"></i></div></div>`).join('') || notice(L('Belum ada tema yang dapat ditampilkan.', 'No themes to display yet.'))}<p class="note">${safe((appState.language === 'en' ? data.methodDescriptionEn || data.methodDescription : data.methodDescription) || L('Metode penghitungan belum dijelaskan.', 'The calculation method has not been provided.'))}</p>`) : ''}`;
}
export function renderClassNeedsPage() {
  return appShell(
    pageHeader(
      L('Rekap Kebutuhan Kelas', 'Class Needs Summary'),
      L(
        'Ringkasan jawaban pengguna dengan izin agregasi. Tidak menampilkan nama atau peringkat.',
        'A summary of responses with aggregation consent. No names or rankings.',
      ),
      staffRefresh(() => {
        invalidateResources();
        renderApp();
      }),
    ) + `<div class="card">${needsSummary()}</div>`,
  );
}
