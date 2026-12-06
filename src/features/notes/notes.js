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
  return appShell(
    pageHeader(
      translate('navRangkum'),
      appState.language === 'id'
        ? 'Menulis dengan kata sendiri membantu mengingat lebih kuat.'
        : 'Writing in your own words strengthens memory retention.',
    ) +
      `<div class="card">
      <label style="margin-top:0">${appState.language === 'id' ? 'Mata pelajaran / topik' : 'Subject / topic'}</label><input type="text" id="rt" placeholder="mis. Biologi - Sel">
      <label>${appState.language === 'id' ? 'Rangkumanmu' : 'Your summary'}</label><textarea id="rb" placeholder="${appState.language === 'id' ? 'Tulis inti bahasan dengan kata-katamu…' : 'Write the core ideas in your own words…'}"></textarea>
      <label class="ck"><input type="checkbox" id="rs"><span>${appState.language === 'id' ? 'Bagikan ke guru BK' : 'Share with school counselor'}</span></label>
      <button class="btn" ${bindAction('click', function (event) {
        addNote();
      })}>${appState.language === 'id' ? 'Simpan Rangkuman' : 'Save Summary'}</button>
    </div>
    <h3 style="margin:24px 0 12px">${appState.language === 'id' ? 'Catatanku' : 'My Notes'}</h3>
    ${
      m.notes
        .map(
          (n) =>
            `<div class="item" style="align-items:flex-start"><div class="tt"><b>${escapeHtml(n.t)}</b><p class="muted" style="font-weight:400;margin-top:4px">${escapeHtml(n.b)}</p></div>${n.share ? '<span class="chip t">Dibagikan</span>' : '<span class="chip">Pribadi</span>'}<button class="btn d sm" ${bindAction(
              'click',
              function (event) {
                deleteNote(n.id);
              },
            )}>Hapus</button></div>`,
        )
        .join('') ||
      `<p class="muted">${appState.language === 'id' ? 'Belum ada catatan.' : 'No notes yet.'}</p>`
    }`,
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
  renderApp();
  toast('Tersimpan 📝');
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
