import { label as L } from '../../components/resource-ui.js';
/**
 * TUJUAN: Mengirim login/pendaftaran serta menyelesaikan logout melalui API.
 * DIPANGGIL DARI: Tombol formulir auth-page.js dan tombol keluar pada components/navigation.js.
 * TERHUBUNG KE: api.js mengirim /auth/*; sync.js memuat user/data dari /state; navigation mengarahkan ke dasbor sesuai peran.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { navigate, renderApp } from '../../app/navigation.js';
import { appState, authTabs, focusTimer } from '../../app/state.js';
import { syncStatus, toast } from '../../components/feedback.js';
import { query } from '../../lib/dom.js';
import { requestApi } from '../../services/api.js';
import { flushChanges, refreshData } from '../../services/sync.js';
import { homeForRole } from '../../app/access.js';
import { invalidateResources } from '../../services/resources.js';
/**
 * Tunggu perubahan tersimpan sebelum POST /auth/logout. Hentikan timer, reset pilihan tab, ambil state publik, dan render; jika simpan gagal, logout tidak dilanjutkan.
 */
async function logout() {
  try {
    await flushChanges();
    await requestApi('/auth/logout', {
      method: 'POST',
    });
    clearInterval(focusTimer.i);
    focusTimer.run = false;
    appState.user = null;
    invalidateResources();
    appState.view = 'home';
    authTabs.s = 'masuk';
    await refreshData();
    renderApp();
  } catch (e) {
    toast(e);
  }
}
// Mencegah klik ganda saat request auth berjalan; tidak menggantikan validasi/rate limit backend.
let authBusy = false;
/**
 * Baca input login/daftar, periksa konfirmasi lokal, kirim POST /auth/login atau /auth/register, lalu ambil /state dan navigasi. Backend tetap melakukan validasi utama serta membuat cookie.
 */
async function authenticate(role, register) {
  if (authBusy) return;
  // Hanya siswa memakai /auth/register; guru/admin mendapatkan akun dari admin.
  if (register && role !== 'siswa')
    return toast(
      L(
        'Akun guru dan admin dibuat oleh admin.',
        'Counselor and administrator accounts are created by an administrator.',
      ),
    );
  const email = query('#em').value.trim(),
    password = query('#pw').value;
  if (!email || password.length < 6)
    return (query('#er').textContent = L(
      'Isi email dan kata sandi minimal 6 karakter.',
      'Enter an email and a password of at least 6 characters.',
    ));
  if (register && appState.capabilities.multiSchool && !query('#schoolId')?.value)
    return (query('#er').textContent = L(
      'Pilih sekolah yang tersedia.',
      'Choose an available school.',
    ));
  if (
    register &&
    (!query('#kl')?.value || query('#kl')?.disabled || !query('#kl')?.selectedOptions?.length)
  )
    return (query('#er').textContent = L(
      'Pilih kelas yang masih tersedia untuk pendaftaran.',
      'Choose a class currently available for registration.',
    ));
  if (register && password !== query('#pw2').value)
    return (query('#er').textContent = L(
      'Konfirmasi kata sandi tidak sama.',
      'Passwords do not match.',
    ));
  if (register && !query('#ag')?.checked)
    return (query('#er').textContent = L(
      'Centang persetujuan terlebih dahulu.',
      'Please accept the consent statement.',
    ));
  const body = {
    email,
    password,
    role,
  };
  if (register)
    Object.assign(body, {
      name: query('#nm').value.trim(),
      cls: query('#kl')?.value || '',
      school: query('#sk')?.value || '',
      consent: true,
      consentVersion: '2026-12-03',
      schoolId: query('#schoolId')?.value || '',
    });
  authBusy = true;
  const authContainer = document.querySelector('.auth');
  if (authContainer) authContainer.dataset.authBusy = 'true';
  authContainer?.querySelectorAll('button').forEach((b) => (b.disabled = true));
  try {
    await requestApi('/auth/' + (register ? 'register' : 'login'), {
      method: 'POST',
      body,
    });
    // Cookie HttpOnly diatur backend/browser. Frontend mengambil user dan data melalui /state, bukan membaca cookie.
    await refreshData();
    navigate(homeForRole(appState.user?.role));
    syncStatus(L('Terhubung ke akun ', 'Connected as ') + appState.user.name);
    toast(
      register
        ? L('Akun berhasil dibuat.', 'Account created.')
        : L('Berhasil masuk.', 'Signed in.'),
    );
  } catch (error) {
    if (query('#er')) query('#er').textContent = error.message;
    else toast(error);
  } finally {
    authBusy = false;
    const currentAuth = document.querySelector('.auth');
    if (currentAuth) {
      currentAuth.dataset.authBusy = 'false';
      currentAuth.querySelectorAll('button').forEach((b) => {
        b.disabled = b.hasAttribute('data-auth-unavailable');
      });
    }
  }
}
export { logout, authenticate };
