/** Viewport review evidence with isolated in-memory data, never a real backend. */
import { chromium } from '@playwright/test';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createStudentWorkspacePreview } from '../dev/student-workspace-fixture.js';
const output = 'docs/redesign-phase-07';
const origin = process.env.UI_REVIEW_URL || 'http://127.0.0.1:5174';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
const evidence = [];
const selectedViews = new Set(process.argv.slice(2));
const previous = selectedViews.size
  ? JSON.parse(await readFile(`${output}/manifest.json`, 'utf8'))
  : [];
const views = [
  'rencana',
  'target-harian',
  'fokus',
  'rangkum',
  'kenali',
  'capaian',
  'refleksi',
  'panduan',
  'hubungi',
  'jadwal-bk',
  'privasi',
];
try {
  const captures = views
    .flatMap((view) => [
      { name: `${view}-desktop`, view, width: 1440, height: 900 },
      { name: `${view}-mobile`, view, width: 390, height: 844 },
    ])
    .concat([
      { name: 'planner-tablet', view: 'rencana', width: 768, height: 1024 },
      { name: 'focus-wide', view: 'fokus', width: 1920, height: 1080 },
      { name: 'daily-compact', view: 'target-harian', width: 1280, height: 800 },
      { name: 'reflection-small', view: 'refleksi', width: 360, height: 800 },
      { name: 'progress-empty', view: 'capaian', width: 390, height: 844, empty: true },
      { name: 'notes-empty', view: 'rangkum', width: 1440, height: 900, empty: true },
      {
        name: 'daily-validation',
        view: 'target-harian',
        width: 390,
        height: 844,
        state: 'validation',
      },
      { name: 'notes-draft', view: 'rangkum', width: 390, height: 844, state: 'draft' },
      { name: 'reflection-privacy', view: 'refleksi', width: 390, height: 844, state: 'privacy' },
      { name: 'guides-reader', view: 'panduan', width: 390, height: 844, state: 'reader' },
      { name: 'reflection-legacy', view: 'refleksi', width: 1440, height: 900, legacy: true },
      { name: 'habits-legacy', view: 'kenali', width: 390, height: 844, legacy: true },
      {
        name: 'learning-loading',
        view: 'target-harian',
        width: 390,
        height: 844,
        state: 'loading',
      },
      { name: 'appointments-error', view: 'jadwal-bk', width: 390, height: 844, state: 'error' },
    ]);
  for (const item of captures) {
    if (selectedViews.size && !selectedViews.has(item.view)) continue;
    const context = await browser.newContext({
      viewport: { width: item.width, height: item.height },
      reducedMotion: 'reduce',
    });
    const api = createStudentWorkspacePreview(item);
    await context.route('**/api/**', async (route) => {
      const request = route.request();
      if (item.state === 'loading' && request.url().includes('/student/learning')) {
        await new Promise((resolve) => setTimeout(resolve, 2500));
      }
      const result =
        item.state === 'error' && request.url().endsWith('/api/appointments')
          ? { status: 503, body: { error: 'Layanan sementara tidak tersedia.' } }
          : await api(request.url(), {
              method: request.method(),
              body: request.postData() || undefined,
            });
      await route.fulfill({
        status: result.status,
        contentType: 'application/json',
        body: JSON.stringify(result.body),
      });
    });
    const page = await context.newPage(),
      errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(origin);
    await page.locator('.cp-shell').waitFor();
    await page.evaluate(
      async (view) => (await import('/src/app/navigation.js')).navigate(view),
      item.view,
    );
    if (item.state !== 'loading') await page.getByText(/Memuat data/).waitFor({ state: 'hidden' });
    if (item.state === 'validation') {
      await page.getByRole('button', { name: 'Tambah blok waktu', exact: true }).click();
      await page.locator('[name=start]').fill('20:00');
      await page.locator('[name=end]').fill('19:00');
      await page.locator('[name=text]').fill('Latihan akhir pekan');
      await page.locator('#resource-form [type=submit]').click();
      await page.getByRole('alert').filter({ hasText: 'Jam selesai' }).waitFor();
    }
    if (item.state === 'draft') {
      await page.locator('#rt').fill('Draft · persamaan kuadrat');
      await page.locator('#rb').fill('Satu hal yang kupahami hari ini…\nBelum disimpan.');
      await page.locator('#rs').check();
    }
    if (item.state === 'privacy') await page.locator('.sw-consent').scrollIntoViewIfNeeded();
    if (item.state === 'reader')
      await page.getByRole('button', { name: 'Jelajahi Panduan', exact: true }).first().click();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${output}/${item.name}.png`, animations: 'disabled' });
    if (item.name === 'rencana-mobile' || item.name === 'refleksi-mobile')
      await page.screenshot({
        path: `${output}/${item.name}-full.png`,
        fullPage: true,
        animations: 'disabled',
      });
    if (errors.length) throw new Error(`${item.name}: ${errors.join('; ')}`);
    evidence.push({
      ...item,
      file: `${item.name}.png`,
      source: 'isolated synthetic fixture',
      pageErrors: errors,
    });
    console.log(`${item.name}: ${item.width}x${item.height}`);
    await context.close();
  }
  const merged = new Map(previous.map((item) => [item.name, item]));
  for (const item of evidence) merged.set(item.name, item);
  await writeFile(`${output}/manifest.json`, JSON.stringify([...merged.values()], null, 2) + '\n');
} finally {
  await browser.close();
}
