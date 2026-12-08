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
import { closeModal } from '../../components/modal.js';
import { countClassStudents } from '../../components/navigation.js';
import { appShell, pageHeader, staffDialog } from '../../components/staff-workspace.js';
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
      `<section class="card"><h2>${L('Kelas di sekolah Anda', 'Classes in your school')}</h2><p class="muted">${L('Status kelas menentukan apakah siswa dapat mendaftar. Jumlah siswa mengikuti data yang diterima dari layanan.', 'Class status determines whether students can register. Student counts follow the service data.')}</p><div class="table-scroll mw-class-table section-gap"><table><thead><tr><th scope="col">${appState.language === 'id' ? 'Kelas' : 'Class'}</th><th scope="col">${appState.language === 'id' ? 'Siswa terdaftar' : 'Enrolled'}</th><th scope="col">Status</th><th scope="col">${L('Pendaftaran', 'Registration')}</th></tr></thead><tbody>${
        appState.db.classes
          .map(
            (c, i) =>
              `<tr><td data-label="${L('Kelas', 'Class')}"><b>${escapeHtml(c.n)}</b></td><td data-label="${L('Siswa terdaftar', 'Enrolled')}">${countClassStudents(c)}</td><td data-label="Status"><span class="chip ${c.open ? 't' : 'o'}">${c.open ? (appState.language === 'id' ? 'Dibuka' : 'Open') : appState.language === 'id' ? 'Ditutup' : 'Closed'}</span></td><td data-label="${L('Pendaftaran', 'Registration')}"><button class="btn g sm" ${bindAction(
                'click',
                function (event) {
                  appState.db.classes[i].open = !appState.db.classes[i].open;
                  saveChanges();
                  renderApp();
                },
              )}>${c.open ? (appState.language === 'id' ? 'Tutup' : 'Close') : appState.language === 'id' ? 'Buka' : 'Open'}</button></td></tr>`,
          )
          .join('') ||
        `<tr><td colspan="4" class="empty-state">${L('Belum ada kelas. Buat kelas untuk membuka pendaftaran siswa.', 'No classes yet. Create a class to open student registration.')}</td></tr>`
      }</tbody></table></div></section>`,
  );
}
/**
 * Buka modal input nama kelas; tombol Buat memanggil addClass().
 */
function showNewClassForm() {
  staffDialog(
    L('Kelas baru', 'New class'),
    `<label for="cn">${appState.language === 'id' ? 'Nama kelas' : 'Class name'}</label><input type="text" id="cn" placeholder="${L('mis. X-3', 'e.g. X-3')}"><div class="form-actions"><button class="btn" ${bindAction(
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
  toast(L('Kelas dibuat.', 'Class created.'));
}
export { renderClassesPage };
