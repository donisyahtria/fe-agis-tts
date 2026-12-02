/**
 * TUJUAN: Menyusun topbar publik, menu siswa/guru, dan kerangka halaman setelah login.
 * DIPANGGIL DARI: pages/home.js, halaman auth, dan renderer fitur melalui appShell()/pageHeader().
 * TERHUBUNG KE: bindAction memasang aksi navigasi, bahasa, logout, dan refresh; markup dikembalikan ke router untuk dimasukkan ke #root.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { navigate } from '../app/navigation.js';
import { appState } from '../app/state.js';
import { setLanguage, translate } from '../i18n/index.js';
import { escapeHtml } from '../lib/dom.js';
import { bindAction } from '../lib/events.js';
import { logout } from '../features/auth/auth-actions.js';
import { manualRefresh } from '../app/actions.js';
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
 * Susun navigasi publik: logo, pilihan bahasa, tombol siswa/guru, dan gulir ke bagian fitur. Semua aksi memakai bindAction().
 */
function topbar() {
  return `<div class="top"><div class="wrap">
    <div class="logo" data-route="home" ${bindAction('click', function (event) {
      navigate('home');
    })}><i>⏱</i>Time to Study</div>
    <div class="row">
      ${languageToggle()}
      <button class="btn g sm hide-m" ${bindAction('click', function (event) {
        document.getElementById('fitur')?.scrollIntoView({
          behavior: 'smooth',
        });
      })}>${appState.language === 'id' ? 'Fitur' : 'Features'}</button>
      <button class="btn t sm" data-route="login-siswa" ${bindAction('click', function (event) {
        navigate('login-siswa');
      })}>${appState.language === 'id' ? 'Siswa' : 'Student'}</button>
      <button class="btn sm" data-route="login-guru" ${bindAction('click', function (event) {
        navigate('login-guru');
      })}>${appState.language === 'id' ? 'Guru BK' : 'Counselor'}</button>
    </div>
  </div></div>`;
}
/**
 * Kembalikan daftar [nama view, ikon, label terjemahan] untuk menu siswa; nama view harus cocok dengan pages pada router.
 */
function studentNavigation() {
  return [
    ['beranda', '🏠', translate('navBeranda')],
    ['panduan', '📖', translate('navPanduan')],
    ['kenali', '🔍', translate('navKenali')],
    ['rencana', '⏰', translate('navRencana')],
    ['fokus', '⏱', translate('navFokus')],
    ['capaian', '🏆', translate('navCapaian')],
    ['rangkum', '📝', translate('navRangkum')],
    ['refleksi', '🪞', translate('navRefleksi')],
    ['hubungi', '💬', translate('navHubungi')],
    ['privasi', '🔒', translate('navPrivasi')],
  ];
}
/**
 * Kembalikan daftar menu guru, termasuk panduan yang dapat dibuka kedua peran. Daftar ini dipakai sidebar dan tabbar.
 */
function teacherNavigation() {
  return [
    ['g-dasbor', '📊', translate('gDasbor')],
    ['panduan', '📖', translate('navPanduan')],
    ['g-kelas', '🏫', translate('gKelas')],
    ['g-masuk', '📥', translate('gMasuk')],
    ['g-jadwal', '📅', translate('gJadwal')],
    ['g-refl', '🪞', translate('gRefl')],
    ['g-tl', '📌', translate('gTL')],
    ['g-konten', '✏️', translate('gKonten')],
    ['g-rekap', '📈', translate('gRekap')],
    ['g-akun', '⚙️', translate('gAkun')],
  ];
}
/**
 * Bungkus HTML body fitur dengan menu sesuai role, tombol keluar, dan tombol refresh pada halaman tertentu. Hanya dipanggil setelah user login tersedia.
 */
function appShell(body) {
  const nav = appState.user.role === 'guru' ? teacherNavigation() : studentNavigation();
  const newMsg = appState.db.inbox.filter((m) => m.status === 'Baru').length;
  return `<div class="app">
    <aside class="side">
      <div class="row" style="justify-content:space-between;margin:0 6px 12px">
        <div class="logo" style="margin:0" data-route="${nav[0][0]}" ${bindAction(
          'click',
          function (event) {
            navigate(`${nav[0][0]}`);
          },
        )}><i>⏱</i>Time to Study</div>
      </div>
      <div class="row" style="justify-content:space-between;margin:0 6px 12px">
        <span class="chip ${appState.user.role === 'guru' ? '' : 't'}">${appState.user.role === 'guru' ? translate('guruBadge') : (appState.language === 'id' ? 'Kelas ' : 'Class ') + escapeHtml(appState.user.cls)}</span>
        ${languageToggle()}
      </div>
      ${nav
        .map(
          (n) =>
            `<button class="nv ${appState.view === n[0] ? 'on' : ''}" data-route="${n[0]}" ${bindAction(
              'click',
              function (event) {
                navigate(`${n[0]}`);
              },
            )}><span>${n[1]}</span>${n[2]}${n[0] === 'g-masuk' && newMsg ? `<span class="b">${newMsg}</span>` : ''}</button>`,
        )
        .join('')}
      <div style="flex:1"></div>
      <button class="nv" ${bindAction('click', function (event) {
        logout();
      })}><span>🚪</span>${translate('navKeluar')}</button>
    </aside>
    <main class="main fade">${
      ['hubungi', 'g-masuk', 'g-refl', 'g-dasbor'].includes(appState.view)
        ? `<div class="row" style="justify-content:flex-end;margin-bottom:12px"><button class="btn g sm" ${bindAction(
            'click',
            function (event) {
              manualRefresh();
            },
          )}>${appState.language === 'id' ? 'Perbarui data' : 'Refresh data'}</button></div>`
        : ''
    }${body}</main>
  </div>
  <nav class="tabbar">
    ${nav
      .map(
        (n) =>
          `<button class="${appState.view === n[0] ? 'on' : ''}" data-route="${n[0]}" ${bindAction(
            'click',
            function (event) {
              navigate(`${n[0]}`);
            },
          )}><span>${n[1]}</span>${n[2].split(' ')[0]}</button>`,
      )
      .join('')}
    <button ${bindAction('click', function (event) {
      logout();
    })}><span>🚪</span>${translate('navKeluar').split(' ')[0]}</button>
  </nav>`;
}
/**
 * Susun judul ti, subjudul su, dan HTML aksi opsional x. Pemanggil bertanggung jawab meloloskan teks pengguna sebelum membuat markup ini.
 */
const pageHeader = (ti, su, x = '') =>
  `<div class="ph"><div><h1>${ti}</h1><p class="muted">${su}</p></div>${x}</div>`;
export { countClassStudents, topbar, appShell, pageHeader };
