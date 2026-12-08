/**
 * TUJUAN: Mengelola daftar tindak lanjut guru dari input manual atau entri yang dibagikan.
 * DIPANGGIL DARI: Router untuk g-tl; reflections.js memanggil addFollow(index).
 * TERHUBUNG KE: db.follow berisi rencana pendampingan dan disimpan melalui PUT /school; ini salinan ringkas teks, bukan relasi tabel baru.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { renderApp } from '../../app/navigation.js';
import { appState } from '../../app/state.js';
import {
  appShell,
  pageHeader,
  staffDraft,
  discardStaffDraft,
  staffEmpty,
} from '../../components/staff-workspace.js';
import { label as L } from '../../components/resource-ui.js';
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
      `<section class="card"><h2>${L('Rencana pendampingan', 'Support plan')}</h2><p class="muted">${L('Catat langkah yang disepakati. Hindari informasi pribadi yang tidak diperlukan.', 'Record agreed next steps. Avoid unnecessary personal information.')}</p>${staffDraft(
        `<label for="tl">${L('Tindak lanjut baru', 'New follow-up')}</label><div class="row"><input type="text" id="tl" placeholder="${appState.language === 'id' ? 'Tambah tindak lanjut…' : 'Add follow-up note…'}" style="flex:1"><button class="btn" ${bindAction(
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
              discardStaffDraft('follow-up');
              renderApp();
            }
          },
        )}>${appState.language === 'id' ? 'Tambah' : 'Add'}</button></div>`,
        'follow-up',
      )}<div style="margin-top:14px">${
        appState.db.follow
          .map(
            (f) =>
              `<div class="item ${f.done ? 'done' : ''}"><input type="checkbox" aria-label="${escapeHtml(f.text)}" ${f.done ? 'checked' : ''} ${bindAction(
                'change',
                function (event) {
                  appState.db.follow.find((x) => x.id === f.id).done = this.checked;
                  saveChanges();
                  renderApp();
                },
              )}><span class="tt">${escapeHtml(f.text)}<small class="ds-help" style="display:block">${f.done ? L('Selesai', 'Completed') : L('Belum selesai', 'Not completed')}</small></span><button class="btn d sm" aria-label="${L('Hapus tindak lanjut', 'Delete follow-up')}: ${escapeHtml(f.text)}" ${bindAction(
                'click',
                function (event) {
                  appState.db.follow = appState.db.follow.filter((x) => x.id !== f.id);
                  saveChanges();
                  renderApp();
                },
              )}>✕</button></div>`,
          )
          .join('') ||
        staffEmpty(
          L('Belum ada tindak lanjut', 'No follow-ups yet'),
          L(
            'Tambahkan rencana di atas atau dari refleksi yang dibagikan.',
            'Add a plan above or from a voluntarily shared reflection.',
          ),
        )
      }</div></section>`,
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
