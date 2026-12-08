/**
 * TUJUAN: Menyusun masuk/daftar siswa, masuk guru/admin, dan bantuan akun.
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
import { resource, resourceStatus } from '../../services/resources.js';
let registrationSchool = '';

/** Pilihan sekolah publik membawa daftar kelas terbuka. Pergantian sekolah hanya mengganti select kelas, bukan isian lain. */
function registrationContext() {
  if (!appState.capabilities.multiSchool) return null;
  const r = resource('/public/schools');
  // Jangan otomatis memilih sekolah yang tidak punya kelas dengan pendaftaran terbuka.
  const schools = (r.data?.items || []).filter((school) =>
    school.classes?.some((classroom) => classroom.open),
  );
  if (!schools.some((s) => s.id === registrationSchool)) registrationSchool = schools[0]?.id || '';
  return { r, schools, school: schools.find((s) => s.id === registrationSchool) };
}
function schoolField(context) {
  const noOpenClasses = context.r.status === 'ready' && context.schools.length === 0;
  return `${resourceStatus(context.r)}<label>${appState.language === 'id' ? 'Sekolah' : 'School'}</label><select id="schoolId" ${context.r.status !== 'ready' ? 'disabled' : ''} ${bindAction(
    'change',
    function () {
      registrationSchool = this.value;
      const school = context.schools.find((s) => s.id === this.value);
      const classSelect = document.getElementById('kl');
      if (classSelect)
        classSelect.innerHTML = `<option value="" disabled selected>${appState.language === 'id' ? 'Pilih kelas' : 'Select a class'}</option>${(
          school?.classes || []
        )
          .filter((c) => c.open)
          .map((c) => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`)
          .join('')}`;
      const schoolName = document.getElementById('sk');
      if (schoolName) schoolName.value = school?.name || '';
    },
  )}>${context.schools.map((s) => `<option value="${escapeHtml(s.id)}" ${s.id === registrationSchool ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}</select>${noOpenClasses ? `<p class="note">${appState.language === 'id' ? 'Belum ada kelas yang dibuka untuk pendaftaran siswa.' : 'No classes are currently open for student registration.'}</p>` : ''}`;
}
/**
 * Ganti tab masuk/daftar siswa, lalu render ulang form. Guru hanya memiliki formulir masuk.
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
  const context = d ? registrationContext() : null;
  const open = context
    ? (context.school?.classes || []).filter((c) => c.open).map((c) => ({ n: c.name }))
    : appState.db.classes.filter((c) => c.open);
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
      ${context ? schoolField(context) : ''}
      <label>${appState.language === 'id' ? 'Kelas' : 'Class'}</label><select id="kl" required ${open.length ? '' : 'disabled'}><option value="" disabled selected>${appState.language === 'id' ? 'Pilih kelas' : 'Select a class'}</option>${open.map((c) => `<option value="${escapeHtml(c.n)}">${escapeHtml(c.n)}</option>`).join('')}</select>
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
    )}>${appState.language === 'id' ? 'Masuk sebagai Guru BK' : 'Sign In as Counselor'}</button>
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
 * Guru hanya masuk dengan akun buatan admin melalui /auth/login; tidak memakai tab atau endpoint pendaftaran.
 */
function renderTeacherAuthPage() {
  return (
    topbar() +
    `<div class="auth fade"><div class="card">
    <span class="chip">${translate('guruBadge')}</span>
    <h2 style="margin-top:10px">${translate('guruLoginTitle')}</h2>
    <p class="muted">${translate('guruLoginSub')}</p>
      <label>Email</label><input type="email" id="em" placeholder="email@sekolah.id">
      <label>${appState.language === 'id' ? 'Kata sandi' : 'Password'}</label>${passwordField('pw', appState.language === 'id' ? 'kata sandi' : 'password')}
      <div style="text-align:right;margin-top:8px"><button class="btn g sm" ${bindAction(
        'click',
        function (event) {
          showAccountHelp();
        },
      )}>${appState.language === 'id' ? 'Lupa kata sandi?' : 'Forgot password?'}</button></div>
    <div class="err" id="er"></div>
    <button class="btn" style="width:100%" ${bindAction('click', function (event) {
      loginTeacher();
    })}>${translate('tabMasuk')}</button>
    <p class="note" style="margin-top:16px">${translate('guruAccountHelp')}</p>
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
/** Admin hanya masuk dengan akun yang sudah dibuat pengelola; tidak ada pendaftaran admin publik. */
function renderAdminAuthPage() {
  return (
    topbar() +
    `<div class="auth fade"><div class="card"><span class="chip role-admin">Admin Pusat</span><h2 style="margin-top:12px">${appState.language === 'id' ? 'Masuk Admin Pusat' : 'Central Admin Sign In'}</h2><p class="muted">${appState.language === 'id' ? 'Gunakan akun administrator terdaftar untuk mengelola sekolah dan layanan.' : 'Use your registered administrator account to manage schools and services.'}</p><form ${bindAction(
      'submit',
      function (event) {
        event.preventDefault();
        authenticate('admin', false);
      },
    )}><label>Email<input type="email" id="em" required autocomplete="username"></label><label>${appState.language === 'id' ? 'Kata sandi' : 'Password'}<input type="password" id="pw" required autocomplete="current-password" minlength="6"></label><p class="err" id="er" role="alert"></p><button class="btn" type="submit" style="width:100%">${translate('tabMasuk')}</button></form><p class="note" style="margin-top:16px">${appState.language === 'id' ? 'Tidak memiliki akses? Hubungi pengelola yang membuat akunmu.' : 'Need access? Contact the operator who created your account.'}</p></div></div>`
  );
}
export { renderStudentAuthPage, renderTeacherAuthPage, renderAdminAuthPage };
