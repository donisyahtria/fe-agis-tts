/**
 * TUJUAN: Menyediakan satu state bersama dalam memori tab browser, bukan koneksi database.
 * DIPANGGIL DARI: bootstrap/sync mengisi data dari server; komponen dan fitur membaca atau mengubahnya.
 * TERHUBUNG KE: getCurrentStudent memilih data akun siswa; focusTimer dan authTabs menyimpan keadaan antarmuka sementara.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { loadPreference } from '../lib/preferences.js';
// db adalah bentuk state tampilan dari GET /api/state; bukan tabel Prisma atau database browser.
const appState = {
  db: {
    classes: [],
    inbox: [],
    shared: [],
    follow: [],
    content: [],
    gurus: [],
    users: [],
    guideAttachments: {},
    guruReminders: [],
    students: {},
    adminUnlocked: false,
  },
  user: null,
  // Nama halaman internal yang dicari pada pages di router.js. Tidak memakai URL router.
  view: 'home',
  language: loadPreference('tts_lang', 'id'),
  remindersEnabled: loadPreference('tts_notif_on', false),
  // Pilihan/edit ini hanya bertahan di memori tab; tidak menjadi data profil akun.
  selectedMessage: null,
  editingTip: null,
};
/**
 * Kembalikan referensi data siswa dari db.students[email] untuk akun aktif, atau null untuk guru/pengunjung. Perubahan objek ini masih di memori sampai disimpan melalui sync.
 */
function getCurrentStudent() {
  return appState.user?.role === 'siswa' ? appState.db.students[appState.user.email] : null;
}
export { appState, getCurrentStudent };
// Interval (i), sisa detik (left), dan status (run) tidak dipersistenkan. Menit fokus selesai disimpan terpisah.
export const focusTimer = {
  mode: 'fokus',
  left: 1500,
  run: false,
  i: null,
};
// s=siswa, g=guru; masing-masing menyimpan tab masuk/daftar yang sedang ditampilkan.
export const authTabs = {
  s: 'masuk',
  g: 'masuk',
};
