/** Phase 07.1: isolated browser regression. No backend or database traffic is allowed. */
import { test, expect } from '@playwright/test';
import { createStudentWorkspacePreview } from '../../dev/student-workspace-fixture.js';

async function setup(page, options = {}) {
  const api = createStudentWorkspacePreview(options),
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
    const response =
      (await options.intercept?.(request, api)) ||
      (await api(request.url(), {
        method: request.method(),
        body: request.postData() || undefined,
      }));
    await route.fulfill({
      status: response.status,
      contentType: 'application/json',
      body: JSON.stringify(response.body),
    });
  });
  await page.goto('/');
  await expect(page.locator('.cp-shell')).toBeVisible();
  return { requests, errors, api };
}
async function nav(page, view) {
  if (!(await page.locator(`[data-route="${view}"]:visible`).count()))
    await page.locator('[data-shell-menu]').click();
  await page.locator(`[data-route="${view}"]:visible`).first().click();
  await expect(page.locator('[data-student-workspace]')).toHaveAttribute(
    'data-student-workspace',
    view,
  );
  await expect(page.getByText('Memuat data…', { exact: true })).toHaveCount(0);
}
const localTab = (page, key) => page.locator(`[data-local-tab="${key}"]`);
const writes = (requests) => requests.filter((request) => request.method !== 'GET');

for (const [width, height] of [
  [1920, 1080],
  [1440, 900],
  [1280, 800],
  [1024, 768],
  [768, 1024],
  [390, 844],
  [360, 800],
  [320, 740],
]) {
  test(`planner ${width}x${height}: available-width layout, local navigation, visible dates and long task text`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const { requests, errors } = await setup(page);
    await nav(page, 'rencana');
    const compact = await page
      .locator('.sw')
      .evaluate((el) => el.getBoundingClientRect().width < 900);
    await expect(page.locator('[data-local-sections=planner]')).toHaveAttribute(
      'data-compact',
      String(compact),
    );
    if (compact) {
      await expect(localTab(page, 'tasks')).toBeVisible();
      await localTab(page, 'schedule').click();
      await expect(page.locator('.sw-week')).toBeVisible();
      await localTab(page, 'goal').click();
      await expect(page.locator('#goal')).toBeVisible();
      await localTab(page, 'tasks').click();
    } else {
      await expect(page.locator('[data-local-sections=planner] [role=tablist]')).toBeHidden();
      await expect(page.locator('#goal')).toBeVisible();
    }
    await page.getByRole('button', { name: 'Tambah tugas', exact: true }).click();
    await page
      .locator('#nt')
      .fill('Tugas dengan judul yang cukup panjang agar bisa dibaca tanpa terpecah berlebihan');
    for (const id of ['ndate', 'ntime']) {
      const bounds = await page.locator('#' + id).boundingBox();
      expect(bounds.width).toBeGreaterThan(125);
      expect(bounds.height).toBeGreaterThanOrEqual(44);
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
    }
    const taskWidth = await page
      .locator('[data-task-done] h3')
      .first()
      .evaluate((el) => el.getBoundingClientRect().width);
    expect(taskWidth).toBeGreaterThan(125);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.locator('.work-footer').scrollIntoViewIfNeeded();
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    if (width < 1024) {
      const bottom = await page.locator('.sw').evaluate((el) => el.getBoundingClientRect().bottom);
      const top = await page
        .locator('.cp-bottom-nav')
        .evaluate((el) => el.getBoundingClientRect().top);
      expect(bottom).toBeLessThan(top);
    }
    expect(writes(requests)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

for (const [width, height] of [
  [1024, 768],
  [320, 740],
]) {
  test(`all student views at ${width}px retain ID/EN controls and bounded content`, async ({
    page,
  }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height });
    const { errors } = await setup(page);
    for (const language of ['id', 'en']) {
      await page.locator(`.cp-header [data-language=${language}]`).click();
      for (const view of [
        'rencana',
        'target-harian',
        'fokus',
        'rangkum',
        'kenali',
        'capaian',
        'refleksi',
        'panduan',
        'hubungi',
        'jadwal-bk',
        'privasi',
      ]) {
        await nav(page, view);
        await expect(page.locator('main h1')).toHaveCount(1);
        const overflow = await page.locator('.sw').evaluate((root) =>
          [...root.querySelectorAll('button,input,select,textarea,a')]
            .filter((el) => {
              const b = el.getBoundingClientRect();
              return b.width && b.height && (b.left < -1 || b.right > innerWidth + 1);
            })
            .map((el) => el.outerHTML.slice(0, 140)),
        );
        expect(overflow, `${view}/${language}`).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true,
        );
      }
    }
    expect(errors).toEqual([]);
  });
}

test('task filters preserve priority order, original records and weekly completion', async ({
  page,
}) => {
  const { requests, errors } = await setup(page);
  await nav(page, 'rencana');
  const before = await page.evaluate(async () => {
    const { getCurrentStudent } = await import('/src/app/state.js');
    const { weeklyCompletion } = await import('/src/features/progress/progress.js');
    return {
      data: structuredClone(getCurrentStudent().tasks),
      pct: weeklyCompletion(getCurrentStudent()),
    };
  });
  const order = await page.locator('[data-task-done] h3').allTextContents();
  for (const filter of ['active', 'done', 'archive', 'all']) {
    await page.locator('[data-task-filter]').selectOption(filter);
    const visible = await page.locator('[data-task-done]:visible h3').allTextContents();
    const expected = await page
      .locator('[data-task-done]')
      .evaluateAll(
        (nodes, filter) =>
          nodes
            .filter(
              (el) =>
                filter === 'all' ||
                (filter === 'active' &&
                  el.dataset.taskDone === 'false' &&
                  el.dataset.taskArchive === 'false') ||
                (filter === 'done' && el.dataset.taskDone === 'true') ||
                (filter === 'archive' && el.dataset.taskArchive === 'true'),
            )
            .map((el) => el.querySelector('h3').textContent),
        filter,
      );
    expect(visible).toEqual(expected);
    expect(order.filter((title) => visible.includes(title))).toEqual(visible);
  }
  const after = await page.evaluate(async () => {
    const { getCurrentStudent } = await import('/src/app/state.js');
    const { weeklyCompletion } = await import('/src/features/progress/progress.js');
    return {
      data: structuredClone(getCurrentStudent().tasks),
      pct: weeklyCompletion(getCurrentStudent()),
    };
  });
  expect(after).toEqual(before);
  expect(writes(requests)).toEqual([]);
  expect(errors).toEqual([]);
});

test('planner tab, disclosure, language and edit cancellation keep the same unsaved task draft', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { requests, errors } = await setup(page);
  await nav(page, 'rencana');
  await page.getByRole('button', { name: 'Tambah tugas', exact: true }).click();
  await page.locator('#nt').fill('Draft tugas yang tetap tersedia');
  await page.locator('#nu').check();
  const field = await page.locator('#nt').elementHandle();
  await localTab(page, 'schedule').click();
  await localTab(page, 'goal').click();
  await localTab(page, 'tasks').click();
  expect(await field.evaluate((el) => el.isConnected)).toBe(true);
  await expect(page.locator('#nt')).toHaveValue('Draft tugas yang tetap tersedia');
  await page
    .locator('[data-task-done]')
    .first()
    .getByRole('button', { name: 'Edit', exact: true })
    .click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#nu')).toBeChecked();
  await page.locator('.cp-header [data-language=en]').click();
  await expect(page.locator('[data-planner-composer]')).toHaveAttribute('open', '');
  await page.getByRole('button', { name: 'Add task', exact: true }).click();
  await expect(page.locator('#nt')).toHaveValue('Draft tugas yang tetap tersedia');
  await expect(page.locator('#nu')).toBeChecked();
  await localTab(page, 'tasks').focus();
  await page.keyboard.press('ArrowRight');
  await expect(localTab(page, 'schedule')).toBeFocused();
  await expect(localTab(page, 'schedule')).toHaveAttribute('aria-selected', 'true');
  expect(writes(requests)).toEqual([]);
  expect(errors).toEqual([]);
});

test('notes library is directly reachable on mobile and form/share drafts survive tab changes', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { requests, errors } = await setup(page);
  await nav(page, 'rangkum');
  await localTab(page, 'library').click();
  await expect(page.locator('.sw-note')).toHaveCount(2);
  await expect(page.locator('.sw-note').first()).toContainText('Pribadi');
  await expect(page.locator('.sw-note').nth(1)).toContainText('Dibagikan');
  await expect(page.locator('#rb')).toBeHidden();
  await localTab(page, 'write').click();
  expect((await page.locator('#rb').boundingBox()).height).toBeLessThanOrEqual(180);
  await page.locator('#rt').fill('Draft pribadi');
  await page.locator('#rb').fill('Catatan panjang\n'.repeat(30));
  await page.locator('#rs').check();
  const node = await page.locator('#rb').elementHandle();
  await localTab(page, 'library').click();
  await localTab(page, 'write').click();
  expect(await node.evaluate((el) => el.isConnected)).toBe(true);
  await expect(page.locator('#rs')).toBeChecked();
  await expect(page.locator('#rb')).toHaveValue('Catatan panjang\n'.repeat(30));
  expect(writes(requests)).toEqual([]);
  expect(errors).toEqual([]);
});

test('focus uses actual idle/running/paused/break state and outline controls without changing the clock', async ({
  page,
}) => {
  const { errors } = await setup(page);
  await nav(page, 'fokus');
  await expect(page.locator('[data-timer-status]')).toHaveText('Belajar · Siap dimulai');
  await expect(page.locator('#tg svg')).toHaveCount(1);
  await page.locator('#tg').click();
  await expect(page.locator('[data-timer-status]')).toHaveText('Belajar · Berjalan');
  await expect(page.locator('#tm')).not.toHaveText('25:00');
  await page.locator('#tg').click();
  await expect(page.locator('[data-timer-status]')).toHaveText('Belajar · Dijeda');
  await expect(page.locator('#tg')).toHaveText('Lanjutkan');
  const remaining = await page.locator('#tm').textContent();
  await page.locator('.cp-header [data-language=en]').click();
  await expect(page.locator('#tm')).toHaveText(remaining);
  await expect(page.locator('[data-timer-status]')).toHaveText('Study · Paused');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.locator('#tm')).toHaveText('25:00');
  await page.locator('.opt label').filter({ hasText: 'Break 5′' }).click();
  await expect(page.getByRole('radio', { name: 'Break 5′', exact: true })).toBeChecked();
  await expect(page.locator('[data-timer-status]')).toHaveText('Break · Ready to start');
  const ring = await page.locator('#ring').evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(ring).toContain('244, 219, 139');
  // Phase 10: Forest active track separates the Honey arc; contrast >= 3:1 is tested independently.
  expect(ring).toContain('24, 49, 40');
  expect(errors).toEqual([]);
});

for (const legacy of [false, true]) {
  test(`${legacy ? 'legacy' : 'dynamic'} reflection retains all questions, privacy and independent sharing state`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const { requests, errors } = await setup(page, { legacy, empty: true });
    await nav(page, 'refleksi');
    await expect(page.locator('.sw-privacy-intro')).toBeVisible();
    await expect(page.locator('.sw-privacy-intro')).toContainText('kelas dan isi tulisan');
    await expect(page.locator('textarea')).toHaveCount(3);
    expect((await page.locator('textarea').first().boundingBox()).height).toBeLessThanOrEqual(130);
    const sharing = page.locator(legacy ? '#rsh' : '[name=share]');
    await expect(sharing).not.toBeChecked();
    if (!legacy) {
      await expect(page.locator('[name=allowAggregate]')).not.toBeChecked();
      await page.locator('[name=allowAggregate]').check();
      await expect(sharing).not.toBeChecked();
    }
    await page.locator('textarea').first().fill('Refleksi yang belum disimpan.');
    await sharing.check();
    await page.locator('.cp-header [data-language=en]').click();
    await expect(sharing).toBeChecked();
    await expect(page.locator('textarea').first()).toHaveValue('Refleksi yang belum disimpan.');
    await page.getByRole('button', { name: 'Review & save', exact: true }).click();
    await expect(sharing).toBeFocused();
    expect(writes(requests)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('habit selected state includes a non-color marker while preserving native values and instrument', async ({
  page,
}) => {
  const { requests, errors } = await setup(page);
  await nav(page, 'kenali');
  await page.locator('fieldset').first().locator('.opt label').nth(2).click();
  await expect(page.locator('fieldset').first().getByRole('radio').nth(2)).toBeChecked();
  const selected = page.locator('fieldset').first().locator('input:checked');
  await expect(selected).toHaveValue('3');
  expect(
    await selected.evaluate(
      (el) => getComputedStyle(el.nextElementSibling, '::after').borderBottomWidth,
    ),
  ).toBe('2px');
  await page.locator('.cp-header [data-language=en]').click();
  await expect(page.locator('fieldset').first().locator('input:checked')).toHaveValue('3');
  expect(writes(requests)).toEqual([]);
  expect(errors).toEqual([]);
});

test('time validation is associated with both time inputs, focuses the end field and preserves the draft', async ({
  page,
}) => {
  const { requests, errors } = await setup(page);
  await nav(page, 'target-harian');
  await page.getByRole('button', { name: 'Tambah blok waktu', exact: true }).click();
  await page.locator('[name=start]').fill('20:00');
  await page.locator('[name=end]').fill('19:00');
  await page.locator('[name=text]').fill('Draft blok');
  await page.locator('#resource-form [type=submit]').click();
  const error = page.locator('[data-validation-range] .field-error');
  await expect(error).toHaveText('Jam selesai harus setelah jam mulai.');
  const id = await error.getAttribute('id');
  for (const name of ['start', 'end']) {
    await expect(page.locator(`[name=${name}]`)).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator(`[name=${name}]`)).toHaveAttribute('aria-describedby', id);
  }
  await expect(page.locator('[name=end]')).toBeFocused();
  await expect(page.locator('[name=text]')).toHaveValue('Draft blok');
  expect(writes(requests)).toEqual([]);
  await page.locator('[name=end]').fill('20:30');
  await page.locator('#resource-form [type=submit]').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(writes(requests).at(-1).body).toMatchObject({
    start: '20:00',
    end: '20:30',
    text: 'Draft blok',
  });
  expect(errors).toEqual([]);
});

test('legacy form validation stays next to empty inputs without losing entered values', async ({
  page,
}) => {
  const { requests, errors } = await setup(page);
  await nav(page, 'rangkum');
  await page.locator('#rt').fill('Topik valid');
  await page.getByRole('button', { name: 'Simpan Rangkuman', exact: true }).click();
  await expect(page.locator('#rb')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#rb')).toBeFocused();
  await expect(page.locator('#rt')).toHaveValue('Topik valid');
  await expect(page.locator('#rb-error')).toHaveText('Isi topik dan rangkuman');
  expect(writes(requests)).toEqual([]);
  expect(errors).toEqual([]);
});

test('appointment failure and retry preserve the last known read-only agenda and actual timezone', async ({
  page,
}) => {
  let fail = false;
  const { requests, errors } = await setup(page, {
    intercept: async (request, api) => {
      if (!request.url().endsWith('/api/appointments')) return;
      if (fail) return { status: 503, body: { error: 'Layanan jadwal terganggu.' } };
      const response = await api(request.url());
      response.body.timezone = 'Asia/Jayapura';
      return response;
    },
  });
  await nav(page, 'jadwal-bk');
  await expect(page.locator('.sw')).toContainText('Asia/Jayapura');
  await expect(page.locator('time')).not.toContainText('2026-');
  fail = true;
  await page.getByRole('button', { name: 'Perbarui data', exact: true }).click();
  const error = page.locator('.sw-resource-error');
  await expect(error).toContainText('Layanan jadwal terganggu.');
  await expect(error.getByRole('button', { name: 'Coba lagi', exact: true })).toBeVisible();
  await expect(page.locator('.sw-appointment')).toHaveCount(1);
  await expect(page.locator('.sw')).toContainText('data terakhir');
  await expect(page.getByRole('button', { name: 'Ajukan jadwal', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Ubah jadwal', exact: true })).toHaveCount(0);
  await expect(page.getByText('Belum ada jadwal bersama', { exact: true })).toHaveCount(0);
  fail = false;
  await error.getByRole('button', { name: 'Coba lagi', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Ajukan jadwal', exact: true })).toBeEnabled();
  expect(writes(requests)).toEqual([]);
  expect(errors).toEqual([]);
});

test('daily goal title follows the selected calendar date and refresh failure cannot mutate stale goals', async ({
  page,
}) => {
  let fail = false;
  const { requests, errors } = await setup(page, {
    intercept: (request) =>
      fail && request.url().endsWith('/student/learning')
        ? { status: 503, body: { error: 'Data target belum tersedia.' } }
        : undefined,
  });
  await nav(page, 'target-harian');
  await page.locator('#learning-date').fill('2030-01-02');
  await expect(
    page.getByRole('heading', { name: 'Target · 2 Januari 2030', exact: true }),
  ).toBeVisible();
  await page.locator('#learning-date').fill(new Date().toLocaleDateString('en-CA'));
  fail = true;
  await page.getByRole('button', { name: 'Perbarui data', exact: true }).click();
  await expect(page.locator('.sw-resource-error')).toContainText('Data target belum tersedia.');
  await expect(
    page.getByRole('checkbox', { name: 'Contoh: mulai membaca selama 10 menit', exact: true }),
  ).toBeDisabled();
  expect(writes(requests)).toEqual([]);
  expect(errors).toEqual([]);
});

for (const status of [401, 403, 404]) {
  test(`appointment ${status} discards a previous snapshot and never presents denied data as an empty agenda`, async ({
    page,
  }) => {
    let denied = false;
    const { requests, errors } = await setup(page, {
      intercept: (request) =>
        denied && request.url().endsWith('/api/appointments')
          ? { status, body: { error: 'Agenda tidak dapat diakses.' } }
          : undefined,
    });
    await nav(page, 'jadwal-bk');
    await expect(page.locator('.sw-appointment')).toHaveCount(1);
    denied = true;
    await page.getByRole('button', { name: 'Perbarui data', exact: true }).click();
    if (status === 401) {
      await expect(page.locator('[data-session-unavailable]')).toBeVisible();
      await expect(page.locator('.cp-shell')).toHaveCount(0);
    } else await expect(page.locator('.sw-resource-error')).toBeVisible();
    await expect(page.locator('.sw-appointment')).toHaveCount(0);
    await expect(page.getByText('Belum ada jadwal bersama', { exact: true })).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText('data terakhir');
    if (status === 401)
      await expect(page.getByRole('button', { name: 'Ajukan jadwal', exact: true })).toHaveCount(0);
    else
      await expect(page.getByRole('button', { name: 'Ajukan jadwal', exact: true })).toBeDisabled();
    denied = false;
    if (status === 401) {
      await page.getByRole('link', { name: 'Periksa sesi kembali', exact: true }).click();
      await expect(page.locator('.cp-shell')).toBeVisible();
      await nav(page, 'jadwal-bk');
    } else await page.getByRole('button', { name: 'Coba lagi', exact: true }).click();
    await expect(page.locator('.sw-appointment')).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Ajukan jadwal', exact: true })).toBeEnabled();
    expect(writes(requests)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('guide image zoom keeps the reader, independent scroll, safe downloads and focus restoration', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { errors } = await setup(page);
  await nav(page, 'panduan');
  await expect(page.locator('.sw-guide')).toHaveCount(9);
  const trigger = page.getByRole('button', { name: 'Jelajahi Panduan', exact: true }).first();
  await trigger.click();
  const reader = await page.locator('.cp-guide-reader').elementHandle();
  const zoom = page.getByRole('button', { name: 'Perbesar gambar materi', exact: true });
  await zoom.click();
  const dialog = page.getByRole('dialog', { name: 'Gambar materi', exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('region')).toBeVisible();
  expect(await dialog.getByRole('region').evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(
    true,
  );
  await page.keyboard.press('Escape');
  await expect(zoom).toBeFocused();
  expect(await reader.evaluate((el) => el.isConnected)).toBe(true);
  await expect(
    page.getByRole('link', { name: 'Unduh lembar latihan PDF', exact: true }),
  ).toHaveAttribute('download', '');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  expect(errors).toEqual([]);
});

test('consultation write/history tabs preserve drafts and place refresh by actual message history', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { requests, errors } = await setup(page);
  await nav(page, 'hubungi');
  await expect(page.locator('#pm')).toBeVisible();
  await expect(
    page.locator('.cp-header').getByRole('button', { name: 'Perbarui data', exact: true }),
  ).toHaveCount(0);
  await page.locator('#pm').fill('Pesan yang belum dikirim');
  await page.locator('#bs').check();
  await localTab(page, 'history').click();
  const refresh = page.getByRole('button', { name: 'Perbarui data', exact: true });
  await expect(refresh).toBeVisible();
  await expect(refresh.locator('svg')).toHaveCount(1);
  await expect(page.locator('.sw-message')).toContainText('Menunggu balasan');
  await localTab(page, 'write').click();
  await expect(page.locator('#pm')).toHaveValue('Pesan yang belum dikirim');
  await expect(page.locator('#bs')).toBeChecked();
  await expect(page.locator('.sw')).toContainText('terkait identitas pengirim');
  expect(writes(requests)).toEqual([]);
  expect(errors).toEqual([]);
});

test('privacy groups retain every access boundary and separate account/sharing controls', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { requests, errors } = await setup(page);
  await nav(page, 'privasi');
  for (const heading of [
    'Data pribadi',
    'Data yang dibagikan',
    'Pesan konsultasi',
    'Refleksi mingguan',
    'Persetujuan rekap kelas',
    'Akses administrator dan pengelola teknis',
    'Akunmu',
    'Atur pilihan berbagi',
  ])
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
  for (const text of [
    'nama dan kelas',
    'terkait identitas pengirim',
    'kelas dan isi tulisan',
    'terpisah dari izin berbagi',
    'akses administrasi penyimpanan',
    'di luar aplikasi',
  ])
    await expect(page.locator('.sw')).toContainText(text);
  await page.locator('.cp-header [data-language=en]').click();
  await expect(page.locator('.sw')).toContainText('writing may still identify you');
  expect(writes(requests)).toEqual([]);
  expect(errors).toEqual([]);
});
