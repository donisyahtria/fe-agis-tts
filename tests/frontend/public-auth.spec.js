/** Phase 06: public/auth UI against isolated fixtures; all API traffic is intercepted. */
import { test, expect } from '@playwright/test';
import { createPreviewApi } from '../../dev/preview-api.js';
import { readFile } from 'node:fs/promises';
async function setup(page, override) {
  let api = createPreviewApi('public');
  const requests = [],
    errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const payload = request.postDataJSON();
    requests.push({ path, method: request.method(), payload });
    let response = await override?.({ path, request, payload, api });
    if (!response && path === '/api/auth/register' && request.method() === 'POST') {
      // Registration fixture only; production never imports this transport.
      api = createPreviewApi('siswa');
      response = { status: 200, body: { ok: true } };
    }
    response ||= await api(request.url(), {
      method: request.method(),
      body: request.postData() || undefined,
    });
    await route.fulfill({
      status: response.status,
      contentType: 'application/json',
      body: JSON.stringify(response.body),
    });
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#sync-status')).toContainText('Siap digunakan');
  return { requests, errors };
}
async function view(page, name) {
  await page.evaluate(async (v) => (await import('/src/app/navigation.js')).navigate(v), name);
  await expect(page.locator('main h1')).toBeVisible();
}
async function register(page) {
  await view(page, 'login-siswa');
  await page.locator('.seg button').last().click();
}
async function bounds(page) {
  const overflow = await page.locator('.cp-public *, .cp-public-header *').evaluateAll((nodes) =>
    nodes
      .filter((n) => {
        if (!n.getClientRects().length) return false;
        const rect = n.getBoundingClientRect();
        return (
          rect.width &&
          (rect.left < -1 || rect.right > innerWidth + 1) &&
          !n.closest('.cp-public-skip')
        );
      })
      .map((n) => n.className?.baseVal ?? n.className),
  );
  expect(overflow).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}
for (const [width, height] of [
  [1920, 1080],
  [1440, 900],
  [1280, 800],
  [768, 1024],
  [390, 844],
  [360, 800],
]) {
  test(`public/auth ${width}x${height}: six views and student registration remain readable in ID/EN`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const { errors, requests } = await setup(page);
    for (const name of [
      'home',
      'login-siswa',
      'login-guru',
      'login-admin',
      'tentang-karya',
      'ketentuan-penggunaan',
    ]) {
      await view(page, name);
      for (const language of ['en', 'id']) {
        await page.locator(`[data-public-language=${language}]`).click();
        await expect(page.locator('html')).toHaveAttribute('lang', language);
        await expect(page.locator(`[data-public-language=${language}]`)).toBeFocused();
        await bounds(page);
        if (['tentang-karya', 'ketentuan-penggunaan'].includes(name)) {
          const reading = await page.locator('main').boundingBox();
          expect(Math.abs(reading.x - (width - reading.width) / 2)).toBeLessThanOrEqual(1);
        }
        await expect(page.getByRole('contentinfo')).toContainText('Doni Syahtria');
        await expect(page.getByRole('contentinfo')).toContainText('Asyura Nur Agisha');
      }
    }
    await register(page);
    await expect(page.locator('#schoolId')).toBeEnabled();
    await bounds(page);
    await page.locator('[data-public-language=en]').click();
    await bounds(page);
    for (const id of ['nm', 'em', 'pw', 'pw2', 'schoolId', 'kl']) {
      await expect(page.locator(`#${id}`)).toHaveAccessibleName(/.+/);
    }
    expect(requests.filter((request) => request.method !== 'GET')).toEqual([]);
    expect(errors).toEqual([]);
  });
}
for (const [role, email, heading] of [
  ['siswa', 'siswa@preview.test', 'Hai, Siswa Pratinjau'],
  ['guru', 'guru@preview.test', 'Dasbor'],
  ['admin', 'admin@preview.test', 'Ringkasan Admin Pusat'],
]) {
  test(`existing ${role} authentication submits its original role and enters its own workspace`, async ({
    page,
  }) => {
    const { requests, errors } = await setup(page);
    await view(page, `login-${role}`);
    await page.getByLabel(/^Email/).fill(email);
    await page.locator('#pw').fill('preview123');
    await page.locator('#pw').press('Enter');
    await expect(page.locator('.cp-shell')).toBeVisible();
    await expect(page.locator('h1')).toContainText(heading);
    expect(requests.filter((request) => request.method !== 'GET')).toEqual([
      { path: '/api/auth/login', method: 'POST', payload: { email, password: 'preview123', role } },
    ]);
    await expect(page.locator('body')).not.toHaveClass(/calm-public/);
    expect(errors).toEqual([]);
  });
}
test('student validation, consent, school/class and registration payload retain the existing rules', async ({
  page,
}) => {
  const { requests, errors } = await setup(page);
  await register(page);
  await expect(page.locator('#schoolId')).toBeEnabled();
  await page.locator('#kl').selectOption('X-1');
  await page.locator('[data-auth-submit]').click();
  await expect(page.locator('#er')).toHaveText('Isi email dan kata sandi minimal 6 karakter.');
  await expect(page.locator('#er')).toBeFocused();
  await page.locator('#nm').fill('Nama fixture');
  await page.locator('#em').fill('new-student@fixture.test');
  await page.locator('#pw').fill('valid123');
  await page.locator('#pw2').fill('different');
  await page.locator('[data-auth-submit]').click();
  await expect(page.locator('#er')).toHaveText('Konfirmasi kata sandi tidak sama.');
  await page.locator('#pw2').fill('valid123');
  await page.locator('[data-auth-submit]').click();
  await expect(page.locator('#er')).toHaveText('Centang persetujuan terlebih dahulu.');
  expect(requests.filter((request) => request.method !== 'GET')).toEqual([]);
  await page.locator('#ag').check();
  await page.locator('[data-auth-submit]').click();
  await expect(page.locator('.cp-shell')).toBeVisible();
  expect(requests.find((request) => request.path === '/api/auth/register')?.payload).toEqual({
    email: 'new-student@fixture.test',
    password: 'valid123',
    role: 'siswa',
    name: 'Nama fixture',
    cls: 'X-1',
    school: '',
    consent: true,
    consentVersion: '2026-12-03',
    schoolId: 'school-1',
  });
  expect(errors).toEqual([]);
});
test('auth busy gate, server errors and retry preserve drafts even after a language rerender', async ({
  page,
}) => {
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  let calls = 0;
  const { requests, errors } = await setup(page, async ({ path }) => {
    if (path === '/api/auth/login' && ++calls === 1) {
      await gate;
      return { status: 401, body: { error: 'Email atau kata sandi tidak sesuai.' } };
    }
  });
  await view(page, 'login-siswa');
  await page.locator('#em').fill('siswa@preview.test');
  await page.locator('#pw').fill('preview123');
  await page.locator('[data-auth-submit]').click();
  await expect(page.locator('[data-auth-submit]')).toBeDisabled();
  await expect(page.locator('[data-auth-submit]')).toHaveAttribute('aria-busy', 'true');
  await page.locator('[data-public-language=en]').click();
  await expect(page.locator('[data-auth-submit]')).toHaveText('Working…');
  await page.locator('form').dispatchEvent('submit');
  expect(requests.filter((request) => request.path === '/api/auth/login')).toHaveLength(1);
  release();
  await expect(page.locator('#er')).toHaveText('Email atau kata sandi tidak sesuai.');
  await expect(page.locator('#pw')).toHaveValue('preview123');
  await expect(page.locator('#em')).toHaveValue('siswa@preview.test');
  await expect(page.locator('[data-auth-submit]')).toBeEnabled();
  await page.locator('[data-auth-submit]').click();
  await expect(page.locator('.cp-shell')).toBeVisible();
  expect(errors).toEqual([]);
});
test('late school response, tabs and language preserve registration fields and checkbox consent', async ({
  page,
}) => {
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const { requests, errors } = await setup(page, async ({ path, request, api }) => {
    if (path === '/api/public/schools') {
      await gate;
      return api(request.url());
    }
  });
  await register(page);
  await expect(page.locator('#schoolId')).toBeDisabled();
  await page.locator('#nm').fill('Draft privat');
  await page.locator('#em').fill('draft@fixture.test');
  await page.locator('#pw').fill('draft123');
  await page.locator('#pw2').fill('draft123');
  await page.locator('#ag').check();
  release();
  await expect(page.locator('#schoolId')).toBeEnabled();
  await expect(page.locator('#nm')).toHaveValue('Draft privat');
  await expect(page.locator('#pw2')).toHaveValue('draft123');
  await expect(page.locator('#ag')).toBeChecked();
  await expect(page.locator('#schoolId')).toHaveValue('school-1');
  await page.locator('[data-public-language=en]').click();
  await expect(page.locator('#em')).toHaveValue('draft@fixture.test');
  await expect(page.locator('#ag')).toBeChecked();
  await page.locator('.seg button').first().click();
  await page.locator('#em').fill('login@fixture.test');
  await page.locator('.seg button').last().click();
  await expect(page.locator('#em')).toHaveValue('draft@fixture.test');
  await expect(page.locator('#pw')).toHaveValue('draft123');
  await expect(page.locator('#ag')).toBeChecked();
  expect(requests.filter((request) => request.method !== 'GET')).toEqual([]);
  expect(
    await page.evaluate(() =>
      Object.keys(localStorage).every((key) => ['tts_lang', 'tts_notif_on'].includes(key)),
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});
test('password controls expose state, keep values and do not submit the form', async ({ page }) => {
  const { requests, errors } = await setup(page);
  await register(page);
  await page.locator('#pw').fill('secret123');
  await page.locator('#pw2').fill('secret123');
  const toggle = page.locator('[data-password-toggle=pw]');
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#pw')).toHaveAttribute('type', 'text');
  await expect(toggle).toHaveAccessibleName('Sembunyikan kata sandi');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-public-language=en]').click();
  await expect(page.locator('#pw')).toHaveValue('secret123');
  await expect(toggle).toHaveAccessibleName('Hide password');
  await expect(page.locator('#pw2')).toHaveAttribute('type', 'password');
  await page.locator('[data-password-toggle=pw2]').click();
  await expect(page.locator('#pw2')).toHaveAttribute('type', 'text');
  expect(requests.filter((request) => request.method !== 'GET')).toEqual([]);
  expect(errors).toEqual([]);
});
test('public mobile navigation locks background, traps focus and retains privacy/legal access', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { requests, errors } = await setup(page);
  const trigger = page.getByRole('button', { name: 'Buka menu publik' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Jelajahi Time to Study' });
  await expect(dialog).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: 'Tutup', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await dialog.getByRole('link', { name: 'Informasi privasi' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('#privasi-publik')).toBeInViewport();
  await page.locator('.cp-public-skip').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#public-main')).toBeFocused();
  expect(requests.filter((request) => request.method !== 'GET')).toEqual([]);
  expect(errors).toEqual([]);
});
test('account help remains honest, dismisses with Escape and preserves login inputs', async ({
  page,
}) => {
  const { requests, errors } = await setup(page);
  await view(page, 'login-siswa');
  await page.locator('#em').fill('private@fixture.test');
  await page.locator('#pw').fill('draft123');
  const trigger = page.getByRole('button', { name: 'Lupa kata sandi?' });
  await trigger.click();
  await expect(page.getByRole('dialog')).toContainText('Pemulihan melalui email belum tersedia');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(page.locator('#pw')).toHaveValue('draft123');
  expect(requests.filter((request) => /reset|recover|verify/.test(request.path))).toEqual([]);
  expect(errors).toEqual([]);
});
test('public guide reader starts at its heading and preserves safe attachments, PDFs and worksheets', async ({
  page,
}) => {
  const { requests, errors } = await setup(page, async ({ path, request, api }) => {
    if (path !== '/api/state') return;
    const response = await api(request.url());
    response.body.db.guideAttachments = {
      0: [
        {
          title: 'Lampiran aktual fixture',
          type: 'video',
          note: 'Catatan pengajar',
          url: 'https://example.com/video',
        },
        { title: '<img src=x onerror=alert(1)>', type: 'file', url: 'javascript:alert(1)' },
      ],
    };
    return response;
  });
  await expect(page.locator('.cp-guide-library > li')).toHaveCount(9);
  const trigger = page.locator('.cp-guide-library button').first();
  await trigger.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { level: 2 })).toBeInViewport();
  expect(await dialog.evaluate((node) => node.scrollTop)).toBe(0);
  await expect(dialog.getByRole('link', { name: 'Buka Tautan' })).toHaveAttribute(
    'href',
    'https://example.com/video',
  );
  await expect(dialog.locator('.att-card img')).toHaveCount(0);
  await expect(dialog.locator('a[href^="javascript:"]')).toHaveCount(0);
  const pdf = dialog.getByRole('link', { name: 'Unduh lembar latihan PDF' });
  const response = await page.request.get(await pdf.getAttribute('href'));
  expect((await response.body()).subarray(0, 5).toString()).toBe('%PDF-');
  const download = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Unduh lembar latihan (.txt)' }).click();
  expect((await download).suggestedFilename()).toMatch(/\.txt$/);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  expect(requests.filter((request) => request.method !== 'GET')).toEqual([]);
  expect(errors).toEqual([]);
});
test('teacher/admin have no registration, reset or verification fields invented by the redesign', async ({
  page,
}) => {
  const { requests, errors } = await setup(page);
  for (const role of ['guru', 'admin']) {
    await view(page, `login-${role}`);
    await expect(page.locator('.auth .seg,#nm,#pw2,#ag,#invite')).toHaveCount(0);
  }
  expect(requests.filter((request) => /register|reset|verification/.test(request.path))).toEqual(
    [],
  );
  expect(errors).toEqual([]);
});
test('legacy single-school registration still uses the existing classes and payload', async ({
  page,
}) => {
  const { requests, errors } = await setup(page, async ({ path, request, api }) => {
    if (path !== '/api/state') return;
    const response = await api(request.url());
    response.body.capabilities = {};
    return response;
  });
  await register(page);
  await expect(page.locator('#schoolId')).toHaveCount(0);
  await expect(page.locator('#kl')).toHaveValue('');
  await expect(page.locator('#kl option').filter({ hasText: 'X-1' })).toHaveCount(1);
  await page.locator('#kl').selectOption('X-1');
  await page.locator('#nm').fill('Legacy');
  await page.locator('#em').fill('legacy@fixture.test');
  await page.locator('#pw').fill('legacy123');
  await page.locator('#pw2').fill('legacy123');
  await page.locator('#ag').check();
  await page.locator('[data-auth-submit]').click();
  await expect(page.locator('.cp-shell')).toBeVisible();
  expect(requests.find((request) => request.path === '/api/auth/register').payload.schoolId).toBe(
    '',
  );
  expect(requests.some((request) => request.path === '/api/public/schools')).toBe(false);
  expect(errors).toEqual([]);
});
test('short mobile viewport can scroll registration to consent and submit without horizontal overflow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 430 });
  const { errors } = await setup(page);
  await register(page);
  await page.locator('#pw2').fill('keyboard123');
  await page.locator('#ag').check();
  await page.locator('[data-auth-submit]').scrollIntoViewIfNeeded();
  await expect(page.locator('[data-auth-submit]')).toBeInViewport();
  await bounds(page);
  expect(errors).toEqual([]);
});
test('public production uses local assets and retains exact institutional credits', async ({
  page,
}) => {
  const external = [];
  page.on('request', (request) => {
    if (/fonts\.google|images\.unsplash/.test(request.url())) external.push(request.url());
  });
  const { errors } = await setup(page);
  const footer = page.getByRole('contentinfo');
  for (const text of [
    'Time to Study',
    'UIN Raden Intan Lampung',
    'Created by Doni Syahtria',
    'Asyura Nur Agisha',
    'Konsep, proposal dan HTML awal',
    '2026',
    'Versi',
  ])
    await expect(footer).toContainText(text);
  await expect(page.locator('.cp-product-section figcaption')).toContainText(
    'data fixture terisolasi',
  );
  await expect(page.locator('.cp-editorial-art')).toHaveAttribute('aria-hidden', 'true');
  expect(external).toEqual([]);
  const source = await readFile('src/features/auth/auth-actions.js', 'utf8');
  expect(source).toContain("requestApi('/auth/' + (register ? 'register' : 'login')");
  expect(errors).toEqual([]);
});
