/** Phase 03/04 regression: every API request is intercepted; synthetic data never reaches a database. */
import { test, expect } from '@playwright/test';
import { createPreviewApi } from '../../dev/preview-api.js';
import { createDashboardPreview } from '../../dev/redesign-fixture.js';
import { readFile } from 'node:fs/promises';

async function setup(page, role = 'siswa', { empty = false, visual = false, override } = {}) {
  const api = visual || empty ? createDashboardPreview({ empty }) : createPreviewApi(role);
  const errors = [],
    requests = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    requests.push({
      path: new URL(request.url()).pathname,
      method: request.method(),
      body: request.postDataJSON(),
    });
    const response = await api(request.url(), {
      method: request.method(),
      body: request.postData() || undefined,
    });
    await override?.(response, request);
    await route.fulfill({
      status: response.status,
      contentType: 'application/json',
      body: JSON.stringify(response.body),
    });
  });
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#sync-status')).toContainText(
    role === 'public' ? 'Siap digunakan' : 'Terhubung',
  );
  return { errors, requests };
}
async function nav(page, view) {
  if (!(await page.locator(`[data-route="${view}"]:visible`).count()))
    await page.locator('[data-shell-menu]').click();
  await page.locator(`[data-route="${view}"]:visible`).first().click();
  await expect
    .poll(() => page.evaluate(async () => (await import('/src/app/state.js')).appState.view))
    .toBe(view);
}
const routes = {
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
    'panduan',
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
for (const [width, height] of [
  [1280, 900],
  [1440, 900],
  [1920, 1080],
  [768, 1024],
  [390, 844],
  [360, 800],
  [320, 740],
]) {
  test(`shell/dashboard ${width}x${height}: responsive composition, visible navigation, touch and local fonts`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const { errors, requests } = await setup(page, 'siswa', { visual: true });
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(
        () =>
          document.fonts.check('500 16px "Plus Jakarta Sans"') &&
          document.fonts.check('700 26px "Manrope"'),
      ),
    ).toBe(true);
    const rects = await page.evaluate(() =>
      [...document.querySelectorAll('.cp-main *, .cp-header *, .cp-bottom-nav button')]
        .filter((el) => el.getClientRects().length)
        .map((el) => ({
          name: el.className?.baseVal ?? el.className,
          rect: el.getBoundingClientRect().toJSON(),
        }))
        .filter(({ rect }) => rect.width > 0 && (rect.left < -1 || rect.right > innerWidth + 1)),
    );
    expect(rects).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hai, Siswa Pratinjau');
    const mobile = page.locator('.cp-bottom-nav');
    if (width < 1024) {
      await expect(mobile).toBeVisible();
      await expect(mobile.getByRole('button')).toHaveCount(5);
      const sizes = await mobile.getByRole('button').evaluateAll((nodes) =>
        nodes.map((n) => ({
          width: n.getBoundingClientRect().width,
          height: n.getBoundingClientRect().height,
        })),
      );
      for (const size of sizes) {
        expect(size.width).toBeGreaterThanOrEqual(44);
        expect(size.height).toBeGreaterThanOrEqual(44);
      }
      expect(await mobile.evaluate((n) => n.scrollWidth <= n.clientWidth)).toBe(true);
      await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
      await page.evaluate(() =>
        scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }),
      );
      const lastText = await page.locator('.work-version').last().boundingBox();
      const navigation = await mobile.boundingBox();
      expect(lastText.y + lastText.height).toBeLessThanOrEqual(navigation.y);
    } else await expect(page.locator('.cp-sidebar')).toBeVisible();
    if (width < 768) {
      const order = await page
        .locator('.cp-dashboard-grid')
        .evaluate((n) => [...n.children].map((el) => el.getBoundingClientRect().top));
      expect(order).toEqual([...order].sort((a, b) => a - b));
    }
    expect(requests.filter((r) => r.method !== 'GET')).toEqual([]);
    expect(errors).toEqual([]);
  });
}
for (const role of Object.keys(routes)) {
  for (const width of [1440, 390]) {
    test(`${role} navigation at ${width}px retains every destination and rejects other roles`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      const { errors } = await setup(page, role);
      for (const view of routes[role]) {
        await nav(page, view);
        await expect(page.locator('.cp-main').getByRole('heading').first()).toBeVisible();
        if (width < 1024) {
          await expect(page.locator('dialog')).toHaveCount(0);
          await expect(page.locator('.cp-bottom-nav button')).toHaveCount(5);
        } else
          await expect(
            page.locator(`.cp-sidebar [data-route="${view}"][aria-current="page"]`),
          ).toHaveCount(1);
      }
      const denied = role === 'admin' ? 'g-akun' : role === 'guru' ? 'privasi' : 'a-pengguna';
      await page.evaluate(
        async (view) => (await import('/src/app/navigation.js')).navigate(view),
        denied,
      );
      await expect
        .poll(() => page.evaluate(async () => (await import('/src/app/state.js')).appState.view))
        .toBe(routes[role][0]);
      if (width < 1024) {
        await page.locator('.cp-header [data-language=en]').click();
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        await page.locator('[data-shell-menu]').click();
        await expect(page.getByRole('dialog', { name: 'All navigation' })).toBeVisible();
        await page
          .getByRole('dialog')
          .getByRole('button', { name: 'Log out', exact: true })
          .click();
        await expect(page.locator('.cp-shell')).toHaveCount(0);
        await expect(page.locator('body')).not.toHaveClass(/calm-app/);
        await expect(page.locator('.top')).toBeVisible();
      }
      expect(errors).toEqual([]);
    });
  }
}
test('route inventory covers all 38 unique renderer keys, including public URLs', async ({
  page,
}) => {
  const publicRoutes = [
    'home',
    'tentang-karya',
    'ketentuan-penggunaan',
    'login-siswa',
    'login-guru',
    'login-admin',
  ];
  const inventory = new Set([...Object.values(routes).flat(), ...publicRoutes]);
  expect(inventory.size).toBe(38);
  const router = await readFile('src/app/router.js', 'utf8');
  const declarations = router.split('const pages = {')[1].split('\n};')[0];
  const keys = [...declarations.matchAll(/^\s*['"]?([\w-]+)['"]?:/gm)].map((match) => match[1]);
  expect([...inventory].sort()).toEqual(keys.sort());
  const { errors } = await setup(page, 'public');
  for (const view of publicRoutes) {
    await page.evaluate(async (v) => (await import('/src/app/navigation.js')).navigate(v), view);
    await expect(page.getByRole('heading').first()).toBeVisible();
    await expect(page.locator('.cp-shell')).toHaveCount(0);
    await expect(page.locator('body')).not.toHaveClass(/calm-app/);
  }
  expect(errors).toEqual([]);
});
test('dashboard tasks use existing completion handler, revision queue and seven-day calculations', async ({
  page,
}) => {
  const { errors, requests } = await setup(page, 'siswa', { visual: true });
  await expect(page.locator('.cp-agenda-task')).toHaveCount(3);
  await expect(page.locator('.cp-weekly progress')).toHaveAttribute('value', '50');
  await expect(page.locator('.cp-weekly')).toContainText('3 dari 6 tugas selesai');
  await expect(page.locator('.cp-agenda')).not.toContainText('Tugas pekan depan');
  await expect(page.locator('.cp-spotlight')).toContainText('75 menit fokus terkumpul');
  await page.getByRole('checkbox', { name: 'Latihan persamaan kuadrat', exact: true }).check();
  await expect(page.locator('#sync-status')).toContainText('Semua perubahan tersimpan');
  await expect(page.locator('.cp-weekly progress')).toHaveAttribute('value', '67');
  await expect(
    page.getByRole('checkbox', { name: 'Latihan persamaan kuadrat', exact: true }),
  ).toBeChecked();
  await expect(
    page.getByRole('checkbox', { name: 'Latihan persamaan kuadrat', exact: true }),
  ).toBeFocused();
  const mutations = requests.filter((r) => r.method !== 'GET');
  expect(mutations).toHaveLength(1);
  expect(mutations[0].path).toBe('/api/student');
  expect(mutations[0].body.revision).toBe(1);
  expect(mutations[0].body.data.tasks.find((task) => task.id === 101).done).toBe(true);
  expect(mutations[0].body.data.plan).toEqual({
    SenSore: 'Belajar',
    SelMalam: 'Tugas',
    RabSore: 'Istirahat',
    KamMalam: 'Belajar',
  });
  expect(requests.some((r) => /learning|schedule-block/.test(r.path))).toBe(false);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(
    page.getByRole('checkbox', { name: 'Latihan persamaan kuadrat', exact: true }),
  ).toBeChecked();
  expect(errors).toEqual([]);
});
test('empty dashboard stays honest; only published and escaped tips are displayed', async ({
  page,
}) => {
  const { errors } = await setup(page, 'siswa', {
    empty: true,
    override: (response, request) => {
      if (new URL(request.url()).pathname === '/api/state')
        response.body.db.content = [
          { t: '<img src=x onerror=alert(1)>', b: 'Satu langkah.', pub: true },
          { t: 'DRAFT PRIVATE', b: 'Unpublished', pub: false },
        ];
    },
  });
  await expect(page.locator('.cp-agenda')).toContainText('Belum ada tugas untuk hari ini');
  await expect(page.locator('.cp-weekly')).toContainText('Belum ada aktivitas belajar tercatat');
  await expect(page.locator('.cp-weekly progress, .cp-weekly-stat')).toHaveCount(0);
  await expect(page.locator('.cp-weekly')).not.toContainText('0 dari 0');
  expect(
    await page.evaluate(async () => {
      const { getCurrentStudent } = await import('/src/app/state.js');
      return (await import('/src/features/progress/progress.js')).weeklyCompletion(
        getCurrentStudent(),
      );
    }),
  ).toBe(0);
  await expect(
    page.locator('.cp-weekly').getByRole('button', { name: 'Buat rencana belajar' }),
  ).toBeVisible();
  await expect(page.locator('.cp-spotlight')).toContainText('0 menit fokus terkumpul');
  await expect(page.locator('.cp-study-schedule')).toContainText('Belum ada blok belajar');
  await expect(page.locator('.cp-tips')).toContainText('<img src=x onerror=alert(1)>');
  await expect(page.locator('.cp-tips img')).toHaveCount(0);
  await expect(page.locator('.cp-tips')).not.toContainText('DRAFT PRIVATE');
  await page.getByRole('button', { name: 'Tambah tugas', exact: true }).click();
  await expect(page.locator('#nt')).toBeVisible();
  expect(errors).toEqual([]);
});
test('long agenda remains bounded, missing tips stay empty and English controls keep their destinations', async ({
  page,
}) => {
  const { errors } = await setup(page, 'siswa', {
    override: (response, request) => {
      if (new URL(request.url()).pathname !== '/api/state') return;
      const student = response.body.db.students[response.body.user.email];
      student.tasks = Array.from({ length: 7 }, (_, index) => ({
        ...student.tasks[0],
        id: index + 1,
        t: `Agenda ${index + 1}`,
        done: false,
      }));
      response.body.db.content = [];
    },
  });
  await expect(page.locator('.cp-agenda-task')).toHaveCount(5);
  await expect(page.locator('.cp-remaining')).toContainText('2 tugas lain');
  await expect(page.locator('.cp-tips')).toContainText('Tips akan muncul setelah dipublikasikan');
  await page.locator('.cp-header [data-language=en]').click();
  await expect(page.locator('.cp-agenda')).toContainText('Today’s agenda');
  await expect(page.locator('.cp-tips')).toContainText(
    'Tips will appear once your counselor publishes them',
  );
  await page.getByRole('button', { name: 'Open planner', exact: true }).click();
  await expect(page.locator('#nt')).toBeVisible();
  await expect(page.locator('.sw-check-row input[type=checkbox]')).toHaveCount(7);
  expect(errors).toEqual([]);
});
test('mobile language + menu/profile preserve unsaved text, selections and sharing without writes', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { requests, errors } = await setup(page);
  await nav(page, 'rangkum');
  await page.locator('#rt').fill('Draft topik');
  await page.locator('#rb').fill('Belum disimpan.');
  await page.locator('#rs').check();
  const original = await page.locator('#rb').elementHandle();
  await page.locator('[data-shell-menu]').click();
  await page.keyboard.press('Escape');
  expect(await original.evaluate((node) => node.isConnected)).toBe(true);
  await page.locator('.cp-header-profile').click();
  await page.keyboard.press('Escape');
  expect(await original.evaluate((node) => node.isConnected)).toBe(true);
  await page.locator('.cp-header [data-language=en]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#rt')).toHaveValue('Draft topik');
  await expect(page.locator('#rb')).toHaveValue('Belum disimpan.');
  await expect(page.locator('#rs')).toBeChecked();
  await page.locator('[data-shell-menu]').click();
  await page.getByRole('dialog').locator('[data-language=id]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'id');
  await expect(page.locator('#rs')).toBeChecked();
  await nav(page, 'hubungi');
  await page.locator('#tp').selectOption({ index: 2 });
  const topic = await page.locator('#tp').inputValue();
  await page.locator('#pm').fill('Pesan draft pribadi.');
  await page.locator('.cp-header [data-language=en]').click();
  await expect(page.locator('#tp')).toHaveValue(topic);
  await expect(page.locator('#pm')).toHaveValue('Pesan draft pribadi.');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tts_lang')))).toBe('en');
  expect(requests.filter((r) => r.method !== 'GET')).toEqual([]);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(errors).toEqual([]);
});
test('desktop collapse retains draft DOM, exposes labels, and stays compact on navigation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { errors, requests } = await setup(page);
  await nav(page, 'rencana');
  await page.locator('#nt').fill('Draft tugas');
  await page.locator('#nu').check();
  const original = await page.locator('#nt').elementHandle();
  await page.getByRole('button', { name: 'Perkecil sidebar', exact: true }).click();
  await expect(page.locator('.cp-shell')).toHaveAttribute('data-compact', 'true');
  expect(await original.evaluate((node) => node.isConnected)).toBe(true);
  await expect(page.locator('#nt')).toHaveValue('Draft tugas');
  await expect(page.locator('#nu')).toBeChecked();
  await expect(page.locator('.cp-sidebar [data-route="capaian"]')).toHaveAccessibleName(
    'Pencapaian Mingguan',
  );
  await nav(page, 'capaian');
  await expect(page.locator('.cp-shell')).toHaveAttribute('data-compact', 'true');
  await expect(page.locator('h1')).toBeFocused();
  expect(requests.filter((r) => r.method !== 'GET')).toEqual([]);
  expect(errors).toEqual([]);
});
test('mobile menu keyboard trap, Escape return, selected route and skip link', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { errors } = await setup(page);
  const trigger = page.locator('[data-shell-menu]');
  await trigger.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Semua menu' });
  await expect(dialog).toBeVisible();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(dialog.locator('[aria-current=page]')).toHaveAttribute('data-route', 'beranda');
  const buttons = dialog.getByRole('button');
  await buttons.first().focus();
  await page.keyboard.press('Shift+Tab');
  await expect(buttons.last()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(buttons.first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await page.locator('.cp-skip').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#app-main')).toBeFocused();
  expect(errors).toEqual([]);
});
test('timer keeps ticking through menu/profile/language; pause/reset/navigation semantics are unchanged', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { errors } = await setup(page);
  await nav(page, 'fokus');
  await page.locator('#tg').click();
  const interval = await page.evaluate(
    async () => (await import('/src/app/state.js')).focusTimer.i,
  );
  const node = await page.locator('#tm').elementHandle();
  await page.locator('[data-shell-menu]').click();
  await expect
    .poll(() => page.evaluate(async () => (await import('/src/app/state.js')).focusTimer.left))
    .toBeLessThan(1500);
  await page.keyboard.press('Escape');
  expect(await node.evaluate((element) => element.isConnected)).toBe(true);
  await page.locator('.cp-header-profile').click();
  await page.keyboard.press('Escape');
  await page.locator('.cp-header [data-language=en]').click();
  expect(await page.evaluate(async () => (await import('/src/app/state.js')).focusTimer.i)).toBe(
    interval,
  );
  expect(await page.evaluate(async () => (await import('/src/app/state.js')).focusTimer.run)).toBe(
    true,
  );
  await page.locator('#tg').click();
  expect(await page.evaluate(async () => (await import('/src/app/state.js')).focusTimer.run)).toBe(
    false,
  );
  await page.getByRole('button', { name: 'Reset', exact: false }).click();
  await expect(page.locator('#tm')).toHaveText('25:00');
  await page.locator('#tg').click();
  await nav(page, 'beranda');
  expect(await page.evaluate(async () => (await import('/src/app/state.js')).focusTimer.run)).toBe(
    false,
  );
  expect(errors).toEqual([]);
});
test('completed focus session saves exactly 25 minutes through existing student revision mechanism', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { requests, errors } = await setup(page);
  await nav(page, 'fokus');
  await page.evaluate(async () => {
    (await import('/src/app/state.js')).focusTimer.left = 1;
  });
  await page.locator('#tg').click();
  await page.locator('[data-shell-menu]').click();
  await expect(page.locator('#tm')).toHaveText('05:00');
  await expect(page.locator('dialog')).toHaveCount(0);
  await expect(page.locator('.modal')).toBeVisible();
  await page.locator('.modal').getByRole('button', { name: 'OK, Mengerti' }).click();
  await expect(page.locator('.modal')).toHaveCount(0);
  await expect(page.locator('#sync-status')).toContainText('Semua perubahan tersimpan');
  const writes = requests.filter((r) => r.method !== 'GET');
  expect(writes).toHaveLength(1);
  expect(writes[0].path).toBe('/api/student');
  expect(writes[0].body.data.focus).toBe(25);
  expect(writes[0].body.revision).toBe(0);
  expect(await page.evaluate(async () => (await import('/src/app/state.js')).focusTimer.run)).toBe(
    false,
  );
  expect(errors).toEqual([]);
});

// Phase 05: measurable visual requirements, backed by the same isolated transport.
for (const width of [1280, 1440, 1920]) {
  test(`desktop refinement ${width}px keeps header and lead panels compact in both languages`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: width === 1920 ? 1080 : 900 });
    const { errors, requests } = await setup(page, 'siswa', { visual: true });
    await page.evaluate(() => document.fonts.ready);
    for (const language of ['id', 'en']) {
      await page.locator(`.cp-header [data-language=${language}]`).click();
      const header = await page.locator('.cp-header').boundingBox();
      expect(header.height).toBeGreaterThanOrEqual(64);
      expect(header.height).toBeLessThanOrEqual(72);
      for (const panel of ['.cp-spotlight', '.cp-weekly']) {
        const rect = await page.locator(panel).boundingBox();
        expect(rect.height).toBeGreaterThanOrEqual(240);
        expect(rect.height).toBeLessThanOrEqual(280);
      }
      const lastTask = await page.locator('.cp-agenda-task').last().boundingBox();
      expect(lastTask.y + lastTask.height).toBeLessThanOrEqual(page.viewportSize().height);
      expect((await page.locator('.cp-dashboard').boundingBox()).width).toBeLessThanOrEqual(1440);
      await expect(page.locator('.cp-study-art')).toHaveAttribute('aria-hidden', 'true');
      await expect(page.locator('.cp-study-art')).toHaveAttribute('focusable', 'false');
      await expect(
        page.locator('.cp-study-art image, .cp-study-art a, .cp-study-art animate'),
      ).toHaveCount(0);
      await expect(page.locator('.cp-spotlight')).toContainText('75');
      await expect(page.locator('.cp-spotlight')).toContainText(
        'Belajar konsisten, tanpa terburu-buru.',
      );
    }
    expect(requests.filter((request) => request.method !== 'GET')).toEqual([]);
    expect(errors).toEqual([]);
  });
}
for (const [width, height] of [
  [360, 800],
  [390, 844],
]) {
  test(`mobile refinement ${width}x${height} shows two complete agenda items above fixed navigation`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const { errors } = await setup(page, 'siswa', { visual: true });
    await page.evaluate(() => document.fonts.ready);
    for (const language of ['id', 'en']) {
      await page.locator(`.cp-header [data-language=${language}]`).click();
      expect(await page.evaluate(() => scrollY)).toBe(0);
      expect((await page.locator('.cp-header').boundingBox()).height).toBeLessThanOrEqual(72);
      const second = await page.locator('.cp-agenda-task').nth(1).boundingBox();
      const bottom = await page.locator('.cp-bottom-nav').boundingBox();
      expect(second.y + second.height).toBeLessThanOrEqual(bottom.y);
      await expect(page.locator('.cp-header .cp-languages')).toBeVisible();
      await expect(page.locator('.cp-header .ds-button--icon')).toBeVisible();
      await expect(page.locator('.cp-header-profile')).toBeVisible();
      const controls = await page
        .locator('.cp-header button, .cp-spotlight button, .cp-agenda .ds-choice')
        .evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().toJSON()));
      for (const rect of controls) {
        expect(rect.width).toBeGreaterThanOrEqual(44);
        expect(rect.height).toBeGreaterThanOrEqual(44);
      }
    }
    expect(errors).toEqual([]);
  });
}
test('menu scrolls independently, keeps account actions visible, locks background and returns focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await setup(page, 'siswa', { visual: true });
  await page.evaluate(() => scrollTo({ top: 300, behavior: 'instant' }));
  const position = await page.evaluate(() => scrollY);
  await page.locator('[data-shell-menu]').click();
  const dialog = page.getByRole('dialog', { name: 'Semua menu' });
  const list = dialog.locator('.ds-dialog-body');
  const footer = dialog.locator('.ds-dialog-actions');
  const initialFooter = await footer.boundingBox();
  await expect(footer.getByRole('button', { name: 'Profil & pengaturan' })).toBeInViewport();
  await expect(footer.getByRole('button', { name: 'Keluar', exact: true })).toBeInViewport();
  await list.hover();
  await page.mouse.wheel(0, 2000);
  await expect.poll(() => list.evaluate((node) => node.scrollTop)).toBeGreaterThan(0);
  expect(await page.evaluate(() => scrollY)).toBe(position);
  expect((await footer.boundingBox()).y).toBe(initialFooter.y);
  await expect(dialog.locator('[data-route=privasi]')).toBeInViewport();
  await page.mouse.move(1, 1);
  await page.mouse.wheel(0, 1000);
  expect(await page.evaluate(() => scrollY)).toBe(position);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-shell-menu]')).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');
  await page.mouse.move(180, 400);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(position);
  expect(errors).toEqual([]);
});
test('empty progress has a working planner CTA in ID/EN while a real zero-completion period still shows 0%', async ({
  page,
}) => {
  const { errors, requests } = await setup(page, 'siswa', { empty: true });
  for (const language of ['id', 'en']) {
    await page.locator(`.cp-header [data-language=${language}]`).click();
    await expect(page.locator('.cp-weekly')).not.toContainText('0%');
    await expect(page.locator('.cp-weekly')).not.toContainText(/0 (dari|of|\/) 0/);
    await expect(page.locator('.cp-weekly progress')).toHaveCount(0);
    await page
      .locator('.cp-weekly')
      .getByRole('button', {
        name: language === 'id' ? 'Buat rencana belajar' : 'Make a study plan',
      })
      .click();
    await expect(page.locator('#nt')).toBeVisible();
    await nav(page, 'beranda');
  }
  expect(requests.filter((request) => request.method !== 'GET')).toEqual([]);
  await page.locator('.cp-header [data-language=id]').click();
  await setup(page); // A separate fixture snapshot: one genuine task, no completions.
  await expect(page.locator('.cp-weekly progress')).toHaveAttribute('value', '0');
  await expect(page.locator('.cp-weekly-stat')).toHaveText('0%');
  expect(errors).toEqual([]);
});
test('long content and enlarged text expand panels without clipping or losing actions', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { errors } = await setup(page, 'siswa', {
    visual: true,
    override: (response, request) => {
      if (new URL(request.url()).pathname !== '/api/state') return;
      response.body.user.name = 'Siswa dengan nama lengkap yang cukup panjang untuk diuji';
      response.body.db.students[response.body.user.email].goal =
        'Menyelesaikan satu langkah kecil setiap hari dengan tetap menjaga waktu istirahat dan mencatat hal yang ingin ditanyakan kepada guru.';
    },
  });
  await page.addStyleTag({
    content:
      '.cp-dashboard :is(h1,h2,h3,p,span,label,time,button) { font-size: 24px !important; line-height: 1.6 !important; }',
  });
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.locator('.cp-header [data-language=en]').click();
    const hero = await page.locator('.cp-spotlight').boundingBox();
    expect(hero.height).toBeGreaterThan(280);
    const clipped = await page
      .locator('.cp-spotlight, .cp-weekly')
      .evaluateAll((nodes) => nodes.filter((n) => n.scrollHeight > n.clientHeight + 1).length);
    expect(clipped).toBe(0);
    await expect(page.locator('.cp-spotlight .ds-button')).toBeVisible();
    await expect(page.locator('.cp-weekly .ds-button')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  expect(errors).toEqual([]);
});
