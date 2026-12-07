/** Phase 07.1 evidence. All API traffic is isolated in memory; no production account or DB. */
import { chromium } from '@playwright/test';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createStudentWorkspacePreview } from '../dev/student-workspace-fixture.js';
const output = 'docs/redesign-phase-07-1',
  origin = process.env.UI_REVIEW_URL || 'http://127.0.0.1:5174';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
const captures = [
  ['planner-desktop', 'rencana', 1440, 900],
  ['planner-wide', 'rencana', 1920, 1080],
  ['planner-tablet', 'rencana', 768, 1024],
  ['planner-landscape', 'rencana', 1024, 768],
  ['planner-mobile', 'rencana', 390, 844],
  ['planner-agenda', 'rencana', 390, 844, 'reading'],
  ['planner-small', 'rencana', 360, 800],
  ['planner-narrow', 'rencana', 320, 740],
  ['planner-composer', 'rencana', 390, 844, 'composer'],
  ['planner-schedule', 'rencana', 768, 1024, 'schedule'],
  ['planner-goal', 'rencana', 390, 844, 'goal'],
  ['planner-filter', 'rencana', 390, 844, 'filter'],
  ['daily-mobile', 'target-harian', 390, 844],
  ['focus-running', 'fokus', 390, 844, 'running'],
  ['focus-paused', 'fokus', 1440, 900, 'paused'],
  ['notes-write', 'rangkum', 390, 844],
  ['notes-library', 'rangkum', 390, 844, 'library'],
  ['habits-mobile', 'kenali', 390, 844],
  ['progress-mobile', 'capaian', 390, 844],
  ['reflection-mobile', 'refleksi', 390, 844],
  ['reflection-legacy', 'refleksi', 360, 800, 'legacy'],
  ['reflection-consent', 'refleksi', 390, 844, 'consent'],
  ['guides-mobile', 'panduan', 390, 844],
  ['guide-reader', 'panduan', 390, 844, 'reader'],
  ['guide-zoom', 'panduan', 390, 844, 'zoom'],
  ['consultation-write', 'hubungi', 390, 844],
  ['consultation-history', 'hubungi', 390, 844, 'history'],
  ['appointments-mobile', 'jadwal-bk', 390, 844],
  ['appointments-error', 'jadwal-bk', 390, 844, 'error'],
  ['appointments-retry', 'jadwal-bk', 390, 844, 'retry'],
  ['appointments-stale', 'jadwal-bk', 390, 844, 'stale'],
  ['privacy-mobile', 'privasi', 390, 844],
  ['privacy-sharing', 'privasi', 390, 844, 'sharing'],
  ['validation-time', 'target-harian', 390, 844, 'validation'],
  ['notes-draft', 'rangkum', 390, 844, 'draft'],
  ['empty-state', 'capaian', 390, 844, 'empty'],
  ['loading-state', 'jadwal-bk', 390, 844, 'loading'],
];
const selected = new Set(process.argv.slice(2));
const manifest = selected.size
  ? JSON.parse(await readFile(`${output}/manifest.json`, 'utf8').catch(() => '[]'))
  : [];
try {
  for (const [name, view, width, height, state] of captures) {
    if (selected.size && !selected.has(name)) continue;
    const context = await browser.newContext({
      viewport: { width, height },
      reducedMotion: 'reduce',
    });
    const api = createStudentWorkspacePreview({
      empty: state === 'empty',
      legacy: state === 'legacy',
    });
    let fail = ['error', 'retry'].includes(state);
    await context.route('**/api/**', async (route) => {
      const request = route.request();
      if (state === 'loading' && request.url().endsWith('/api/appointments'))
        await new Promise((resolve) => setTimeout(resolve, 2500));
      const response =
        fail && request.url().endsWith('/api/appointments')
          ? { status: 503, body: { error: 'Layanan sementara tidak tersedia.' } }
          : await api(request.url(), {
              method: request.method(),
              body: request.postData() || undefined,
            });
      if (request.url().endsWith('/api/appointments')) fail = false;
      await route.fulfill({
        status: response.status,
        contentType: 'application/json',
        body: JSON.stringify(response.body),
      });
    });
    const page = await context.newPage(),
      errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(origin);
    await page.locator('.cp-shell').waitFor();
    await page.evaluate(
      async (target) => (await import('/src/app/navigation.js')).navigate(target),
      view,
    );
    if (state !== 'loading')
      await page.getByText('Memuat data…', { exact: true }).waitFor({ state: 'hidden' });
    if (state === 'composer')
      await page.getByRole('button', { name: 'Tambah tugas', exact: true }).click();
    if (['schedule', 'goal', 'library', 'history'].includes(state))
      await page.locator(`[data-local-tab="${state}"]`).click();
    if (state === 'filter') await page.locator('[data-task-filter]').selectOption('done');
    if (state === 'reading')
      await page
        .locator('[data-task-done]')
        .first()
        .evaluate((element) => element.scrollIntoView({ block: 'center' }));
    if (['running', 'paused'].includes(state)) {
      await page.locator('#tg').click();
      await page.waitForFunction(() => document.getElementById('tm').textContent !== '25:00');
      // Let real elapsed time make the Honey arc visible; do not alter the timer state.
      await page.waitForTimeout(19000);
      if (state === 'paused') await page.locator('#tg').click();
    }
    if (state === 'consent')
      await page.getByRole('button', { name: 'Tinjau & simpan', exact: true }).click();
    if (['reader', 'zoom'].includes(state)) {
      await page.getByRole('button', { name: 'Jelajahi Panduan', exact: true }).first().click();
      if (state === 'zoom')
        await page.getByRole('button', { name: 'Perbesar gambar materi', exact: true }).click();
    }
    if (state === 'retry') {
      await page.getByRole('button', { name: 'Coba lagi', exact: true }).click();
      await page.getByText('Memuat data…', { exact: true }).waitFor({ state: 'hidden' });
    }
    if (state === 'stale') {
      fail = true;
      await page.getByRole('button', { name: 'Perbarui data', exact: true }).click();
      await page.locator('.sw-resource-error').waitFor();
    }
    if (state === 'sharing')
      await page
        .getByRole('heading', { name: 'Atur pilihan berbagi', exact: true })
        .scrollIntoViewIfNeeded();
    if (state === 'validation') {
      await page.getByRole('button', { name: 'Tambah blok waktu', exact: true }).click();
      await page.locator('[name=start]').fill('20:00');
      await page.locator('[name=end]').fill('19:00');
      await page.locator('[name=text]').fill('Latihan akhir pekan');
      await page.locator('#resource-form [type=submit]').click();
      await page.locator('[name=end][aria-invalid=true]').waitFor();
    }
    if (state === 'draft') {
      await page.locator('#rt').fill('Draft · catatan belajar');
      await page
        .locator('#rb')
        .fill('Belum disimpan. Aku sedang mencoba merangkum dengan kata-kataku sendiri.');
      await page.locator('#rs').check();
    }
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${output}/${name}.png`, animations: 'disabled' });
    if (errors.length) throw new Error(`${name}: ${errors.join('; ')}`);
    const item = {
      name,
      view,
      width,
      height,
      state: state || 'normal',
      file: `${name}.png`,
      source: 'isolated synthetic fixture',
      pageErrors: errors,
    };
    const index = manifest.findIndex((item) => item.name === name);
    if (index < 0) manifest.push(item);
    else manifest[index] = item;
    console.log(`${name}: ${width}x${height}`);
    await context.close();
  }
  await writeFile(`${output}/manifest.json`, JSON.stringify(manifest, null, 2) + '\n');
} finally {
  await browser.close();
}
