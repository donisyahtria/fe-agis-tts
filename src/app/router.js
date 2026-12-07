/**
 * TUJUAN: Memetakan nama halaman ke renderer dan memasang event setelah HTML masuk ke DOM.
 * DIPANGGIL DARI: renderApp() pada app/navigation.js melalui callback yang dipasang main.js.
 * TERHUBUNG KE: appState.view menentukan halaman; features/pages menghasilkan HTML; lib/events.js memasang event pada #root.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { appState } from './state.js';
import { renderAccountPage } from '../features/account/account.js';
import {
  renderStudentAuthPage,
  renderTeacherAuthPage,
  renderAdminAuthPage,
} from '../features/auth/auth-page.js';
import { canOpen, homeForRole } from './access.js';
import { renderAdminMaterials } from '../features/admin/admin-materials.js';
import { renderLearningPage } from '../features/learning/learning.js';
import { renderAppointmentsPage } from '../features/appointments/appointments.js';
import { renderQuestionsPage, renderClassNeedsPage } from '../features/questions/questions.js';
import {
  renderAdminDashboard,
  renderAdminStudents,
  renderAdminUsers,
  renderAdminSchools,
  renderAdminReports,
  renderAdminAudit,
  renderAdminProduct,
} from '../features/admin/admin-pages.js';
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
import { capturePublicDraft, mountPublicUI } from '../components/public-shell.js';
import { mountAppShell } from '../components/app-shell.js';
import { mountStudentWorkspace } from '../components/student-workspace.js';
import { mountFeedback } from '../components/feedback.js';
import { renderWorkFooter } from '../components/work-footer.js';
import { renderAboutWork, renderWorkTerms } from '../pages/work-info.js';
// Key di sini harus sama dengan appState.view dan argumen navigate() pada menu/tombol.
const pages = {
  home: renderHomePage,
  'tentang-karya': renderAboutWork,
  'ketentuan-penggunaan': renderWorkTerms,
  'login-siswa': renderStudentAuthPage,
  'login-guru': renderTeacherAuthPage,
  'login-admin': renderAdminAuthPage,
  'a-ringkasan': renderAdminDashboard,
  'a-siswa': renderAdminStudents,
  'a-sekolah': renderAdminSchools,
  'a-pengguna': renderAdminUsers,
  'a-laporan': renderAdminReports,
  'a-audit': renderAdminAudit,
  'a-panduan': renderAdminProduct,
  'a-materi': renderAdminMaterials,
  beranda: renderStudentDashboard,
  panduan: renderGuidesPage,
  kenali: renderHabitsPage,
  rencana: renderPlannerPage,
  'target-harian': renderLearningPage,
  fokus: renderFocusPage,
  capaian: renderProgressPage,
  rangkum: renderNotesPage,
  refleksi: renderReflectionPage,
  hubungi: renderStudentConsultations,
  privasi: renderPrivacyPage,
  'g-dasbor': renderTeacherDashboard,
  'g-kelas': renderClassesPage,
  'g-masuk': renderTeacherInbox,
  'g-jadwal': renderAppointmentsPage,
  'g-pengingat': renderCounselingSchedule,
  'jadwal-bk': renderAppointmentsPage,
  'g-refl': renderSharedReflections,
  'g-tl': renderFollowUpPage,
  'g-konten': renderTipsPage,
  'g-pertanyaan': renderQuestionsPage,
  'g-kebutuhan': renderClassNeedsPage,
  'g-rekap': renderNeedsSummary,
  'g-akun': renderAccountPage,
};
/**
 * Periksa peran untuk halaman aktif, pilih fungsi dari pages, ganti isi #root, lalu pasang event. Guard UI membantu navigasi; backend tetap memeriksa akses setiap request.
 */
function renderCurrentPage() {
  if (!pages[appState.view] || !canOpen(appState.view, appState.user?.role))
    appState.view = homeForRole(appState.user?.role);
  // Urutannya penting: mulai daftar callback baru → hasilkan HTML → masukkan ke DOM → pasang event.
  capturePublicDraft();
  resetBindings();
  query('#root').innerHTML = pages[appState.view]() + renderWorkFooter();
  mountEvents(query('#root'));
  mountAppShell(query('#root'));
  mountStudentWorkspace(query('#root'));
  mountPublicUI(query('#root'));
  mountFeedback();
}
export { renderCurrentPage };
