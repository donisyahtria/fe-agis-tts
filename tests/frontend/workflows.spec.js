/** Skenario perilaku antarmuka dengan layanan tiruan terisolasi. Bukan pengujian backend produksi. */
import { test, expect } from '@playwright/test';
import { createPreviewApi } from '../../dev/preview-api.js';
import { readFile } from 'node:fs/promises';
async function setup(page, role, override) {
  const api = createPreviewApi(role),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const response =
      (await override?.(request, api)) ||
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
  return errors;
}
const nav = (page, view) => page.locator(`[data-route="${view}"]:visible`).first().click();
const save = (page) =>
  page.locator('#resource-form').getByRole('button', { name: 'Simpan', exact: true }).click();

test('navbar publik membuka pilihan login siswa/guru tanpa menu fitur atau admin', async ({
  page,
}) => {
  const errors = await setup(page, 'public');
  await expect(page.locator('#sync-status')).toContainText('Siap digunakan');
  const navbar = page.getByRole('navigation', { name: 'Navigasi utama' });
  await expect(navbar.getByRole('button')).toHaveText(['ID', 'EN', 'Login']);
  await navbar.getByRole('button', { name: 'Login', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Masuk sebagai', exact: true });
  await expect(dialog.locator('[data-route]')).toHaveCount(2);
  await expect(dialog).not.toContainText('Admin');
  await dialog.locator('[data-route="login-siswa"]').click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: 'Masuk sebagai Siswa', exact: false }),
  ).toBeVisible();
  await navbar.getByRole('button', { name: 'Login', exact: true }).click();
  await dialog.locator('[data-route="login-guru"]').click();
  await expect(
    page.getByRole('heading', { name: 'Masuk sebagai Guru BK', exact: false }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test('guru hanya masuk dengan akun admin; siswa tetap memiliki formulir daftar dalam ID dan EN', async ({
  page,
}) => {
  const errors = await setup(page, 'public');
  await expect(page.locator('#sync-status')).toContainText('Siap digunakan');
  await nav(page, 'login-guru');
  await expect(page.locator('.auth .seg')).toHaveCount(0);
  await expect(page.locator('#invite')).toHaveCount(0);
  await expect(
    page.getByText('Belum punya akun? Hubungi admin untuk mendapatkan akun Guru BK.'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await expect(
    page.getByText('Need an account? Contact an administrator to get a counselor account.'),
  ).toBeVisible();
  await expect(
    page.locator('.auth').getByRole('button', { name: 'Sign In', exact: true }),
  ).toHaveCount(1);
  await nav(page, 'login-siswa');
  await page.locator('.seg button').last().click();
  await expect(page.locator('#nm')).toBeVisible();
  await expect(page.locator('#schoolId')).toBeVisible();
  await expect(page.locator('#pw2')).toBeVisible();
  await expect(page.locator('#ag')).toBeVisible();
  expect(errors).toEqual([]);
});

test('popup login mendukung Escape, bahasa Inggris dan layar 320 piksel', async ({ page }) => {
  const errors = await setup(page, 'public');
  await expect(page.locator('#sync-status')).toContainText('Siap digunakan');
  await page.setViewportSize({ width: 320, height: 740 });
  const navbar = page.getByRole('navigation', { name: 'Navigasi utama' });
  const language = await navbar.locator('.lang-sw').boundingBox();
  const loginBounds = await navbar
    .getByRole('button', { name: 'Login', exact: true })
    .boundingBox();
  expect(
    Math.abs(language.y + language.height / 2 - (loginBounds.y + loginBounds.height / 2)),
  ).toBeLessThan(2);
  const login = page.getByRole('button', { name: 'Login', exact: true });
  await login.click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(login).toBeFocused();
  await page.getByRole('button', { name: 'EN', exact: true }).first().click();
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Sign in as', exact: true });
  await expect(dialog.getByRole('button', { name: /^Student/ })).toBeVisible();
  await expect(dialog.getByRole('button', { name: /^Counselor/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  expect(errors).toEqual([]);
});

test('URL admin dapat dibuka langsung dan direfresh; login lalu logout kembali ke beranda', async ({
  page,
}) => {
  const errors = await setup(page, 'public');
  await page.goto('/admin/login');
  await expect(page.getByRole('heading', { name: 'Masuk Admin Pusat', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Masuk Admin Pusat', exact: true })).toBeVisible();
  await page.locator('.top .logo').click();
  await expect(page).toHaveURL(/\/$/);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Masuk Admin Pusat', exact: true })).toBeVisible();
  await page.locator('#em').fill('admin@preview.test');
  await page.locator('#pw').fill('preview123');
  await page.locator('.auth').getByRole('button', { name: 'Masuk', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Ringkasan Admin Pusat', exact: true }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole('button', { name: 'Keluar', exact: false }).first().click();
  await expect(page.getByRole('button', { name: 'Login', exact: true })).toBeVisible();
  await page.goto('/admin/login/');
  await expect(page.getByRole('heading', { name: 'Masuk Admin Pusat', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('admin mengelola lampiran materi per sekolah dan topik', async ({ page }) => {
  const errors = await setup(page, 'admin');
  await nav(page, 'a-materi');
  await page.getByRole('button', { name: 'Tambah lampiran', exact: true }).click();
  const form = page.locator('#resource-form');
  await form.locator('[name=title]').fill('Dokumen latihan admin');
  await form.locator('[name=url]').fill('https://example.org/latihan.pdf');
  await save(page);
  await expect(
    page.getByRole('cell', { name: 'Dokumen latihan admin', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await form.locator('[name=title]').fill('Video strategi belajar');
  await form.locator('[name=type]').selectOption('video');
  await form.locator('[name=url]').fill('https://example.org/video');
  await save(page);
  await expect(
    page.getByRole('cell', { name: 'Video strategi belajar', exact: true }),
  ).toBeVisible();
  await page.locator('[name=materialSchool]').selectOption('school-2');
  await expect(page.getByRole('cell', { name: 'Video strategi belajar', exact: true })).toHaveCount(
    0,
  );
  await page.locator('[name=materialTopic]').selectOption('8');
  await page.getByRole('button', { name: 'Tambah lampiran', exact: true }).click();
  await form.locator('[name=type]').selectOption('note');
  await form.locator('[name=title]').fill('Catatan sekolah kedua');
  await form.locator('[name=note]').fill('Hubungi guru BK bila membutuhkan pendampingan.');
  await save(page);
  await expect(
    page.getByRole('cell', { name: 'Catatan sekolah kedua', exact: true }),
  ).toBeVisible();
  await page.reload();
  await nav(page, 'a-materi');
  await page.locator('[name=materialSchool]').selectOption('school-2');
  await page.locator('[name=materialTopic]').selectOption('8');
  await expect(
    page.getByRole('cell', { name: 'Catatan sekolah kedua', exact: true }),
  ).toBeVisible();
  await page.locator('[name=materialSchool]').selectOption('school-1');
  await page.locator('[name=materialTopic]').selectOption('0');
  await expect(
    page.getByRole('cell', { name: 'Video strategi belajar', exact: true }),
  ).toBeVisible();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Hapus', exact: true }).click();
  await expect(page.getByRole('cell', { name: 'Video strategi belajar', exact: true })).toHaveCount(
    0,
  );
  await page.getByRole('button', { name: 'EN', exact: true }).first().click();
  await expect(
    page.getByRole('heading', { name: 'Manage Learning Materials', exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test('guru tidak mendapat menu panduan; akses siswa hanya-baca lampiran admin', async ({
  page,
}) => {
  const errors = await setup(page, 'guru');
  await expect(page.locator('[data-route="panduan"]:visible')).toHaveCount(0);
  expect(
    await page.evaluate(async () =>
      (await import('/src/app/access.js')).canOpen('panduan', 'guru'),
    ),
  ).toBe(false);
  await page.goto('/');
  const studentErrors = await setup(page, 'siswa', async (request, api) => {
    if (new URL(request.url()).pathname !== '/api/state') return;
    const response = await api(request.url());
    response.body.db.guideAttachments = {
      0: [
        {
          id: 1,
          type: 'file',
          title: 'Materi dari admin',
          url: 'https://example.org/materi.pdf',
          note: '',
        },
      ],
    };
    return response;
  });
  await nav(page, 'panduan');
  await page.getByRole('button', { name: 'Jelajahi Panduan', exact: true }).first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Materi dari admin', { exact: true })).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Buka Tautan', exact: true })).toHaveAttribute(
    'href',
    'https://example.org/materi.pdf',
  );
  await expect(dialog.locator('input,select,.plus-circle')).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: /Tambah|Hapus|Simpan Lampiran/ })).toHaveCount(0);
  expect(errors).toEqual([]);
  expect(studentErrors).toEqual([]);
});

test('sembilan panduan memiliki ilustrasi dan PDF nyata dalam dua bahasa', async ({ page }) => {
  test.setTimeout(90000);
  const errors = await setup(page, 'siswa');
  await nav(page, 'panduan');
  for (const language of ['id', 'en']) {
    if (language === 'en')
      await page.getByRole('button', { name: 'EN', exact: true }).first().click();
    for (let i = 0; i < 9; i++) {
      await page
        .getByRole('button', {
          name: language === 'id' ? 'Jelajahi Panduan' : 'Explore Guide',
          exact: true,
        })
        .nth(i)
        .click();
      const figure = page.locator('.guide-visual img');
      await expect(figure).toBeVisible();
      await expect
        .poll(() => figure.evaluate((img) => img.complete && img.naturalWidth > 0))
        .toBe(true);
      const link = page.locator('.modal a[download]'),
        href = await link.getAttribute('href');
      expect(href).toContain(`-${language}.pdf`);
      const pdf = await page.request.get(href);
      expect(pdf.status()).toBe(200);
      expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-');
      await page
        .locator('.modal')
        .getByRole('button', { name: language === 'id' ? 'Tutup' : 'Close', exact: true })
        .click();
    }
  }
  expect(errors).toEqual([]);
});

for (const [role, views] of [
  ['admin', ['a-ringkasan', 'a-sekolah', 'a-pengguna', 'a-laporan', 'a-audit', 'a-panduan']],
  ['guru', ['g-dasbor', 'g-kelas', 'g-masuk', 'g-jadwal', 'g-pertanyaan', 'g-kebutuhan']],
  ['siswa', ['beranda', 'target-harian', 'kenali', 'refleksi', 'jadwal-bk', 'privasi']],
])
  test(`halaman ${role} dapat dinavigasi di ponsel tanpa overflow halaman`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 390, height: 844 });
    const errors = await setup(page, role);
    for (const view of views) {
      await nav(page, view);
      await expect(page.getByRole('main').getByRole('heading').first()).toBeVisible();
      await expect(page.locator('.notice').filter({ hasText: 'Memuat data' })).toHaveCount(0);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        view,
      ).toBe(true);
    }
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);
    expect(errors).toEqual([]);
  });

test('dasbor guru menghitung janji aktif dari resource janji, bukan pengingat manual', async ({
  page,
}) => {
  const errors = await setup(page, 'guru');
  const card = page
    .locator('.card')
    .filter({ has: page.getByText('Janji BK aktif', { exact: true }) });
  await expect(card.getByRole('heading', { level: 2 })).toHaveText('1');
  expect(errors).toEqual([]);
});

test('membuka halaman jadwal mengambil pengajuan baru setelah snapshot dasbor', async ({
  page,
}) => {
  let reads = 0;
  const errors = await setup(page, 'guru', async (request, api) => {
    if (request.method() === 'GET' && new URL(request.url()).pathname === '/api/appointments') {
      const response = await api(request.url(), { method: 'GET' });
      reads++;
      if (reads === 1 || reads >= 4) response.body.items = [];
      return response;
    }
  });
  const card = page
    .locator('.card')
    .filter({ has: page.getByText('Janji BK aktif', { exact: true }) });
  await expect(card.getByRole('heading', { level: 2 })).toHaveText('0');
  await nav(page, 'g-jadwal');
  await expect(page.getByRole('button', { name: 'Setujui', exact: true })).toBeVisible();
  expect(reads).toBe(2);
  await nav(page, 'g-dasbor');
  await expect(card.getByRole('heading', { level: 2 })).toHaveText('1');
  await page.getByRole('button', { name: 'Perbarui data', exact: true }).click();
  await expect(card.getByRole('heading', { level: 2 })).toHaveText('0');
  expect(reads).toBe(4);
  expect(errors).toEqual([]);
});

test('admin menambah sekolah/pengguna, mencari data, dan mencatat pemeriksaan', async ({
  page,
}) => {
  const errors = await setup(page, 'admin');
  await expect(page.getByRole('heading', { name: 'Ringkasan Admin Pusat' })).toBeVisible();
  await nav(page, 'a-sekolah');
  await page.getByRole('button', { name: 'Tambah sekolah', exact: true }).click();
  await page.locator('[name=name]').fill('Sekolah Uji Frontend');
  await page.locator('[name=code]').fill('FE-TEST');
  await save(page);
  await expect(page.getByRole('cell').filter({ hasText: 'Sekolah Uji Frontend' })).toBeVisible();
  await nav(page, 'a-pengguna');
  await page.getByRole('button', { name: 'Tambah pengguna', exact: true }).click();
  await page.locator('#resource-form [name=name]').fill('Siswa Baru');
  await page.locator('#resource-form [name=email]').fill('baru@preview.test');
  await page
    .locator('#resource-form [name=schoolId]')
    .selectOption({ label: 'Sekolah Uji Frontend' });
  await page.locator('#resource-form [name=cls]').fill('X-2');
  await page.locator('#resource-form [name=password]').fill('preview123');
  await save(page);
  await page.locator('[name=search]').fill('baru@preview.test');
  await page.getByRole('button', { name: 'Terapkan', exact: true }).click();
  await expect(page.getByRole('cell').filter({ hasText: 'baru@preview.test' })).toBeVisible();
  await expect(page.getByRole('cell').filter({ hasText: 'admin@preview.test' })).toHaveCount(0);
  await nav(page, 'a-panduan');
  await page.getByRole('button', { name: 'Catat hasil', exact: true }).first().click();
  await page.locator('#resource-form [name=status]').selectOption('passed');
  await page
    .locator('#resource-form [name=note]')
    .fill('Diperiksa melalui uji frontend terisolasi.');
  await save(page);
  await expect(page.getByRole('button', { name: 'Lulus', exact: true })).toBeVisible();
  await nav(page, 'a-audit');
  await expect(page.getByRole('cell', { name: 'POST pengguna', exact: true })).toBeVisible();
  await nav(page, 'a-laporan');
  await expect(page.getByRole('heading', { name: 'Laporan Layanan BK' })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Sekolah Uji Frontend', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('draft pencarian admin bertahan ketika resource sekolah terlambat', async ({ page }) => {
  let releaseSchools;
  const schoolsReady = new Promise((resolve) => (releaseSchools = resolve));
  const errors = await setup(page, 'admin', async (request, api) => {
    if (new URL(request.url()).pathname === '/api/admin/schools') {
      await schoolsReady;
      return api(request.url());
    }
  });
  await nav(page, 'a-pengguna');
  // Simulasikan request sekolah yang mulai ketika halaman pengguna sudah aktif.
  await page.evaluate(async () => {
    const { invalidateResources } = await import('/src/services/resources.js');
    const { renderApp } = await import('/src/app/navigation.js');
    invalidateResources();
    renderApp();
  });
  await expect(
    page.getByRole('heading', { name: 'Manajemen Pengguna', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('cell').filter({ hasText: 'admin@preview.test' })).toBeVisible();
  await page.locator('[name=search]').fill('admin@preview.test');
  releaseSchools();
  await expect(page.locator('[name=search]')).toHaveValue('admin@preview.test');
  expect(errors).toEqual([]);
});
test('siswa menyimpan target/evaluasi dan jadwal akhir pekan, lalu ditolak halaman admin', async ({
  page,
}) => {
  const errors = await setup(page, 'siswa');
  await nav(page, 'target-harian');
  await page.getByRole('button', { name: 'Tambah target', exact: true }).click();
  await page.locator('#resource-form [name=text]').fill('Belajar 15 menit');
  await save(page);
  await expect(page.getByText('Belajar 15 menit', { exact: true })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Belajar 15 menit', exact: true }).check();
  await expect(page.getByRole('checkbox', { name: 'Belajar 15 menit', exact: true })).toBeChecked();
  await page.getByRole('button', { name: 'Tambah blok waktu', exact: true }).click();
  await page.locator('#resource-form [name=day]').selectOption('7');
  await page.locator('#resource-form [name=text]').fill('Latihan hari Minggu');
  await save(page);
  await expect(page.getByRole('cell', { name: 'Minggu', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Isi evaluasi', exact: true }).click();
  await page.locator('#resource-form [name=worked]').fill('Berhasil mulai lebih awal');
  await page.locator('#resource-form [name=next]').fill('Ulangi besok');
  await save(page);
  await expect(
    page.locator('summary').filter({ hasText: 'Berhasil mulai lebih awal' }),
  ).toBeVisible();
  await page.reload();
  await nav(page, 'target-harian');
  await expect(page.getByText('Belajar 15 menit', { exact: true })).toBeVisible();
  await page.evaluate(async () => {
    const { appState } = await import('/src/app/state.js');
    const { renderApp } = await import('/src/app/navigation.js');
    appState.view = 'a-pengguna';
    renderApp();
  });
  await expect(page.getByRole('heading', { name: 'Manajemen Pengguna' })).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await nav(page, 'target-harian');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  expect(errors).toEqual([]);
});
test('guru mengelola pertanyaan, membaca agregat, dan menyetujui jadwal', async ({ page }) => {
  const errors = await setup(page, 'guru');
  await nav(page, 'g-pertanyaan');
  await page.getByRole('button', { name: 'Tambah pertanyaan', exact: true }).click();
  await page
    .locator('#resource-form [name=textId]')
    .fill('Saya membagi tugas menjadi langkah kecil.');
  await page.locator('#resource-form [name=textEn]').fill('I break tasks into small steps.');
  await save(page);
  await expect(
    page.getByRole('cell').filter({ hasText: 'Saya membagi tugas menjadi langkah kecil.' }),
  ).toBeVisible();
  await nav(page, 'g-kebutuhan');
  await expect(page.getByText('15 respons dengan izin agregasi')).toBeVisible();
  await nav(page, 'g-jadwal');
  await page.getByRole('button', { name: 'Setujui', exact: true }).click();
  await expect(page.getByText('Disepakati', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Ubah jadwal', exact: true }).click();
  await page.locator('#resource-form [name=time]').fill('16:00');
  await save(page);
  await expect(page.getByText('Menunggu persetujuan', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'EN', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Counseling Appointments' })).toBeVisible();
  expect(errors).toEqual([]);
});
test('layanan tidak tersedia tidak menampilkan statistik nol atau keberhasilan palsu', async ({
  page,
}) => {
  const errors = await setup(page, 'admin', (request) =>
    request.url().includes('/admin/summary')
      ? { status: 503, body: { error: 'Layanan sementara tidak tersedia.' } }
      : null,
  );
  await expect(page.getByText('Layanan sementara tidak tersedia.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Unduh Excel', exact: true })).toBeDisabled();
  expect(await page.locator('.metric strong').allTextContents()).toEqual([
    '—',
    '—',
    '—',
    '—',
    '—',
    '—',
  ]);
  expect(errors).toEqual([]);
});

// Pilihan berbagi harus mengikuti form terakhir, termasuk setelah request pertama gagal.
test('retry konsultasi memakai pilihan lampiran terbaru dan isian tidak hilang', async ({
  page,
}) => {
  const sent = [];
  const errors = await setup(page, 'siswa', (request) => {
    if (request.url().endsWith('/api/messages') && request.method() === 'POST') {
      sent.push(request.postDataJSON());
      if (sent.length === 1) return { status: 503, body: { error: 'Gangguan sementara.' } };
    }
  });
  await nav(page, 'hubungi');
  await page.locator('#recipient').selectOption({ label: 'Guru Pratinjau' });
  await page.locator('#pm').fill('Bagaimana mengatur waktu?');
  await page.locator('#bs').check();
  await page.getByRole('button', { name: 'Kirim Pesan', exact: true }).click();
  await expect(page.getByText('Gangguan sementara.', { exact: true })).toBeVisible();
  await expect(page.locator('#pm')).toHaveValue('Bagaimana mengatur waktu?');
  await page.locator('#bs').uncheck();
  await page.getByRole('button', { name: 'Kirim Pesan', exact: true }).click();
  await expect(page.locator('.toast')).toContainText('Pesan terkirim');
  expect(sent.map((s) => s.shareReflection)).toEqual([true, false]);
  expect(errors).toEqual([]);
});

test('jawaban berversi dan izin agregasi tersimpan serta lembar latihan dapat diunduh', async ({
  page,
}) => {
  const errors = await setup(page, 'siswa');
  await nav(page, 'kenali');
  await expect(page.locator('fieldset')).toHaveCount(3);
  for (const field of await page.locator('fieldset').all())
    await field.getByRole('radio').nth(1).check();
  await page.locator('[name=allowAggregate]').check();
  await page.getByRole('button', { name: 'Simpan jawaban', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Satu kebiasaan yang bisa dilatih' }),
  ).toBeVisible();
  await page.reload();
  await nav(page, 'kenali');
  await expect(page.locator('[name=allowAggregate]')).toBeChecked();
  await nav(page, 'panduan');
  await page.getByRole('button', { name: 'Jelajahi Panduan', exact: true }).first().click();
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Unduh lembar latihan (.txt)', exact: true }).click();
  expect((await downloaded).suggestedFilename()).toBe('time-to-study-latihan-1-id.txt');
  await page.keyboard.press('Escape');
  await expect(page.locator('.modal')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('backend lama tetap dapat menyimpan planner dan tampil jujur saat fitur baru belum tersedia', async ({
  page,
}) => {
  const errors = await setup(page, 'siswa', async (request, api) => {
    if (request.url().endsWith('/api/state')) {
      const response = await api(request.url());
      response.body.capabilities = {};
      return response;
    }
    if (request.url().endsWith('/student/learning'))
      return { status: 404, body: { error: 'Belum tersedia.' } };
  });
  await nav(page, 'rencana');
  await page.locator('#nt').fill('Tugas kompatibel');
  await page.getByRole('button', { name: 'Simpan & Pasang Pengingat', exact: false }).click();
  await expect(page.locator('#sync-status')).toHaveText('Semua perubahan tersimpan');
  await page.reload();
  await nav(page, 'rencana');
  await expect(page.getByText('Tugas kompatibel', { exact: true })).toHaveCount(2);
  await nav(page, 'target-harian');
  await expect(
    page.getByText('Layanan fitur ini belum tersedia. Data belum dapat dimuat atau disimpan.', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tambah target', exact: true })).toBeDisabled();
  expect(errors).toEqual([]);
});

test('unduhan Excel menerima workbook dan menolak respons JSON', async ({ page }) => {
  const errors = await setup(page, 'admin');
  await nav(page, 'a-laporan');
  await page.route(/\/api\/admin\/reports\/export/, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true }),
    }),
  );
  await page.getByRole('button', { name: 'Unduh Excel', exact: true }).click();
  await expect(
    page.getByText('Format laporan tidak sesuai. File belum diunduh.', { exact: true }),
  ).toBeVisible();
  await page.unroute(/\/api\/admin\/reports\/export/);
  await page.route(/\/api\/admin\/reports\/export/, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      path: 'tests/fixtures/report.xlsx',
    }),
  );
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Unduh Excel', exact: true }).click();
  const file = await downloaded;
  expect(file.suggestedFilename()).toBe('time-to-study-laporan.xlsx');
  expect((await readFile(await file.path())).subarray(0, 2).toString()).toBe('PK');
  expect(errors).toEqual([]);
});

test('respons error berkode 200 tetap mempertahankan isian dan tidak mengaku berhasil', async ({
  page,
}) => {
  const errors = await setup(page, 'admin', (request) =>
    request.url().endsWith('/admin/schools') && request.method() === 'POST'
      ? { status: 200, body: { error: 'Penyimpanan belum dikonfirmasi.' } }
      : null,
  );
  await nav(page, 'a-sekolah');
  await page.getByRole('button', { name: 'Tambah sekolah', exact: true }).click();
  await page.locator('#resource-form [name=name]').fill('Isian belum tersimpan');
  await page.locator('#resource-form [name=code]').fill('BELUM');
  await save(page);
  await expect(page.locator('#resource-form [role=alert]')).toHaveText(
    'Penyimpanan belum dikonfirmasi.',
  );
  await expect(page.locator('#resource-form [name=name]')).toHaveValue('Isian belum tersimpan');
  await expect(page.locator('.toast').filter({ hasText: 'Perubahan tersimpan.' })).toHaveCount(0);
  expect(errors).toEqual([]);
});
