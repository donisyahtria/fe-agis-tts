/**
 * TUJUAN: Mengelola daftar tindak lanjut guru dari input manual atau entri yang dibagikan.
 * DIPANGGIL DARI: Router untuk g-tl; reflections.js memanggil addFollow(index).
 * TERHUBUNG KE: db.follow berisi rencana pendampingan dan disimpan melalui PUT /school; ini salinan ringkas teks, bukan relasi tabel baru.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { renderApp } from '../../app/navigation.js';
import { appState } from '../../app/state.js';
import { appShell, pageHeader } from '../../components/navigation.js';
import { translate } from '../../i18n/index.js';
import { escapeHtml, query } from '../../lib/dom.js';
import { bindAction } from '../../lib/events.js';
import { saveChanges } from '../../services/sync.js';
/**
 * Susun form dan daftar tindak lanjut; callback tambah, checkbox done, dan hapus semuanya memperbarui db.follow lalu saveChanges/render.
 */
function renderFollowUpPage() {
  return appShell(
    pageHeader(
      translate('gTL'),
      appState.language === 'id'
        ? 'Rencana pendampingan lanjutan layanan BK.'
        : 'Follow-up counseling action plans.',
    ) +
      `<div class="card"><div class="row"><input type="text" id="tl" placeholder="${appState.language === 'id' ? 'Tambah tindak lanjut…' : 'Add follow-up note…'}" style="flex:1"><button class="btn" ${bindAction(
        'click',
        function (event) {
          const v = query('#tl').value.trim();
          if (v) {
            appState.db.follow.push({
              id: Date.now(),
              text: v,
              done: false,
            });
            saveChanges();
            renderApp();
          }
        },
      )}>${appState.language === 'id' ? 'Tambah' : 'Add'}</button></div><div style="margin-top:14px">${appState.db.follow
        .map(
          (f) =>
            `<div class="item ${f.done ? 'done' : ''}"><input type="checkbox" ${f.done ? 'checked' : ''} ${bindAction(
              'change',
              function (event) {
                appState.db.follow.find((x) => x.id === f.id).done = this.checked;
                saveChanges();
                renderApp();
              },
            )}><span class="tt">${escapeHtml(f.text)}</span><button class="btn d sm" ${bindAction(
              'click',
              function (event) {
                appState.db.follow = appState.db.follow.filter((x) => x.id !== f.id);
                saveChanges();
                renderApp();
              },
            )}>✕</button></div>`,
        )
        .join('')}</div></div>`,
  );
}
/**
 * Salin 150 karakter awal shared[index].text menjadi tindak lanjut baru pada db.follow, lalu antrekan simpan sekolah.
 */
function addFollow(index) {
  const entry = appState.db.shared[index];
  if (!entry) return;
  appState.db.follow.push({
    id: Date.now(),
    text: 'Tindak lanjut: ' + entry.text.slice(0, 150),
    sourceKey: entry.id,
    done: false,
  });
  saveChanges();
  renderApp();
}
export { renderFollowUpPage, addFollow };
