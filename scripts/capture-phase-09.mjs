/** Local visual evidence for Phase 09; isolated fixtures, no real backend or production entry changes. */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { createStaffWorkspacePreview } from '../dev/staff-workspace-fixture.js';
const base = process.env.PHASE09_PREVIEW_URL || 'http://127.0.0.1:5173';
if (!['127.0.0.1', 'localhost'].includes(new URL(base).hostname))
  throw new Error('Local server required');
const directory = 'docs/redesign-phase-09',
  manifest = [],
  errors = [];
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
async function session(role, override) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }),
    api = createStaffWorkspacePreview(role);
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/api/**', async (route) => {
    const q = route.request(),
      result =
        (await override?.(q, api)) ||
        (await api(q.url(), { method: q.method(), body: q.postData() || undefined }));
    await route.fulfill({
      status: result.status,
      contentType: 'application/json',
      body: JSON.stringify(result.body),
    });
  });
  await page.goto(base);
  await page.locator('.cp-shell').waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}
async function view(page, id) {
  await page.evaluate(async (v) => (await import('/src/app/navigation.js')).navigate(v), id);
  await page.locator('main h1').waitFor();
}
async function capture(page, file, description, locator) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.allSettled(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getTiming().iterations !== Infinity)
        .map((animation) => animation.finished),
    );
  });
  if (!(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)))
    throw new Error(`Overflow ${file}`);
  const path = `${directory}/${file}.png`;
  if (locator) await page.locator(locator).screenshot({ path });
  else await page.screenshot({ path, fullPage: false });
  manifest.push({
    file: `${file}.png`,
    description,
    viewport: page.viewportSize(),
    language: 'id',
    source: 'isolated synthetic API / existing development showcase',
  });
}
try {
  const showcase = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await showcase.goto(base + '/design-system.html');
  await capture(
    showcase,
    'shared-buttons',
    'Existing opt-in shared design system: approved button variants',
    '#controls',
  );
  await showcase.locator('#demo-form button[type=submit]').click();
  await capture(
    showcase,
    'shared-form-states',
    'Existing opt-in shared forms, validation, readonly, disabled and native choices',
    '#forms',
  );
  let releaseSave;
  const gate = new Promise((resolve) => {
    releaseSave = resolve;
  });
  const admin = await session('admin', async (q, api) => {
    if (q.method() === 'POST' && new URL(q.url()).pathname === '/api/admin/schools') {
      await gate;
      return api(q.url(), { method: q.method(), body: q.postData() });
    }
  });
  await view(admin, 'a-sekolah');
  await admin.getByRole('button', { name: 'Tambah sekolah', exact: true }).click();
  await admin.locator('#resource-form button[type=submit]').click();
  await capture(
    admin,
    'editor-validation',
    'Staff native validation, shared modal frame and close control',
  );
  await admin.locator('#resource-form [name=name]').fill('Sekolah Contoh Review');
  await admin.locator('#resource-form [name=code]').fill('REVIEW-09');
  await admin.locator('#resource-form button[type=submit]').click();
  await admin.locator('#resource-form [aria-busy=true]').waitFor();
  await capture(
    admin,
    'editor-pending',
    'Real pending fixture save: disabled submit and busy indicator',
  );
  releaseSave();
  await admin.locator('.toast.ds-tone--success').waitFor();
  await capture(
    admin,
    'feedback-success',
    'Confirmed fixture save, original inline feedback lifecycle',
  );
  await admin.evaluate(async () =>
    (await import('/src/components/feedback.js')).toast(
      new Error('Contoh error terisolasi: perubahan belum tersimpan.'),
    ),
  );
  await capture(
    admin,
    'feedback-error',
    'Explicit component example: escaped error and semantic icon',
  );
  let releaseLoad,
    attempts = 0;
  const loadingGate = new Promise((resolve) => {
    releaseLoad = resolve;
  });
  const state = await session('admin', async (q) => {
    if (new URL(q.url()).pathname === '/api/admin/users') {
      if (++attempts === 1) {
        await loadingGate;
        return { status: 503, body: { error: 'Layanan contoh sementara terganggu. Coba lagi.' } };
      }
      return { status: 200, body: { items: [], total: 0, page: 1, limit: 25 } };
    }
  });
  await view(state, 'a-siswa');
  await state.locator('.notice.loading').waitFor();
  await capture(state, 'resource-loading', 'Pending fixture GET with busy state, no empty result');
  releaseLoad();
  await state.locator('.notice.error').waitFor();
  await capture(
    state,
    'resource-error',
    'Failed fixture GET with existing retry callback, no empty result',
  );
  await state.getByRole('button', { name: 'Coba lagi', exact: true }).click();
  await state.locator('.mw-user-table').waitFor();
  await capture(state, 'resource-empty', 'Successful empty fixture response after explicit retry');
  for (const role of ['guru', 'siswa']) {
    const page = await session(role);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(async (role) => {
      const { appState, getCurrentStudent } = await import('/src/app/state.js');
      const reminder =
        role === 'guru' ? appState.db.guruReminders[0] : getCurrentStudent().tasks[0];
      const body =
        role === 'guru'
          ? `${reminder.student} - ${reminder.topic} (${reminder.date} ${reminder.time})`
          : `${reminder.t} (${reminder.date} ${reminder.time})`;
      (await import('/src/features/reminders/reminders.js')).triggerSystemAlert(
        role === 'guru' ? 'Pengingat Jadwal Konseling' : 'Pengingat Belajar',
        body,
      );
    }, role);
    await capture(
      page,
      `alarm-${role}`,
      'Actual fixture reminder fields in the shared frame; sound/interval behavior tested separately',
    );
    await page.keyboard.press('Escape');
    if (role === 'guru') {
      await page.locator('[data-shell-menu]').click();
      await capture(
        page,
        'navigation-menu',
        'Existing menu grouping, active route, language and focus controls retained',
      );
    }
  }
  if (errors.length) throw new Error(errors.join('\n'));
  await writeFile(
    `${directory}/manifest.json`,
    JSON.stringify(
      { phase: '09', capturedAt: new Date().toISOString(), screenshots: manifest },
      null,
      2,
    ) + '\n',
  );
  console.log(
    `Captured ${manifest.length} Phase 09 examples without document overflow or pageerror.`,
  );
} finally {
  await browser.close();
}
