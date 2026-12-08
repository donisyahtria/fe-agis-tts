/** Run from frontend with a local Vite server. Screenshots use isolated API fixtures only. */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { createStaffWorkspacePreview } from '../dev/staff-workspace-fixture.js';

const baseURL = process.env.PHASE08_PREVIEW_URL || 'http://127.0.0.1:5173';
if (!['127.0.0.1', 'localhost'].includes(new URL(baseURL).hostname))
  throw new Error('Capture requires a local development server.');
const directory = 'docs/redesign-phase-08';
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
  const teacher = await session('guru');
  const admin = await session('admin');
  for (const [page, role, views] of [
    [
      teacher,
      'guru',
      [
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
    ],
    [
      admin,
      'admin',
      [
        'a-ringkasan',
        'a-siswa',
        'a-sekolah',
        'a-pengguna',
        'a-materi',
        'a-laporan',
        'a-audit',
        'a-panduan',
      ],
    ],
  ]) {
    for (const view of views) {
      await navigate(page, view);
      await capture(page, role, view, 'desktop');
    }
  }
  for (const [page, role, views] of [
    [teacher, 'guru', ['g-dasbor', 'g-masuk', 'g-jadwal', 'g-konten', 'g-refl']],
    [admin, 'admin', ['a-ringkasan', 'a-pengguna', 'a-materi', 'a-laporan']],
  ]) {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const view of views) {
      await navigate(page, view);
      await capture(page, role, view, 'mobile');
    }
  }
  await navigate(teacher, 'g-masuk');
  await teacher.locator('.mw-message-select').first().click();
  await capture(teacher, 'guru', 'g-masuk', 'mobile-detail');
  for (const [page, role, view] of [
    [teacher, 'guru', 'g-kelas'],
    [admin, 'admin', 'a-audit'],
  ]) {
    await page.setViewportSize({ width: 768, height: 1024 });
    await navigate(page, view);
    await capture(page, role, view, 'tablet');
  }
  for (const [page, role, view] of [
    [teacher, 'guru', 'g-pengingat'],
    [admin, 'admin', 'a-pengguna'],
  ]) {
    await page.setViewportSize({ width: 360, height: 800 });
    await navigate(page, view);
    await capture(page, role, view, 'mobile-360');
  }
  for (const [page, role, view] of [
    [teacher, 'guru', 'g-dasbor'],
    [admin, 'admin', 'a-ringkasan'],
  ]) {
    await page.setViewportSize({ width: 390, height: 844 });
    await navigate(page, view);
    await page.locator('[data-shell-menu]').click();
    await capture(page, role, view, 'mobile-menu', { fullPage: false });
    await page.keyboard.press('Escape');
  }
  await admin.setViewportSize({ width: 1440, height: 900 });
  await navigate(admin, 'a-pengguna');
  await admin.getByRole('button', { name: 'Tambah pengguna', exact: true }).click();
  await capture(admin, 'admin', 'a-pengguna', 'editor', { fullPage: false });
  await admin.keyboard.press('Escape');
  await navigate(teacher, 'g-jadwal');
  await teacher.getByRole('button', { name: 'Ajukan jadwal', exact: true }).click();
  await capture(teacher, 'guru', 'g-jadwal', 'mobile-editor', { fullPage: false });
  await teacher.keyboard.press('Escape');
  for (const [role, view, viewport] of [
    ['guru', 'g-masuk', { width: 390, height: 844 }],
    ['admin', 'a-siswa', { width: 1440, height: 900 }],
  ]) {
    const page = await session(role, true);
    await page.setViewportSize(viewport);
    await navigate(page, view);
    await capture(page, role, view, 'empty');
    await page.close();
  }
  if (errors.length) throw new Error(errors.join('\n'));
  await writeFile(
    `${directory}/manifest.json`,
    JSON.stringify(
      {
        capturedAt: new Date().toISOString(),
        tool: 'Edge / Playwright',
        note: 'Frontend fixture screenshots; not backend integration, academic evaluation or production user data. Desktop/mobile full-page images retain the footer; modal/menu images use viewport capture.',
        screenshots: manifest,
      },
      null,
      2,
    ) + '\n',
  );
  console.log(`${manifest.length} screenshots captured; no page errors or document overflow.`);
} finally {
  await browser.close();
}
