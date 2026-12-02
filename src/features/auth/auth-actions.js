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
    appState.view = 'home';
    authTabs.s = authTabs.g = 'masuk';
    await refreshData();
    renderApp();
  } catch (e) {
    toast(e.message);
  }
}
// Mencegah klik ganda saat request auth berjalan; tidak menggantikan validasi/rate limit backend.
let authBusy = false;
/**
 * Baca input login/daftar, periksa konfirmasi lokal, kirim POST /auth/login atau /auth/register, lalu ambil /state dan navigasi. Backend tetap melakukan validasi utama serta membuat cookie.
 */
async function authenticate(role, register) {
  if (authBusy) return;
  const email = query('#em').value.trim(),
    password = query('#pw').value;
  if (register && password !== query('#pw2').value)
    return (query('#er').textContent = 'Konfirmasi kata sandi tidak sama.');
  if (register && !query('#ag')?.checked)
    return (query('#er').textContent = 'Centang persetujuan terlebih dahulu.');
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
      inviteCode: query('#invite')?.value || '',
      consent: true,
    });
  authBusy = true;
  document.querySelectorAll('.auth button').forEach((b) => (b.disabled = true));
  try {
    await requestApi('/auth/' + (register ? 'register' : 'login'), {
      method: 'POST',
      body,
    });
    // Cookie HttpOnly diatur backend/browser. Frontend mengambil user dan data melalui /state, bukan membaca cookie.
    await refreshData();
    navigate(role === 'guru' ? 'g-dasbor' : 'beranda');
    syncStatus('Terhubung ke akun ' + appState.user.name);
    toast(register ? 'Akun berhasil dibuat.' : 'Berhasil masuk.');
  } catch (error) {
    if (query('#er')) query('#er').textContent = error.message;
    else toast(error.message);
  } finally {
    authBusy = false;
    document.querySelectorAll('.auth button').forEach((b) => (b.disabled = false));
  }
}
export { logout, authenticate };
