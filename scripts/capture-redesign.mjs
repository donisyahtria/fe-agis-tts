/** Review artifacts only: isolated fixture transport, zero calls to a real API/database. */
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { createDashboardPreview } from '../dev/redesign-fixture.js';
const origin = process.env.UI_REVIEW_URL || 'http://127.0.0.1:5174';
const phase05 = process.argv.includes('--phase05');
const output = phase05 ? 'docs/redesign-phase-05' : 'docs/redesign-phase-03-04';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const [name, width, height, empty] of [
    ['dashboard-desktop-1440', 1440, 900],
    ['dashboard-desktop-1920', 1920, 1080],
    ['dashboard-tablet-768', 768, 1024],
    ['dashboard-mobile-390', 390, 844],
    ...(phase05 ? [['dashboard-mobile-360', 360, 800]] : []),
    ['dashboard-empty', 1440, 900, true],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      reducedMotion: 'reduce',
    });
    const api = createDashboardPreview({ empty });
    await context.route('**/api/**', async (route) => {
      const request = route.request();
      const response = await api(request.url(), {
        method: request.method(),
        body: request.postData() || undefined,
      });
      await route.fulfill({
        status: response.status,
        contentType: 'application/json',
        body: JSON.stringify(response.body),
      });
    });
    await context.route('https://fonts.googleapis.com/**', (route) => route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.locator('.cp-dashboard').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${output}/${name}.png`, animations: 'disabled' });
    if (width === 1440 && !empty && !phase05)
      await page
        .locator('.cp-sidebar')
        .screenshot({ path: `${output}/sidebar-desktop.png`, animations: 'disabled' });
    if (width === 390) {
      await page.screenshot({
        path: `${output}/dashboard-mobile-full.png`,
        fullPage: true,
        animations: 'disabled',
      });
      await page.locator('[data-shell-menu]').click();
      await page.screenshot({ path: `${output}/mobile-menu-open.png`, animations: 'disabled' });
    }
    if (errors.length) throw new Error(errors.join('\n'));
    console.log(`${name}: ${width}x${height}, fixture only`);
    await context.close();
  }
} finally {
  await browser.close();
}
