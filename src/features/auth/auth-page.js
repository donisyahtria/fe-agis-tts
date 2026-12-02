/**
 * TUJUAN: Menyusun formulir masuk/daftar siswa dan guru beserta tab dan bantuan akun.
 * DIPANGGIL DARI: Router untuk login-siswa dan login-guru.
 * TERHUBUNG KE: authTabs pada state menentukan mode; authenticate pada auth-actions.js mengirim formulir ke backend.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { navigate, renderApp } from '../../app/navigation.js';
import { appState, authTabs } from '../../app/state.js';
import { closeModal, openModal } from '../../components/modal.js';
import { topbar } from '../../components/navigation.js';
import { translate } from '../../i18n/index.js';
import { escapeHtml } from '../../lib/dom.js';
import { bindAction } from '../../lib/events.js';
import { authenticate } from './auth-actions.js';
/**
 * Ganti authTabs[r] (s=siswa, g=guru) menjadi x (masuk/daftar), lalu render ulang form.
 */
function setAuthTab(r, x) {
  authTabs[r] = x;
  renderApp();
}
/**
 * Susun tombol Masuk/Daftar untuk peran r; callback memanggil setAuthTab untuk memilih formulir.
 */
function authTabsMarkup(r) {
  return `<div class="seg">
    <button class="${authTabs[r] === 'masuk' ? 'on' : ''}" ${bindAction('click', function (event) {
      setAuthTab(`${r}`, 'masuk');
    })}>${translate('tabMasuk')}</button>
    <button class="${authTabs[r] === 'daftar' ? 'on' : ''}" ${bindAction('click', function (event) {
      setAuthTab(`${r}`, 'daftar');
    })}>${translate('tabDaftar')}</button>
  </div>`;
}
/**
 * Susun input password dengan ID id dan placeholder ph, beserta tombol tampil/sembunyikan; tidak mengirim password.
 */
function passwordField(id, ph) {
  return `<div class="pwf"><input type="password" id="${id}" placeholder="${ph}"><button type="button" class="eye" ${bindAction(
    'click',
    function (event) {
      const i = document.getElementById(`${id}`);
      i.type = i.type === 'password' ? 'text' : 'password';
    },
  )}>👁</button></div>`;
}
/**
 * Susun form siswa sesuai authTabs.s; pilihan kelas memakai state dari /state. Tombol mengarah ke wrapper loginStudent/registerStudent.
 */
function renderStudentAuthPage() {
  const d = authTabs.s === 'daftar';
  const open = appState.db.classes.filter((c) => c.open);
  return (
    topbar() +
    `<div class="auth fade"><div class="card">
    <span class="chip t">${translate('studentBadge')}</span>
    <h2 style="margin-top:10px">${d ? translate('studentRegTitle') : translate('studentLoginTitle')}</h2>
    <p class="muted">${d ? translate('studentRegSub') : translate('studentLoginSub')}</p>
    ${authTabsMarkup('s')}
    ${
      d
        ? `
      <label>${appState.language === 'id' ? 'Nama panggilan' : 'Nickname'}</label><input type="text" id="nm" placeholder="${appState.language === 'id' ? 'nama panggilanmu' : 'your nickname'}">
      <label>${appState.language === 'id' ? 'Kelas' : 'Class'}</label><select id="kl">${open.map((c) => `<option>${escapeHtml(c.n)}</option>`).join('')}</select>
      <label>Email</label><input type="email" id="em" placeholder="email@contoh.com">
      <label>${appState.language === 'id' ? 'Kata sandi' : 'Password'}</label>${passwordField('pw', appState.language === 'id' ? 'minimal 6 karakter' : 'at least 6 characters')}
      <label>${appState.language === 'id' ? 'Ulangi kata sandi' : 'Confirm password'}</label>${passwordField('pw2', appState.language === 'id' ? 'ulangi kata sandi' : 'repeat password')}
      <label class="ck"><input type="checkbox" id="ag"> <span>${appState.language === 'id' ? 'Saya paham tujuan penggunaan media dan data yang disimpan.' : 'I understand the purpose of this media and the data stored.'}</span></label>
    `
        : `
      <label>Email</label><input type="email" id="em" placeholder="email@contoh.com">
      <label>${appState.language === 'id' ? 'Kata sandi' : 'Password'}</label>${passwordField('pw', appState.language === 'id' ? 'kata sandi' : 'password')}
      <div style="text-align:right;margin-top:8px"><button class="btn g sm" ${bindAction(
        'click',
        function (event) {
          showAccountHelp();
        },
      )}>${appState.language === 'id' ? 'Lupa kata sandi?' : 'Forgot password?'}</button></div>
    `
    }
    <div class="err" id="er"></div>
    <button class="btn t" style="width:100%" ${bindAction('click', function (event) {
      (d ? registerStudent : loginStudent)();
    })}>${d ? (appState.language === 'id' ? 'Daftar & Mulai Belajar' : 'Register & Start Studying') : translate('tabMasuk')}</button>
    <button class="btn g sm" style="margin-top:14px" data-route="login-guru" ${bindAction(
      'click',
      function (event) {
        navigate('login-guru');
      },
    )}>${appState.language === 'id' ? 'Masuk / Daftar sebagai Guru BK' : 'Sign In / Register as Counselor'}</button>
  </div></div>`
  );
}
/**
 * Teruskan pendaftaran siswa ke authenticate dengan role siswa dan register=true.
 */
async function registerStudent() {
  await authenticate('siswa', true);
}
/**
 * Teruskan login siswa ke authenticate dengan role siswa dan register=false.
 */
async function loginStudent() {
  await authenticate('siswa', false);
}
/**
 * Susun form guru sesuai authTabs.g; mode daftar menambahkan sekolah dan kode undangan. Tombol mengarah ke wrapper loginTeacher/registerTeacher.
 */
function renderTeacherAuthPage() {
  const d = authTabs.g === 'daftar';
  return (
    topbar() +
    `<div class="auth fade"><div class="card">
    <span class="chip">${translate('guruBadge')}</span>
    <h2 style="margin-top:10px">${d ? translate('guruRegTitle') : translate('guruLoginTitle')}</h2>
    <p class="muted">${d ? translate('guruRegSub') : translate('guruLoginSub')}</p>
    ${authTabsMarkup('g')}
    ${
      d
        ? `
      <label>${appState.language === 'id' ? 'Nama lengkap & gelar' : 'Full name & title'}</label><input type="text" id="nm" placeholder="${appState.language === 'id' ? 'mis. Mega Aria Monica, M.Pd' : 'e.g. Sarah Johnson, M.Ed'}">
      <label>${appState.language === 'id' ? 'Asal sekolah' : 'School name'}</label><input type="text" id="sk" placeholder="SMA Negeri 1">
      <label>Kode undangan guru BK</label><input type="password" id="invite" autocomplete="off" placeholder="Kode dari pengelola website">
      <label>Email</label><input type="email" id="em" placeholder="email@sekolah.id">
      <label>${appState.language === 'id' ? 'Kata sandi' : 'Password'}</label>${passwordField('pw', appState.language === 'id' ? 'minimal 6 karakter' : 'at least 6 characters')}
      <label>${appState.language === 'id' ? 'Ulangi kata sandi' : 'Confirm password'}</label>${passwordField('pw2', appState.language === 'id' ? 'ulangi kata sandi' : 'repeat password')}
      <label class="ck"><input type="checkbox" id="ag"><span>Saya memahami tujuan media dan data akun yang disimpan.</span></label>
    `
        : `
      <label>Email</label><input type="email" id="em" placeholder="email@sekolah.id">
      <label>${appState.language === 'id' ? 'Kata sandi' : 'Password'}</label>${passwordField('pw', appState.language === 'id' ? 'kata sandi' : 'password')}
      <div style="text-align:right;margin-top:8px"><button class="btn g sm" ${bindAction(
        'click',
        function (event) {
          showAccountHelp();
        },
      )}>${appState.language === 'id' ? 'Lupa kata sandi?' : 'Forgot password?'}</button></div>
    `
    }
    <div class="err" id="er"></div>
    <button class="btn" style="width:100%" ${bindAction('click', function (event) {
      (d ? registerTeacher : loginTeacher)();
    })}>${d ? translate('tabDaftar') : translate('tabMasuk')}</button>
    <button class="btn g sm" style="margin-top:14px" data-route="login-siswa" ${bindAction(
      'click',
      function (event) {
        navigate('login-siswa');
      },
    )}>${appState.language === 'id' ? 'Masuk / Daftar sebagai Siswa' : 'Sign In / Register as Student'}</button>
  </div></div>`
  );
}
/**
 * Teruskan pendaftaran guru ke authenticate dengan role guru dan register=true.
 */
async function registerTeacher() {
  await authenticate('guru', true);
}
/**
 * Teruskan login guru ke authenticate dengan role guru dan register=false.
 */
async function loginTeacher() {
  await authenticate('guru', false);
}
/**
 * Buka dialog bantuan akun. Pemulihan melalui email belum diimplementasikan; fungsi ini tidak mengirim email/reset password.
 */
function showAccountHelp() {
  openModal(
    `<h3>${appState.language === 'id' ? 'Bantuan akun' : 'Account help'}</h3><p style="margin:12px 0">${appState.language === 'id' ? 'Pemulihan melalui email belum tersedia pada versi tugas ini. Hubungi pengelola website untuk bantuan akun.' : 'Email recovery is not available in this version. Contact the website operator for account assistance.'}</p><button class="btn" ${bindAction(
      'click',
      function (event) {
        closeModal();
      },
    )}>${appState.language === 'id' ? 'Tutup' : 'Close'}</button>`,
  );
}
export { renderStudentAuthPage, renderTeacherAuthPage };
