/** Phase 08 frontend behavior with synthetic, isolated transport. Never uses a real database. */
import { mkdirSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { createStaffWorkspacePreview } from '../../dev/staff-workspace-fixture.js';

mkdirSync('docs/owner-change-request-01', { recursive: true });

const teacherViews = [
  'g-dasbor',
  'g-kelas',
  'g-masuk',
  'g-jadwal',
  'g-pengingat',
  'g-refl',
  'g-tl',
  'g-konten',
  'g-pertanyaan',
  'g-kebutuhan',
  'g-rekap',
  'g-akun',
];
const adminViews = [
  'a-ringkasan',
  'a-siswa',
  'a-sekolah',
  'a-pengguna',
  'a-materi',
  'a-laporan',
  'a-audit',
  'a-panduan',
];
async function setup(page, role, override, empty = false) {
  const api = createStaffWorkspacePreview(role, { empty }),
    requests = [];
  page.staffErrors = [];
  page.on('pageerror', (e) => page.staffErrors.push(e.message));
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    requests.push({
      path: new URL(request.url()).pathname,
      query: new URL(request.url()).searchParams.toString(),
      method: request.method(),
      body: request.postDataJSON(),
    });
    const result =
      (await override?.(request, api)) ||
      (await api(request.url(), {
        method: request.method(),
        body: request.postData() || undefined,
      }));
    await route.fulfill({
      status: result.status,
      contentType: 'application/json',
      body: JSON.stringify(result.body),
    });
  });
  await page.goto('/');
  await expect(page.locator('[data-staff-workspace]')).toBeVisible();
  return { api, requests };
}
async function nav(page, view) {
  if (!(await page.locator(`[data-route="${view}"]:visible`).count()))
    await page.locator('[data-shell-menu]').click();
  await page.locator(`[data-route="${view}"]:visible`).first().click();
  await expect(page.locator('[data-staff-workspace]')).toHaveAttribute(
    'data-staff-workspace',
    view,
  );
  await expect(page.locator('.mw .notice').filter({ hasText: 'Memuat data' })).toHaveCount(0);
}
async function rerender(page) {
  await page.evaluate(async () => (await import('/src/app/navigation.js')).renderApp());
}
const save = (page) => page.locator('#resource-form button[type=submit]').click();
test.afterEach(async ({ page }) => {
  expect(page.staffErrors || []).toEqual([]);
});

for (const role of ['guru', 'admin'])
  for (const width of [1440, 768, 360])
    test(`${role}: every existing workspace works at ${width}px in ID and EN`, async ({ page }) => {
      test.setTimeout(180000);
      await page.setViewportSize({ width, height: width > 1000 ? 900 : 844 });
      await setup(page, role);
      for (const language of ['id', 'en']) {
        if (language === 'en') await page.locator('[data-language=en]:visible').first().click();
        for (const view of role === 'guru' ? teacherViews : adminViews) {
          await nav(page, view);
          await expect(page.locator('.mw h1')).toBeVisible();
          if (view === 'a-ringkasan') {
            await page.evaluate(() => document.fonts.ready);
            expect(
              await page.locator('.mw .chart text').evaluateAll((labels) =>
                labels.every((label) => {
                  const bounds = label.getBBox();
                  return (
                    bounds.y >= 0 &&
                    bounds.y + bounds.height <= label.ownerSVGElement.viewBox.baseVal.height
                  );
                }),
              ),
            ).toBe(true);
          }
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            view,
          ).toBe(true);
        }
      }
      expect(await page.locator('.cp-bottom-nav button').count()).toBeLessThanOrEqual(5);
    });

test('teacher dashboard uses actual counts, relevant actions and unavailable appointments honestly', async ({
  page,
}) => {
  await setup(page, 'guru', (request) =>
    new URL(request.url()).pathname === '/api/appointments'
      ? { status: 503, body: { error: 'Jadwal sementara tidak tersedia.' } }
      : null,
  );
  await expect(page.locator('.mw-priority')).toContainText('1 konsultasi menunggu balasan');
  await expect(page.locator('.mw-metrics .card').nth(2).locator('h2')).toHaveText('—');
  await expect(page.locator('.mw')).toContainText('Jadwal sementara tidak tersedia.');
  await page
    .locator('.mw-priority')
    .getByRole('button', { name: 'Buka kotak masuk', exact: true })
    .click();
  await expect(page.locator('.mw-inbox')).toBeVisible();
  await expect(page.locator('.mw')).not.toContainText('typing');
});

test('class creation, duplicate feedback and registration status preserve school payload', async ({
  page,
}) => {
  const { requests } = await setup(page, 'guru');
  await nav(page, 'g-kelas');
  await page.getByRole('button', { name: 'Buat kelas baru', exact: false }).click();
  await page.locator('#cn').fill('X-1');
  await page.getByRole('dialog').getByRole('button', { name: 'Buat', exact: true }).click();
  await expect(page.locator('.toast')).toContainText('Kelas sudah ada');
  await expect(page.locator('#cn')).toHaveValue('X-1');
  await page.locator('#cn').fill('X-3 dengan nama kelas yang panjang');
  await page.getByRole('dialog').getByRole('button', { name: 'Buat', exact: true }).click();
  const row = page.getByRole('row').filter({ hasText: 'X-3 dengan nama kelas yang panjang' });
  await row.getByRole('button', { name: 'Tutup', exact: true }).click();
  await expect(row).toContainText('Ditutup');
  await expect(page.locator('#sync-status')).toHaveText('Semua perubahan tersimpan');
  const write = requests.filter((r) => r.path === '/api/school').at(-1);
  expect(write.body.classes.find((c) => c.n.startsWith('X-3')).open).toBe(false);
  expect(Object.keys(write.body).sort()).toEqual([
    'classes',
    'content',
    'follow',
    'guruReminders',
    'revision',
  ]);
  await expect(page.locator('.mw').getByRole('button', { name: /Hapus kelas/ })).toHaveCount(0);
});

test('reply draft survives rerender, navigation, language and temporary send failure; same revision contract', async ({
  page,
}) => {
  let failed = false;
  const { requests } = await setup(page, 'guru', (request) => {
    if (request.method() === 'PATCH' && request.url().includes('/messages/') && !failed) {
      failed = true;
      return { status: 503, body: { error: 'Balasan belum terkirim.' } };
    }
  });
  await nav(page, 'g-masuk');
  await page.locator('#rp').fill('Draft balasan untuk pendampingan.');
  await rerender(page);
  await expect(page.locator('#rp')).toHaveValue('Draft balasan untuk pendampingan.');
  await nav(page, 'g-tl');
  await nav(page, 'g-masuk');
  await page.locator('[data-language=en]:visible').first().click();
  await expect(page.locator('#rp')).toHaveValue('Draft balasan untuk pendampingan.');
  await page.getByRole('button', { name: 'Send reply', exact: true }).click();
  await expect(page.locator('.toast')).toContainText('Balasan belum terkirim.');
  await expect(page.locator('#rp')).toHaveValue('Draft balasan untuk pendampingan.');
  await page.getByRole('button', { name: 'Send reply', exact: true }).click();
  await expect(page.locator('.toast')).toContainText('Reply sent.');
  expect(
    requests
      .filter((r) => r.path.includes('/messages/') && r.method === 'PATCH')
      .map((r) => r.body),
  ).toEqual([
    { revision: 0, reply: 'Draft balasan untuk pendampingan.', status: 'Selesai' },
    { revision: 0, reply: 'Draft balasan untuk pendampingan.', status: 'Selesai' },
  ]);
});

test('mobile inbox opens and returns to list with keyboard focus and unsent reply intact', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page, 'guru');
  await nav(page, 'g-masuk');
  await expect(page.locator('.mw-message-list')).toBeVisible();
  await expect(page.locator('.mw-message-detail')).toBeHidden();
  await page.locator('.mw-message-select').first().focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#message-title')).toBeFocused();
  await page.locator('#rp').fill('Balasan belum selesai');
  await page.getByRole('button', { name: 'Kembali ke daftar', exact: true }).click();
  await expect(page.locator('.mw-message-select').first()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#rp')).toHaveValue('Balasan belum selesai');
});

test('manual reminder stays separate, keeps draft and writes existing fields', async ({ page }) => {
  const { requests } = await setup(page, 'guru');
  await nav(page, 'g-pengingat');
  await page.locator('#gbk-st').fill('Contoh inisial X-1');
  await page.locator('#gbk-top').fill('Latihan mengatur waktu');
  await page.locator('#gbk-time').fill('16:15');
  await rerender(page);
  await expect(page.locator('#gbk-st')).toHaveValue('Contoh inisial X-1');
  await page.getByRole('button', { name: 'Simpan Pengingat Jadwal', exact: true }).click();
  await expect(page.locator('.mw .item').filter({ hasText: 'Contoh inisial X-1' })).toContainText(
    '16:15',
  );
  await expect(page.locator('#gbk-st')).toHaveValue('');
  await expect(page.locator('#sync-status')).toHaveText('Semua perubahan tersimpan');
  const record = requests
    .filter((r) => r.path === '/api/school')
    .at(-1)
    .body.guruReminders.at(-1);
  expect(record).toMatchObject({
    student: 'Contoh inisial X-1',
    topic: 'Latihan mengatur waktu',
    time: '16:15',
    fired: false,
  });
  expect(requests.some((r) => r.path === '/api/appointments' && r.method !== 'GET')).toBe(false);
});

test('shared reflections remain masked and follow-up keeps sourceKey; sharing withdrawal removes entry', async ({
  page,
}) => {
  let withdrawn = false;
  const { requests } = await setup(page, 'guru', async (request, api) => {
    if (request.url().endsWith('/api/state') && withdrawn) {
      const r = await api(request.url());
      r.body.db.shared = [];
      return r;
    }
  });
  await nav(page, 'g-refl');
  await expect(page.locator('.mw-shared')).toHaveCount(1);
  await expect(page.locator('.mw')).toContainText('terpisah dari izin rekap kelas');
  await page
    .locator('.mw-shared')
    .getByRole('button', { name: 'Tindak lanjut', exact: true })
    .click();
  await expect(page.locator('#sync-status')).toHaveText('Semua perubahan tersimpan');
  expect(
    requests
      .filter((r) => r.path === '/api/school')
      .at(-1)
      .body.follow.at(-1).sourceKey,
  ).toBe('shared-1');
  withdrawn = true;
  await page.getByRole('button', { name: 'Perbarui data', exact: true }).click();
  await expect(page.locator('.mw-shared')).toHaveCount(0);
  await expect(page.locator('.mw')).toContainText('Belum ada refleksi yang dibagikan');
});

test('follow-up input survives updates, status and delete use existing school data', async ({
  page,
}) => {
  await setup(page, 'guru');
  await nav(page, 'g-tl');
  await page.locator('#tl').fill('Contoh rencana belum disimpan');
  await page.locator('.mw .item input[type=checkbox]').first().check();
  await expect(page.locator('#tl')).toHaveValue('Contoh rencana belum disimpan');
  await page.locator('.mw').getByRole('button', { name: 'Tambah', exact: true }).click();
  await expect(page.locator('#tl')).toHaveValue('');
  const item = page.locator('.mw .item').filter({ hasText: 'Contoh rencana belum disimpan' });
  await expect(item).toBeVisible();
  await item.getByRole('button', { name: /Hapus tindak lanjut/ }).click();
  await expect(item).toHaveCount(0);
});

test('tip editor retains draft per tip, publishes actual text and exposes no material editor', async ({
  page,
}) => {
  const { requests } = await setup(page, 'guru');
  await nav(page, 'g-konten');
  await page.locator('.mw-tip-select').first().click();
  await page.locator('#cb').fill('Draft isi tips pendampingan.');
  await page.locator('.mw-tip-select').nth(1).click();
  await page.locator('.mw-tip-select').first().click();
  await expect(page.locator('#cb')).toHaveValue('Draft isi tips pendampingan.');
  await rerender(page);
  await page.getByRole('button', { name: 'Terbitkan', exact: true }).click();
  await expect(page.locator('#sync-status')).toHaveText('Semua perubahan tersimpan');
  expect(requests.filter((r) => r.path === '/api/school').at(-1).body.content[0]).toMatchObject({
    b: 'Draft isi tips pendampingan.',
    pub: true,
  });
  await expect(page.locator('#ct')).toHaveCount(0);
  await expect(page.locator('[data-route=a-materi]')).toHaveCount(0);
});

test('teacher account draft excludes password across navigation and keeps account contract', async ({
  page,
}) => {
  const { requests } = await setup(page, 'guru');
  await nav(page, 'g-akun');
  await expect(page.locator('#as')).toHaveAttribute('readonly', '');
  await page.locator('#an').fill('Guru Contoh Revisi');
  await page.locator('#ap').fill('draftpassword');
  await nav(page, 'g-tl');
  await nav(page, 'g-akun');
  await expect(page.locator('#an')).toHaveValue('Guru Contoh Revisi');
  await expect(page.locator('#ap')).toHaveValue('');
  await page.locator('.mw').getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(page.locator('.toast')).toContainText('Akun diperbarui');
  expect(requests.find((r) => r.path === '/api/account').body).toMatchObject({
    name: 'Guru Contoh Revisi',
    password: '',
  });
});

test('instrument versions, class suppression and original proposal statistics stay separate', async ({
  page,
}) => {
  await setup(page, 'guru', (request) =>
    request.url().includes('/teacher/needs?') ? { status: 200, body: { suppressed: true } } : null,
  );
  await nav(page, 'g-pertanyaan');
  await page.locator('.mw [name=kind]').selectOption('reflection');
  await expect(page.locator('.mw .table-scroll')).toContainText('Strategi apa yang berhasil?');
  await expect(page.locator('.mw').getByRole('button', { name: /Hapus/ })).toHaveCount(0);
  await nav(page, 'g-kebutuhan');
  await expect(page.locator('.mw')).toContainText('Respons belum cukup');
  await expect(page.locator('.mw .bar2')).toHaveCount(0);
  await nav(page, 'g-rekap');
  await expect(page.locator('.mw .hb .l span:last-child')).toHaveText([
    '73.3%',
    '86.7%',
    '80%',
    '73.3%',
    '60%',
    '86.7%',
  ]);
  await expect(page.locator('.mw')).toContainText('12 siswa SMA dan 3 siswa SMK');
  await expect(page.locator('.mw')).toContainText('Perlu konfirmasi penyusun');
});

test('admin filter draft and focus survive delayed school and user responses for user and student directories; apply is explicit', async ({
  page,
}) => {
  let releaseUsers, releaseSchools, releaseStudents;
  const userGate = new Promise((resolve) => {
    releaseUsers = resolve;
  });
  const schoolGate = new Promise((resolve) => {
    releaseSchools = resolve;
  });
  const studentGate = new Promise((resolve) => {
    releaseStudents = resolve;
  });
  const { requests } = await setup(page, 'admin', async (request) => {
    const path = new URL(request.url()).pathname;
    if (path === '/api/admin/users' && new URL(request.url()).searchParams.get('role') === 'siswa')
      await studentGate;
    else if (path === '/api/admin/users') await userGate;
    if (path === '/api/admin/schools') await schoolGate;
  });
  if (!(await page.locator('[data-route=a-pengguna]:visible').count()))
    await page.locator('[data-shell-menu]').click();
  await page.locator('[data-route=a-pengguna]:visible').first().click();
  const search = page.locator('.mw [name=search]');
  await search.fill('siswa@preview.test');
  const schoolResponse = page.waitForResponse(
    (response) => new URL(response.url()).pathname === '/api/admin/schools',
  );
  releaseSchools();
  await schoolResponse;
  await expect(search).toHaveValue('siswa@preview.test');
  await expect(search).toBeFocused();
  releaseUsers();
  await expect(page.locator('.mw .table-scroll')).toBeVisible();
  await expect(page.locator('.mw [name=schoolId] option')).toHaveCount(3);
  await expect(search).toHaveValue('siswa@preview.test');
  await expect(search).toBeFocused();
  await page.screenshot({
    path: 'docs/owner-change-request-01/admin-filter-delayed-response.png',
    fullPage: true,
  });
  expect(
    requests
      .filter((r) => r.path === '/api/admin/users')
      .every((r) => !r.query.includes('search=')),
  ).toBe(true);
  await page.getByRole('button', { name: 'Terapkan', exact: true }).click();
  await expect(page.locator('.mw .table-scroll')).toContainText('siswa@preview.test');
  await expect(page.locator('.mw .table-scroll')).not.toContainText('admin@preview.test');
  expect(requests.filter((r) => r.path === '/api/admin/users').at(-1).query).toContain(
    'search=siswa%40preview.test',
  );

  await page.locator('[data-route=a-siswa]:visible').first().click();
  const studentSearch = page.locator('.mw [name=search]');
  await studentSearch.fill('');
  await studentSearch.fill('Siswa Sekolah');
  await expect(page.locator('.mw .notice.loading')).toBeVisible();
  await expect(studentSearch).toBeFocused();
  const studentResponse = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === '/api/admin/users' &&
      new URL(response.url()).searchParams.get('role') === 'siswa',
  );
  releaseStudents();
  await studentResponse;
  await expect(studentSearch).toHaveValue('Siswa Sekolah');
  await expect(studentSearch).toBeFocused();
  expect(
    requests
      .filter((r) => r.path === '/api/admin/users' && r.query.includes('role=siswa'))
      .every((r) => !r.query.includes('search=Siswa')),
  ).toBe(true);
  await page.screenshot({
    path: 'docs/owner-change-request-01/admin-student-filter-delayed-response.png',
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Terapkan', exact: true }).click();
  await expect(page.locator('.mw .table-scroll')).toContainText('Siswa Sekolah');
  expect(requests.filter((r) => r.path === '/api/admin/users').at(-1).query).toContain(
    'search=Siswa+Sekolah',
  );
});

test('11: shared school request completing after navigation updates its current consumer', async ({
  page,
}) => {
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  await setup(page, 'admin', async (request) => {
    if (new URL(request.url()).pathname === '/api/admin/schools') await gate;
  });
  await page.locator('[data-route=a-sekolah]:visible').first().click();
  const add = page.getByRole('button', { name: 'Tambah sekolah', exact: true });
  await expect(add).toBeDisabled();
  await expect(page.locator('main .notice.loading')).toBeVisible();
  const response = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/admin/schools');
  release();
  await response;
  await expect(add).toBeEnabled();
  await expect(page.locator('main .notice.loading')).toHaveCount(0);
  await expect(page.locator('.mw .table-scroll')).toBeVisible();
  await add.click();
  await expect(page.locator('#resource-form [name=name]')).toBeVisible();
});

test('11: student directory role matches its fixed query without changing user-management role', async ({
  page,
}) => {
  const { requests } = await setup(page, 'admin');
  await nav(page, 'a-pengguna');
  await page.locator('.filters [name=role]').selectOption('guru');
  await page.locator('.filters button[type=submit]').click();
  await expect(page.locator('.filters [name=role]')).toHaveValue('guru');
  await nav(page, 'a-siswa');
  const role = page.locator('.filters [name=role]');
  await expect(role).toHaveValue('siswa');
  await expect(role).toBeDisabled();
  await expect(role.locator('option')).toHaveCount(1);
  await page.locator('.filters [name=search]').fill('siswa');
  await page.locator('.filters button[type=submit]').click();
  await expect
    .poll(() => requests.filter((r) => r.path === '/api/admin/users').at(-1)?.query)
    .toContain('role=siswa');
  await expect(page.locator('.mw-filter-panel > summary')).toContainText('Siswa');
  await nav(page, 'a-pengguna');
  await expect(page.locator('.filters [name=role]')).toHaveValue('guru');
  await expect(page.locator('.filters [name=role]')).toBeEnabled();
  await nav(page, 'a-siswa');
  await expect(role).toHaveValue('siswa');
  await page.reload();
  await nav(page, 'a-siswa');
  await expect(role).toHaveValue('siswa');
  await expect(role).toBeDisabled();
});

test('admin self-protection, read-only student directory and editor validation stay intact', async ({
  page,
}) => {
  await setup(page, 'admin');
  await nav(page, 'a-pengguna');
  const self = page.getByRole('row').filter({ hasText: 'admin@preview.test' });
  await expect(self.getByRole('button', { name: 'Nonaktifkan', exact: true })).toBeDisabled();
  await self.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(page.locator('#resource-form [name=role] option')).toHaveCount(1);
  await page.getByRole('dialog').getByRole('button', { name: 'Batal', exact: true }).click();
  await page.getByRole('button', { name: 'Tambah pengguna', exact: true }).click();
  await page.locator('#resource-form [name=name]').fill('Contoh siswa');
  await page.locator('#resource-form [name=email]').fill('baru@preview.test');
  await page.locator('#resource-form [name=password]').fill('preview123');
  await save(page);
  await expect(page.locator('#resource-form [role=alert]')).toContainText('Pilih sekolah');
  await expect(page.locator('#resource-form [name=name]')).toHaveValue('Contoh siswa');
  await page.keyboard.press('Escape');
  await nav(page, 'a-siswa');
  await expect(
    page.locator('.mw').getByRole('button', { name: /Tambah pengguna|Nonaktifkan|Edit/ }),
  ).toHaveCount(0);
});

test('school status update keeps users and existing confirmation', async ({ page }) => {
  const { requests } = await setup(page, 'admin');
  await nav(page, 'a-sekolah');
  page.once('dialog', (dialog) => dialog.accept());
  await page
    .locator('.mw tbody tr')
    .first()
    .getByRole('button', { name: 'Nonaktifkan', exact: true })
    .click();
  await expect(page.locator('.mw tbody tr').first()).toContainText('Nonaktif');
  expect(
    requests.find((r) => r.path === '/api/admin/schools/school-1' && r.method === 'PATCH').body,
  ).toEqual({ active: false });
});

test('report export follows applied filters and reports failure without fake success', async ({
  page,
}) => {
  const { requests } = await setup(page, 'admin', (request) =>
    request.url().includes('/reports/export')
      ? { status: 503, body: { error: 'Ekspor belum tersedia.' } }
      : null,
  );
  await nav(page, 'a-laporan');
  await page.locator('.mw [name=schoolId]').selectOption('school-2');
  await page.locator('.mw [name=from]').fill('2026-12-01');
  await page.locator('.mw [name=to]').fill('2026-12-31');
  await page.getByRole('button', { name: 'Terapkan', exact: true }).click();
  await page.getByRole('button', { name: 'Unduh Excel', exact: true }).click();
  await expect(page.locator('.toast')).toContainText('Ekspor belum tersedia.');
  const reports = requests.filter((r) => r.path === '/api/admin/reports').at(-1);
  expect(requests.find((r) => r.path === '/api/admin/reports/export').query).toBe(reports.query);
});

test('audit detail escapes text, omits raw payload and remains read-only', async ({ page }) => {
  await setup(page, 'admin', (request) =>
    request.url().includes('/admin/audit?')
      ? {
          status: 200,
          body: {
            items: [
              {
                createdAt: '2026-12-08T08:30:00Z',
                actorName: '<img src=x onerror=alert(1)>',
                action: 'school.update',
                entityLabel: 'Sekolah',
                entityId: 'school-1',
                summary: '<script>PRIVATE_TEST</script>',
                payload: { password: 'DO_NOT_RENDER' },
              },
            ],
            total: 1,
            limit: 20,
          },
        }
      : null,
  );
  await nav(page, 'a-audit');
  await expect(page.locator('.mw img')).toHaveCount(0);
  await page.locator('.mw').getByRole('button', { name: 'Sekolah', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('<script>PRIVATE_TEST</script>');
  await expect(page.getByRole('dialog').locator('script,img')).toHaveCount(0);
  await expect(page.getByRole('dialog')).not.toContainText('DO_NOT_RENDER');
  await expect(page.getByRole('dialog').getByRole('button', { name: /Edit|Hapus/ })).toHaveCount(0);
});

for (const status of [401, 403, 404, 410])
  test(`teacher reply ${status} clears private draft and hides protected legacy data`, async ({
    page,
  }) => {
    await setup(page, 'guru', (request) =>
      request.method() === 'PATCH' && request.url().includes('/messages/')
        ? { status, body: { error: 'Akses pesan dicabut.' } }
        : null,
    );
    await nav(page, 'g-masuk');
    await page.locator('#rp').fill('PRIVATE_DRAFT_PHASE08');
    await page.getByRole('button', { name: 'Kirim balasan', exact: true }).click();
    await expect(page.locator('#rp')).toHaveCount(0);
    await expect(page.locator('#root')).not.toContainText('PRIVATE_DRAFT_PHASE08');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    if (status !== 401) {
      await page.getByRole('button', { name: 'Periksa akses data', exact: true }).click();
      await expect(page.locator('#rp')).toHaveValue('');
    } else await expect(page.locator('[data-session-unavailable]')).toBeVisible();
  });

test('role/account/school changes clear staff drafts and admin filters', async ({ page }) => {
  let nextOwner = false;
  await setup(page, 'admin', async (request, api) => {
    if (request.url().endsWith('/api/state') && nextOwner) {
      const r = await api(request.url());
      r.body.user = {
        ...r.body.user,
        id: 'admin-2',
        email: 'other@preview.test',
        schoolId: 'school-2',
      };
      return r;
    }
  });
  await nav(page, 'a-pengguna');
  await page.locator('.mw [name=search]').fill('PRIVATE_SEARCH');
  nextOwner = true;
  await page.evaluate(async () => {
    await (await import('/src/services/sync.js')).refreshData();
    (await import('/src/app/navigation.js')).renderApp();
  });
  await expect(page.locator('.mw [name=search]')).toHaveValue('');
  await expect(page.locator('#root')).not.toContainText('PRIVATE_SEARCH');
  await page.evaluate(async () => {
    const { appState } = await import('/src/app/state.js');
    appState.user = { ...appState.user, role: 'guru', id: 'teacher-other' };
    appState.view = 'g-akun';
    (await import('/src/app/navigation.js')).renderApp();
  });
  await page.locator('#an').fill('PRIVATE_TEACHER_DRAFT');
  await page.evaluate(async () => {
    const { appState } = await import('/src/app/state.js');
    appState.user = { ...appState.user, id: 'teacher-next', schoolId: 'next-school' };
    (await import('/src/app/navigation.js')).renderApp();
  });
  await expect(page.locator('#an')).not.toHaveValue('PRIVATE_TEACHER_DRAFT');
});

test('empty teacher states are supportive and proposal data remains distinct', async ({ page }) => {
  await setup(page, 'guru', undefined, true);
  await expect(page.locator('.mw-priority')).toContainText('Siap mendampingi hari ini');
  for (const view of [
    'g-masuk',
    'g-kelas',
    'g-refl',
    'g-tl',
    'g-konten',
    'g-jadwal',
    'g-pengingat',
  ]) {
    await nav(page, view);
    await expect(page.locator('.mw')).toContainText(/Belum ada/);
  }
  await nav(page, 'g-rekap');
  await expect(page.locator('.mw')).toContainText('73.3%');
});

test('admin loading/denial/retry never renders a false empty result', async ({ page }) => {
  let denied = true;
  await setup(page, 'admin', (request) =>
    request.url().includes('/admin/users?') && denied
      ? { status: 403, body: { error: 'Data pengguna tidak diizinkan.' } }
      : null,
  );
  await expect(page.locator('.mw .metric strong').nth(4)).toHaveText('—');
  await expect(page.locator('.mw .metric strong').first()).toHaveText('2');
  expect(
    await page
      .locator('.mw .chart text')
      .evaluateAll((labels) => labels.every((label) => label.getBBox().y >= 0)),
  ).toBe(true);
  await expect(page.locator('.mw')).toContainText(
    'Klasifikasi permintaan mendesak belum ditetapkan.',
  );
  await nav(page, 'a-pengguna');
  await expect(page.locator('.mw')).toContainText('Data pengguna tidak diizinkan.');
  await expect(page.locator('.mw .table-scroll')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Tambah pengguna', exact: true })).toBeDisabled();
  denied = false;
  await page.getByRole('button', { name: 'Coba lagi', exact: true }).click();
  await expect(page.locator('.mw .table-scroll')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tambah pengguna', exact: true })).toBeEnabled();
});

for (const status of [503, 418])
  test(`teacher state refresh ${status}: only allowed temporary failures retain read-only data`, async ({
    page,
  }) => {
    let failing = false;
    await setup(page, 'guru', (request) =>
      request.url().endsWith('/api/state') && failing
        ? { status, body: { error: 'Pemeriksaan data belum berhasil.' } }
        : null,
    );
    await nav(page, 'g-masuk');
    await page.locator('#rp').fill('Draft sebelum pemeriksaan data');
    page.on('dialog', (dialog) => dialog.accept());
    failing = true;
    await page.getByRole('button', { name: 'Perbarui data', exact: true }).click();
    if (status === 503) {
      await expect(page.locator('.mw')).toContainText(
        'Data terakhir belum diperbarui, hanya baca.',
      );
      await expect(page.locator('#rp')).toHaveValue('Draft sebelum pemeriksaan data');
      await expect(page.locator('#rp')).toBeDisabled();
      await expect(page.getByRole('button', { name: 'Kirim balasan', exact: true })).toBeDisabled();
      failing = false;
      await page.getByRole('button', { name: 'Perbarui data', exact: true }).click();
      await expect(page.locator('#rp')).toBeEnabled();
      await expect(page.locator('#rp')).toHaveValue('Draft sebelum pemeriksaan data');
    } else {
      await expect(page.locator('#rp')).toHaveCount(0);
      await expect(page.locator('.mw')).not.toContainText('Draft sebelum pemeriksaan data');
      failing = false;
      await page.getByRole('button', { name: 'Periksa akses data', exact: true }).click();
      await expect(page.locator('#rp')).toHaveValue('');
    }
  });

for (const role of ['admin', 'guru'])
  test(`${role}: item permission denial also discards cached collection handles before retry`, async ({
    page,
  }) => {
    let denied = false,
      temporary = false;
    await setup(page, role, (request) => {
      const path = new URL(request.url()).pathname;
      const item =
        role === 'admin'
          ? path.startsWith('/api/admin/users/')
          : path.startsWith('/api/appointments/');
      const collection =
        role === 'admin' ? path === '/api/admin/users' : path === '/api/appointments';
      if (item && request.method() === 'PATCH') {
        denied = true;
        return { status: 403, body: { error: 'Perubahan tidak diizinkan.' } };
      }
      if (collection && denied)
        return {
          status: temporary ? 503 : 403,
          body: {
            error: temporary ? 'Layanan terganggu setelah penolakan.' : 'Akses daftar dicabut.',
          },
        };
    });
    await nav(page, role === 'admin' ? 'a-pengguna' : 'g-jadwal');
    await page.evaluate(async (role) => {
      const { resource } = await import('/src/services/resources.js');
      const { adminQuery } = await import('/src/features/admin/admin-state.js');
      window.phase08OldHandle = resource(
        role === 'admin' ? '/admin/users?' + adminQuery() : '/appointments',
      );
    }, role);
    if (role === 'admin') {
      await page
        .locator('.mw tbody tr')
        .first()
        .getByRole('button', { name: 'Edit', exact: true })
        .click();
      await save(page);
    } else await page.getByRole('button', { name: 'Setujui', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('.mw')).toContainText('Akses daftar dicabut.');
    await expect(page.locator('.mw .table-scroll')).toHaveCount(0);
    expect(await page.evaluate(() => window.phase08OldHandle.data)).toBeNull();
    temporary = true;
    await page.getByRole('button', { name: 'Coba lagi', exact: true }).click();
    await expect(page.locator('.mw')).toContainText('Layanan terganggu setelah penolakan.');
    await expect(page.locator('.mw .table-scroll')).toHaveCount(0);
    await expect(page.locator('.mw')).not.toContainText('Siswa Pratinjau');
  });

test('staff access denial prevents old reminder data reopening a modal or writing fired state', async ({
  page,
}) => {
  await page.clock.install();
  const { requests } = await setup(page, 'guru', (request) =>
    request.method() === 'PUT' && new URL(request.url()).pathname === '/api/school'
      ? { status: 403, body: { error: 'Akses sekolah dicabut.' } }
      : null,
  );
  await page.evaluate(async () => {
    const { appState } = await import('/src/app/state.js');
    const { localDate } = await import('/src/lib/study.js');
    const now = new Date();
    appState.remindersEnabled = true;
    appState.db.guruReminders = [
      {
        id: 999,
        student: 'PRIVATE_TEACHER_ALARM',
        topic: 'PRIVATE_REMINDER',
        date: localDate(now),
        time:
          String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0'),
        fired: false,
      },
    ];
    const { requestApi } = await import('/src/services/api.js');
    await requestApi('/school', { method: 'PUT', body: {} }).catch(() => {});
    const { triggerSystemAlert } = await import('/src/features/reminders/reminders.js');
    triggerSystemAlert('Pengingat', 'PRIVATE_TEACHER_ALARM');
  });
  await page.clock.fastForward(16000);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('#root')).not.toContainText('PRIVATE_TEACHER_ALARM');
  expect(
    await page.evaluate(
      async () => (await import('/src/app/state.js')).appState.db.guruReminders[0].fired,
    ),
  ).toBe(false);
  expect(requests.filter((r) => r.path === '/api/school' && r.method === 'PUT')).toHaveLength(1);
});

test('marking a consultation in progress retains its unsent reply and uses the new server revision', async ({
  page,
}) => {
  const { requests } = await setup(page, 'guru');
  await nav(page, 'g-masuk');
  await page.locator('#rp').fill('Balasan yang masih dikerjakan');
  await page.getByRole('button', { name: 'Tandai Diproses', exact: true }).click();
  await expect(page.locator('.mw-message-detail')).toContainText('Diproses');
  await expect(page.locator('#rp')).toHaveValue('Balasan yang masih dikerjakan');
  await page.getByRole('button', { name: 'Kirim balasan', exact: true }).click();
  await expect(page.locator('.toast')).toContainText('Balasan terkirim.');
  const writes = requests.filter(
    (r) => r.path.startsWith('/api/messages/') && r.method === 'PATCH',
  );
  expect(writes.map((r) => r.body)).toEqual([
    { revision: 0, reply: '', status: 'Diproses' },
    { revision: 1, reply: 'Balasan yang masih dikerjakan', status: 'Selesai' },
  ]);
});

// Phase 08.1: targeted presentation refinements with the same isolated transport.
for (const role of ['admin', 'guru'])
  test(`08.1 ${role}: representative widths retain ID/EN content, controls and local overflow only`, async ({
    page,
  }) => {
    test.setTimeout(180000);
    await setup(page, role);
    const views =
      role === 'admin'
        ? ['a-pengguna', 'a-ringkasan', 'a-laporan', 'a-siswa', 'a-audit']
        : ['g-dasbor', 'g-kelas', 'g-masuk', 'g-kebutuhan'];
    for (const width of [1440, 1280, 768, 390, 360, 320]) {
      await page.setViewportSize({
        width,
        height: width === 768 ? 1024 : width >= 1280 ? 900 : 844,
      });
      for (const language of ['id', 'en']) {
        await page.locator(`[data-language=${language}]:visible`).first().click();
        for (const view of views) {
          await nav(page, view);
          await expect(page.locator('.mw h1')).toBeVisible();
          if (width < 768 && (await page.locator('.mw-filter-panel').count()))
            await expect(page.locator('.mw-filter-panel')).not.toHaveAttribute('open', '');
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            `${width}/${view}/${language}`,
          ).toBe(true);
          if (view === 'a-pengguna') {
            if (width < 768)
              expect(
                await page
                  .locator('.mw-user-table')
                  .evaluate((table) => table.scrollWidth <= table.clientWidth),
              ).toBe(true);
            await expect(
              page
                .locator('.mw-user-table tbody tr')
                .first()
                .getByRole('button', { name: 'Edit', exact: true }),
            ).toBeVisible();
          }
          if (view === 'g-kelas' && width === 768)
            expect(
              await page
                .locator('.mw-class-table')
                .evaluate((table) => table.scrollWidth <= table.clientWidth),
            ).toBe(true);
        }
      }
    }
  });

test('08.1 mobile user cards retain long identities, pagination, single callbacks and self-protection', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const fullName = 'Nama Lengkap Siswa dengan Keterangan Keluarga yang Panjang';
  const email = 'nama.siswa.dengan.alamat.yang.sangat.panjang@sekolah-contoh.example';
  const { requests } = await setup(page, 'admin', async (request, api) => {
    if (request.method() === 'GET' && new URL(request.url()).pathname === '/api/admin/users') {
      const result = await api(request.url());
      const student = result.body.items.find((item) => item.role === 'siswa');
      if (student) Object.assign(student, { name: fullName, email });
      return result;
    }
  });
  await nav(page, 'a-pengguna');
  const card = page.getByRole('row').filter({ hasText: email });
  await expect(card).toContainText(fullName);
  await expect(card).toContainText('Siswa');
  await expect(card).toContainText('X-1');
  await expect(card.getByRole('button', { name: 'Edit', exact: true })).toHaveCount(1);
  await expect(card.getByRole('button', { name: 'Nonaktifkan', exact: true })).toBeEnabled();
  await expect(
    page
      .getByRole('row')
      .filter({ hasText: 'admin@preview.test' })
      .getByRole('button', { name: 'Nonaktifkan', exact: true }),
  ).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Berikutnya', exact: true })).toBeVisible();
  expect(await card.evaluate((row) => row.scrollWidth <= row.clientWidth)).toBe(true);
  page.once('dialog', (dialog) => dialog.accept());
  await card.getByRole('button', { name: 'Nonaktifkan', exact: true }).click();
  await expect(card.getByRole('button', { name: 'Aktifkan', exact: true })).toBeVisible();
  expect(
    requests.filter(
      (request) => request.method === 'PATCH' && request.path.includes('/admin/users/'),
    ),
  ).toHaveLength(1);
  await card.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(page.locator('#resource-form [name=name]')).toHaveValue(fullName);
});

for (const role of ['siswa', 'guru', 'admin'])
  test(`08.1 ${role} user form presents contextual fields and preserves POST contract`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    const { requests } = await setup(page, 'admin');
    await nav(page, 'a-pengguna');
    await page.getByRole('button', { name: 'Tambah pengguna', exact: true }).click();
    const form = page.locator('#resource-form');
    await expect(form.locator('[name=schoolId]')).toHaveValue('');
    await expect(form.locator('[name=schoolId] option').first()).toHaveText('Pilih sekolah');
    await form.locator('[name=role]').selectOption(role);
    if (role === 'admin') {
      await expect(form.locator('[name=schoolId] option')).toHaveCount(1);
      await expect(form.locator('[name=schoolId]')).toHaveValue('');
    } else {
      await expect(form.locator('[name=schoolId]')).toHaveValue('');
      await form.locator('[name=schoolId]').selectOption('school-1');
    }
    if (role === 'siswa') {
      await expect(form.locator('[name=cls]')).toBeVisible();
      await expect(form.locator('[name=nip]')).toBeHidden();
      await form.locator('[name=cls]').fill('X-1');
    } else if (role === 'guru') {
      await expect(form.locator('[name=cls]')).toBeHidden();
      await expect(form.locator('[name=nip]')).toBeVisible();
      await form.locator('[name=nip]').fill('NIP-CONTOH');
    } else {
      await expect(form.locator('[name=cls]')).toBeHidden();
      await expect(form.locator('[name=nip]')).toBeHidden();
    }
    await form.locator('[name=name]').fill('Akun contoh');
    await form.locator('[name=email]').fill(`${role}.baru@preview.test`);
    await form.locator('[name=password]').fill('preview123');
    expect(
      await form
        .locator('[name=password]')
        .evaluate((field) => field.closest('[data-staff-draft]')),
    ).toBeNull();
    await save(page);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(requests.find((r) => r.path === '/api/admin/users' && r.method === 'POST').body).toEqual(
      {
        name: 'Akun contoh',
        email: `${role}.baru@preview.test`,
        role,
        schoolId: role === 'admin' ? '' : 'school-1',
        cls: role === 'siswa' ? 'X-1' : '',
        nip: role === 'guru' ? 'NIP-CONTOH' : '',
        password: 'preview123',
      },
    );
  });

test('08.1 mobile filter separates applied summary from draft and keeps closed state through delayed refresh', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let hold = false,
    release;
  const pending = new Promise((resolve) => {
    release = resolve;
  });
  const { requests } = await setup(page, 'admin', async (request, api) => {
    if (
      hold &&
      request.method() === 'GET' &&
      new URL(request.url()).pathname === '/api/admin/users'
    ) {
      await pending;
      return api(request.url());
    }
  });
  await nav(page, 'a-pengguna');
  const panel = page.locator('.mw-filter-panel');
  const summary = panel.locator('summary');
  await expect(panel).not.toHaveAttribute('open', '');
  await summary.click();
  await page.locator('.mw [name=search]').fill('siswa@preview.test');
  await summary.click();
  await expect(summary).not.toContainText('siswa@preview.test');
  expect(
    requests
      .filter((r) => r.path === '/api/admin/users')
      .every((r) => !r.query.includes('search=')),
  ).toBe(true);
  hold = true;
  await page.getByRole('button', { name: 'Perbarui data', exact: true }).click();
  release();
  await expect(page.locator('.mw-user-table')).toBeVisible();
  await expect(panel).not.toHaveAttribute('open', '');
  await summary.click();
  await expect(page.locator('.mw [name=search]')).toHaveValue('siswa@preview.test');
  await page.locator('.mw [name=search]').focus();
  await rerender(page);
  await expect(page.locator('.mw [name=search]')).toBeFocused();
  await page.getByRole('button', { name: 'Terapkan', exact: true }).click();
  await expect(summary).toContainText('siswa@preview.test');
  await summary.click();
  await expect(page.locator('.mw [name=search]')).toBeHidden();
  await rerender(page);
  await expect(page.locator('.mw [name=search]')).not.toBeFocused();
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.mw [name=search]')).toBeVisible();
  await expect(page.locator('.mw [name=search]')).toHaveValue('siswa@preview.test');
  await expect(page.locator('.mw-user-table')).toContainText('siswa@preview.test');
  expect(requests.filter((r) => r.path === '/api/admin/users').at(-1).query).toContain(
    'search=siswa%40preview.test',
  );
});

test('08.1 teacher compact filters preserve class and period draft until explicit submit', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { requests } = await setup(page, 'guru');
  await nav(page, 'g-kebutuhan');
  const panel = page.locator('.mw-filter-panel'),
    summary = panel.locator('summary');
  await summary.click();
  await page.locator('.mw [name=classroom]').selectOption('X-1');
  await page.locator('.mw [name=from]').fill('2026-01-01');
  await summary.click();
  await expect(summary).toContainText('Semua kelas');
  await expect(summary).not.toContainText('2026-01-01');
  await rerender(page);
  await summary.click();
  await expect(page.locator('.mw [name=classroom]')).toHaveValue('X-1');
  await expect(page.locator('.mw [name=from]')).toHaveValue('2026-01-01');
  expect(
    requests
      .filter((r) => r.path === '/api/teacher/needs')
      .every((r) => !r.query.includes('classroom=X-1')),
  ).toBe(true);
  await page.getByRole('button', { name: 'Tampilkan', exact: true }).click();
  await expect(summary).toContainText('X-1');
  await expect(summary).toContainText('2026-01-01');
  expect(requests.filter((r) => r.path === '/api/teacher/needs').at(-1).query).toContain(
    'classroom=X-1',
  );
});

test('08.1 mobile chart thins labels but exposes full ordered dates and zero/null values', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const items = Array.from({ length: 31 }, (_, i) => ({
    date: `2026-01-${String(i + 1).padStart(2, '0')}`,
    count: i === 1 ? null : i,
  }));
  await setup(page, 'admin', async (request, api) => {
    if (new URL(request.url()).pathname === '/api/admin/summary') {
      const r = await api(request.url());
      r.body.activity = items;
      return r;
    }
  });
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('.chart rect')).toHaveCount(31);
  await expect(page.locator('.mw-chart-tick')).toHaveCount(4);
  expect(
    await page
      .locator('.mw-chart-tick text:last-child')
      .evaluateAll((labels) =>
        labels.every(
          (label, i) =>
            !i || labels[i - 1].getBoundingClientRect().right < label.getBoundingClientRect().left,
        ),
      ),
  ).toBe(true);
  await page.locator('.mw-chart-data summary').click();
  const rows = page.locator('.mw-chart-data tbody tr');
  await expect(rows).toHaveCount(31);
  await expect(rows.first()).toContainText('2026-01-01');
  await expect(rows.first().locator('td').last()).toHaveText('0');
  await expect(rows.nth(1).locator('td').last()).toHaveText('\u2014');
  await expect(rows.last()).toContainText('2026-01-31');
  await expect(rows.last().locator('td').last()).toHaveText('30');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('08.1 mobile inbox actions are reachable after actual scroll and reduced viewport without losing draft', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { requests } = await setup(page, 'guru');
  await nav(page, 'g-masuk');
  await page.locator('.mw-message-select').first().click();
  await expect(page.locator('#message-title')).toBeFocused();
  await page.locator('#rp').fill('Draft tetap utuh ketika layar diperkecil.');
  await page.setViewportSize({ width: 390, height: 470 });
  for (const name of ['Kirim balasan', 'Tandai Diproses']) {
    const button = page.getByRole('button', { name, exact: true });
    await button.scrollIntoViewIfNeeded();
    expect(
      await button.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === el;
      }),
    ).toBe(true);
    const box = await button.boundingBox(),
      navBox = await page.locator('.cp-bottom-nav').boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(navBox.y);
  }
  await page.getByRole('button', { name: 'Tandai Diproses', exact: true }).click();
  await expect(page.locator('#rp')).toHaveValue('Draft tetap utuh ketika layar diperkecil.');
  expect(requests.find((r) => r.method === 'PATCH' && r.path.includes('/messages/')).body).toEqual({
    revision: 0,
    reply: '',
    status: 'Diproses',
  });
  await page.locator('.mw-inbox-back').click();
  await expect(page.locator('.mw-message-select').first()).toBeFocused();
  await page.locator('.mw-message-select').first().click();
  await expect(page.locator('#rp')).toHaveValue('Draft tetap utuh ketika layar diperkecil.');
});

test('08.1 compact footer preserves every credit and touch target on student, staff and public pages', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const api = createStaffWorkspacePreview('siswa');
  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const result = await api(req.url(), {
      method: req.method(),
      body: req.postData() || undefined,
    });
    await route.fulfill({
      status: result.status,
      contentType: 'application/json',
      body: JSON.stringify(result.body),
    });
  });
  await page.goto('/');
  await expect(page.locator('[data-student-workspace], .cp-dashboard')).toBeVisible();
  const footer = page.locator('.work-footer');
  await expect(footer).toContainText('Time to Study');
  await expect(footer).toContainText('UIN Raden Intan Lampung');
  await expect(footer).toContainText('Created by');
  await expect(footer).toContainText('Konsep, proposal dan HTML awal');
  await expect(footer).toContainText('Dokumentasi atribusi');
  await expect(footer).toContainText('Hak atas kontribusi');
  await expect(footer).toContainText('Versi');
  for (const link of await footer.locator('nav a').all())
    expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await footer.getByRole('link', { name: 'Tentang Karya & Kontribusi', exact: true }).click();
  await expect(page.locator('h1')).toContainText('Karya');
  await expect(page.locator('.work-footer')).toContainText('Konsep, proposal dan HTML awal');
  await page
    .locator('.work-footer')
    .getByRole('link', { name: 'Ketentuan Penggunaan', exact: true })
    .click();
  await expect(page.locator('h1')).toContainText('Ketentuan');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
