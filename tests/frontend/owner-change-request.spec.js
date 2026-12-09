import { mkdirSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { createPreviewApi } from '../../dev/preview-api.js';

const evidence = 'docs/owner-change-request-01';
mkdirSync(evidence, { recursive: true });

async function setup(page, role = 'public', override) {
  const api = createPreviewApi(role),
    requests = [],
    errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    requests.push({
      path: new URL(request.url()).pathname,
      method: request.method(),
      body: request.postDataJSON(),
    });
    const result =
      (await override?.(request, api)) ||
      (await api(request.url(), {
        method: request.method(),
        body: request.postData() || undefined,
      }));
    await route.fulfill({
      status: result.status,
      contentType: 'application/json',
      body: JSON.stringify(result.body),
    });
  });
  await page.goto('/');
  return { api, requests, errors };
}
async function nav(page, view) {
  if (!(await page.locator(`[data-route="${view}"]:visible`).count()))
    await page.locator('[data-shell-menu]').click();
  await page.locator(`[data-route="${view}"]:visible`).first().click();
}
async function registration(page) {
  await nav(page, 'login-siswa');
  await page.locator('.seg button').last().click();
}

test('registration only offers schools with open classes and submits the selected school/class', async ({
  page,
}) => {
  let registrationPayload;
  const { requests, errors } = await setup(page, 'public', async (request) => {
    const path = new URL(request.url()).pathname;
    if (path === '/api/auth/register') {
      registrationPayload = request.postDataJSON();
      return { status: 400, body: { error: 'Fixture validation only.' } };
    }
    if (path === '/api/public/schools')
      return {
        status: 200,
        body: {
          items: [
            { id: 'closed', name: 'Sekolah Tertutup', classes: [{ name: 'IX', open: false }] },
            {
              id: 'open',
              name: 'SMA Pratinjau',
              classes: [
                { name: 'X', open: true },
                { name: 'XI', open: true },
                { name: 'XII', open: true },
                { name: 'Custom Closed', open: false },
              ],
            },
          ],
        },
      };
  });
  await registration(page);
  await expect(page.locator('#schoolId option')).toHaveText(['Pilih sekolah', 'SMA Pratinjau']);
  await expect(page.locator('#schoolId')).toHaveValue('open');
  await expect(page.locator('#kl option')).toHaveText(['Pilih kelas', 'X', 'XI', 'XII']);
  await page.screenshot({ path: `${evidence}/registration-school-class.png`, fullPage: true });
  await page.locator('#schoolId').selectOption('');
  await expect(page.locator('#kl')).toBeDisabled();
  await page.locator('#schoolId').selectOption('open');
  await expect(page.locator('#kl')).toHaveValue('');
  await page.locator('#kl').selectOption('XII');
  await page.locator('#nm').fill('Siswa Contoh');
  await page.locator('#em').fill('baru@example.test');
  await page.locator('#pw').fill('contoh123');
  await page.locator('#pw2').fill('contoh123');
  await page.locator('#ag').check();
  await expect(page.locator('[data-auth-submit]')).toBeEnabled();
  await page.locator('[data-auth-submit]').evaluate((button) => button.click());
  await expect
    .poll(() => registrationPayload)
    .toMatchObject({
      schoolId: 'open',
      cls: 'XII',
    });
  expect(errors).toEqual([]);
});

test('registration distinguishes no open classes from service failure and blocks submission', async ({
  page,
}) => {
  let registerCalls = 0;
  const { requests, errors } = await setup(page, 'public', async (request) => {
    const path = new URL(request.url()).pathname;
    if (path === '/api/public/schools')
      return {
        status: 200,
        body: {
          items: [
            { id: 'closed', name: 'Sekolah Tertutup', classes: [{ name: 'X', open: false }] },
          ],
        },
      };
    if (path === '/api/auth/register') registerCalls++;
  });
  await registration(page);
  await expect(page.getByText('Belum ada sekolah dengan kelas terbuka')).toBeVisible();
  await expect(page.locator('#schoolId')).toBeDisabled();
  await expect(page.locator('#kl')).toBeDisabled();
  await expect(page.locator('[data-auth-submit]')).toBeDisabled();
  await page.screenshot({ path: `${evidence}/registration-no-open-class.png`, fullPage: true });
  await page.locator('[data-public-language="en"]').click();
  await expect(page.getByRole('button', { name: 'Register & Start Studying' })).toBeDisabled();
  await page.locator('[data-public-language="id"]').click();
  expect(registerCalls).toBe(0);
  expect(requests.some((entry) => entry.path === '/api/auth/register')).toBe(false);
  expect(errors).toEqual([]);
});

test('temporary school catalog errors remain errors and retry loads the current roster', async ({
  page,
}) => {
  let fail = true;
  const { errors } = await setup(page, 'public', async (request) => {
    if (new URL(request.url()).pathname !== '/api/public/schools') return;
    if (fail) return { status: 503, body: { error: 'Katalog sekolah sementara tidak tersedia.' } };
    return {
      status: 200,
      body: {
        items: [{ id: 'open', name: 'SMA Pratinjau', classes: [{ name: 'XI', open: true }] }],
      },
    };
  });
  await registration(page);
  await expect(page.getByText('Katalog sekolah sementara tidak tersedia.')).toBeVisible();
  await expect(page.getByText('Belum ada sekolah dengan kelas terbuka')).toHaveCount(0);
  fail = false;
  await page.getByRole('button', { name: 'Coba lagi' }).click();
  await expect(page.locator('#schoolId')).toHaveValue('open');
  await expect(page.locator('#kl option')).toHaveText(['Pilih kelas', 'XI']);
  await expect(page.locator('[data-auth-submit]')).toBeEnabled();
  expect(errors).toEqual([]);
});

test('consultation requires a roster counselor, displays the assigned recipient, and retains Calm Productivity layout', async ({
  page,
}) => {
  const { requests, errors } = await setup(page, 'siswa');
  await nav(page, 'hubungi');
  await expect(page.locator('#recipientId')).toHaveAttribute('required', '');
  await expect(page.locator('#recipientId option')).toContainText([
    'Pilih Guru BK',
    'Guru Pratinjau',
  ]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({ path: `${evidence}/student-consultation-desktop.png`, fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: `${evidence}/student-consultation-mobile.png` });
  await page.locator('#recipientId').selectOption('teacher-1');
  await page.locator('#pm').fill('Contoh pesan yang diarahkan ke guru tujuan.');
  await page.getByRole('button', { name: 'Kirim Pesan' }).click();
  await expect(page.locator('.sw-message')).toContainText('Guru Pratinjau');
  const sent = requests.find((entry) => entry.path === '/api/messages' && entry.method === 'POST');
  expect(sent.body).toMatchObject({ recipientId: 'teacher-1', topic: 'Membagi waktu' });
  const focusState = await page.evaluate(() => ({
    skipFocused: document.activeElement?.matches('.cp-skip') || false,
    skipTransform: getComputedStyle(document.querySelector('.cp-skip')).transform,
  }));
  expect(focusState.skipFocused).toBe(false);
  await page.locator('#app-main').focus();
  await expect(page.locator('.cp-skip')).not.toBeFocused();
  expect(focusState.skipTransform).not.toBe('none');
  await page.locator('.sw-section').filter({ has: page.locator('.sw-message') }).screenshot({
    path: `${evidence}/student-consultation-history-recipient.png`,
  });
  expect(errors).toEqual([]);
});

test('verified empty counselor roster is not presented as a service error and disables sending', async ({
  page,
}) => {
  const { requests, errors } = await setup(page, 'siswa', async (request, api) => {
    if (new URL(request.url()).pathname !== '/api/state') return;
    const response = await api(request.url());
    response.body.db.gurus = [];
    return response;
  });
  await nav(page, 'hubungi');
  await expect(
    page.getByText('Belum ada Guru BK aktif yang tersedia untuk sekolahmu.'),
  ).toBeVisible();
  await expect(page.locator('#recipientId')).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Kirim Pesan' })).toBeDisabled();
  await page.screenshot({
    path: `${evidence}/student-consultation-empty-roster.png`,
    fullPage: true,
  });
  expect(requests.some((entry) => entry.path === '/api/messages')).toBe(false);
  expect(errors).toEqual([]);
});

test('identical consultation retry reuses its message id and sends the same recipient payload', async ({
  page,
}) => {
  let attempts = 0;
  const { requests, errors } = await setup(page, 'siswa', async (request) => {
    if (new URL(request.url()).pathname === '/api/messages' && request.method() === 'POST') {
      attempts++;
      if (attempts === 1) return { status: 503, body: { error: 'Koneksi sementara gagal.' } };
    }
  });
  await nav(page, 'hubungi');
  await page.locator('#recipientId').selectOption('teacher-1');
  await page.locator('#pm').fill('Pesan yang akan dicoba ulang.');
  await page.getByRole('button', { name: 'Kirim Pesan' }).click();
  await expect(page.getByText('Koneksi sementara gagal.')).toBeVisible();
  await page.getByRole('button', { name: 'Kirim Pesan' }).click();
  await expect(
    page.locator('.sw-message').filter({ hasText: 'Pesan yang akan dicoba ulang.' }),
  ).toHaveCount(1);
  const payloads = requests
    .filter((entry) => entry.path === '/api/messages' && entry.method === 'POST')
    .map((entry) => entry.body);
  expect(payloads).toHaveLength(2);
  expect(payloads[0]).toEqual(payloads[1]);
  expect(payloads[0].id).toMatch(/^\d{10,16}$/);
  expect(errors).toEqual([]);
});

test('counselor inbox shows target and legacy context; teacher route/menu no longer expose guides', async ({
  page,
}) => {
  const { errors } = await setup(page, 'guru');
  await page.setViewportSize({ width: 1440, height: 900 });
  await nav(page, 'g-masuk');
  await expect(page.locator('.mw-message-list')).toContainText('Guru Pratinjau');
  await expect(page.locator('.mw-message-detail')).toContainText('Guru Pratinjau');
  await page.screenshot({ path: `${evidence}/teacher-inbox-recipient.png`, fullPage: true });
  await nav(page, 'g-dasbor');
  await expect(page.locator('.cp-sidebar [data-route=panduan]')).toHaveCount(0);
  await page.screenshot({ path: `${evidence}/teacher-sidebar-without-guides.png`, fullPage: true });
  await page.locator('.cp-sidebar').screenshot({ path: `${evidence}/teacher-sidebar-desktop.png` });
  await page.setViewportSize({ width: 390, height: 844 });
  await nav(page, 'g-dasbor');
  await page.locator('[data-shell-menu]').click();
  const menu = page.getByRole('dialog');
  await expect(menu).toBeVisible();
  await expect(menu).not.toContainText('Panduan Belajar');
  await expect(menu).toContainText('Kelola Konten');
  await page.screenshot({
    path: `${evidence}/teacher-mobile-menu-without-guides.png`,
    fullPage: true,
  });
  const menuBody = menu.locator('.ds-dialog-body');
  expect(await menuBody.evaluate((node) => node.scrollHeight > node.clientHeight)).toBe(true);
  await menu.getByRole('button', { name: 'Angket Proposal' }).scrollIntoViewIfNeeded();
  await expect(menu.getByRole('button', { name: 'Angket Proposal' })).toBeVisible();
  await expect(menu.getByRole('button', { name: 'Profil & pengaturan' })).toBeVisible();
  await page.screenshot({
    path: `${evidence}/teacher-mobile-menu-last-items.png`,
    fullPage: true,
  });
  await expect(menu).not.toContainText('Panduan Belajar');
  await page.keyboard.press('Escape');
  for (const [width, height] of [[320, 800], [360, 800]]) {
    await page.setViewportSize({ width, height });
    await page.locator('[data-shell-menu]').click();
    await expect(menu).toBeVisible();
    expect(await menuBody.evaluate((node) => node.scrollHeight > node.clientHeight)).toBe(true);
    await menu.getByRole('button', { name: 'Angket Proposal' }).scrollIntoViewIfNeeded();
    await expect(menu.getByRole('button', { name: 'Angket Proposal' })).toBeVisible();
    await expect(menu.getByRole('button', { name: 'Profil & pengaturan' })).toBeVisible();
    await expect(menu).not.toContainText('Panduan Belajar');
    await page.keyboard.press('Escape');
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(async () => {
    const { appState } = await import('/src/app/state.js');
    const { renderApp } = await import('/src/app/navigation.js');
    appState.view = 'panduan';
    renderApp();
  });
  await expect(page.locator('[data-staff-workspace]')).toHaveAttribute(
    'data-staff-workspace',
    'g-dasbor',
  );
  expect(errors).toEqual([]);
});

test('counseling reminder stays responsive and reachable above mobile navigation', async ({ page }) => {
  const { errors } = await setup(page, 'siswa');
  await nav(page, 'hubungi');
  for (const width of [320, 360, 390, 430, 768]) {
    await page.setViewportSize({ width, height: width === 320 ? 800 : 844 });
    const gridColumns = await page.locator('.sw-reminder > .sw-two').evaluate((node) =>
      getComputedStyle(node).gridTemplateColumns.split(' ').length,
    );
    expect(gridColumns, `reminder columns at ${width}px`).toBe(1);
    const date = page.locator('#sbk-date');
    const time = page.locator('#sbk-time');
    const form = page.locator('[data-student-draft="counseling-reminder"]');
    const button = page.getByRole('button', { name: 'Tambah Pengingat BK' });
    const send = page.getByRole('button', { name: 'Kirim Pesan' });
    for (const control of [date, time, button]) {
      const box = await control.boundingBox();
      const parent = await form.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(parent.x - 1);
      expect(box.x + box.width).toBeLessThanOrEqual(parent.x + parent.width + 1);
    }
    await button.scrollIntoViewIfNeeded();
    const nav = page.locator('.cp-bottom-nav');
    if (await nav.isVisible()) {
      const buttonBox = await button.boundingBox();
      const navBox = await nav.boundingBox();
      expect(buttonBox.y + buttonBox.height).toBeLessThanOrEqual(navBox.y + 1);
    }
    await send.scrollIntoViewIfNeeded();
    if (await nav.isVisible()) {
      const sendBox = await send.boundingBox();
      const navBox = await nav.boundingBox();
      expect(sendBox.y + sendBox.height).toBeLessThanOrEqual(navBox.y + 1);
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    expect(overflow, `horizontal overflow at ${width}px`).toBe(false);
    if (width === 390) {
      await page.setViewportSize({ width, height: 1600 });
      await page.locator('.sw-reminder').screenshot({
        path: `${evidence}/student-consultation-reminder-mobile.png`,
      });
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  const desktopColumns = await page.locator('.sw-reminder > .sw-two').evaluate((node) =>
    getComputedStyle(node).gridTemplateColumns.split(' ').length,
  );
  expect(desktopColumns).toBe(2);
  expect(errors).toEqual([]);
});

test('student study guides remain available', async ({ page }) => {
  const { errors } = await setup(page, 'siswa');
  await nav(page, 'panduan');
  await expect(page.getByRole('heading', { name: 'Topik Strategi Belajar Efektif' })).toBeVisible();
  await page.screenshot({ path: `${evidence}/student-guides-remain.png`, fullPage: true });
  expect(errors).toEqual([]);
});
