/** Run from frontend with a local Vite server. Screenshots use isolated API fixtures only. */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { createStaffWorkspacePreview } from '../dev/staff-workspace-fixture.js';

const baseURL = process.env.PHASE08_1_PREVIEW_URL || 'http://127.0.0.1:5173';
if (!['127.0.0.1', 'localhost'].includes(new URL(baseURL).hostname))
  throw new Error('Capture requires a local development server.');
const directory = 'docs/redesign-phase-08-1';
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
const manifest = [];
const errors = [];
async function session(role, empty = false) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const api = createStaffWorkspacePreview(role, { empty });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const result = await api(request.url(), {
      method: request.method(),
      body: request.postData() || undefined,
    });
    await route.fulfill({
      status: result.status,
      contentType: 'application/json',
      body: JSON.stringify(result.body),
    });
  });
  await page.goto(baseURL);
  await page.locator('[data-staff-workspace]').waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}
async function navigate(page, view) {
  if (!(await page.locator(`[data-route="${view}"]:visible`).count()))
    await page.locator('[data-shell-menu]').click();
  await page.locator(`[data-route="${view}"]:visible`).first().click();
  await page.locator(`[data-staff-workspace="${view}"]`).waitFor();
  await page.locator('.mw .notice').filter({ hasText: 'Memuat data' }).waitFor({ state: 'hidden' });
  await page.evaluate(() => document.fonts.ready);
}
async function capture(page, role, view, suffix, options = {}) {
  if (!(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)))
    throw new Error(`Document overflow: ${role}/${view}/${suffix}`);
  const file = `${view}-${suffix}.png`;
  await page.screenshot({ path: `${directory}/${file}`, fullPage: options.fullPage ?? true });
  manifest.push({
    file,
    role,
    view,
    viewport: page.viewportSize(),
    language: 'id',
    source: 'isolated synthetic API fixture',
    ...options,
  });
}
try {
  const admin = await session('admin');
  const teacher = await session('guru');
  await admin.setViewportSize({ width: 360, height: 800 });
  await navigate(admin, 'a-pengguna');
  await capture(admin, 'admin', 'a-pengguna', 'mobile-360');
  await admin.locator('.mw-filter-panel summary').click();
  await capture(admin, 'admin', 'a-pengguna', 'filter-open');
  await admin.setViewportSize({ width: 390, height: 844 });
  await admin.getByRole('button', { name: 'Tambah pengguna', exact: true }).click();
  for (const role of ['siswa', 'guru', 'admin']) {
    await admin.locator('#resource-form [name=role]').selectOption(role);
    await capture(admin, 'admin', 'a-pengguna', `editor-${role}`, { fullPage: false });
  }
  await admin.keyboard.press('Escape');
  await navigate(admin, 'a-ringkasan');
  await capture(admin, 'admin', 'a-ringkasan', 'mobile');
  await teacher.setViewportSize({ width: 768, height: 1024 });
  await navigate(teacher, 'g-kelas');
  await capture(teacher, 'guru', 'g-kelas', 'tablet');
  await teacher.setViewportSize({ width: 390, height: 844 });
  await navigate(teacher, 'g-dasbor');
  await capture(teacher, 'guru', 'g-dasbor', 'mobile');
  await navigate(teacher, 'g-masuk');
  await teacher.locator('.mw-message-select').first().click();
  await teacher
    .locator('#rp')
    .fill('Contoh draft balasan untuk mendampingi langkah belajar berikutnya.');
  await teacher
    .getByRole('button', { name: 'Kirim balasan', exact: true })
    .scrollIntoViewIfNeeded();
  await capture(teacher, 'guru', 'g-masuk', 'mobile-detail', { fullPage: false });
  await teacher.locator('.work-footer').scrollIntoViewIfNeeded();
  await teacher.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await capture(teacher, 'guru', 'footer', 'mobile', { fullPage: false });
  if (errors.length) throw new Error(errors.join('\n'));
  await writeFile(
    `${directory}/manifest.json`,
    JSON.stringify(
      { phase: '08.1', capturedAt: new Date().toISOString(), screenshots: manifest },
      null,
      2,
    ) + '\n',
  );
  console.log(`Captured ${manifest.length} isolated Phase 08.1 screenshots.`);
} finally {
  await browser.close();
}
