/** Access/cache boundary regressions. API fixtures only; no backend or database. */
import { test, expect } from '@playwright/test';
import { createStudentWorkspacePreview } from '../../dev/student-workspace-fixture.js';

async function setup(page) {
  const api = createStudentWorkspacePreview(),
    requests = [],
    errors = [];
  const control = { failure: null, account: null, hold: null };
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/api/**', async (route) => {
    const request = route.request(),
      path = new URL(request.url()).pathname;
    requests.push({ path, method: request.method() });
    if (control.hold?.path === path) {
      const held = control.hold;
      control.hold = null;
      held.started();
      await held.until;
      await route.fulfill({ status: 200, json: held.body });
      return;
    }
    if (control.failure?.path === path) {
      const f = control.failure;
      if (f.status === 0) await route.abort('failed');
      else
        await route.fulfill({
          status: f.status,
          contentType: f.contentType || 'application/json',
          body: f.body ?? JSON.stringify({ error: 'Akses atau layanan tidak tersedia.' }),
        });
      return;
    }
    const response = await api(request.url(), {
      method: request.method(),
      body: request.postData() || undefined,
    });
    if (path === '/api/state' && control.account && response.body.user) {
      const old = response.body.user.email,
        user = { ...response.body.user, ...control.account };
      response.body.user = user;
      response.body.db.students[user.email] = {
        ...response.body.db.students[old],
        notes: [],
        tasks: [],
      };
      if (old !== user.email) delete response.body.db.students[old];
    }
    if (path === '/api/appointments' && response.body.items?.length)
      response.body.items[0].topic = control.account
        ? 'Agenda B yang diizinkan'
        : 'Agenda terlindungi A';
    if (path === '/api/student/learning' && response.body.goals?.length)
      response.body.goals[0].text = 'Target terlindungi A';
    await route.fulfill({ status: response.status, json: response.body });
  });
  await page.goto('/');
  await expect(page.locator('.cp-shell')).toBeVisible();
  return { control, requests, errors };
}
async function view(page, name) {
  await page.evaluate(
    async (name) => (await import('/src/app/navigation.js')).navigate(name),
    name,
  );
  await expect(page.locator('[data-student-workspace]')).toHaveAttribute(
    'data-student-workspace',
    name,
  );
  await expect(page.getByText('Memuat data…', { exact: true })).toHaveCount(0);
}
async function seed(page) {
  await view(page, 'target-harian');
  await expect(
    page.getByRole('checkbox', { name: 'Target terlindungi A', exact: true }),
  ).toBeVisible();
  await view(page, 'jadwal-bk');
  await expect(page.locator('.sw-appointment')).toContainText('Agenda terlindungi A');
  await page.evaluate(async () => {
    const { resource } = await import('/src/services/resources.js');
    window.oldRecords = [resource('/appointments'), resource('/student/learning')];
  });
}

for (const [name, body, contentType] of [
  ['json', JSON.stringify({ error: 'Sesi tidak valid.' }), 'application/json'],
  ['html', '<h1>Unauthorized</h1>', 'text/html'],
  ['malformed-json', '{broken', 'application/json'],
  ['null-json', 'null', 'application/json'],
]) {
  test(`401 ${name}: clears all resource handles, hides private views/dialogs and requires a verified state`, async ({
    page,
  }) => {
    const { control, requests, errors } = await setup(page);
    await seed(page);
    await page.getByRole('button', { name: 'Ubah jadwal', exact: true }).click();
    await expect(page.getByRole('dialog').locator('[name=topic]')).toHaveValue(
      'Agenda terlindungi A',
    );
    await page.evaluate(async () =>
      (await import('/src/components/feedback.js')).toast('Pesan privat A'),
    );
    control.failure = { path: '/api/appointments', status: 401, body, contentType };
    const status = await page.evaluate(async () => {
      try {
        await (await import('/src/services/api.js')).requestApi('/appointments');
      } catch (error) {
        return error.status;
      }
    });
    expect(status).toBe(401);
    await expect(page.locator('[data-session-unavailable]')).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText('Agenda terlindungi A');
    await expect(page.locator('body')).not.toContainText('Pesan privat A');
    await page.evaluate(async () =>
      (await import('/src/features/reminders/reminders.js')).triggerSystemAlert(
        'Agenda terlindungi A',
        'Pengingat privat A',
      ),
    );
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText('Pengingat privat A');
    expect(
      await page.evaluate(() => window.oldRecords.every((record) => record.data === null)),
    ).toBe(true);
    for (const name of ['target-harian', 'rangkum', 'hubungi', 'privasi']) {
      await page.evaluate(
        async (name) => (await import('/src/app/navigation.js')).navigate(name),
        name,
      );
      await expect(page.locator('[data-session-unavailable]')).toBeVisible();
      await expect(page.locator('.sw')).toHaveCount(0);
    }
    expect(
      await page.evaluate(async () => {
        const { resource } = await import('/src/services/resources.js');
        const { studentData } = await import('/src/components/student-interactions.js');
        return studentData(resource('/student/learning'));
      }),
    ).toBeNull();
    control.failure = null;
    await page.evaluate(async () => {
      await (await import('/src/services/sync.js')).refreshData();
      (await import('/src/app/navigation.js')).navigate('jadwal-bk');
    });
    await expect(page.locator('.sw-appointment')).toContainText('Agenda terlindungi A');
    expect(requests.filter((r) => r.method !== 'GET')).toEqual([]);
    expect(errors).toEqual([]);
  });
}

for (const status of [403, 404, 410, 501, 505]) {
  test(`${status}: denied or unavailable agenda cannot return through a later transient failure`, async ({
    page,
  }) => {
    const { control, errors } = await setup(page);
    await seed(page);
    control.failure = {
      path: '/api/appointments',
      status,
      body: status === 403 ? '<h1>Forbidden</h1>' : undefined,
      contentType: status === 403 ? 'text/html' : undefined,
    };
    await page.getByRole('button', { name: 'Perbarui data', exact: true }).click();
    await expect(page.locator('.sw-resource-error')).toBeVisible();
    await expect(page.locator('.sw-appointment')).toHaveCount(0);
    await expect(page.locator('.sw')).not.toContainText('Agenda terlindungi A');
    await expect(page.getByText('Belum ada jadwal bersama', { exact: true })).toHaveCount(0);
    control.failure.status = 503;
    await page.getByRole('button', { name: 'Coba lagi', exact: true }).click();
    await expect(page.locator('.sw-resource-error')).toBeVisible();
    await expect(page.locator('.sw-appointment')).toHaveCount(0);
    await view(page, 'target-harian');
    await expect(
      page.getByRole('checkbox', { name: 'Target terlindungi A', exact: true }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });
}

for (const status of [0, 408, 429, 500, 502, 503, 504]) {
  test(`${status}: explicitly transient failure keeps only read-only last known agenda`, async ({
    page,
  }) => {
    const { control, errors } = await setup(page);
    await seed(page);
    control.failure = { path: '/api/appointments', status };
    await page.getByRole('button', { name: 'Perbarui data', exact: true }).click();
    await expect(page.locator('.sw-resource-error')).toContainText('data terakhir');
    await expect(page.locator('.sw-appointment')).toContainText('Agenda terlindungi A');
    await expect(page.getByRole('button', { name: 'Ajukan jadwal', exact: true })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Ubah jadwal', exact: true })).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

for (const [label, account] of [
  ['account', { id: 'student-b', email: 'b@preview.test', name: 'Siswa B' }],
  ['school', { schoolId: 'school-2' }],
  ['role with same id', { role: 'guru' }],
]) {
  test(`${label}: owner change clears cached handles, snapshots, drafts, dialogs and late responses`, async ({
    page,
  }) => {
    const { control, errors } = await setup(page);
    await seed(page);
    await view(page, 'rangkum');
    await page.locator('#rt').fill('Draft rahasia A');
    await view(page, 'jadwal-bk');
    await page.getByRole('button', { name: 'Ubah jadwal', exact: true }).click();
    let release, started;
    const until = new Promise((resolve) => (release = resolve)),
      waiting = new Promise((resolve) => (started = resolve));
    control.hold = {
      path: '/api/private-late',
      until,
      started,
      body: { secret: 'Rahasia respons lama A' },
    };
    await page.evaluate(async () => {
      window.lateRecord = (await import('/src/services/resources.js')).resource('/private-late');
    });
    await waiting;
    control.account = account;
    await page.evaluate(async () => {
      await (await import('/src/services/sync.js')).refreshData();
      (await import('/src/app/navigation.js')).navigate('tentang-karya');
    });
    await expect(page.getByRole('dialog')).toHaveCount(0);
    release();
    await expect.poll(() => page.evaluate(() => window.lateRecord.status)).toBe('error');
    expect(
      await page.evaluate(() =>
        [...window.oldRecords, window.lateRecord].every((r) => r.data === null),
      ),
    ).toBe(true);
    await expect(page.locator('body')).not.toContainText('Rahasia respons lama A');
    if (account.role !== 'guru') {
      await view(page, 'rangkum');
      await expect(page.locator('#rt')).toHaveValue('');
      control.failure = { path: '/api/appointments', status: 503 };
      await view(page, 'jadwal-bk');
      await expect(page.locator('.sw-appointment')).toHaveCount(0);
      control.account = null;
      await page.evaluate(async () => {
        await (await import('/src/services/sync.js')).refreshData();
        (await import('/src/app/navigation.js')).navigate('jadwal-bk');
      });
      await expect(page.locator('.sw-resource-error')).toBeVisible();
      await expect(page.locator('.sw-appointment')).toHaveCount(0);
    } else {
      await page.evaluate(async () =>
        (await import('/src/app/navigation.js')).navigate('jadwal-bk'),
      );
      await expect(page.locator('[data-student-workspace]')).toHaveCount(0);
    }
    expect(errors).toEqual([]);
  });
}

test('an old in-flight state response cannot replace a newer account state', async ({ page }) => {
  const { control, errors } = await setup(page);
  let release, started;
  const until = new Promise((resolve) => (release = resolve)),
    waiting = new Promise((resolve) => (started = resolve));
  const old = await page.evaluate(
    async () => await (await import('/src/services/api.js')).requestApi('/state'),
  );
  control.hold = { path: '/api/state', until, started, body: old };
  await page.evaluate(async () => {
    window.oldStateResult = (await import('/src/services/sync.js')).refreshData().then(
      () => 'accepted',
      (e) => (e.staleResponse ? 'discarded' : e.message),
    );
  });
  await waiting;
  control.account = { id: 'student-b', email: 'b@preview.test', name: 'Siswa B' };
  await page.evaluate(async () => {
    await (await import('/src/services/sync.js')).refreshData();
    (await import('/src/app/navigation.js')).navigate('rangkum');
  });
  release();
  expect(await page.evaluate(() => window.oldStateResult)).toBe('discarded');
  expect(
    await page.evaluate(async () => (await import('/src/app/state.js')).appState.user.email),
  ).toBe('b@preview.test');
  expect(errors).toEqual([]);
});

test('protected JSON and report requests use no-store and keep same-origin credentials', async ({
  page,
}) => {
  const { errors } = await setup(page);
  await page.evaluate(async () => {
    window.cacheChecks = [];
    const original = window.fetch;
    window.fetch = (url, options) => {
      window.cacheChecks.push({ url, cache: options.cache, credentials: options.credentials });
      return original(url, options);
    };
    await (await import('/src/services/api.js')).requestApi('/student/learning');
    await (
      await import('/src/services/resources.js')
    )
      .downloadExcel('/unsupported-report')
      .catch(() => {});
  });
  expect(await page.evaluate(() => window.cacheChecks)).toEqual([
    { url: '/api/student/learning', cache: 'no-store', credentials: 'same-origin' },
    { url: '/api/unsupported-report', cache: 'no-store', credentials: 'same-origin' },
  ]);
  expect(errors).toEqual([]);
});

test('401 from a non-JSON report response also invalidates protected presentation without downloading', async ({
  page,
}) => {
  const { control, errors } = await setup(page);
  await seed(page);
  const downloads = [];
  page.on('download', (download) => downloads.push(download));
  control.failure = {
    path: '/api/reports/private',
    status: 401,
    body: '<h1>Unauthorized</h1>',
    contentType: 'text/html',
  };
  const status = await page.evaluate(async () => {
    try {
      await (await import('/src/services/resources.js')).downloadExcel('/reports/private');
    } catch (error) {
      return error.status;
    }
  });
  expect(status).toBe(401);
  await expect(page.locator('[data-session-unavailable]')).toBeVisible();
  expect(await page.evaluate(() => window.oldRecords.every((r) => r.data === null))).toBe(true);
  expect(downloads).toEqual([]);
  expect(errors).toEqual([]);
});
