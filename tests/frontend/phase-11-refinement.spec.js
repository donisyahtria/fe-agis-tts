/** Targeted fixture checks for the three Phase 10 owner-review notes. */
import { test, expect } from '@playwright/test';
import { setup, view } from '../../scripts/phase-10-support.mjs';

test('11: completed planner task feedback follows ID/EN without changing the toggle', async ({
  page,
}) => {
  const errors = await setup(page, 'siswa');
  for (const language of ['id', 'en']) {
    await view(page, 'rencana', language);
    const checkbox = page.locator('.sw-check-row input').first();
    if (await checkbox.isChecked()) await checkbox.uncheck();
    await checkbox.check();
    await expect(checkbox).toBeChecked();
    await expect(page.locator('.toast')).toContainText(
      language === 'id' ? 'Tugas selesai.' : 'Task completed.',
    );
  }
  expect(errors).toEqual([]);
});

test('11: focus start at 320x568 is reachable above fixed navigation and responds to click', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const errors = await setup(page, 'siswa');
  await view(page, 'fokus');
  await page.locator('#tg').scrollIntoViewIfNeeded();
  await page.locator('#tg').click();
  await expect(page.locator('#tg')).toContainText('Jeda');
  const bounds = await page.locator('#tg').boundingBox(),
    bottom = await page.locator('.cp-bottom-nav').boundingBox();
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(bottom.y);
  await page.locator('#tg').click();
  await expect(page.locator('#tg')).toContainText('Mulai');
  expect(errors).toEqual([]);
});

test('11: computed text 200% select keeps every option and accepts keyboard selection', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const errors = await setup(page, 'siswa');
  await view(page, 'rencana');
  const before = await page
    .locator('#task-filter option')
    .evaluateAll((a) => a.map((e) => e.value));
  await page.evaluate(() => {
    const sizes = [...document.querySelectorAll('body *')]
      .filter((e) => e instanceof HTMLElement)
      .map((e) => [e, parseFloat(getComputedStyle(e).fontSize)]);
    for (const [e, size] of sizes) e.style.fontSize = `${size * 2}px`;
  });
  const select = page.locator('#task-filter');
  await select.scrollIntoViewIfNeeded();
  await select.focus();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await expect(select).toHaveValue(before.at(-1));
  expect(await select.locator('option').evaluateAll((a) => a.map((e) => e.value))).toEqual(before);
  expect(errors).toEqual([]);
});

test('11: enlarged sidebar scrolls to its last route and keeps keyboard activation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const errors = await setup(page, 'guru');
  await page.addStyleTag({ content: 'html {font-size:200%}' });
  const last = page.locator('.cp-sidebar [data-route=g-akun]');
  await last.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-staff-workspace]')).toHaveAttribute(
    'data-staff-workspace',
    'g-akun',
  );
  await page.locator('.cp-sidebar').getByRole('button', { name: 'Keluar', exact: true }).focus();
  await expect(
    page.locator('.cp-sidebar').getByRole('button', { name: 'Keluar', exact: true }),
  ).toBeInViewport();
  expect(errors).toEqual([]);
});
