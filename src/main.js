/**
 * TUJUAN: Titik masuk frontend: memuat CSS dan menyalakan modul aplikasi sekali saat halaman dibuka.
 * DIPANGGIL DARI: index.html melalui script type="module"; Vite memproses semua import.
 * TERHUBUNG KE: app/navigation.js menerima renderer dari app/router.js; bootstrap mengambil state, sync dan reminders memasang listener/timer.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import './styles/index.css';
import './styles/ui-fonts.css';
import './styles/ui.css';
import './styles/application-shell.css';
import './styles/student-dashboard.css';
import './styles/public.css';
import './styles/student-workspace.css';
import './styles/staff-workspace.css';
import './styles/component-consistency.css';
import './styles/access-recovery.css';
import { bootstrap } from './app/bootstrap.js';
import { initializeNavigation } from './app/navigation.js';
import { renderCurrentPage } from './app/router.js';
import { startReminders } from './features/reminders/reminders.js';
import { startSyncListeners } from './services/sync.js';

// 1. Hubungkan navigasi dengan router sebelum bootstrap atau aksi fitur memanggil renderApp().
initializeNavigation(renderCurrentPage);
// 2. Pasang listener simpan/penutupan tab satu kali, bukan setiap halaman dirender.
startSyncListeners();
// 3. Mulai pemeriksa pengingat; callback baru bekerja untuk data akun yang sudah dimuat.
startReminders();
// 4. Ambil data/session dari server. Fungsi async menangani sukses dan gagalnya di bootstrap.js.
bootstrap();
