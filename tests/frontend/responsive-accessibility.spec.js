/** Phase 10: presentation/keyboard checks using synthetic transport only. */
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { routes, viewports, setup, view, geometry } from '../../scripts/phase-10-support.mjs';

for (const [role, ids] of Object.entries(routes))
  for (const [width, height] of viewports)
    test(`responsive ${role} ${width}x${height}: all routes ID/EN and accessible structure`, async ({
      page,
    }, info) => {
      test.setTimeout(180000);
      await page.setViewportSize({ width, height });
      const errors = await setup(page, role),
        scans = [];
      for (const id of ids) {
        for (const language of ['id', 'en']) {
          await view(page, id, language);
          const g = await geometry(page);
          expect(g.scrollWidth, `${id}/${language}: document overflow`).toBeLessThanOrEqual(
            width + 1,
          );
          expect(g.main, id).toBe(1);
          expect(g.smallButtons, `${id}/${language}: button target below 24px`).toEqual([]);
          expect(g.h1, id).toBe(1);
          expect(g.lang).toBe(language);
          expect(g.title).toContain('Time to Study');
          expect(g.title).not.toBe('Time to Study — Media Digital BK');
        }
        if ([1440, 390].includes(width)) {
          const scan = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'])
            .analyze();
          scans.push({ id, violations: scan.violations, incomplete: scan.incomplete });
          expect(scan.violations, `${role}/${id}/${width}: axe`).toEqual([]);
        }
        for (const region of await page.locator('main .table-scroll').all()) {
          await expect(region).toHaveAttribute('tabindex', '0');
          await expect(region).toHaveAttribute('role', 'region');
          expect(await region.getAttribute('aria-label')).toBeTruthy();
        }
        await page.locator('.work-footer').scrollIntoViewIfNeeded();
        const footer = await page.locator('.work-footer').boundingBox();
        const bottom = (await page.locator('.cp-bottom-nav:visible').count())
          ? await page.locator('.cp-bottom-nav:visible').boundingBox()
          : null;
        if (bottom) expect(footer.y + footer.height - 88).toBeLessThanOrEqual(bottom.y + 2);
      }
      if (scans.length)
        await info.attach('axe', {
          body: JSON.stringify(scans, null, 2),
          contentType: 'application/json',
        });
      expect(errors).toEqual([]);
    });

for (const role of ['siswa', 'guru', 'admin'])
  test(`320px ${role} menu reaches every route, last items and account tools with keyboard`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await setup(page, role);
    const trigger = page.locator('[data-shell-menu]');
    await trigger.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    const nav = dialog.locator('nav [data-route]');
    expect(await nav.count()).toBe(routes[role].length);
    const before = await page.evaluate(() => scrollY);
    for (const button of await nav.all()) {
      await button.focus();
      await expect(button).toBeFocused();
      const r = await button.boundingBox(),
        body = await dialog.locator('.ds-dialog-body').boundingBox();
      expect(r.y).toBeGreaterThanOrEqual(body.y - 1);
      expect(r.y + r.height).toBeLessThanOrEqual(body.y + body.height + 1);
    }
    const logout = dialog.getByRole('button', { name: 'Keluar', exact: true });
    await expect(logout).toBeVisible();
    await logout.focus();
    await page.keyboard.press('Tab');
    await expect(dialog.locator('[data-ui-close]')).toBeFocused();
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
    expect(await page.evaluate(() => scrollY)).toBe(before);
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await expect(dialog).toHaveCount(0);
  });

test('native inline validation is localized and linked; constraints and keyboard retry remain', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  let fail = true;
  await setup(page, 'admin', (q) =>
    new URL(q.url()).pathname === '/api/admin/users' && fail
      ? { status: 503, body: { error: 'Gangguan sementara fixture' } }
      : null,
  );
  await view(page, 'a-siswa');
  const retry = page.getByRole('button', { name: 'Coba lagi', exact: true });
  const alert = page.locator('main .notice.error');
  const a = await alert.boundingBox(),
    r = await retry.boundingBox();
  expect(r.y - (a.y + a.height)).toBeGreaterThanOrEqual(12);
  expect(r.height).toBeGreaterThanOrEqual(44);
  fail = false;
  await retry.focus();
  await page.keyboard.press('Enter');
  await expect(alert).toHaveCount(0);
  await view(page, 'a-sekolah');
  await page.getByRole('button', { name: 'Tambah sekolah', exact: true }).click();
  const form = page.locator('#resource-form'),
    name = form.locator('[name=name]');
  await form.locator('[type=submit]').click();
  await expect(name).toBeFocused();
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  const description = await name.getAttribute('aria-describedby');
  await expect(page.locator('#' + description)).toHaveText('Lengkapi isian ini.');
  expect(await name.evaluate((e) => e.validity.valueMissing)).toBe(true);
  expect(await name.evaluate((e) => e.required)).toBe(true);
  await name.fill('Sekolah sintetis');
  await expect(name).not.toHaveAttribute('aria-invalid');
  await page.keyboard.press('Escape');
  await view(page, 'a-sekolah', 'en');
  await page.getByRole('button', { name: 'Add school', exact: true }).click();
  await page.locator('#resource-form [type=submit]').click();
  await expect(page.locator('#resource-form .ds-field-error').first()).toHaveText(
    'Please complete this field.',
  );
});

test('alarm acknowledgement receives visible focus without focusing the entire card', async ({
  page,
}) => {
  await setup(page, 'guru');
  const trigger = page.locator('.cp-header [data-language=id]');
  await trigger.focus();
  await page.evaluate(async () =>
    (await import('/src/features/reminders/reminders.js')).triggerSystemAlert(
      'Pengingat fixture',
      'Konteks jadwal sintetis.',
    ),
  );
  await expect(page.locator('#alarm-ack')).toBeFocused();
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Pengingat fixture');
  expect(await page.locator('#alarm-ack').evaluate((e) => getComputedStyle(e).outlineStyle)).toBe(
    'solid',
  );
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('200% root text and 320px reflow retain long content and reachable primary actions', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await setup(page, 'siswa');
  await page.addStyleTag({ content: 'html {font-size:200%}' });
  for (const id of [
    'beranda',
    'rencana',
    'target-harian',
    'rangkum',
    'refleksi',
    'hubungi',
    'privasi',
  ]) {
    await view(page, id, 'en');
    expect((await geometry(page)).scrollWidth, id).toBeLessThanOrEqual(1281);
  }
  await page.setViewportSize({ width: 320, height: 568 });
  await page.evaluate(() => (document.documentElement.style.fontSize = '100%'));
  for (const id of ['rencana', 'target-harian', 'refleksi', 'hubungi']) {
    await view(page, id, 'en');
    await page
      .locator('main h1')
      .evaluate((e) => (e.textContent += ' ' + 'LongUnbrokenSyntheticTitle'.repeat(6)));
    expect((await geometry(page)).scrollWidth, id).toBeLessThanOrEqual(321);
    const textarea = page.locator('main textarea').first();
    if (await textarea.count()) {
      await textarea.fill('Synthetic draft '.repeat(40));
      await textarea.focus();
      await expect(textarea).toBeFocused();
      expect(
        await textarea.evaluate((e) => parseFloat(getComputedStyle(e).fontSize)),
      ).toBeGreaterThanOrEqual(16);
    }
  }
});

test('reduced motion removes decorative animation and timer remains outside live announcements', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await setup(page, 'siswa');
  await view(page, 'fokus');
  await expect(page.locator('#tm')).toHaveAttribute('aria-live', 'off');
  await expect(page.locator('#tm')).toHaveAttribute('role', 'timer');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe(
    'auto',
  );
  expect(await page.locator('.sw').evaluate((e) => getComputedStyle(e).animationName)).toBe('none');
  await page.locator('#tg').focus();
  expect(await page.locator('#tg').evaluate((e) => getComputedStyle(e).outlineColor)).toBe(
    'rgb(244, 219, 139)',
  );
});

for (const [role, ids] of Object.entries({
  public: ['home', 'login-siswa'],
  siswa: ['rencana', 'target-harian', 'refleksi', 'hubungi'],
  guru: ['g-dasbor', 'g-masuk', 'g-akun'],
  admin: ['a-pengguna', 'a-laporan', 'a-sekolah'],
}))
  test(`200% computed text stress ${role}: wrap and actions without document clipping`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await setup(page, role);
    for (const id of ids) {
      await view(page, id, 'en');
      await page.evaluate(() => {
        // Stress every HTML font including fixed px sizes; not a claim of native browser zoom.
        const sizes = [...document.querySelectorAll('body *')]
          .filter((e) => e instanceof HTMLElement)
          .map((e) => [e, parseFloat(getComputedStyle(e).fontSize)]);
        for (const [e, size] of sizes) e.style.fontSize = `${size * 2}px`;
      });
      expect((await geometry(page)).scrollWidth, id).toBeLessThanOrEqual(1281);
      await page.locator('.work-footer').scrollIntoViewIfNeeded();
      expect(await page.locator('.work-footer').isVisible()).toBe(true);
    }
  });

for (const status of [401, 403, 404, 410])
  test(`protected content ${status} disappears from DOM, input values and accessibility tree`, async ({
    page,
  }) => {
    let deny = false;
    await setup(page, 'siswa', async (q, api) => {
      if (new URL(q.url()).pathname !== '/api/appointments') return null;
      if (deny) return { status, body: { error: 'Access unavailable fixture' } };
      const r = await api(q.url(), { method: q.method(), body: q.postData() || undefined });
      if (r.body.items?.length) r.body.items[0].topic = 'PRIVATE_AX_CONTEXT_A';
      return r;
    });
    await view(page, 'jadwal-bk');
    await expect(page.locator('main')).toContainText('PRIVATE_AX_CONTEXT_A');
    await page.getByRole('button', { name: 'Ubah jadwal', exact: true }).click();
    deny = true;
    await page.evaluate(async () => {
      try {
        await (await import('/src/services/api.js')).requestApi('/appointments');
      } catch {}
    });
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText('PRIVATE_AX_CONTEXT_A');
    expect(await page.locator('body').ariaSnapshot()).not.toContain('PRIVATE_AX_CONTEXT_A');
    expect(
      await page
        .locator('input,textarea')
        .evaluateAll((nodes) => nodes.map((n) => n.value).join(' ')),
    ).not.toContain('PRIVATE_AX_CONTEXT_A');
    expect(await page.title()).not.toContain('PRIVATE_AX_CONTEXT_A');
  });

test('role/owner change clears stale feedback from live regions and accessible names', async ({
  page,
}) => {
  await setup(page, 'guru');
  await page.evaluate(async () => {
    (await import('/src/components/feedback.js')).toast('PRIVATE_AX_OWNER_A');
    const { appState } = await import('/src/app/state.js');
    appState.user = {
      ...appState.user,
      role: 'admin',
      email: 'other@preview.test',
      schoolId: null,
    };
    (await import('/src/app/navigation.js')).renderApp();
  });
  await expect(page.locator('.toast')).toHaveCount(0);
  expect(await page.locator('body').ariaSnapshot()).not.toContain('PRIVATE_AX_OWNER_A');
  expect(
    await page
      .locator('[role=status],[role=alert],[aria-label]')
      .evaluateAll((nodes) =>
        nodes.map((n) => n.textContent + ' ' + n.getAttribute('aria-label')).join(' '),
      ),
  ).not.toContain('PRIVATE_AX_OWNER_A');
});

test('guide zoom region is reachable inside the legacy focus loop and scrolls by keyboard', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page, 'siswa');
  await view(page, 'panduan');
  const opener = page.getByRole('button', { name: 'Jelajahi Panduan', exact: true }).first();
  await opener.click();
  const zoom = page.getByRole('button', { name: 'Perbesar gambar materi', exact: true });
  await zoom.click();
  const dialog = page.getByRole('dialog', { name: 'Gambar materi', exact: true });
  const back = dialog.getByRole('button', { name: 'Kembali ke materi', exact: true }),
    region = dialog.getByRole('region');
  await expect(back).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(region).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => region.evaluate((e) => e.scrollLeft)).toBeGreaterThan(0);
  await page.keyboard.press('Tab');
  await expect(back).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(region).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(zoom).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
});

test('contrast on tinted surfaces and timer graphics meets text and non-text thresholds', async ({
  page,
}, info) => {
  await setup(page, 'siswa');
  await view(page, 'fokus');
  const ratios = await page.evaluate(() => {
    const tokens = getComputedStyle(document.documentElement);
    const lum = (hex) => {
      const c = hex
        .replace('#', '')
        .match(/../g)
        .map((v) => parseInt(v, 16) / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
    };
    return [
      ['on-disabled', 'sage', 4.5],
      ['on-disabled', 'hover', 4.5],
      ['on-disabled', 'surface', 4.5],
      ['honey', 'primary-active', 3],
      ['honey', 'primary', 3],
      ['input-border', 'surface', 3],
      ['input-border', 'canvas', 3],
    ].map(([a, b, min]) => {
      const x = lum(tokens.getPropertyValue('--ds-' + a).trim()),
        y = lum(tokens.getPropertyValue('--ds-' + b).trim());
      return {
        foreground: a,
        background: b,
        ratio: (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05),
        min,
      };
    });
  });
  for (const pair of ratios)
    expect(pair.ratio, `${pair.foreground}/${pair.background}`).toBeGreaterThanOrEqual(pair.min);
  const graphic = await page.locator('.ring').evaluate((e) => {
    const colors = getComputedStyle(e).backgroundImage.match(/rgb\([^)]+\)/g);
    return { colors, expected: getComputedStyle(e).getPropertyValue('--ds-primary-active').trim() };
  });
  expect(graphic.colors).toContain('rgb(24, 49, 40)');
  await view(page, 'capaian');
  await expect(page.locator('.sw-progress-hero .ds-help')).toHaveCSS('color', 'rgb(89, 100, 92)');
  await info.attach('contrast-samples', {
    body: JSON.stringify(ratios, null, 2),
    contentType: 'application/json',
  });
});
