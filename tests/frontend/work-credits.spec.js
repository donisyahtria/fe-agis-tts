/** Regresi atribusi publik: refresh, histori, bahasa, ponsel dan sesi tiga peran; seluruh data memakai fixture. */
import { test, expect } from '@playwright/test';
import { createPreviewApi } from '../../dev/preview-api.js';
// Perekaman opsional membutuhkan ffmpeg Playwright; tes perilaku biasa tidak memerlukan encoder video.
test.use({
  video:
    process.env.RECORD_HANDOVER === '1'
      ? { mode: 'on', size: { width: 1280, height: 720 } }
      : 'off',
});

async function setup(page, role = 'public', path = '/') {
  const api = createPreviewApi(role);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/api/**', async (route) => {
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
  // Font eksternal bukan bagian pengujian dan tidak boleh memperlambat demo.
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#sync-status')).toContainText(
    role === 'public' ? 'Siap digunakan' : 'Terhubung',
  );
  return errors;
}

test('kredit, kontribusi, ketentuan, histori dan bahasa dapat dibaca pada desktop/ponsel', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const errors = await setup(page);
  const footer = page.getByRole('contentinfo');
  await expect(footer).toContainText('Created by Doni Syahtria');
  await expect(footer).toContainText('Asyura Nur Agisha');
  await footer.getByRole('link', { name: 'Tentang Karya & Kontribusi' }).click();
  await expect(page).toHaveURL(/\/tentang-karya$/);
  await expect(page.getByRole('heading', { name: 'Tentang Karya & Kontribusi' })).toBeVisible();
  await expect(page.locator('main')).toContainText('HTML awal');
  await expect(page.getByRole('link', { name: 'Unduh identitas karya (PDF)' })).toHaveAttribute(
    'href',
    '/dokumen/identitas-karya.pdf',
  );
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.screenshot({
    path: 'test-results/attribution/tentang-desktop.png',
    fullPage: true,
    animations: 'disabled',
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Tentang Karya & Kontribusi' })).toBeVisible();
  await page
    .getByRole('contentinfo')
    .getByRole('link', { name: 'Ketentuan Penggunaan', exact: true })
    .click();
  await expect(page.getByRole('heading', { name: 'Ketentuan Penggunaan Karya' })).toBeVisible();
  await expect(page.locator('main')).toContainText('tidak mengunci ide');
  await page.goBack({ waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Tentang Karya & Kontribusi' })).toBeVisible();
  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'About & Contributions' })).toBeVisible();
  await page.getByRole('contentinfo').getByRole('link', { name: 'Terms of Use' }).click();
  await expect(page.getByRole('heading', { name: 'Terms of Use', exact: true })).toBeVisible();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Terms of Use', exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('contentinfo')).toContainText('Asyura Nur Agisha');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.screenshot({
    path: 'test-results/attribution/ketentuan-mobile.png',
    fullPage: true,
    animations: 'disabled',
  });
  await page.getByRole('button', { name: 'Back to the app' }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(errors).toEqual([]);
});

for (const role of ['siswa', 'guru', 'admin']) {
  test(`halaman identitas dapat direfresh dalam sesi ${role} dan kembali ke beranda perannya`, async ({
    page,
  }) => {
    const errors = await setup(page, role, '/tentang-karya/');
    await expect(page.getByRole('heading', { name: 'Tentang Karya & Kontribusi' })).toBeVisible();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Tentang Karya & Kontribusi' })).toBeVisible();
    await page.getByRole('button', { name: 'Kembali ke aplikasi' }).click();
    await expect(page.getByRole('complementary')).toBeVisible();
    await expect(page.getByRole('contentinfo')).toContainText('Created by Doni Syahtria');
    await expect(page).toHaveURL(/\/$/);
    expect(errors).toEqual([]);
  });
}
