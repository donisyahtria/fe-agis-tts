import { label as L } from '../../components/resource-ui.js';
/**
 * TUJUAN: Membuat, mengedit, menghapus, dan menerbitkan tips guru.
 * DIPANGGIL DARI: Router untuk g-konten; tombol form menentukan simpan draf atau terbit.
 * TERHUBUNG KE: editingTip menyimpan ID edit sementara; db.content disimpan melalui /school; backend hanya mengirim tips terbit ke siswa/pengunjung.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { renderApp } from '../../app/navigation.js';
import { appState } from '../../app/state.js';
import { toast } from '../../components/feedback.js';
import {
  appShell,
  pageHeader,
  staffDraft,
  discardStaffDraft,
  staffEmpty,
} from '../../components/staff-workspace.js';
import { translate } from '../../i18n/index.js';
import { escapeHtml, query } from '../../lib/dom.js';
import { bindAction } from '../../lib/events.js';
import { saveChanges } from '../../services/sync.js';
/**
 * Susun form tips berdasarkan editingTip serta daftar konten guru. Callback memilih edit/hapus; tombol simpan meneruskan boolean terbit ke saveTip().
 */
function renderTipsPage() {
  const e = appState.db.content.find((c) => c.id === appState.editingTip);
  return appShell(
    pageHeader(
      translate('gKonten'),
      appState.language === 'id'
        ? 'Tips motivasi singkat yang tampil di beranda siswa.'
        : 'Short motivational tips displayed on student home screen.',
      `<button class="btn" ${bindAction('click', function (event) {
        appState.editingTip = 0;
        renderApp();
      })}>+ ${appState.language === 'id' ? 'Tips baru' : 'New tip'}</button>`,
    ) +
      `<div class="grid g2">
      <div class="card"><h2>${appState.language === 'id' ? 'Daftar tips' : 'Tips list'}</h2><div style="margin-top:12px">${
        appState.db.content
          .map(
            (c) =>
              `<button type="button" class="mw-tip-select" aria-pressed="${appState.editingTip === c.id}" ${bindAction(
                'click',
                function (event) {
                  appState.editingTip = c.id;
                  renderApp();
                },
              )}><span class="chip ${c.pub ? 't' : ''}">${c.pub ? L('Terbit', 'Published') : L('Draf', 'Draft')}</span><strong>${escapeHtml(c.t)}</strong><p class="muted">${escapeHtml(c.b)}</p></button>`,
          )
          .join('') ||
        staffEmpty(
          L('Belum ada tips', 'No tips yet'),
          L(
            'Buat tips singkat untuk mendukung kebiasaan belajar siswa.',
            'Create a short tip to support student study habits.',
          ),
        )
      }</div></div>
      <div class="card"><h2>${appState.language === 'id' ? 'Editor tips' : 'Tip editor'}</h2>${
        appState.editingTip !== null
          ? staffDraft(
              `<label for="ct">${appState.language === 'id' ? 'Judul' : 'Title'}</label><input type="text" id="ct" value="${escapeHtml(e ? e.t : '')}"><label for="cb">${appState.language === 'id' ? 'Isi tips' : 'Tip content'}</label><textarea id="cb">${escapeHtml(e ? e.b : '')}</textarea><div class="form-actions"><button class="btn g" ${bindAction(
                'click',
                function (event) {
                  saveTip(false);
                },
              )}>${appState.language === 'id' ? 'Simpan draf' : 'Save draft'}</button><button class="btn" ${bindAction(
                'click',
                function (event) {
                  saveTip(true);
                },
              )}>${appState.language === 'id' ? 'Terbitkan' : 'Publish'}</button>${
                e
                  ? `<button class="btn d" ${bindAction('click', function (event) {
                      appState.db.content = appState.db.content.filter((c) => c.id !== e.id);
                      discardStaffDraft('tip:' + e.id);
                      appState.editingTip = null;
                      saveChanges();
                      renderApp();
                    })}>${L('Hapus', 'Delete')}</button>`
                  : ''
              }</div>`,
              'tip:' + appState.editingTip,
            )
          : staffEmpty(
              L('Pilih tips atau buat baru', 'Choose a tip or create one'),
              L(
                'Tips terbit dapat dibaca siswa. Draf belum ditampilkan kepada siswa.',
                'Published tips are visible to students. Drafts are not shown to students.',
              ),
            )
      }</div>
    </div>`,
  );
}
/**
 * Buat/perbarui judul, isi, dan pub berdasarkan p (true=terbit, false=draf), kosongkan editingTip, lalu antrekan simpan sekolah dan render.
 */
function saveTip(p) {
  const tx = query('#ct').value.trim(),
    b = query('#cb').value.trim();
  if (!tx) return toast(L('Isi judul', 'Enter a title'));
  const e = appState.db.content.find((c) => c.id === appState.editingTip);
  if (e) {
    e.t = tx;
    e.b = b;
    e.pub = p;
  } else
    appState.db.content.push({
      id: Date.now(),
      t: tx,
      b,
      pub: p,
    });
  appState.editingTip = null;
  saveChanges();
  discardStaffDraft('tip:' + (e?.id || 0));
  renderApp();
  toast(p ? L('Diterbitkan.', 'Published.') : L('Draf tersimpan.', 'Draft saved.'));
}
export { renderTipsPage };
