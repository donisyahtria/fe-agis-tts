/** Isolated Phase 10 tooling. Never imported by the production entry. */
import { createStaffWorkspacePreview } from '../dev/staff-workspace-fixture.js';
import { createStudentWorkspacePreview } from '../dev/student-workspace-fixture.js';
export const routes = {
  public: [
    'home',
    'tentang-karya',
    'ketentuan-penggunaan',
    'login-siswa',
    'login-guru',
    'login-admin',
  ],
  siswa: [
    'beranda',
    'panduan',
    'kenali',
    'rencana',
    'target-harian',
    'fokus',
    'capaian',
    'rangkum',
    'refleksi',
    'hubungi',
    'privasi',
    'jadwal-bk',
  ],
  guru: [
    'g-dasbor',
    'g-kelas',
    'g-masuk',
    'g-jadwal',
    'g-pengingat',
    'g-refl',
    'g-tl',
    'g-konten',
    'g-pertanyaan',
    'g-kebutuhan',
    'g-rekap',
    'panduan',
    'g-akun',
  ],
  admin: [
    'a-ringkasan',
    'a-siswa',
    'a-sekolah',
    'a-pengguna',
    'a-laporan',
    'a-audit',
    'a-panduan',
    'a-materi',
  ],
};
export const viewports = [
  [1920, 1080],
  [1440, 900],
  [1280, 800],
  [1024, 768],
  [768, 1024],
  [430, 932],
  [390, 844],
  [360, 800],
  [320, 568],
];
export async function setup(page, role, override) {
  const api =
    role === 'siswa' ? createStudentWorkspacePreview() : createStaffWorkspacePreview(role);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/api/**', async (route) => {
    const q = route.request();
    const r =
      (await override?.(q, api)) ||
      (await api(q.url(), { method: q.method(), body: q.postData() || undefined }));
    await route.fulfill({
      status: r.status,
      contentType: 'application/json',
      body: JSON.stringify(r.body),
    });
  });
  await page.goto('/');
  await page.locator('main h1').waitFor();
  await page.waitForFunction(
    () => !document.querySelector('#sync-status')?.textContent.includes('Menghubungkan'),
  );
  return errors;
}
export async function view(page, id, language = 'id') {
  await page.evaluate(
    async ({ id, language }) => {
      const { appState } = await import('/src/app/state.js');
      appState.language = language;
      (await import('/src/app/navigation.js')).navigate(id);
    },
    { id, language },
  );
  await page.locator('main h1').waitFor();
  await page.waitForFunction(() => !document.querySelector('main .notice.loading'));
  await page.evaluate(() => document.fonts.ready);
  // Resource completion can replace the root after loading disappears. Inspect the settled view.
  await page.waitForLoadState('networkidle');
}
export async function geometry(page) {
  return page.evaluate(() => ({
    width: innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    main: document.querySelectorAll('main').length,
    h1: document.querySelectorAll('main h1').length,
    lang: document.documentElement.lang,
    title: document.title,
    smallButtons: [...document.querySelectorAll('button:not(:disabled)')]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return (
          r.width > 0 &&
          r.height > 0 &&
          getComputedStyle(e).visibility !== 'hidden' &&
          (r.width < 24 || r.height < 24)
        );
      })
      .map((e) => ({
        text: e.textContent.trim(),
        width: e.getBoundingClientRect().width,
        height: e.getBoundingClientRect().height,
      })),
    overflow: [...document.querySelectorAll('body *')]
      .filter((e) => {
        const r = e.getBoundingClientRect(),
          s = getComputedStyle(e);
        return (
          r.width > 0 &&
          s.position !== 'fixed' &&
          (r.right > innerWidth + 1 || r.left < -1) &&
          !e.closest('.table-scroll,.ds-table-scroll,.sw-calendar-scroll,.cp-sidebar') &&
          s.visibility !== 'hidden'
        );
      })
      .slice(0, 12)
      .map((e) => ({
        tag: e.tagName,
        class: e.className,
        text: e.textContent.slice(0, 60),
        width: e.getBoundingClientRect().width,
      })),
  }));
}
