import { label as L } from '../../components/resource-ui.js';
/**
 * TUJUAN: Menampilkan dan memperbarui profil serta password opsional akun guru.
 * DIPANGGIL DARI: Router untuk g-akun; tombol Simpan memanggil saveAccount().
 * TERHUBUNG KE: PATCH /account langsung lewat api.js setelah antrean sync selesai; /state memuat profil baru.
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
import { requestApi } from '../../services/api.js';
import { flushChanges, refreshData } from '../../services/sync.js';
/**
 * Susun form profil guru sendiri; email tidak dapat diedit dari form ini dan password baru bersifat opsional.
 */
function renderAccountPage() {
  const g = appState.db.gurus.find((x) => x.email === appState.user.email) || {
    name: appState.user.name,
    email: appState.user.email,
    school: '',
  };
  return appShell(
    pageHeader(
      translate('gAkun'),
      appState.language === 'id' ? 'Kelola profil guru BK.' : 'Manage counselor profile.',
    ) +
      `<div class="card" style="max-width:520px"><label style="margin-top:0">${appState.language === 'id' ? 'Nama' : 'Name'}</label><input type="text" id="an" value="${escapeHtml(g.name)}"><label>${appState.language === 'id' ? 'Asal sekolah' : 'School'}</label><input type="text" id="as" value="${escapeHtml(g.school || '')}" ${appState.capabilities.multiSchool ? 'readonly' : ''}>${appState.capabilities.multiSchool ? `<p class="note">${L('Keanggotaan sekolah diatur oleh admin.', 'School membership is managed by the administrator.')}</p>` : ''}<label>Email</label><input type="email" value="${escapeHtml(g.email)}" disabled><label>${appState.language === 'id' ? 'Kata sandi baru (opsional)' : 'New password (optional)'}</label><input type="password" id="ap"><button class="btn" style="margin-top:16px" ${bindAction(
        'click',
        function (event) {
          saveAccount();
        },
      )}>${appState.language === 'id' ? 'Simpan' : 'Save'}</button></div>`,
  );
}
/**
 * Selesaikan antrean simpan, PATCH nama/sekolah/password ke /account, kemudian muat profil terbaru melalui /state dan render.
 */
async function saveAccount() {
  try {
    await flushChanges();
    const r = await requestApi('/account', {
      method: 'PATCH',
      body: {
        name: query('#an').value,
        school: query('#as').value,
        password: query('#ap').value,
      },
    });
    appState.user = r.user;
    await refreshData();
    renderApp();
    toast(L('Akun diperbarui.', 'Account updated.'));
  } catch (e) {
    toast(e.message);
  }
}
export { renderAccountPage };
