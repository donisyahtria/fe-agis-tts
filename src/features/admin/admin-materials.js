/**
 * TUJUAN: Admin mengelola tautan PDF/video dan catatan pendamping per sekolah/topik.
 * ALUR: router a-materi → GET /admin/materials/:schoolId → editor → PUT dengan revision.
 * Penyimpanan memakai SchoolState.attachments yang sama agar lampiran lama tetap dapat dibaca.
 */
import { appState } from '../../app/state.js';
import { renderApp } from '../../app/navigation.js';
import { appShell, pageHeader, staffRefresh } from '../../components/staff-workspace.js';
import { openEditor } from '../../components/editor.js';
import { toast } from '../../components/feedback.js';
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
import { studyGuides } from '../guides/guide-content.js';
import { subscribeAccessChanges } from '../../services/access-state.js';

let selectedSchool = '';
let selectedTopic = '0';
subscribeAccessChanges((change) => {
  if (['identity', 'session'].includes(change.type)) {
    selectedSchool = '';
    selectedTopic = '0';
  }
});
const types = () => [
  ['file', L('Dokumen / PDF (tautan)', 'Document / PDF (link)')],
  ['video', L('Video / YouTube (tautan)', 'Video / YouTube (link)')],
  ['note', L('Catatan', 'Note')],
];

/** Snapshot dialog menyimpan sekolah/topik/revisi yang dibuka, bukan pilihan yang berubah kemudian. */
function editAttachment(data, topic, item = {}) {
  openEditor(
    item.id
      ? L('Edit lampiran materi', 'Edit learning attachment')
      : L('Tambah lampiran materi', 'Add learning attachment'),
    select('type', L('Jenis', 'Type'), types(), item.type || 'file') +
      input('title', L('Judul', 'Title'), item.title, 'text', 'required maxlength="200"') +
      input(
        'url',
        L('Tautan dokumen atau video', 'Document or video URL'),
        item.url,
        'url',
        'maxlength="2000" placeholder="https://..."',
      ) +
      input(
        'note',
        L('Catatan / keterangan', 'Note / description'),
        item.note,
        'text',
        'maxlength="10000"',
      ) +
      notice(
        L(
          'Isi tautan untuk dokumen/video. Catatan boleh tanpa tautan.',
          'Documents and videos require a URL. Notes may omit the URL.',
        ),
      ),
    async (fields) => {
      fields.url = fields.url.trim();
      if (fields.type !== 'note' && !fields.url)
        throw Error(L('Isi tautan dokumen atau video.', 'Enter a document or video URL.'));
      if (fields.url && !/^https?:\/\//i.test(fields.url))
        throw Error(L('Gunakan tautan http atau https.', 'Use an http or https URL.'));
      const attachments = structuredClone(data.guideAttachments);
      const items = attachments[topic] || [];
      let id = item.id || Date.now();
      if (!item.id) while (items.some((a) => a.id === id)) id++;
      const updated = { ...fields, id };
      attachments[topic] = item.id
        ? items.map((a) => (a.id === item.id ? updated : a))
        : [...items, updated];
      await writeResource('/admin/materials/' + encodeURIComponent(data.schoolId), 'PUT', {
        revision: data.revision,
        guideAttachments: attachments,
      });
    },
  );
}

async function removeAttachment(data, topic, item) {
  if (!confirm(L('Hapus lampiran materi ini?', 'Delete this learning attachment?'))) return;
  const attachments = structuredClone(data.guideAttachments);
  attachments[topic] = (attachments[topic] || []).filter((a) => a.id !== item.id);
  try {
    await writeResource('/admin/materials/' + encodeURIComponent(data.schoolId), 'PUT', {
      revision: data.revision,
      guideAttachments: attachments,
    });
    renderApp();
    toast(L('Lampiran dihapus.', 'Attachment deleted.'), { tone: 'success' });
  } catch (error) {
    toast(error);
  }
}

/** Pilihan disimpan saat change agar render respons lain tidak mengembalikan sekolah/topik lama. */
export function renderAdminMaterials() {
  const schools = resource('/admin/schools');
  const options = schools.data?.items || [];
  if (schools.status === 'ready' && !options.some((s) => s.id === selectedSchool))
    selectedSchool = options[0]?.id || '';
  const r = selectedSchool
    ? resource('/admin/materials/' + encodeURIComponent(selectedSchool), { freshOnEnter: true })
    : null;
  const data = r?.data;
  return appShell(
    pageHeader(
      L('Kelola Materi', 'Manage Learning Materials'),
      L(
        'Kelola lampiran pada sembilan topik untuk tiap sekolah. Guru dan siswa hanya membaca materi.',
        'Manage attachments for nine topics in each school. Counselors and students have read-only access.',
      ),
      staffRefresh(() => {
        invalidateResources();
        renderApp();
      }),
    ) +
      resourceStatus(schools) +
      `<section class="card"><div class="filters materials-filters">${select(
        'materialSchool',
        L('Sekolah', 'School'),
        [['', L('Pilih sekolah', 'Select a school')], ...options.map((s) => [s.id, s.name])],
        selectedSchool,
        `${schools.status !== 'ready' ? 'disabled' : ''} ${bindAction('change', function () {
          selectedSchool = this.value;
          renderApp();
        })}`,
      )}${select(
        'materialTopic',
        L('Topik', 'Topic'),
        studyGuides.map((g, i) => [i, `${i + 1}. ${appState.language === 'id' ? g.id : g.en}`]),
        selectedTopic,
        bindAction('change', function () {
          selectedTopic = this.value;
          renderApp();
        }),
      )}</div></section>` +
      (r
        ? resourceStatus(r)
        : schools.status === 'ready'
          ? notice(
              L('Tambahkan atau pilih sekolah terlebih dahulu.', 'Add or select a school first.'),
            )
          : '') +
      (data && r.status === 'ready'
        ? `<section class="card section-gap"><div class="row" style="justify-content:space-between"><h2>${safe(appState.language === 'id' ? studyGuides[Number(selectedTopic)].id : studyGuides[Number(selectedTopic)].en)}</h2>${button(L('Tambah lampiran', 'Add attachment'), () => editAttachment(data, selectedTopic), '')}</div><p class="muted section-gap">${L('Tambahkan tautan PDF/dokumen, video, atau catatan pendamping.', 'Add document/PDF links, videos, or supporting notes.')}</p>${table(
            [
              L('Judul', 'Title'),
              L('Jenis', 'Type'),
              L('Tautan / catatan', 'Link / note'),
              L('Aksi', 'Actions'),
            ],
            (data.guideAttachments[selectedTopic] || []).map((item) => [
              safe(item.title),
              safe(types().find(([value]) => value === item.type)?.[1] || item.type),
              `${item.url && /^https?:\/\//i.test(item.url) ? `<a href="${safe(item.url)}" target="_blank" rel="noopener noreferrer">${L('Buka tautan', 'Open link')}</a>` : ''}<p class="muted">${safe(item.note || '')}</p>`,
              `<div class="page-tools">${button(L('Edit', 'Edit'), () => editAttachment(data, selectedTopic, item))}${button(L('Hapus', 'Delete'), () => removeAttachment(data, selectedTopic, item), 'd')}</div>`,
            ]),
            L('Belum ada lampiran pada topik ini.', 'No attachments for this topic yet.'),
          )}</section>`
        : ''),
  );
}
