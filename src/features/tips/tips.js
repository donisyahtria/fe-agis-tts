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
import { appShell, pageHeader } from '../../components/navigation.js';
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
      <div class="card"><h3>${appState.language === 'id' ? 'Daftar tips' : 'Tips list'}</h3><div style="margin-top:12px">${appState.db.content
        .map(
          (c) =>
            `<div class="item" ${bindAction('click', function (event) {
              appState.editingTip = c.id;
              renderApp();
            })} style="cursor:pointer"><span class="tt">${escapeHtml(c.t)}</span><span class="chip ${c.pub ? 't' : ''}">${c.pub ? 'Terbit' : 'Draf'}</span></div>`,
        )
        .join('')}</div></div>
      <div class="card"><h3>${appState.language === 'id' ? 'Editor tips' : 'Tip editor'}</h3>${
        appState.editingTip !== null
          ? `<label>${appState.language === 'id' ? 'Judul' : 'Title'}</label><input type="text" id="ct" value="${escapeHtml(e ? e.t : '')}"><label>${appState.language === 'id' ? 'Isi tips' : 'Tip content'}</label><textarea id="cb">${escapeHtml(e ? e.b : '')}</textarea><div class="row" style="margin-top:12px"><button class="btn g" ${bindAction(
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
                    appState.editingTip = null;
                    saveChanges();
                    renderApp();
                  })}>Hapus</button>`
                : ''
            }</div>`
          : '<p class="muted" style="margin-top:8px">Pilih tips atau buat baru.</p>'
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
  renderApp();
  toast(p ? 'Diterbitkan 🚀' : 'Draf tersimpan');
}
export { renderTipsPage };
