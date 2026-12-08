import { test, expect } from '@playwright/test';

test('siswa merencanakan belajar dan berkonsultasi dengan guru dari sesi berbeda', async ({
  browser,
}) => {
  test.setTimeout(90000);
  const stamp = Date.now();
  const studentContext = await browser.newContext();
  const teacherContext = await browser.newContext();
  const adminContext = await browser.newContext();
  // Persiapan akun guru melalui API admin; pendaftaran siswa tetap diuji lewat antarmuka.
  const origin = process.env.E2E_FRONTEND_PORT
    ? `http://localhost:${process.env.E2E_FRONTEND_PORT}`
    : 'http://localhost:5173';
  const adminLogin = await adminContext.request.post(origin + '/api/auth/login', {
    headers: { origin },
    data: { role: 'admin', email: 'admin-e2e@example.com', password: 'e2e-admin-only-123' },
  });
  expect(adminLogin.status()).toBe(200);
  const created = await adminContext.request.post(origin + '/api/admin/users', {
    headers: { origin },
    data: {
      role: 'guru',
      name: 'Guru Uji',
      email: `guru${stamp}@example.com`,
      password: 'teacher123',
      schoolId: 'school-default',
    },
  });
  expect(created.status()).toBe(201);
  const student = await studentContext.newPage();
  const teacher = await teacherContext.newPage();
  const errors = [];
  student.on('pageerror', (error) => {
    errors.push(error.message);
    console.log('Browser error:', error.message);
  });
  teacher.on('pageerror', (error) => errors.push(error.message));
  await student.goto('/');
  await expect(student.locator('#sync-status')).toContainText('Siap digunakan');
  await student.getByRole('button', { name: 'Jelajahi Panduan', exact: true }).first().click();
  await expect(student.locator('.modal')).toBeVisible();
  await student.locator('.modal').getByRole('button', { name: 'Tutup', exact: true }).click();
  await expect(student.locator('.modal')).toHaveCount(0);
  await student.getByRole('button', { name: 'EN', exact: true }).first().click();
  await expect(student.locator('html')).toHaveAttribute('lang', 'en');
  await student.getByRole('button', { name: 'ID', exact: true }).first().click();
  await student.locator('[data-route="login-siswa"]:visible').first().click();
  await student.getByRole('button', { name: 'Daftar', exact: true }).click();
  await student.locator('#nm').fill('Siswa Uji');
  await student.locator('#em').fill(`siswa${stamp}@example.com`);
  await student.locator('#pw').fill('student123');
  await student.locator('#pw2').fill('student123');
  await student.locator('#ag').check();
  await student.getByRole('button', { name: 'Daftar & Mulai Belajar' }).click();
  await expect(student.getByRole('heading', { level: 1 })).toContainText('Siswa Uji');
  await student.getByRole('button', { name: 'Perencana & Alarm', exact: false }).first().click();
  await student.locator('#goal').fill('Belajar sedikit setiap hari');
  await student.locator('#nt').click();
  await student.locator('#nt').fill('Latihan matematika');
  await student.getByRole('button', { name: 'Simpan & Pasang Pengingat' }).click();
  await expect(student.locator('#sync-status')).toHaveText('Semua perubahan tersimpan');
  await student.reload();
  await expect(student.locator('#sync-status')).toContainText('Terhubung');
  await student.locator('[data-route="rencana"]:visible').first().click();
  await expect(student.locator('#goal')).toHaveValue('Belajar sedikit setiap hari');
  await expect(student.getByText('Latihan matematika', { exact: true })).toHaveCount(2);
  await student.getByRole('checkbox', { name: 'Latihan matematika', exact: true }).check();
  await student.locator('.sw-week select').first().selectOption({ label: 'Belajar' });
  await expect(student.locator('#sync-status')).toHaveText('Semua perubahan tersimpan');
  await student.locator('[data-route="capaian"]:visible').first().click();
  await expect(student.getByRole('heading', { name: '100%', exact: true })).toBeVisible();
  await student.locator('[data-route="fokus"]:visible').first().click();
  const phoneDistraction = student.getByRole('checkbox', { name: 'HP', exact: true });
  await phoneDistraction.check();
  await expect(phoneDistraction).toBeChecked();
  await student.locator('#tg').click();
  await expect(student.locator('#tg')).toContainText('Jeda');
  await student.locator('#tg').click();
  await expect(student.locator('#tg')).toContainText('Mulai');
  await expect(student.locator('#sync-status')).toHaveText('Semua perubahan tersimpan');
  await student.locator('[data-route="refleksi"]:visible').first().click();
  await student
    .locator('textarea')
    .first()
    .fill('Saya berhasil mulai belajar selama sepuluh menit.');
  await student.locator('input[name="share"]').check();
  const reflectionSaved = student.waitForResponse(
    (r) =>
      r.url().endsWith('/api/student/questionnaires/reflection') && r.request().method() === 'PUT',
  );
  await student.getByRole('button', { name: 'Simpan jawaban', exact: true }).click();
  expect((await reflectionSaved).status()).toBe(200);
  await student.locator('[data-route="hubungi"]:visible').first().click();
  await student.locator('#pm').fill('Bu, bagaimana membagi waktu dengan organisasi?');
  const sentPromise = student.waitForResponse(
    (response) =>
      response.url().endsWith('/api/messages') && response.request().method() === 'POST',
    { timeout: 10000 },
  );
  await student.getByRole('button', { name: 'Kirim Pesan', exact: true }).click();
  const sent = await sentPromise;
  expect(sent.status(), JSON.stringify(await sent.json())).toBe(201);
  await expect(
    student.getByText('Bu, bagaimana membagi waktu dengan organisasi?', { exact: true }),
  ).toBeVisible();
  await teacher.goto('/');
  await expect(teacher.locator('#sync-status')).toContainText('Siap digunakan');
  await teacher.locator('[data-route="login-guru"]:visible').first().click();
  await expect(teacher.getByRole('button', { name: 'Daftar', exact: true })).toHaveCount(0);
  await expect(
    teacher.getByText('Belum punya akun? Hubungi admin untuk mendapatkan akun Guru BK.'),
  ).toBeVisible();
  await teacher.locator('#em').fill(`guru${stamp}@example.com`);
  await teacher.locator('#pw').fill('teacher123');
  await teacher.locator('.auth').getByRole('button', { name: 'Masuk', exact: true }).click();
  await expect(teacher.locator('h1')).toContainText('Dasbor Guru BK');
  await teacher.locator('[data-route="g-kelas"]:visible').first().click();
  await teacher.getByRole('button', { name: /Buat kelas baru/ }).click();
  await teacher.locator('#cn').fill('X-Uji-' + stamp);
  await teacher.locator('.modal').getByRole('button', { name: 'Buat', exact: true }).click();
  await expect(teacher.locator('#sync-status')).toHaveText('Semua perubahan tersimpan');
  await expect(teacher.getByRole('cell', { name: 'X-Uji-' + stamp, exact: true })).toBeVisible();
  await teacher.locator('[data-route="g-masuk"]:visible').first().click();
  await expect(teacher.locator('#rp')).toBeVisible();
  await teacher.locator('#rp').fill('Pilih satu kegiatan prioritas dan sisihkan waktu istirahat.');
  await teacher.getByRole('button', { name: 'Kirim balasan', exact: true }).click();
  await expect(teacher.locator('.toast')).toContainText('Balasan terkirim.');
  await student.getByRole('button', { name: 'Perbarui data', exact: true }).click();
  await expect(
    student.getByText('Pilih satu kegiatan prioritas dan sisihkan waktu istirahat.', {
      exact: false,
    }),
  ).toBeVisible();
  await teacher.locator('[data-route="g-refl"]:visible').first().click();
  await expect(
    teacher.getByText('Saya berhasil mulai belajar selama sepuluh menit.', { exact: true }).first(),
  ).toBeVisible();
  await student.setViewportSize({ width: 390, height: 844 });
  await student.locator('[data-route="rencana"]:visible').first().click();
  await expect(student.locator('.cp-bottom-nav')).toBeVisible();
  await student.screenshot({
    path: 'test-results/mobile-planner.png',
    fullPage: true,
    animations: 'disabled',
  });
  await teacher.screenshot({
    path: 'test-results/teacher-reflections.png',
    fullPage: true,
    animations: 'disabled',
  });
  const overflowing = await student.evaluate(
    () => document.documentElement.scrollWidth > innerWidth,
  );
  expect(overflowing).toBe(false);
  expect(errors).toEqual([]);
  await studentContext.close();
  await teacherContext.close();
  await adminContext.close();
});
