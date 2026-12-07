/**
 * TUJUAN: Menyusun topbar publik, menu siswa/guru, dan kerangka halaman setelah login.
 * DIPANGGIL DARI: pages/home.js, halaman auth, dan renderer fitur melalui appShell()/pageHeader().
 * TERHUBUNG KE: bindAction memasang aksi navigasi, bahasa, logout, dan refresh; markup dikembalikan ke router untuk dimasukkan ke #root.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { navigate } from '../app/navigation.js';
import { appState, authTabs } from '../app/state.js';
import { openModal, closeModal } from './modal.js';
import { setLanguage } from '../i18n/index.js';
import { bindAction } from '../lib/events.js';
import { appShell } from './app-shell.js';
/**
 * Jumlahkan hitungan siswa dari backend (c.siswa) dan daftar users yang cocok kelasnya. Pada state API saat ini users kosong, sehingga hitungan utama berasal dari server.
 */
const countClassStudents = (c) => c.siswa + appState.db.users.filter((u) => u.cls === c.n).length;
/**
 * Susun tombol ID/EN dan daftarkan callback setLanguage(). Hasilnya string HTML untuk topbar maupun appShell.
 */
function languageToggle() {
  return `<div class="lang-sw" title="Ganti Bahasa / Switch Language">
    <button class="${appState.language === 'id' ? 'on' : ''}" ${bindAction(
      'click',
      function (event) {
        setLanguage('id');
      },
    )}>ID</button>
    <button class="${appState.language === 'en' ? 'on' : ''}" ${bindAction(
      'click',
      function (event) {
        setLanguage('en');
      },
    )}>EN</button>
  </div>`;
}
/**
 * Popup Login hanya menawarkan siswa/guru. Admin membuka /admin/login secara langsung.
 * Gunakan modal bersama agar Escape, fokus keyboard dan klik latar mengikuti dialog lain.
 */
function openLoginChoices() {
  const id = appState.language === 'id';
  const choices = [
    [
      'siswa',
      '🎓',
      id ? 'Siswa' : 'Student',
      id
        ? 'Masuk untuk merencanakan dan melatih kebiasaan belajar.'
        : 'Sign in to plan and practice your study habits.',
    ],
    [
      'guru',
      '👩‍🏫',
      id ? 'Guru BK' : 'Counselor',
      id
        ? 'Masuk untuk mendampingi siswa dan mengelola layanan BK.'
        : 'Sign in to support students and manage counseling services.',
    ],
  ];
  openModal(
    `<div class="login-picker"><h2>${id ? 'Masuk sebagai' : 'Sign in as'}</h2><p class="muted">${id ? 'Pilih peran untuk melanjutkan ke halaman login.' : 'Choose your role to continue to the sign-in page.'}</p><div class="login-choices">${choices
      .map(
        ([role, icon, title, description]) =>
          `<button type="button" class="login-role" data-route="login-${role}" ${bindAction(
            'click',
            () => {
              if (role === 'siswa') authTabs.s = 'masuk';
              closeModal();
              navigate('login-' + role);
            },
          )}><span class="login-role-icon" aria-hidden="true">${icon}</span><strong>${title}</strong><span class="muted">${description}</span></button>`,
      )
      .join(
        '',
      )}</div><button type="button" class="btn g sm" ${bindAction('click', closeModal)}>${id ? 'Tutup' : 'Close'}</button></div>`,
  );
}
/** Navbar publik berisi logo, bahasa, dan satu tombol Login menuju popup pilihan peran. */
function topbar() {
  return `<div class="top"><div class="wrap">
    <div class="logo" data-route="home" ${bindAction('click', function (event) {
      navigate('home');
    })}><i>⏱</i>Time to Study</div>
    <nav class="row" aria-label="${appState.language === 'id' ? 'Navigasi utama' : 'Main navigation'}">
      ${languageToggle()}
      <button type="button" class="btn sm" aria-haspopup="dialog" ${bindAction('click', openLoginChoices)}>${appState.language === 'id' ? 'Login' : 'Log in'}</button>
    </nav>
  </div></div>`;
}
/**
 * Susun judul ti, subjudul su, dan HTML aksi opsional x. Pemanggil bertanggung jawab meloloskan teks pengguna sebelum membuat markup ini.
 */
const pageHeader = (ti, su, x = '') =>
  `<div class="ph"><div><h1>${ti}</h1><p class="muted">${su}</p></div>${x}</div>`;
export { countClassStudents, topbar, appShell, pageHeader };
