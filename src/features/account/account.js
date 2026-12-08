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
import {
  appShell,
  pageHeader,
  staffDraft,
  discardStaffDraft,
} from '../../components/staff-workspace.js';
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
      `<section class="card mw-account"><h2>${L('Profil & akses akun', 'Profile & account access')}</h2>${staffDraft(
        `<label for="an">${appState.language === 'id' ? 'Nama' : 'Name'}</label><input type="text" id="an" value="${escapeHtml(g.name)}"><label for="as">${appState.language === 'id' ? 'Asal sekolah' : 'School'}</label><input type="text" id="as" value="${escapeHtml(g.school || '')}" ${appState.capabilities.multiSchool ? 'readonly' : ''}>${appState.capabilities.multiSchool ? `<p class="note">${L('Keanggotaan sekolah diatur oleh admin.', 'School membership is managed by the administrator.')}</p>` : ''}<label for="account-email">Email</label><input id="account-email" type="email" value="${escapeHtml(g.email)}" disabled><label for="ap">${appState.language === 'id' ? 'Kata sandi baru (opsional)' : 'New password (optional)'}</label><input type="password" id="ap" autocomplete="new-password"><p class="ds-help">${L('Kosongkan kata sandi untuk mempertahankan kata sandi saat ini. Demi privasi, kata sandi tidak disimpan dalam draft tampilan.', 'Leave the password blank to keep your current password. Passwords are excluded from presentation drafts for privacy.')}</p><button class="btn" style="margin-top:16px" ${bindAction(
          'click',
          function (event) {
            saveAccount();
          },
        )}>${appState.language === 'id' ? 'Simpan' : 'Save'}</button>`,
        'account',
      )}</section>`,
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
    discardStaffDraft('account');
    await refreshData();
    renderApp();
    toast(L('Akun diperbarui.', 'Account updated.'), { tone: 'success' });
  } catch (e) {
    toast(e);
  }
}
export { renderAccountPage };
