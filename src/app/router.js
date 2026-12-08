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
import { captureStaffFocus, mountStaffWorkspace } from '../components/staff-workspace.js';
import { mountFeedback, clearAccessFeedback } from '../components/feedback.js';
import { renderWorkFooter } from '../components/work-footer.js';
import {
  currentAccessOwner,
  sessionAccessError,
  subscribeAccessChanges,
} from '../services/access-state.js';
import { closeModal } from '../components/modal.js';
import { closeActiveDialog } from '../components/ui/interactions.js';
import { safe, label as L } from '../components/resource-ui.js';
import { renderAboutWork, renderWorkTerms } from '../pages/work-info.js';
import { roleNavigation } from '../components/navigation-items.js';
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
let accessRenderPending = false;
let renderingAccess = false;
subscribeAccessChanges((change) => {
  closeModal();
  closeActiveDialog();
  if (['session', 'identity'].includes(change.type)) clearAccessFeedback();
  if (
    ['session', 'resource', 'identity'].includes(change.type) &&
    !accessRenderPending &&
    !renderingAccess
  ) {
    accessRenderPending = true;
    setTimeout(() => {
      accessRenderPending = false;
      renderCurrentPage();
    }, 0);
  }
});
/**
 * Periksa peran untuk halaman aktif, pilih fungsi dari pages, ganti isi #root, lalu pasang event. Guard UI membantu navigasi; backend tetap memeriksa akses setiap request.
 */
function renderCurrentPage() {
  renderingAccess = true;
  currentAccessOwner();
  const accessError = sessionAccessError();
  document.body.classList.toggle('calm-access', Boolean(accessError));
  if (!pages[appState.view] || !canOpen(appState.view, appState.user?.role))
    appState.view = homeForRole(appState.user?.role);
  // Urutannya penting: mulai daftar callback baru → hasilkan HTML → masukkan ke DOM → pasang event.
  capturePublicDraft();
  captureStaffFocus();
  resetBindings();
  query('#root').innerHTML =
    (accessError
      ? `<main id="app-main" class="cp-access-recovery ds-root" data-session-unavailable><section class="ds-card cp-access-card" aria-labelledby="access-recovery-title"><h1 id="access-recovery-title" class="ds-heading">${L('Sesi perlu diperiksa kembali', 'Your session needs to be checked')}</h1><p role="alert">${safe(accessError.message)}</p><p class="cp-access-context">${L('Data terlindungi disembunyikan. Muat ulang untuk memeriksa sesi melalui layanan dan masuk kembali bila diperlukan.', 'Protected data is hidden. Reload to check your session with the service and sign in again if needed.')}</p><a class="ds-button ds-button--primary" href="/">${L('Periksa sesi kembali', 'Check session again')}</a></section></main>`
      : pages[appState.view]()) + renderWorkFooter();
  mountEvents(query('#root'));
  mountAppShell(query('#root'));
  mountStudentWorkspace(query('#root'));
  mountStaffWorkspace(query('#root'));
  mountPublicUI(query('#root'));
  mountFeedback();
  document.documentElement.lang = appState.language;
  // Use route labels for private pages so the browser title never contains student data.
  const route = roleNavigation[appState.user?.role]?.find((item) => item.view === appState.view);
  const title = accessError
    ? L('Periksa sesi', 'Check session')
    : route?.[appState.language === 'id' ? 'id' : 'en'] || query('main h1')?.textContent;
  document.title = `${title || 'Media Digital BK'} — Time to Study`;
  renderingAccess = false;
}
export { renderCurrentPage };
