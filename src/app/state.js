/**
 * TUJUAN: Menyediakan satu state bersama dalam memori tab browser, bukan koneksi database.
 * DIPANGGIL DARI: bootstrap/sync mengisi data dari server; komponen dan fitur membaca atau mengubahnya.
 * TERHUBUNG KE: getCurrentStudent memilih data akun siswa; focusTimer dan authTabs menyimpan keadaan antarmuka sementara.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { loadPreference } from '../lib/preferences.js';
import { publicEntryView } from '../lib/entry-route.js';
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
  // Kemampuan layanan baru dikirim server; tidak diasumsikan tersedia pada backend versi lama.
  capabilities: {},
  // Menu memakai view internal; /admin/login juga dapat membuka form melalui URL langsung.
  view: publicEntryView(globalThis.location?.pathname || '/'),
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
// Hanya siswa memiliki pilihan tab masuk/daftar. Guru/admin hanya masuk.
export const authTabs = {
  s: 'masuk',
};
