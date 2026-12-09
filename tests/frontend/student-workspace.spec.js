/** Phase 07 integration tests: all requests use isolated in-memory fixtures, never a database. */
import { test, expect } from '@playwright/test';
import { createStudentWorkspacePreview } from '../../dev/student-workspace-fixture.js';

const views = [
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
];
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
  return { api, requests, errors };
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
const saveEditor = (page) => page.locator('#resource-form [type=submit]').click();
const writes = (requests) => requests.filter((r) => r.method !== 'GET');

for (const [width, height] of [
  [1920, 1080],
  [1440, 900],
  [1280, 800],
  [768, 1024],
  [390, 844],
  [360, 800],
]) {
  test(`student workspace ${width}x${height}: all eleven views in ID/EN, bounds, labels and touch controls`, async ({
    page,
  }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height });
    const { errors, requests } = await setup(page);
    for (const language of ['id', 'en']) {
      await page.locator(`.cp-header [data-language=${language}]`).click();
      for (const view of views) {
        await nav(page, view);
        await expect(page.locator('main h1')).toHaveCount(1);
        const issues = await page.locator('.sw').evaluate((root) => {
          const failures = [];
          for (const el of root.querySelectorAll('input,textarea,select,button,a')) {
            const b = el.getBoundingClientRect(),
              style = getComputedStyle(el);
            if (!b.width || !b.height || style.visibility === 'hidden') continue;
            if (b.left < -1 || b.right > innerWidth + 1) failures.push(`${el.tagName} overflows`);
            if (el.matches('button') && b.height < 43)
              failures.push(`small button: ${el.textContent}`);
            if (
              el.matches('input,textarea,select') &&
              !el.labels?.length &&
              !el.getAttribute('aria-label') &&
              !el.getAttribute('aria-labelledby')
            )
              failures.push(`unlabelled: ${el.id || el.name}`);
          }
          if (document.documentElement.scrollWidth > innerWidth) failures.push('document overflow');
          return failures;
        });
        expect(issues, `${view}/${language}`).toEqual([]);
        const bounds = await page.locator('.sw').boundingBox();
        expect(bounds.width).toBeLessThanOrEqual(1201);
        if (width < 1024) {
          await expect(page.locator('.cp-bottom-nav button')).toHaveCount(5);
          await page.locator('.work-footer').scrollIntoViewIfNeeded();
          await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
          const contentBottom = await page
            .locator('.sw')
            .evaluate((el) => el.getBoundingClientRect().bottom);
          const navTop = await page
            .locator('.cp-bottom-nav')
            .evaluate((el) => el.getBoundingClientRect().top);
          expect(contentBottom).toBeLessThan(navTop);
        }
      }
    }
    expect(writes(requests)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('planner retains priority order, task CRUD, flags, checklist, legacy schedule and revision payloads', async ({
  page,
}) => {
  const { requests, errors } = await setup(page);
  await nav(page, 'rencana');
  await expect(page.locator('.sw-task h3').first()).toHaveText('Latihan persamaan kuadrat');
  await page.locator('#nt').fill('Tugas baru');
  await page.locator('#nu').check();
  await page.locator('#nrem').uncheck();
  await page.getByRole('button', { name: 'Simpan & Pasang Pengingat', exact: true }).click();
  await expect(page.locator('#nt')).toHaveValue('');
  await expect
    .poll(() => writes(requests).filter((r) => r.path === '/api/student').length)
    .toBeGreaterThan(0);
  let payload = writes(requests)
    .filter((r) => r.path === '/api/student')
    .at(-1).body;
  expect(payload.revision).toEqual(expect.any(Number));
  expect(payload.data.tasks.find((t) => t.t === 'Tugas baru')).toMatchObject({
    imp: 1,
    urg: 1,
    remind: false,
    done: false,
    fired: false,
  });
  const task = page
    .locator('.sw-task')
    .filter({ has: page.getByRole('heading', { name: 'Tugas baru', exact: true }) });
  await task.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.locator('#resource-form [name=t]').fill('Tugas direvisi');
  await saveEditor(page);
  await expect(page.getByRole('heading', { name: 'Tugas direvisi', exact: true })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Tugas direvisi', exact: true }).check();
  await page.locator('.sw-day').first().getByLabel('Sore').selectOption('Istirahat');
  await expect(page.locator('#sync-status')).toHaveText('Semua perubahan tersimpan');
  payload = writes(requests)
    .filter((r) => r.path === '/api/student')
    .at(-1).body;
  expect(payload.data.plan.SenSore).toBe('Istirahat');
  expect(payload.data.tasks.find((t) => t.t === 'Tugas direvisi').done).toBe(true);
  await page
    .locator('.sw-task')
    .filter({ has: page.getByRole('heading', { name: 'Tugas direvisi', exact: true }) })
    .getByRole('button', { name: 'Hapus', exact: true })
    .click();
  await expect(page.getByRole('heading', { name: 'Tugas direvisi', exact: true })).toHaveCount(0);
  expect(
    writes(requests).some(
      (r) => r.path.includes('/student/goals') || r.path.includes('schedule-blocks'),
    ),
  ).toBe(false);
  expect(errors).toEqual([]);
});

test('unsaved forms survive language, navigation, resource rerender and modal cancellation without writes', async ({
  page,
}) => {
  const { requests, errors } = await setup(page);
  await nav(page, 'rencana');
  await page.locator('#nt').fill('Draft tugas');
  await page.locator('#nu').check();
  await page.getByRole('button', { name: 'Edit', exact: true }).first().click();
  await page.keyboard.press('Escape');
  await nav(page, 'rangkum');
  await page.locator('#rt').fill('Draft catatan');
  await page.locator('#rb').fill('Isi yang belum disimpan');
  await page.locator('#rs').check();
  await page.locator('.cp-header [data-language=en]').click();
  await nav(page, 'rencana');
  await expect(page.locator('#nt')).toHaveValue('Draft tugas');
  await expect(page.locator('#nu')).toBeChecked();
  await nav(page, 'rangkum');
  await expect(page.locator('#rb')).toHaveValue('Isi yang belum disimpan');
  await expect(page.locator('#rs')).toBeChecked();
  await page.evaluate(async () => (await import('/src/app/navigation.js')).renderApp());
  await expect(page.locator('#rt')).toHaveValue('Draft catatan');
  expect(writes(requests)).toEqual([]);
  await page.reload();
  await nav(page, 'rangkum');
  await expect(page.locator('#rt')).toHaveValue('');
  expect(errors).toEqual([]);
});

test('notes keep plain text, private default, explicit sharing, draft clearing and delete', async ({
  page,
}) => {
  const { requests, errors } = await setup(page);
  await nav(page, 'rangkum');
  await expect(page.locator('#rs')).not.toBeChecked();
  await page.locator('#rt').fill('Topik <img src=x onerror=alert(1)>');
  await page.locator('#rb').fill('Baris pertama\nBaris kedua');
  await page.getByRole('button', { name: 'Simpan Rangkuman', exact: true }).click();
  const note = page.locator('.sw-note').first();
  await expect(note).toContainText('Baris pertama\nBaris kedua');
  await expect(note).toContainText('Pribadi');
  await expect(note.locator('img')).toHaveCount(0);
  await expect(page.locator('#rt')).toHaveValue('');
  await expect
    .poll(() => writes(requests).filter((r) => r.path === '/api/student').length)
    .toBeGreaterThan(0);
  expect(
    writes(requests)
      .filter((r) => r.path === '/api/student')
      .at(-1).body.data.notes[0].share,
  ).toBe(false);
  await page.locator('#rt').fill('Dibagikan dengan izin');
  await page.locator('#rb').fill('Isi ringkas');
  await page.locator('#rs').check();
  await page.getByRole('button', { name: 'Simpan Rangkuman', exact: true }).click();
  await expect(page.locator('.sw-note').first()).toContainText('Dibagikan');
  await page
    .locator('.sw-note')
    .first()
    .getByRole('button', { name: 'Hapus', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Dibagikan dengan izin', exact: true }),
  ).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('daily goals keep selected dates, revision conflicts and separate API model', async ({
  page,
}) => {
  let conflict = true;
  const { requests, errors } = await setup(page, {
    intercept: (request) => {
      if (conflict && request.method() === 'PATCH' && request.url().includes('/student/goals/'))
        return { status: 409, body: { error: 'Target telah berubah.' } };
    },
  });
  await nav(page, 'target-harian');
  const goal = page.getByRole('checkbox', {
    name: 'Contoh: mulai membaca selama 10 menit',
    exact: true,
  });
  // This attempt is deliberately rejected. check() itself requires a checked final state
  // and races with the immediate 409 rollback; click still exercises the native change.
  await expect(goal).not.toBeChecked();
  await goal.click();
  await expect(page.locator('.toast')).toContainText('Target telah berubah.');
  await expect(goal).not.toBeChecked();
  expect(writes(requests).at(-1).body).toMatchObject({ revision: 0, done: true });
  conflict = false;
  await goal.check();
  await expect(goal).toBeChecked();
  await page.locator('#learning-date').fill('2030-01-02');
  await page.getByRole('button', { name: 'Tambah target', exact: true }).click();
  await expect(page.locator('[name=date]')).toHaveValue('2030-01-02');
  await page.locator('[name=text]').fill('Target tanggal pilihan');
  await saveEditor(page);
  await expect(page.getByText('Target tanggal pilihan', { exact: true })).toBeVisible();
  expect(writes(requests).at(-1).body).toMatchObject({
    date: '2030-01-02',
    text: 'Target tanggal pilihan',
  });
  expect(writes(requests).some((r) => r.path === '/api/student')).toBe(false);
  expect(errors).toEqual([]);
});

test('daily blocks validate times, preserve failed drafts, and evaluations keep distinct dated archives', async ({
  page,
}) => {
  const { requests, errors } = await setup(page);
  await nav(page, 'target-harian');
  await page.getByRole('button', { name: 'Tambah blok waktu', exact: true }).click();
  await page.locator('[name=day]').selectOption('7');
  await page.locator('[name=start]').fill('20:00');
  await page.locator('[name=end]').fill('19:00');
  await page.locator('[name=text]').fill('Blok Minggu');
  await saveEditor(page);
  await expect(page.locator('#resource-form [role=alert]')).toHaveText(
    'Jam selesai harus setelah jam mulai.',
  );
  await expect(page.locator('[name=text]')).toHaveValue('Blok Minggu');
  expect(writes(requests)).toEqual([]);
  await page.locator('[name=end]').fill('20:30');
  await saveEditor(page);
  // Click resolves before the async save in Firefox; require completion before inspecting payloads.
  await expect(page.locator('#resource-form')).toHaveCount(0);
  expect(writes(requests).at(-1).body).toMatchObject({
    day: 7,
    start: '20:00',
    end: '20:30',
    activity: 'study',
    text: 'Blok Minggu',
  });
  for (const date of ['2030-01-01', '2030-01-02']) {
    await page.locator('#learning-date').fill(date);
    await page.getByRole('button', { name: 'Isi evaluasi', exact: true }).click();
    await page.locator('[name=worked]').fill('Berhasil ' + date);
    await page.locator('[name=next]').fill('Lanjut besok');
    await saveEditor(page);
    await expect(page.locator('#resource-form')).toHaveCount(0);
  }
  await expect(page.locator('summary').filter({ hasText: '2030-01-01' })).toBeVisible();
  await expect(page.locator('summary').filter({ hasText: '2030-01-02' })).toBeVisible();
  expect(
    writes(requests)
      .filter((r) => r.path.includes('/evaluations/'))
      .map((r) => r.path),
  ).toEqual(['/api/student/evaluations/2030-01-01', '/api/student/evaluations/2030-01-02']);
  expect(errors).toEqual([]);
});

for (const [name, done, total] of [
  ['empty', 0, 0],
  ['not-started', 0, 4],
  ['partial', 2, 4],
  ['complete', 4, 4],
]) {
  test(`weekly achievement ${name}: actual period, completion and cumulative focus`, async ({
    page,
  }) => {
    const { errors } = await setup(page, {
      intercept: async (request, api) => {
        if (!request.url().endsWith('/api/state')) return;
        const response = await api(request.url());
        const student = response.body.db.students[response.body.user.email];
        student.tasks = Array.from({ length: total }, (_, i) => ({
          ...student.tasks[0],
          id: i + 1,
          done: i < done,
        }));
        student.focus = 95;
        return response;
      },
    });
    await nav(page, 'capaian');
    if (total) {
      await expect(page.locator('#weekly-progress')).toHaveAttribute(
        'value',
        String((done / total) * 100),
      );
      await expect(page.locator('.sw-progress-hero')).toContainText(`${done} / ${total}`);
    } else {
      await expect(page.locator('#weekly-progress')).toHaveCount(0);
      await expect(page.locator('.sw')).not.toContainText('0 / 0');
      await expect(page.getByRole('button', { name: 'Buka perencana', exact: true })).toBeVisible();
    }
    await expect(page.locator('.sw')).toContainText('95');
    await expect(page.locator('.sw')).toContainText('kumulatif');
    expect(errors).toEqual([]);
  });
}

test('legacy habits preserve six questions, all options, validation and existing feedback thresholds', async ({
  page,
}) => {
  const { requests, errors } = await setup(page, { legacy: true });
  await nav(page, 'kenali');
  await expect(page.locator('fieldset')).toHaveCount(6);
  await page.getByRole('button', { name: 'Lihat Hasil Refleksi', exact: true }).click();
  await expect(page.locator('.toast')).toContainText('Jawab semua pertanyaan');
  expect(writes(requests)).toEqual([]);
  for (let i = 0; i < 6; i++)
    await page
      .locator(`input[name=h${i}]`)
      .nth(i % 4)
      .check();
  await page.getByRole('button', { name: 'Lihat Hasil Refleksi', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Yang sudah baik', exact: true })).toBeVisible();
  await expect.poll(() => writes(requests).length).toBeGreaterThan(0);
  expect(writes(requests).at(-1).body.data.habit).toEqual([1, 2, 3, 4, 1, 2]);
  expect(errors).toEqual([]);
});

test('legacy reflection keeps private default, cross-view draft and explicit sharing payload', async ({
  page,
}) => {
  const { requests, errors } = await setup(page, { legacy: true, empty: true });
  await nav(page, 'refleksi');
  await expect(page.locator('#rsh')).not.toBeChecked();
  await page.getByRole('button', { name: 'Simpan Refleksi', exact: true }).click();
  await expect(page.locator('.toast')).toContainText('Isi minimal satu jawaban');
  await page.locator('#r0').fill('Strategi pribadi');
  await page.locator('#rsh').check();
  await nav(page, 'kenali');
  await nav(page, 'refleksi');
  await expect(page.locator('#r0')).toHaveValue('Strategi pribadi');
  await expect(page.locator('#rsh')).toBeChecked();
  expect(writes(requests)).toEqual([]);
  await page.getByRole('button', { name: 'Simpan Refleksi', exact: true }).click();
  await expect.poll(() => writes(requests).length).toBeGreaterThan(0);
  expect(writes(requests).at(-1).body.data.refl).toEqual({
    a: ['Strategi pribadi', '', ''],
    share: true,
  });
  await expect(page.locator('.sw')).toContainText('Tersimpan sebagai dibagikan');
  expect(errors).toEqual([]);
});

test('versioned reflection retains previous wording, separate consents, revision and error draft', async ({
  page,
}) => {
  let fail = true;
  const { requests, errors } = await setup(page, {
    intercept: async (request, api) => {
      if (request.url().includes('/questionnaires?kind=reflection')) {
        const response = await api(request.url());
        response.body.revision = 7;
        response.body.previousResponse = {
          version: 1,
          answers: [
            {
              textId: 'Pertanyaan asli lama',
              textEn: 'Original earlier question',
              value: 'Jawaban sebelumnya',
            },
          ],
        };
        return response;
      }
      if (
        request.method() === 'PUT' &&
        request.url().endsWith('/questionnaires/reflection') &&
        fail
      )
        return { status: 409, body: { error: 'Jawaban telah berubah.' } };
    },
  });
  await nav(page, 'refleksi');
  await page.getByText('Jawaban versi sebelumnya (1)', { exact: true }).click();
  await expect(page.getByText('Pertanyaan asli lama', { exact: true })).toBeVisible();
  await page.locator('textarea').first().fill('Refleksi berversi');
  await expect(page.locator('[name=share]')).not.toBeChecked();
  await expect(page.locator('[name=allowAggregate]')).not.toBeChecked();
  await page.locator('[name=allowAggregate]').check();
  await page.getByRole('button', { name: 'Simpan jawaban', exact: true }).click();
  await expect(page.locator('form [role=alert]')).toHaveText('Jawaban telah berubah.');
  await expect(page.locator('textarea').first()).toHaveValue('Refleksi berversi');
  expect(writes(requests).at(-1).body).toMatchObject({
    version: 1,
    revision: 7,
    share: false,
    allowAggregate: true,
    answers: [
      { questionId: 'reflection-0', value: 'Refleksi berversi' },
      { questionId: 'reflection-1', value: '' },
      { questionId: 'reflection-2', value: '' },
    ],
  });
  fail = false;
  await page.getByRole('button', { name: 'Simpan jawaban', exact: true }).click();
  await expect(page.locator('.toast')).toContainText('Jawaban tersimpan');
  await expect(page.locator('[name=share]')).not.toBeChecked();
  expect(errors).toEqual([]);
});

test('counseling preserves sent-message feedback, replies and personal reminders without a chat claim', async ({
  page,
}) => {
  const { requests, errors } = await setup(page, {
    intercept: async (request, api) => {
      if (!request.url().endsWith('/api/state')) return;
      const response = await api(request.url());
      response.body.db.students[response.body.user.email].outbox[0].reply =
        'Coba siapkan jadwal singkat.';
      return response;
    },
  });
  await nav(page, 'hubungi');
  await expect(page.locator('.sw-hint')).toContainText('bukan live chat');
  await expect(page.locator('.sw-reply')).toContainText('Coba siapkan jadwal singkat.');
  await expect(page.locator('#recipientId')).toHaveValue('');
  await page.locator('#recipientId').selectOption('teacher-1');
  await page.locator('#pm').fill('Konsultasi tentang jadwal');
  await page.locator('#bs').check();
  await page.getByRole('button', { name: 'Kirim Pesan', exact: true }).click();
  await expect(
    page.locator('.sw-message').filter({
      has: page.getByText('Konsultasi tentang jadwal', { exact: true }),
    }),
  ).toHaveCount(1);
  await expect(page.locator('#pm')).toHaveValue('');
  expect(writes(requests).filter((r) => r.path === '/api/messages')).toHaveLength(1);
  expect(writes(requests).find((r) => r.path === '/api/messages').body).toMatchObject({
    recipientId: 'teacher-1',
    shareReflection: true,
    text: 'Konsultasi tentang jadwal',
  });
  await page.locator('#sbk-top').fill('Pengingat diskusi');
  await page.getByRole('button', { name: 'Tambah Pengingat BK', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Pengingat diskusi', exact: true })).toBeVisible();
  expect(writes(requests).some((r) => r.path === '/api/appointments')).toBe(false);
  expect(errors).toEqual([]);
});

test('student appointment rescheduling retains revision/pending, safe meeting link and no teacher actions', async ({
  page,
}) => {
  const { requests, errors } = await setup(page);
  await nav(page, 'jadwal-bk');
  await expect(page.getByRole('button', { name: /^(Setujui|Selesai)$/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Ubah jadwal', exact: true }).click();
  await page.locator('[name=time]').fill('16:30');
  await page.locator('[name=meetingUrl]').fill('https://example.org/meeting');
  await saveEditor(page);
  await expect(page.getByText('Menunggu persetujuan', { exact: true })).toBeVisible();
  expect(writes(requests).at(-1).body).toMatchObject({
    revision: 0,
    status: 'pending',
    time: '16:30',
    meetingUrl: 'https://example.org/meeting',
  });
  await expect(page.getByRole('link', { name: 'Buka pertemuan', exact: true })).toHaveAttribute(
    'rel',
    'noopener noreferrer',
  );
  expect(errors).toEqual([]);
});

test('privacy shows actual consent/scope, deletion confirms first and clears tab drafts only on success', async ({
  page,
}) => {
  const { requests, errors } = await setup(page, {
    intercept: async (request, api) => {
      if (request.url().endsWith('/api/state')) {
        const response = await api(request.url());
        response.body.capabilities.privacyV2 = true;
        return response;
      }
      if (request.url().endsWith('/student/privacy'))
        return {
          status: 200,
          body: {
            consents: [
              {
                purposeId: 'Rekap kelas',
                purposeEn: 'Class summaries',
                allowed: false,
                recordedAt: '2026-12-07',
                version: 'v1',
              },
            ],
            deleteScopeDescription: 'Cakupan layanan uji yang sebenarnya.',
            deleteScopeDescriptionEn: 'Actual test service scope.',
          },
        };
    },
  });
  await nav(page, 'rangkum');
  await page.locator('#rt').fill('Draft sebelum hapus');
  await nav(page, 'privasi');
  await expect(page.getByText('Rekap kelas', { exact: true })).toBeVisible();
  await expect(page.getByText('Tidak diizinkan', { exact: true })).toBeVisible();
  await expect(
    page.getByText('Cakupan layanan uji yang sebenarnya.', { exact: true }),
  ).toBeVisible();
  page.once('dialog', (dialog) => dialog.dismiss());
  await page
    .getByRole('button', { name: 'Hapus data belajar dan pesan saya', exact: true })
    .click();
  expect(writes(requests)).toEqual([]);
  page.once('dialog', (dialog) => dialog.accept());
  await page
    .getByRole('button', { name: 'Hapus data belajar dan pesan saya', exact: true })
    .click();
  await expect(page.locator('.toast')).toContainText('Data belajar dan pesan dihapus.');
  expect(writes(requests).map((r) => [r.path, r.method])).toEqual([
    ['/api/student/data', 'DELETE'],
  ]);
  await nav(page, 'rangkum');
  await expect(page.locator('#rt')).toHaveValue('');
  expect(errors).toEqual([]);
});

test('student dialogs lock background, trap keyboard, expose reachable close and restore trigger at 360px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await setup(page);
  await nav(page, 'panduan');
  const trigger = page.getByRole('button', { name: 'Jelajahi Panduan', exact: true }).first();
  await trigger.click();
  await expect(page.getByRole('dialog')).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
  expect(await page.locator('#root').evaluate((el) => el.inert)).toBe(true);
  const headerClose = page.locator('.sw-dialog-heading button');
  await headerClose.press('Shift+Tab');
  await expect(
    page.getByRole('dialog').getByRole('button', { name: 'Tutup', exact: true }),
  ).toBeFocused();
  await page.locator('.sw-modal > .card').evaluate((el) => (el.scrollTop = el.scrollHeight));
  const bounds = await headerClose.boundingBox();
  expect(bounds.y).toBeGreaterThanOrEqual(0);
  expect(bounds.y + bounds.height).toBeLessThan(800);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  expect(await page.locator('#root').evaluate((el) => el.inert)).toBe(false);
  await trigger.click();
  await page.evaluate(async () => (await import('/src/app/navigation.js')).renderApp());
  await page.keyboard.press('Escape');
  await expect(page.locator('main h1')).toBeFocused();
  expect(await page.locator('#root').evaluate((el) => el.inert)).toBe(false);
  expect(errors).toEqual([]);
});

test('loading/error are distinct from empty data; retry uses real resource flow', async ({
  page,
}) => {
  let fail = true;
  const { errors } = await setup(page, {
    intercept: async (request) => {
      if (request.url().endsWith('/student/learning') && fail) {
        await new Promise((resolve) => setTimeout(resolve, 300));
        return { status: 503, body: { error: 'Layanan sedang diperiksa.' } };
      }
    },
  });
  await page.locator('[data-route="target-harian"]').first().click();
  await expect(page.getByText('Memuat data…', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tambah target', exact: true })).toBeDisabled();
  await expect(page.getByText('Layanan sedang diperiksa.', { exact: true })).toBeVisible();
  await expect(page.getByText('Belum ada target pada tanggal ini.', { exact: true })).toHaveCount(
    0,
  );
  fail = false;
  await page.getByRole('button', { name: 'Coba lagi', exact: true }).click();
  await expect(
    page.getByRole('checkbox', { name: 'Contoh: mulai membaca selama 10 menit', exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test('denied notifications keep the existing in-app alarm preference and task draft', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'Notification', {
      configurable: true,
      value: class {
        static permission = 'denied';
        static requestPermission() {
          return Promise.resolve('denied');
        }
      },
    });
  });
  const { requests, errors } = await setup(page);
  await nav(page, 'rencana');
  await page.locator('#nt').fill('Draft saat izin ditolak');
  await page.getByRole('button', { name: 'Aktifkan pengingat', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pengingat aktif', exact: true })).toBeVisible();
  await expect(page.locator('#nt')).toHaveValue('Draft saat izin ditolak');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tts_notif_on')))).toBe(true);
  expect(writes(requests)).toEqual([]);
  expect(errors).toEqual([]);
});

test('timer progress uses actual remaining seconds; a completed break never adds focus minutes', async ({
  page,
}) => {
  const { requests, errors } = await setup(page);
  await nav(page, 'fokus');
  await page.getByRole('radio', { name: 'Istirahat 5′', exact: true }).check();
  await page.evaluate(async () => {
    const { focusTimer } = await import('/src/app/state.js');
    focusTimer.left = 2;
    (await import('/src/app/navigation.js')).renderApp();
  });
  expect(await page.locator('#ring').evaluate((el) => el.style.getPropertyValue('--deg'))).toBe(
    `${(1 - 2 / 300) * 360}deg`,
  );
  await page.locator('#tg').click();
  await expect(page.getByRole('dialog')).toContainText('Waktu Istirahat Selesai');
  await expect(page.locator('#tm')).toHaveText('25:00');
  await expect(page.locator('#tg')).toContainText('Mulai');
  await expect(page.locator('.sw-modal')).toBeVisible();
  expect(writes(requests)).toEqual([]);
  await page.getByRole('button', { name: 'OK, Mengerti', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.locator('#root').evaluate((el) => el.inert)).toBe(false);
  expect(errors).toEqual([]);
});

test('logout clears student drafts before the same account signs in again', async ({ page }) => {
  const { errors } = await setup(page);
  await nav(page, 'rangkum');
  await page.locator('#rt').fill('Draft privat di tab');
  await page.locator('#rs').check();
  await page.locator('.cp-sidebar').getByRole('button', { name: 'Keluar', exact: true }).click();
  await expect(page.locator('[data-public]')).toBeVisible();
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
  await page.getByRole('dialog').locator('[data-route="login-siswa"]').click();
  await page.locator('#em').fill('siswa@preview.test');
  await page.locator('#pw').fill('preview123');
  await page.locator('[data-auth-submit]').click();
  await expect(page.locator('.cp-shell')).toBeVisible();
  await nav(page, 'rangkum');
  await expect(page.locator('#rt')).toHaveValue('');
  await expect(page.locator('#rs')).not.toBeChecked();
  expect(errors).toEqual([]);
});

test('long content, 200% text and a short mobile viewport keep forms and editor actions reachable', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 430 });
  const { errors } = await setup(page);
  await nav(page, 'rangkum');
  await page.locator('#rt').fill('Topik panjang tanpa spasi '.repeat(12));
  await page.locator('#rb').fill('Penjelasan yang panjang.\n'.repeat(12));
  await page.getByRole('button', { name: 'Simpan Rangkuman', exact: true }).click();
  await page.addStyleTag({
    content: '.sw {font-size:200%} .sw h2,.sw h3,.sw .ds-muted {font-size:inherit}',
  });
  await page.locator('.sw-note').first().scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await nav(page, 'target-harian');
  await page.getByRole('button', { name: 'Tambah target', exact: true }).click();
  await page.locator('[name=text]').fill('Target pada viewport pendek');
  await saveEditor(page);
  await expect(page.getByText('Target pada viewport pendek', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('empty resources show supportive messages without fictitious statistics or lost actions', async ({
  page,
}) => {
  const { errors } = await setup(page, { empty: true });
  for (const [view, message] of [
    ['rencana', 'Mulai dari satu kegiatan'],
    ['target-harian', 'Belum ada target pada tanggal ini.'],
    ['rangkum', 'Catatan pertamamu dimulai di sini'],
    ['hubungi', 'Belum ada pesan.'],
    ['jadwal-bk', 'Belum ada jadwal bersama'],
  ]) {
    await nav(page, view);
    await expect(page.getByText(message, { exact: true })).toBeVisible();
    await expect(page.locator('.sw')).not.toContainText('0 / 0');
  }
  await expect(page.getByRole('button', { name: 'Ajukan jadwal', exact: true })).toBeEnabled();
  expect(errors).toEqual([]);
});
