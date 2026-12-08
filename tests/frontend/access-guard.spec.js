/** QA11-05 closure: isolated API fixtures; never restores a shell to obtain styling. */
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync } from 'node:fs';
import { createStudentWorkspacePreview } from '../../dev/student-workspace-fixture.js';
import { createPreviewApi } from '../../dev/preview-api.js';

const directory = 'docs/redesign-phase-11';
async function setup(page, language = 'id') {
  const api = createStudentWorkspacePreview(),
    guest = createPreviewApi('public');
  const control = { deny: false, guest: false, stateReads: 0 },
    errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/api/**', async (route) => {
    const q = route.request(),
      path = new URL(q.url()).pathname;
    if (path === '/api/state') control.stateReads++;
    if (control.deny && path === '/api/student/learning') {
      return route.fulfill({
        status: 401,
        json: { error: 'Silakan masuk kembali.', messageEn: 'Please sign in again.' },
      });
    }
    const r = await (control.guest ? guest : api)(q.url(), {
      method: q.method(),
      body: q.postData() || undefined,
    });
    if (path === '/api/state' && r.body.user) {
      r.body.user.name = 'PRIVATE_GUARD_NAME_A';
      r.body.user.school = 'PRIVATE_GUARD_SCHOOL_A';
    }
    await route.fulfill({ status: r.status, json: r.body });
  });
  await page.goto('/');
  await expect(page.locator('.cp-shell')).toBeVisible();
  await page.evaluate(async (language) => {
    const { appState } = await import('/src/app/state.js');
    appState.language = language;
    (await import('/src/app/navigation.js')).navigate('rangkum');
  }, language);
  await page.locator('#rt').fill('PRIVATE_GUARD_DRAFT_A');
  await page.evaluate(async () =>
    (await import('/src/components/feedback.js')).toast('PRIVATE_GUARD_LIVE_A'),
  );
  control.deny = true;
  const status = await page.evaluate(async () => {
    try {
      await (await import('/src/services/api.js')).requestApi('/student/learning');
    } catch (error) {
      return error.status;
    }
  });
  expect(status).toBe(401);
  await expect(page.locator('[data-session-unavailable]')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return { control, errors };
}

async function scanFallback(page, language, browserName, playwright) {
  // Firefox on this host crashes when its native accessibility snapshot and
  // axe share a browser process. Keep every check, using the same fixture and
  // viewport in a separate Firefox process for axe (no rule exclusions).
  const isolated = browserName === 'firefox' ? await playwright.firefox.launch() : null;
  try {
    let target = page;
    if (isolated) {
      const context = await isolated.newContext({ viewport: page.viewportSize() });
      target = await context.newPage();
      await setup(target, language);
    }
    expect(target.frames()).toHaveLength(1);
    return await new AxeBuilder({ page: target })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'])
      .analyze();
  } finally {
    await isolated?.close();
  }
}

for (const [width, height] of [
  [1440, 900],
  [768, 1024],
  [390, 844],
  [360, 800],
  [320, 568],
])
  for (const language of ['id', 'en'])
    test(`QA11-05 ${width}x${height} ${language}: calm fallback, no protected shell, accessible recovery`, async ({
      page,
      browserName,
      playwright,
    }, info) => {
      await page.setViewportSize({ width, height });
      const { errors } = await setup(page, language);
      await expect(
        page.locator(
          '.cp-shell,.cp-sidebar,.cp-header,.cp-bottom-nav,[data-shell-menu],.toast,[role=dialog]',
        ),
      ).toHaveCount(0);
      for (const marker of [
        'PRIVATE_GUARD_NAME_A',
        'PRIVATE_GUARD_SCHOOL_A',
        'PRIVATE_GUARD_DRAFT_A',
        'PRIVATE_GUARD_LIVE_A',
      ]) {
        await expect(page.locator('body')).not.toContainText(marker);
      }
      await expect(page.locator('main')).toHaveCount(1);
      await expect(page.locator('h1')).toHaveText(
        language === 'id' ? 'Sesi perlu diperiksa kembali' : 'Your session needs to be checked',
      );
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      const recovery = page.locator('[data-session-unavailable] a');
      await expect(recovery).toHaveAttribute('href', '/');
      await expect(recovery).toHaveText(
        language === 'id' ? 'Periksa sesi kembali' : 'Check session again',
      );
      await expect(recovery).toHaveCSS('background-color', 'rgb(40, 78, 64)');
      await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(247, 247, 242)');
      expect(await page.evaluate(() => getComputedStyle(document.body, '::before').display)).toBe(
        'none',
      );
      await expect(page.locator('.work-footer a').first()).toHaveCSS('color', 'rgb(40, 78, 64)');
      await expect(page.locator('.work-footer')).toContainText('UIN Raden Intan Lampung');
      await expect(page.locator('.work-footer')).toContainText('Doni Syahtria');
      await expect(page.locator('.work-footer')).toContainText('Asyura Nur Agisha');
      await recovery.focus();
      await expect(recovery).toBeFocused();
      await expect(recovery).toHaveCSS('outline-style', 'solid');
      const box = await recovery.boundingBox();
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
      await page.locator('.work-footer a').last().scrollIntoViewIfNeeded();
      await expect(page.locator('.work-footer a').last()).toBeInViewport();
      const accessible = await page.locator('body').ariaSnapshot();
      for (const marker of [
        'PRIVATE_GUARD_NAME_A',
        'PRIVATE_GUARD_SCHOOL_A',
        'PRIVATE_GUARD_DRAFT_A',
        'PRIVATE_GUARD_LIVE_A',
      ]) {
        expect(accessible).not.toContain(marker);
      }
      const scan = await scanFallback(page, language, browserName, playwright);
      await info.attach('closure-axe', {
        body: JSON.stringify({
          width,
          height,
          language,
          violations: scan.violations,
          incomplete: scan.incomplete,
        }),
        contentType: 'application/json',
      });
      expect(scan.violations).toEqual([]);
      if (
        (width === 1440 && language === 'id') ||
        (width === 390 && language === 'id') ||
        (width === 360 && language === 'en')
      ) {
        mkdirSync(directory, { recursive: true });
        await page.evaluate(() => scrollTo(0, 0));
        await page.screenshot({
          path: `${directory}/access-guard-${width}-${language}.png`,
          fullPage: true,
          animations: 'disabled',
        });
      }
      expect(errors).toEqual([]);
    });

for (const guest of [false, true])
  test(`QA11-05 recovery reload checks server state before ${guest ? 'public entry' : 'verified shell'}`, async ({
    page,
  }) => {
    const { control, errors } = await setup(page);
    control.guest = guest;
    await expect(page.locator('.cp-shell')).toHaveCount(0);
    const reload = page.waitForRequest(
      (q) => q.isNavigationRequest() && q.resourceType() === 'document',
    );
    await page.locator('[data-session-unavailable] a').focus();
    await page.keyboard.press('Enter');
    expect(new URL((await reload).url()).pathname).toBe('/');
    await expect.poll(() => control.stateReads).toBe(2);
    if (guest) {
      await expect(page.locator('[data-public]')).toBeVisible();
      await expect(page.locator('.cp-shell')).toHaveCount(0);
      await expect(page.locator('body')).not.toContainText('PRIVATE_GUARD_NAME_A');
    } else {
      await expect(page.locator('.cp-shell')).toBeVisible();
      await expect(page.locator('#rt')).toHaveCount(0);
    }
    await expect(page.locator('[data-session-unavailable]')).toHaveCount(0);
    await expect(page.locator('body')).not.toHaveClass(/calm-access/);
    expect(errors).toEqual([]);
  });
