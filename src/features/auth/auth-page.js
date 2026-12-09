/** Shared visual auth shell. Existing authenticate() owns validation, payloads, busy gate and routing. */
import { renderApp } from '../../app/navigation.js';
import { appState, authTabs } from '../../app/state.js';
import { closeModal } from '../../components/modal.js';
import { topbar } from '../../components/navigation.js';
import { publicText as text, publicGo, publicDialog } from '../../components/public-shell.js';
import { button, input, select, checkbox, badge, notice } from '../../components/ui/components.js';
import { passwordIcon } from '../../components/ui/public-illustration.js';
import { studyIllustration } from '../../components/ui/study-illustration.js';
import { translate } from '../../i18n/index.js';
import { escapeHtml as safe } from '../../lib/dom.js';
import { bindAction } from '../../lib/events.js';
import { authenticate } from './auth-actions.js';
import { resource, resourceStatus } from '../../services/resources.js';
let registrationSchool = '';

function registrationContext() {
  if (!appState.capabilities.multiSchool) return null;
  const r = resource('/public/schools');
  const schools =
    r.status === 'ready'
      ? (r.data?.items || []).filter((school) =>
          (school.classes || []).some((classroom) => classroom.open),
        )
      : [];
  if (!schools.some((s) => s.id === registrationSchool)) registrationSchool = schools[0]?.id || '';
  return { r, schools, school: schools.find((s) => s.id === registrationSchool) };
}
function schoolField(context) {
  const noOpenSchools = context.r.status === 'ready' && !context.schools.length;
  return (
    resourceStatus(context.r) +
    (noOpenSchools
      ? notice({
          title: text('Belum ada sekolah dengan kelas terbuka', 'No school has an open class'),
          message: text(
            'Pendaftaran siswa belum dapat dilakukan. Silakan hubungi pengelola aplikasi.',
            'Student registration is unavailable. Please contact the application operator.',
          ),
          tone: 'warning',
        })
      : '') +
    select({
      id: 'schoolId',
      label: text('Sekolah', 'School'),
      value: registrationSchool,
      required: true,
      disabled: context.r.status !== 'ready' || noOpenSchools,
      options: [
        ['', text('Pilih sekolah', 'Choose a school')],
        ...context.schools.map((school) => [school.id, school.name]),
      ],
      onChange: function () {
        registrationSchool = this.value;
        const school = context.schools.find((s) => s.id === this.value);
        const classSelect = document.getElementById('kl');
        if (classSelect) {
          const classes = (school?.classes || []).filter((classroom) => classroom.open);
          classSelect.innerHTML =
            `<option value="">${text('Pilih kelas', 'Choose a class')}</option>` +
            classes
              .map(
                (classroom) =>
                  `<option value="${safe(classroom.name)}">${safe(classroom.name)}</option>`,
              )
              .join('');
          classSelect.value = '';
          classSelect.disabled = !classes.length;
        }
        const schoolName = document.getElementById('sk');
        if (schoolName) schoolName.value = school?.name || '';
      },
    })
  );
}
function authTabsMarkup() {
  return `<div class="seg cp-auth-tabs" role="group" aria-label="${text('Akses siswa', 'Student access')}">${[
    ['masuk', 'tabMasuk'],
    ['daftar', 'tabDaftar'],
  ]
    .map(
      ([mode, key]) =>
        `<button type="button" class="${authTabs.s === mode ? 'on' : ''}" aria-pressed="${authTabs.s === mode}" ${bindAction(
          'click',
          () => {
            authTabs.s = mode;
            renderApp();
          },
        )}>${translate(key)}</button>`,
    )
    .join('')}</div>`;
}
function passwordField(id, register, admin) {
  const label =
    id === 'pw2' ? text('Ulangi kata sandi', 'Confirm password') : text('Kata sandi', 'Password');
  const field = input({
    id,
    type: 'password',
    label,
    autocomplete: register ? 'new-password' : 'current-password',
    required: admin,
    minLength: admin ? 6 : undefined,
    help:
      register && id === 'pw'
        ? text('Gunakan minimal 6 karakter.', 'Use at least 6 characters.')
        : '',
  });
  return `<div class="cp-password-field">${field}<button type="button" class="ds-button ds-button--ghost ds-button--icon cp-password-toggle" data-password-toggle="${id}" aria-label="${text('Tampilkan kata sandi', 'Show password')}${id === 'pw2' ? text(' konfirmasi', ' confirmation') : ''}" aria-pressed="false" aria-controls="${id}" ${bindAction(
    'click',
    () => {
      const control = document.getElementById(id);
      control.type = control.type === 'password' ? 'text' : 'password';
    },
  )}>${passwordIcon()}</button></div>`;
}
function showAccountHelp() {
  publicDialog(
    text('Bantuan akun', 'Account help'),
    `<p>${text('Pemulihan melalui email belum tersedia pada versi tugas ini. Hubungi pengelola website untuk bantuan akun.', 'Email recovery is not available in this version. Contact the website operator for account assistance.')}</p>`,
    button({ label: text('Tutup', 'Close'), onClick: closeModal }),
  );
}
function renderAuth(role) {
  const student = role === 'siswa';
  const register = student && authTabs.s === 'daftar';
  const admin = role === 'admin';
  const context = register ? registrationContext() : null;
  const open = context
    ? (context.school?.classes || []).filter((c) => c.open).map((c) => ({ n: c.name }))
    : appState.db.classes.filter((c) => c.open);
  const registrationReady = context
    ? context.r.status === 'ready' && Boolean(context.school) && open.length > 0
    : open.length > 0;
  const roleLabel = student
    ? text('Peserta Didik', 'Student')
    : admin
      ? text('Admin Pusat', 'Central Admin')
      : text('Guru BK', 'School Counselor');
  const title = student
    ? register
      ? text('Daftar Akun Siswa', 'Create Student Account')
      : text('Masuk sebagai Siswa', 'Sign In as Student')
    : admin
      ? text('Masuk Admin Pusat', 'Central Admin Sign In')
      : text('Masuk sebagai Guru BK', 'Sign In as Counselor');
  const subtitle = student
    ? translate(register ? 'studentRegSub' : 'studentLoginSub')
    : admin
      ? text(
          'Gunakan akun administrator terdaftar untuk mengelola sekolah dan layanan.',
          'Use your registered administrator account to manage schools and services.',
        )
      : translate('guruLoginSub');
  const submitLabel = register
    ? text('Daftar & Mulai Belajar', 'Register & Start Studying')
    : translate('tabMasuk');
  return `${topbar()}<main class="cp-public ds-root" id="public-main" tabindex="-1"><div class="auth cp-auth" data-auth-key="${role}-${register ? 'register' : 'login'}" data-view="login-${role}">
    <section class="cp-auth-story" aria-label="${text('Tentang Time to Study', 'About Time to Study')}"><p class="ds-eyebrow">TIME TO STUDY</p><h2>${student ? text('Ruang untuk belajar.\nWaktu untuk bertumbuh.', 'Room to learn.\nTime to grow.') : text('Dampingi setiap\nlangkah kecil.', 'Support every\nsmall step.')}</h2><p>${student ? text('Susun rencana yang realistis, temukan fokus, dan refleksikan prosesmu bersama guru BK.', 'Make realistic plans, find your focus, and reflect on your progress with your counselor.') : text('Media pendukung Bimbingan dan Konseling untuk strategi belajar efektif siswa SMA.', 'Digital guidance and counseling support for effective high-school study strategies.')}</p>${studyIllustration()}<p class="cp-auth-story-note">${text('Belajar dengan ritmemu sendiri.', 'Learn at your own pace.')}</p></section>
    <section class="card cp-auth-form">${badge({ label: roleLabel })}<h1>${title}</h1><p class="ds-muted">${subtitle}</p>${student ? authTabsMarkup() : ''}
    <form ${admin ? '' : 'novalidate'} ${bindAction('submit', (event) => {
      event.preventDefault();
      authenticate(role, register);
    })}>
      ${register ? `${input({ id: 'nm', label: text('Nama panggilan', 'Nickname'), autocomplete: 'nickname' })}${context ? schoolField(context) : ''}${select({ id: 'kl', label: text('Kelas', 'Class'), required: true, disabled: !open.length, options: [['', text('Pilih kelas', 'Choose a class')], ...open.map((entry) => [entry.n, entry.n])] })}` : ''}
      ${input({ id: 'em', type: 'email', label: 'Email', autocomplete: 'username', required: admin })}
      ${passwordField('pw', register, admin)}${register ? passwordField('pw2', true, false) : ''}
      ${register ? checkbox({ id: 'ag', label: text('Saya paham tujuan penggunaan media dan data yang disimpan.', 'I understand the purpose of this media and the data stored.') }) : !admin ? `<div class="cp-recovery">${button({ label: text('Lupa kata sandi?', 'Forgot password?'), variant: 'ghost', onClick: showAccountHelp })}</div>` : ''}
      <p class="err cp-auth-error" id="er" role="alert" tabindex="-1"></p>
      ${button({ label: submitLabel, type: 'submit', disabled: register && !registrationReady }).replace('<button', `<button data-auth-submit${register && !registrationReady ? ' data-auth-unavailable="true"' : ''}`)}
    </form>
    ${
      role === 'guru'
        ? `<p class="cp-account-help">${translate('guruAccountHelp')}</p>`
        : admin
          ? `<p class="cp-account-help">${text('Tidak memiliki akses? Hubungi pengelola yang membuat akunmu.', 'Need access? Contact the operator who created your account.')}</p>`
          : `<p class="cp-auth-privacy">${text('Pilihan berbagi data tetap berada pada pengaturanmu.', 'Manage your data-sharing choices in your settings.')} <a href="/#privasi-publik" ${bindAction(
              'click',
              (event) => {
                event.preventDefault();
                publicGo('home');
                document.getElementById('privasi-publik')?.scrollIntoView();
              },
            )}>${text('Tentang privasi', 'About privacy')}</a></p>`
    }
    ${!admin ? button({ label: student ? text('Masuk sebagai Guru BK', 'Sign In as Counselor') : text('Masuk / Daftar sebagai Siswa', 'Sign In / Register as Student'), variant: 'ghost', onClick: () => publicGo(student ? 'login-guru' : 'login-siswa') }).replace('<button', `<button data-route="${student ? 'login-guru' : 'login-siswa'}"`) : ''}
    </section></div></main>`;
}
export const renderStudentAuthPage = () => renderAuth('siswa');
export const renderTeacherAuthPage = () => renderAuth('guru');
export const renderAdminAuthPage = () => renderAuth('admin');
