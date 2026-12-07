/** Phase 02: UI-only checks. No real API or database requests; existing workflow tests remain intact. */
import { test, expect } from '@playwright/test';
import { mkdir, readFile, readdir } from 'node:fs/promises';
import { createPreviewApi } from '../../dev/preview-api.js';

async function showcase(page) {
  const errors = [],
    apiRequests = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/api/**', async (route) => {
    apiRequests.push(route.request().url());
    await route.abort();
  });
  await page.goto('/design-system.html');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Ruang untuk belajarlebih tenang.',
  );
  await page.evaluate(() => document.fonts.ready);
  return { errors, apiRequests };
}

for (const width of [1440, 768, 390, 320]) {
  test(`showcase ${width}px: local fonts, labels, touch targets and no document overflow`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const { errors, apiRequests } = await showcase(page);
    const report = await page.evaluate(() => {
      const visible = (element) => Boolean(element.getClientRects().length);
      const primaryLink = getComputedStyle(document.querySelector('.sc-hero a.ds-button'));
      const luminance = (rgb) => {
        const channels = rgb
          .match(/[\d.]+/g)
          .slice(0, 3)
          .map(Number)
          .map((value) => value / 255)
          .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
        return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
      };
      const linkText = luminance(primaryLink.color),
        linkBackground = luminance(primaryLink.backgroundColor);
      return {
        primaryLinkLegible:
          (Math.max(linkText, linkBackground) + 0.05) /
            (Math.min(linkText, linkBackground) + 0.05) >=
          4.5,
        overflow: document.documentElement.scrollWidth > innerWidth,
        main: document.querySelectorAll('main').length,
        unlabeled: [...document.querySelectorAll('input,textarea,select')]
          .filter((el) => !el.labels?.length && !el.getAttribute('aria-label'))
          .map((el) => el.id),
        tinyButtons: [...document.querySelectorAll('button')]
          .filter(visible)
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width < 44 || r.height < 44;
          })
          .map((el) => el.textContent),
        unnamedButtons: [...document.querySelectorAll('button')].filter(
          (el) => !el.textContent.trim() && !el.getAttribute('aria-label'),
        ).length,
        tinyChoices: [...document.querySelectorAll('.ds-choice')].filter(
          (el) => el.getBoundingClientRect().height < 44,
        ).length,
        fonts: ['Manrope', 'Plus Jakarta Sans'].map((font) =>
          [...document.fonts].some(
            (face) => face.family.replaceAll('"', '') === font && face.status === 'loaded',
          ),
        ),
      };
    });
    expect(report).toEqual({
      primaryLinkLegible: true,
      overflow: false,
      main: 1,
      unlabeled: [],
      tinyButtons: [],
      unnamedButtons: 0,
      tinyChoices: 0,
      fonts: [true, true],
    });
    await page.getByRole('region', { name: 'Contoh tabel komponen — bukan data siswa' }).focus();
    await expect(
      page.getByRole('region', { name: 'Contoh tabel komponen — bukan data siswa' }),
    ).toBeFocused();
    if ([1440, 390].includes(width)) {
      await mkdir('docs/design-system', { recursive: true });
      await page.evaluate(() => {
        document.activeElement.blur();
        scrollTo({ top: 0, behavior: 'instant' });
      });
      await page.screenshot({
        path: `docs/design-system/showcase-${width === 1440 ? 'desktop' : 'mobile'}.png`,
        fullPage: true,
        animations: 'disabled',
      });
    }
    expect(apiRequests).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('form validation preserves drafts, choices, and explicit error associations', async ({
  page,
}) => {
  const { apiRequests } = await showcase(page);
  await page.getByLabel('Catatan', { exact: true }).fill('Draft yang tidak boleh hilang.');
  await page.getByLabel('Contoh pilihan berbagi', { exact: true }).check();
  await page.getByRole('switch', { name: 'Contoh pengingat', exact: true }).check();
  await page.getByRole('radio', { name: 'Sesi lebih panjang' }).check();
  await page.getByRole('button', { name: 'Uji validasi formulir' }).click();
  await expect(page.locator('#demo-title')).toBeFocused();
  await expect(page.locator('#demo-title')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#demo-title-error')).toHaveText(
    'Tuliskan judul rencana terlebih dahulu.',
  );
  await expect(page.locator('#demo-notes')).toHaveValue('Draft yang tidak boleh hilang.');
  await page.locator('#demo-title').fill('Memahami satu konsep');
  await page.locator('#demo-email').fill('contoh@example.test');
  await page.getByRole('button', { name: 'Uji validasi formulir' }).click();
  await expect(page.locator('#demo-title')).toHaveAttribute('aria-invalid', 'false');
  await expect(page.locator('#demo-title-error')).toBeHidden();
  await expect(page.locator('#demo-notifications')).toContainText('Contoh formulir valid');
  await expect(
    page.getByRole('checkbox', { name: 'Contoh pilihan berbagi', exact: true }),
  ).toBeChecked();
  await expect(page.getByRole('switch', { name: 'Contoh pengingat', exact: true })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Sesi lebih panjang' })).toBeChecked();
  await expect(page.locator('#example-disabled')).toBeDisabled();
  await expect(page.locator('#example-readonly')).toHaveAttribute('readonly', '');
  expect(apiRequests).toEqual([]);
});

test('tabs support roving keyboard focus, skip disabled items, and preserve panel fields', async ({
  page,
}) => {
  await showcase(page);
  await page.locator('#tab-draft').fill('Catatan sementara');
  const write = page.getByRole('tab', { name: 'Tulis', exact: true });
  const guide = page.getByRole('tab', { name: 'Panduan', exact: true });
  await write.focus();
  await page.keyboard.press('ArrowRight');
  await expect(guide).toBeFocused();
  await expect(guide).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#demo-tabs-panel-write')).toBeHidden();
  await page.keyboard.press('ArrowRight');
  await expect(write).toBeFocused();
  await expect(page.locator('#tab-draft')).toHaveValue('Catatan sementara');
  await page.keyboard.press('End');
  await expect(guide).toBeFocused();
  await page.keyboard.press('Home');
  await expect(write).toBeFocused();
});

test('dropdown, tooltip and notification work with keyboard and outside dismissal', async ({
  page,
}) => {
  await showcase(page);
  const trigger = page.getByRole('button', { name: 'Tindakan contoh', exact: true });
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'Buka contoh', exact: true })).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.getByRole('menuitem', { name: 'Unduh contoh', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#demo-notifications')).toContainText('Contoh tindakan unduh');
  await page.getByRole('button', { name: 'Tutup pemberitahuan' }).click();
  await expect(page.locator('#demo-notifications .ds-toast')).toHaveCount(0);
  await trigger.click();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.getByRole('heading', { level: 1 }).click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  const tooltip = page.getByRole('button', { name: 'Tentang tombol', exact: true });
  await tooltip.focus();
  await expect(page.getByRole('tooltip').filter({ hasText: 'Target sentuh' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('tooltip').filter({ hasText: 'Target sentuh' })).toBeHidden();
  await page.setViewportSize({ width: 390, height: 900 });
  await page.getByRole('button', { name: 'Petunjuk dialog', exact: true }).focus();
  const popup = page.getByRole('tooltip').filter({ hasText: 'Gunakan Tab' });
  await expect(popup).toBeVisible();
  const bounds = await popup.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(390);
});

test('dialog traps focus, keeps invalid drafts, restores trigger and handles mobile close', async ({
  page,
}) => {
  await showcase(page);
  const trigger = page.getByRole('button', { name: 'Buka contoh dialog', exact: true });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Satu langkah kecil', exact: true });
  await expect(page.locator('#dialog-activity')).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
  await page.locator('#dialog-note').fill('Jangan hilangkan draft ini.');
  await dialog.getByRole('button', { name: 'Selesai mencoba' }).click();
  await expect(page.locator('#dialog-activity-error')).toBeVisible();
  await expect(page.locator('#dialog-note')).toHaveValue('Jangan hilangkan draft ini.');
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press(i % 2 ? 'Shift+Tab' : 'Tab');
    expect(
      await page.evaluate(() => document.querySelector('dialog').contains(document.activeElement)),
    ).toBe(true);
  }
  await dialog.getByRole('button', { name: 'Batal', exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Tutup dialog' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: 'Batal', exact: true })).toBeFocused();
  await page.evaluate(() => document.querySelector('main a').focus());
  expect(
    await page.evaluate(() => document.querySelector('dialog').contains(document.activeElement)),
  ).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await trigger.click();
    await page.locator('#dialog-activity').fill('Membaca dua halaman');
    await mkdir('docs/design-system', { recursive: true });
    await page.screenshot({
      path: `docs/design-system/dialog-${width === 1440 ? 'desktop' : 'mobile'}.png`,
      animations: 'disabled',
    });
    expect(
      await page.evaluate(
        () =>
          document.querySelector('dialog').scrollWidth <=
          document.querySelector('dialog').clientWidth,
      ),
    ).toBe(true);
    await dialog.getByRole('button', { name: 'Selesai mencoba' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await page.getByRole('button', { name: 'Tutup pemberitahuan' }).click();
  }
  await trigger.click();
  await page.mouse.click(2, 2);
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test('semantic color pairs meet AA text contrast and control/focus contrast', async ({ page }) => {
  await showcase(page);
  const textPairs = [
    ['text', 'canvas'],
    ['text', 'surface'],
    ['muted', 'canvas'],
    ['muted', 'surface'],
    ['on-primary', 'primary'],
    ['on-primary', 'primary-hover'],
    ['on-primary', 'primary-active'],
    ['primary', 'surface'],
    ['primary', 'sage'],
    ['primary', 'hover'],
    ['primary', 'active'],
    ['text', 'honey'],
    ['on-selected', 'selected'],
    ['on-disabled', 'disabled'],
    ...['success', 'warning', 'danger', 'info'].map((t) => [t, `${t}-surface`]),
    ['on-primary', 'danger'],
    ['on-primary', 'danger-hover'],
  ];
  const controlPairs = [
    ['input-border', 'surface'],
    ['input-border', 'canvas'],
    ['focus', 'surface'],
    ['focus', 'canvas'],
  ];
  const results = await page.evaluate(
    ({ textPairs, controlPairs }) => {
      const styles = getComputedStyle(document.documentElement);
      const luminance = (name) => {
        const hex = styles.getPropertyValue(`--ds-${name}`).trim().replace('#', '');
        const c = hex
          .match(/../g)
          .map((v) => parseInt(v, 16) / 255)
          .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      };
      return [...textPairs.map((p) => [p, 4.5]), ...controlPairs.map((p) => [p, 3])].map(
        ([pair, target]) => {
          const a = luminance(pair[0]),
            b = luminance(pair[1]);
          return { pair, target, ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) };
        },
      );
    },
    { textPairs, controlPairs },
  );
  for (const { pair, target, ratio } of results)
    expect(ratio, `${pair.join('/')} contrast`).toBeGreaterThanOrEqual(target);
});

test('reduced motion, field escaping and removed-trigger dialog fallback remain usable', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await showcase(page);
  const animation = await page
    .locator('.ds-spinner')
    .first()
    .evaluate((el) => getComputedStyle(el).animationName);
  expect(animation).toBe('none');
  await page.evaluate(async () => {
    const ui = await import('/src/components/ui/components.js');
    const { openDialog } = await import('/src/components/ui/interactions.js');
    const element = document.createElement('div');
    element.id = 'escaping-example';
    element.className = 'ds-root';
    element.innerHTML = ui.input({
      id: 'unsafe-text',
      label: '<img src=x onerror=alert(1)>',
      value: '" autofocus onfocus="alert(1)',
    });
    document.querySelector('main').append(element);
    const removed = document.createElement('button');
    document.body.append(removed);
    removed.focus();
    const dialog = openDialog({
      title: 'Fallback fokus',
      body: ui.input({ label: 'Contoh fallback' }),
    });
    removed.remove();
    dialog.close();
  });
  await expect(page.locator('#escaping-example img')).toHaveCount(0);
  await expect(page.locator('#unsafe-text')).toHaveValue('" autofocus onfocus="alert(1)');
  await expect(page.getByRole('main')).toBeFocused();
});

test('opt-in UI stylesheet leaves existing application styles, state and handlers unchanged', async ({
  page,
}) => {
  const api = createPreviewApi('siswa');
  const mutations = [];
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    if (request.method() !== 'GET') mutations.push(request.url());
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
  await page.goto('/');
  await expect(page.locator('#sync-status')).toContainText('Terhubung');
  const before = await page.evaluate(async () => {
    const { appState } = await import('/src/app/state.js');
    return {
      background: getComputedStyle(document.body).backgroundColor,
      nav: getComputedStyle(document.querySelector('.nv.on')).backgroundImage,
      width: getComputedStyle(document.querySelector('.side')).width,
      data: JSON.stringify(appState.db),
    };
  });
  await page.evaluate(async () => {
    await import('/src/styles/ui.css');
  });
  const after = await page.evaluate(async () => {
    const { appState } = await import('/src/app/state.js');
    return {
      background: getComputedStyle(document.body).backgroundColor,
      nav: getComputedStyle(document.querySelector('.nv.on')).backgroundImage,
      width: getComputedStyle(document.querySelector('.side')).width,
      data: JSON.stringify(appState.db),
    };
  });
  expect(after).toEqual(before);
  await page.locator('[data-route="rencana"]:visible').first().click();
  await expect(page.locator('#nt')).toBeVisible();
  expect(mutations).toEqual([]);
});

test('production build includes approved UI fonts and excludes showcase / fixture transport', async () => {
  const files = await readdir('dist');
  expect(files).not.toContain('design-system.html');
  const index = await readFile('dist/index.html', 'utf8');
  expect(index).not.toContain('design-system');
  const assets = await readdir('dist/assets');
  expect(assets.some((file) => /Manrope.*\.ttf$/.test(file))).toBe(true);
  expect(assets.some((file) => /PlusJakartaSans.*\.ttf$/.test(file))).toBe(true);
  expect(assets.some((file) => /design-system|lucide/.test(file))).toBe(false);
  const code = (
    await Promise.all(
      assets
        .filter((file) => file.endsWith('.js'))
        .map((file) => readFile(`dist/assets/${file}`, 'utf8')),
    )
  ).join('\n');
  expect(code).not.toContain('Development only');
  expect(code).not.toContain('createPreviewApi');
});
