/** Phase 06 review evidence. Every API request is intercepted, no real account/database. */
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { createPreviewApi } from '../dev/preview-api.js';
const origin = process.env.UI_REVIEW_URL || 'http://127.0.0.1:5174';
const output = 'docs/redesign-phase-06';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
try {
  for (const [name, view, width, height, mode] of [
    ['landing-desktop', 'home', 1440, 900],
    ['landing-mobile', 'home', 390, 844],
    ['login-siswa-desktop', 'login-siswa', 1440, 900],
    ['login-siswa-mobile', 'login-siswa', 390, 844],
    ['login-guru', 'login-guru', 1440, 900],
    ['login-admin', 'login-admin', 1440, 900],
    ['register-siswa', 'login-siswa', 1440, 1080, 'register'],
    ['validation-error', 'login-siswa', 390, 844, 'error'],
    ['public-guide-library', 'home', 1440, 900, 'library'],
    ['public-guide-detail', 'home', 1440, 900, 'guide'],
    ['tentang-karya', 'tentang-karya', 1440, 900],
    ['ketentuan-penggunaan', 'ketentuan-penggunaan', 1440, 900],
    ['account-help', 'login-siswa', 390, 844, 'help'],
    ['public-mobile-menu', 'home', 390, 844, 'menu'],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      reducedMotion: 'reduce',
    });
    const api = createPreviewApi('public');
    await context.route('**/api/**', async (route) => {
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
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-public]').waitFor();
    if (view !== 'home')
      await page.evaluate(async (v) => (await import('/src/app/navigation.js')).navigate(v), view);
    if (mode === 'register') {
      await page.locator('.seg button').last().click();
      await page.locator('#schoolId:not(:disabled)').waitFor();
    }
    if (mode === 'error') await page.locator('[data-auth-submit]').click();
    if (mode === 'library') await page.locator('#panduan-publik').scrollIntoViewIfNeeded();
    if (mode === 'guide') await page.locator('.cp-guide-library button').first().click();
    if (mode === 'help') await page.getByRole('button', { name: 'Lupa kata sandi?' }).click();
    if (mode === 'menu') await page.getByRole('button', { name: 'Buka menu publik' }).click();
    await page.evaluate(() => document.fonts.ready);
    // Ensure the static product image is decoded for full-page evidence, including off-screen lazy images.
    await page.locator('img').evaluateAll((nodes) =>
      Promise.all(
        nodes.map((node) => {
          node.loading = 'eager';
          return node.decode().catch(() => {});
        }),
      ),
    );
    await page.screenshot({ path: `${output}/${name}.png`, animations: 'disabled' });
    if (mode === 'register')
      await page.screenshot({
        path: `${output}/${name}-full.png`,
        fullPage: true,
        animations: 'disabled',
      });
    if (name === 'landing-desktop' || name === 'landing-mobile')
      await page.screenshot({
        path: `${output}/${name}-full.png`,
        fullPage: true,
        animations: 'disabled',
      });
    if (errors.length) throw new Error(errors.join('\n'));
    console.log(`${name}: ${width}x${height}, fixture only`);
    await context.close();
  }
} finally {
  await browser.close();
}
