import {
  localSections,
  localPanel,
  activateLocalSection,
} from '../../components/student-interactions.js';
import { presentLegacyValidation } from '../../components/student-validation.js';
import {
  studentPage,
  section,
  empty,
  draft,
  discardStudentDraft,
} from '../../components/student-workspace.js';
import {
  button as uiButton,
  input as uiInput,
  textarea,
  checkbox,
  badge,
} from '../../components/ui/components.js';
import { label as L } from '../../components/resource-ui.js';
/**
 * TUJUAN: Mengelola rangkuman siswa dan pilihan berbagi catatan.
 * DIPANGGIL DARI: Router untuk rangkum; tombol simpan/hapus memanggil aksi di bawah.
 * TERHUBUNG KE: notes pada data siswa disimpan melalui sync; db.shared diperbarui sementara di UI dan disusun ulang oleh backend saat refresh.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { renderApp } from '../../app/navigation.js';
import { appState, getCurrentStudent } from '../../app/state.js';
import { toast } from '../../components/feedback.js';
import { appShell, pageHeader } from '../../components/navigation.js';
import { translate } from '../../i18n/index.js';
import { escapeHtml, query } from '../../lib/dom.js';
import { bindAction } from '../../lib/events.js';
import { saveChanges } from '../../services/sync.js';
/**
 * Susun form rangkuman dan daftar notes siswa, termasuk penanda share. Teks pengguna diloloskan sebelum dimasukkan ke HTML.
 */
function renderNotesPage() {
  const m = getCurrentStudent();
  const editor = `<div class="sw-fields">${uiInput({ id: 'rt', label: L('Mata pelajaran / topik', 'Subject / topic'), placeholder: L('mis. Biologi — Sel', 'e.g. Biology — Cells') })}${textarea({ id: 'rb', label: L('Rangkumanmu', 'Your summary'), rows: 9, placeholder: L('Tulis inti bahasan dengan kata-katamu…', 'Write the core ideas in your own words…') })}${checkbox({ id: 'rs', label: L('Bagikan ke guru BK', 'Share with school counselor'), help: L('Tetap pribadi jika pilihan ini tidak dicentang.', 'Kept private when this option is not checked.') })}${uiButton(
    {
      label: L('Simpan Rangkuman', 'Save Summary'),
      icon: 'check',
      onClick: presentLegacyValidation(() => {
        const before = getCurrentStudent().notes.length;
        addNote();
        if (getCurrentStudent().notes.length > before) activateLocalSection('notes', 'library');
      }, [
        {
          messages: ['Isi topik dan rangkuman', 'Enter a topic and summary'],
          fields: ['rt', 'rb'],
        },
      ]),
    },
  )}</div>`;
  const notes = m.notes
    .map(
      (n) =>
        `<article class="sw-note"><div class="sw-section-head"><h3>${escapeHtml(n.t)}</h3>${badge({ label: n.share ? L('Dibagikan', 'Shared') : L('Pribadi', 'Private'), tone: n.share ? 'success' : 'neutral', icon: n.share ? 'check' : 'shield-check' })}</div><p>${escapeHtml(n.b)}</p>${uiButton({ label: L('Hapus', 'Delete'), variant: 'ghost', icon: 'trash-2', onClick: () => deleteNote(n.id) })}</article>`,
    )
    .join('');
  return studentPage(
    translate('navRangkum'),
    L(
      'Tulis dengan kata sendiri. Baca kembali saat kamu membutuhkannya.',
      'Write in your own words. Revisit whenever you need to.',
    ),
    localSections(
      'notes',
      [
        ['write', L('Tulis rangkuman', 'Write a summary')],
        ['library', L('Catatanku', 'My Notes')],
      ],
      `<div class="sw-layout">${localPanel('write', section(L('Ruang menulis', 'Your writing space'), draft(editor, 'notes')))}${localPanel('library', section(L('Catatanku', 'My Notes'), notes || empty(L('Catatan pertamamu dimulai di sini', 'Your first note starts here'), L('Simpan topik dan rangkuman, lalu baca kembali dari daftar ini.', 'Save a topic and summary, then revisit it in this list.')), { description: `${m.notes.length} ${L('rangkuman tersimpan', 'saved summaries')}` }))}</div>`,
    ),
    '',
    'notes',
  );
}
/**
 * Buat note dari judul/isi/izin berbagi. Perbarui daftar shared lokal untuk respons UI, lalu antrekan simpan data siswa dan render.
 */
function addNote() {
  const tx = query('#rt').value.trim(),
    b = query('#rb').value.trim();
  if (!tx || !b) return toast(L('Isi topik dan rangkuman', 'Enter a topic and summary'));
  const m = getCurrentStudent();
  const n = {
    id: Date.now(),
    t: tx,
    b,
    share: query('#rs').checked,
  };
  m.notes.unshift(n);
  if (n.share)
    appState.db.shared.unshift({
      id: n.id,
      from: 'Anonim (' + appState.user.cls + ')',
      text: tx + ': ' + b,
    });
  saveChanges();
  discardStudentDraft('notes');
  renderApp();
  toast(L('Catatan menunggu penyimpanan.', 'Note queued for saving.'));
}
/**
 * Hapus note ber-ID id dan entri shared lokal yang cocok, lalu antrekan simpan. Setelah refresh backend menyusun ulang daftar berbagi dari data tersimpan.
 */
function deleteNote(id) {
  const m = getCurrentStudent();
  m.notes = m.notes.filter((n) => n.id !== id);
  appState.db.shared = appState.db.shared.filter((s) => s.id !== id);
  saveChanges();
  renderApp();
}
export { renderNotesPage };
