/**
 * TUJUAN: Memetakan nama halaman ke renderer dan memasang event setelah HTML masuk ke DOM.
 * DIPANGGIL DARI: renderApp() pada app/navigation.js melalui callback yang dipasang main.js.
 * TERHUBUNG KE: appState.view menentukan halaman; features/pages menghasilkan HTML; lib/events.js memasang event pada #root.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { appState } from './state.js';
import { renderAccountPage } from '../features/account/account.js';
import { renderStudentAuthPage, renderTeacherAuthPage } from '../features/auth/auth-page.js';
import { renderClassesPage } from '../features/classes/classes.js';
import { renderStudentConsultations } from '../features/consultations/student-consultations.js';
import {
  renderCounselingSchedule,
  renderTeacherInbox,
} from '../features/consultations/teacher-consultations.js';
import { renderStudentDashboard } from '../features/dashboard/student-dashboard.js';
import {
  renderNeedsSummary,
  renderTeacherDashboard,
} from '../features/dashboard/teacher-dashboard.js';
import { renderFocusPage } from '../features/focus/focus.js';
import { renderFollowUpPage } from '../features/follow-up/follow-up.js';
import { renderGuidesPage } from '../features/guides/guides.js';
import { renderHabitsPage } from '../features/habits/habits.js';
import { renderNotesPage } from '../features/notes/notes.js';
import { renderPlannerPage } from '../features/planner/planner.js';
import { renderPrivacyPage } from '../features/privacy/privacy.js';
import { renderProgressPage } from '../features/progress/progress.js';
import {
  renderReflectionPage,
  renderSharedReflections,
} from '../features/reflections/reflections.js';
import { renderTipsPage } from '../features/tips/tips.js';
import { query } from '../lib/dom.js';
import { mountEvents, resetBindings } from '../lib/events.js';
import { renderHomePage } from '../pages/home.js';
// Key di sini harus sama dengan appState.view dan argumen navigate() pada menu/tombol.
const pages = {
  home: renderHomePage,
  'login-siswa': renderStudentAuthPage,
  'login-guru': renderTeacherAuthPage,
  beranda: renderStudentDashboard,
  panduan: renderGuidesPage,
  kenali: renderHabitsPage,
  rencana: renderPlannerPage,
  fokus: renderFocusPage,
  capaian: renderProgressPage,
  rangkum: renderNotesPage,
  refleksi: renderReflectionPage,
  hubungi: renderStudentConsultations,
  privasi: renderPrivacyPage,
  'g-dasbor': renderTeacherDashboard,
  'g-kelas': renderClassesPage,
  'g-masuk': renderTeacherInbox,
  'g-jadwal': renderCounselingSchedule,
  'g-refl': renderSharedReflections,
  'g-tl': renderFollowUpPage,
  'g-konten': renderTipsPage,
  'g-rekap': renderNeedsSummary,
  'g-akun': renderAccountPage,
};
/**
 * Periksa peran untuk halaman aktif, pilih fungsi dari pages, ganti isi #root, lalu pasang event. Guard UI membantu navigasi; backend tetap memeriksa akses setiap request.
 */
function renderCurrentPage() {
  const guard =
    (appState.view.startsWith('g-') && (!appState.user || appState.user.role !== 'guru')) ||
    (!appState.view.startsWith('g-') &&
      !['home', 'login-siswa', 'login-guru'].includes(appState.view) &&
      !(appState.view === 'panduan' && appState.user?.role === 'guru') &&
      (!appState.user || appState.user.role !== 'siswa'));
  if (guard) appState.view = 'home';
  // Urutannya penting: mulai daftar callback baru → hasilkan HTML → masukkan ke DOM → pasang event.
  resetBindings();
  query('#root').innerHTML = pages[appState.view]();
  mountEvents(query('#root'));
}
export { renderCurrentPage };
