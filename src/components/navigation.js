/**
 * TUJUAN: Menyusun topbar publik, menu siswa/guru, dan kerangka halaman setelah login.
 * DIPANGGIL DARI: pages/home.js, halaman auth, dan renderer fitur melalui appShell()/pageHeader().
 * TERHUBUNG KE: bindAction memasang aksi navigasi, bahasa, logout, dan refresh; markup dikembalikan ke router untuk dimasukkan ke #root.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { appState } from '../app/state.js';
import { appShell } from './app-shell.js';
import { publicTopbar as topbar } from './public-shell.js';
/**
 * Jumlahkan hitungan siswa dari backend (c.siswa) dan daftar users yang cocok kelasnya. Pada state API saat ini users kosong, sehingga hitungan utama berasal dari server.
 */
const countClassStudents = (c) => c.siswa + appState.db.users.filter((u) => u.cls === c.n).length;
/**
 * Susun judul ti, subjudul su, dan HTML aksi opsional x. Pemanggil bertanggung jawab meloloskan teks pengguna sebelum membuat markup ini.
 */
const pageHeader = (ti, su, x = '') =>
  `<div class="ph"><div><h1>${ti}</h1><p class="muted">${su}</p></div>${x}</div>`;
export { countClassStudents, topbar, appShell, pageHeader };
