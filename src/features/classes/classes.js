import { label as L } from '../../components/resource-ui.js';
/**
 * TUJUAN: Menampilkan jumlah siswa dan mengatur kelas yang dibuka untuk pendaftaran.
 * DIPANGGIL DARI: Router untuk g-kelas; form kelas baru memakai modal.
 * TERHUBUNG KE: db.classes diubah lokal lalu sync mengirim /school; backend Classroom dipakai ketika siswa mendaftar.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { renderApp } from '../../app/navigation.js';
import { appState } from '../../app/state.js';
import { toast } from '../../components/feedback.js';
import { closeModal, openModal } from '../../components/modal.js';
import { appShell, countClassStudents, pageHeader } from '../../components/navigation.js';
import { translate } from '../../i18n/index.js';
import { escapeHtml, query } from '../../lib/dom.js';
import { bindAction } from '../../lib/events.js';
import { saveChanges } from '../../services/sync.js';
/**
 * Susun tabel kelas dan tombol buka/tutup pendaftaran. Klik status mengubah state kelas, memanggil saveChanges(), lalu render.
 */
function renderClassesPage() {
  return appShell(
    pageHeader(
      translate('gKelas'),
      appState.language === 'id'
        ? 'Atur kelas dan buka atau tutup pendaftaran siswa.'
        : 'Manage classes and open or close student registration.',
      `<button class="btn" ${bindAction('click', function (event) {
        showNewClassForm();
      })}>+ ${appState.language === 'id' ? 'Buat kelas baru' : 'New class'}</button>`,
    ) +
      `<div class="card" style="overflow:auto"><table><tr><th>${appState.language === 'id' ? 'Kelas' : 'Class'}</th><th>${appState.language === 'id' ? 'Siswa terdaftar' : 'Enrolled'}</th><th>Status</th><th></th></tr>${appState.db.classes
        .map(
          (c, i) =>
            `<tr><td><b>${escapeHtml(c.n)}</b></td><td>${countClassStudents(c)}</td><td><span class="chip ${c.open ? 't' : 'o'}">${c.open ? (appState.language === 'id' ? 'Dibuka' : 'Open') : appState.language === 'id' ? 'Ditutup' : 'Closed'}</span></td><td><button class="btn g sm" ${bindAction(
              'click',
              function (event) {
                appState.db.classes[i].open = !appState.db.classes[i].open;
                saveChanges();
                renderApp();
              },
            )}>${c.open ? (appState.language === 'id' ? 'Tutup' : 'Close') : appState.language === 'id' ? 'Buka' : 'Open'}</button></td></tr>`,
        )
        .join('')}</table></div>`,
  );
}
/**
 * Buka modal input nama kelas; tombol Buat memanggil addClass().
 */
function showNewClassForm() {
  openModal(
    `<h3>${appState.language === 'id' ? 'Kelas baru' : 'New class'}</h3><label>${appState.language === 'id' ? 'Nama kelas' : 'Class name'}</label><input type="text" id="cn" placeholder="mis. X-3"><div class="row" style="margin-top:14px"><button class="btn" ${bindAction(
      'click',
      function (event) {
        addClass();
      },
    )}>${appState.language === 'id' ? 'Buat' : 'Create'}</button><button class="btn g" ${bindAction(
      'click',
      function (event) {
        closeModal();
      },
    )}>${appState.language === 'id' ? 'Batal' : 'Cancel'}</button></div>`,
  );
}
/**
 * Tolak nama kosong/duplikat lokal, tambah kelas terbuka dengan hitungan awal nol, lalu antrekan simpan sekolah dan tutup modal.
 */
function addClass() {
  const n = query('#cn').value.trim();
  if (!n) return;
  if (appState.db.classes.some((c) => c.n.toLowerCase() === n.toLowerCase()))
    return toast(L('Kelas sudah ada', 'This class already exists'));
  appState.db.classes.push({
    n,
    siswa: 0,
    open: true,
  });
  saveChanges();
  closeModal();
  renderApp();
  toast('Kelas dibuat ✅');
}
export { renderClassesPage };
