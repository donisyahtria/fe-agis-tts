/** Ketiga peran memakai API dan PostgreSQL sungguhan dari backend dev:e2e, tanpa route mock. */
import { test, expect } from '@playwright/test';
const nav = (p, id) =>
  test.step('Buka menu ' + id, () => p.locator(`[data-route="${id}"]:visible`).first().click());
const save = (p) =>
  p.locator('#resource-form').getByRole('button', { name: 'Simpan', exact: true }).click();
async function login(page, role, email, password) {
  await page.goto(role === 'admin' ? '/admin/login' : '/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#sync-status')).toContainText('Siap digunakan');
  if (role !== 'admin') await nav(page, 'login-' + role);
  await page.locator('#em').fill(email);
  await page.locator('#pw').fill(password);
  await page.locator('.auth').getByRole('button', { name: 'Masuk', exact: true }).last().click();
  await expect(page.getByRole('complementary')).toBeVisible();
}
test('admin membuat sekolah dan akun, siswa belajar dan mengajukan janji, guru menyetujui dan mengelola soal', async ({
  browser,
}) => {
  test.setTimeout(180000);
  const adminContext = await browser.newContext(),
    studentContext = await browser.newContext(),
    teacherContext = await browser.newContext();
  const admin = await adminContext.newPage(),
    student = await studentContext.newPage(),
    teacher = await teacherContext.newPage();
  const errors = [];
  for (const p of [admin, student, teacher]) p.on('pageerror', (e) => errors.push(e.message));
  const stamp = Date.now(),
    schoolName = 'Sekolah integrasi ' + stamp,
    password = 'integration-123';
  await login(admin, 'admin', 'admin-e2e@example.com', 'e2e-admin-only-123');
  await expect(admin.getByRole('heading', { name: 'Ringkasan Admin Pusat' })).toBeVisible();
  await nav(admin, 'a-sekolah');
  await admin.getByRole('button', { name: 'Tambah sekolah', exact: true }).click();
  await admin.locator('#resource-form [name=name]').fill(schoolName);
  await admin.locator('#resource-form [name=code]').fill('S' + stamp);
  await save(admin);
  await expect(admin.getByRole('cell').filter({ hasText: schoolName })).toBeVisible();
  const createUser = async (role, name, email) => {
    await nav(admin, 'a-pengguna');
    await admin.getByRole('button', { name: 'Tambah pengguna', exact: true }).click();
    const f = admin.locator('#resource-form');
    await f.locator('[name=name]').fill(name);
    await f.locator('[name=email]').fill(email);
    await f.locator('[name=role]').selectOption(role);
    await f.locator('[name=schoolId]').selectOption({ label: schoolName });
    if (role === 'siswa') await f.locator('[name=cls]').fill('X-Integrasi');
    await f.locator('[name=password]').fill(password);
    await save(admin);
    await expect(f).toHaveCount(0);
  };
  const teacherEmail = `teacher-${stamp}@example.com`,
    studentEmail = `student-${stamp}@example.com`;
  await createUser('guru', 'Guru Integrasi', teacherEmail);
  await login(teacher, 'guru', teacherEmail, password);
  await nav(teacher, 'g-kelas');
  await teacher.getByRole('button', { name: /Buat kelas baru/ }).click();
  await teacher.locator('#cn').fill('X-Integrasi');
  await teacher.locator('.modal').getByRole('button', { name: 'Buat', exact: true }).click();
  await expect(teacher.locator('#sync-status')).toHaveText('Semua perubahan tersimpan');
  await createUser('siswa', 'Siswa Integrasi', studentEmail);
  await login(student, 'siswa', studentEmail, password);
  // Admin menerbitkan lampiran; siswa/guru membacanya dari state sekolah yang sama.
  await nav(admin, 'a-materi');
  await admin.locator('[name=materialSchool]').selectOption({ label: schoolName });
  await admin.getByRole('button', { name: 'Tambah lampiran', exact: true }).click();
  await admin.locator('#resource-form [name=title]').fill('Materi integrasi admin');
  await admin.locator('#resource-form [name=url]').fill('https://example.org/latihan.pdf');
  await save(admin);
  await expect(
    admin.getByRole('cell', { name: 'Materi integrasi admin', exact: true }),
  ).toBeVisible();
  for (const reader of [student, teacher]) {
    await reader.reload();
    await nav(reader, 'panduan');
    await reader.getByRole('button', { name: 'Jelajahi Panduan', exact: true }).first().click();
    await expect(
      reader.getByRole('dialog').getByText('Materi integrasi admin', { exact: true }),
    ).toBeVisible();
    await expect(reader.getByRole('dialog').locator('input,select,.plus-circle')).toHaveCount(0);
    await reader.keyboard.press('Escape');
  }
  await nav(student, 'target-harian');
  await student.getByRole('button', { name: 'Tambah target', exact: true }).click();
  await student.locator('#resource-form [name=text]').fill('Target dari database');
  await save(student);
  await expect(student.getByText('Target dari database', { exact: true })).toBeVisible();
  await student.getByRole('checkbox', { name: 'Target dari database', exact: true }).check();
  await expect
    .poll(async () => {
      const r = await student.request.get('/api/student/learning');
      return (await r.json()).goals[0].done;
    })
    .toBe(true);
  await student.getByRole('button', { name: 'Isi evaluasi', exact: true }).click();
  await student.locator('#resource-form [name=worked]').fill('Berhasil mulai');
  await student.locator('#resource-form [name=next]').fill('Latihan lagi');
  await save(student);
  await expect(student.locator('summary')).toContainText('Berhasil mulai');
  await student.getByRole('button', { name: 'Tambah blok waktu', exact: true }).click();
  await student.locator('#resource-form [name=day]').selectOption('7');
  await student.locator('#resource-form [name=text]').fill('Latihan Minggu');
  await save(student);
  await expect(student.getByRole('cell', { name: 'Minggu', exact: true })).toBeVisible();
  await student.reload();
  await nav(student, 'target-harian');
  await expect(
    student.getByRole('checkbox', { name: 'Target dari database', exact: true }),
  ).toBeChecked();
  await nav(student, 'jadwal-bk');
  await student.getByRole('button', { name: 'Ajukan jadwal', exact: true }).click();
  const f = student.locator('#resource-form');
  await f.locator('[name=teacherId]').selectOption({ label: 'Guru Integrasi' });
  await f.locator('[name=topic]').fill('Bahas target belajar');
  await f
    .locator('[name=date]')
    .fill(new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
  await save(student);
  await expect(student.getByText('Menunggu persetujuan', { exact: true })).toBeVisible();
  await nav(teacher, 'g-jadwal');
  await teacher.getByRole('button', { name: 'Setujui', exact: true }).click();
  await expect(teacher.getByText('Disepakati', { exact: true })).toBeVisible();
  await student.getByRole('button', { name: 'Perbarui data', exact: true }).click();
  await expect(student.getByText('Disepakati', { exact: true })).toBeVisible();
  await nav(teacher, 'g-pertanyaan');
  await teacher.getByRole('button', { name: 'Edit', exact: true }).first().click();
  await teacher.locator('#resource-form [name=textId]').fill('Saya meninjau target setiap hari.');
  await save(teacher);
  await expect(
    teacher.getByRole('cell').filter({ hasText: 'Saya meninjau target setiap hari.' }),
  ).toBeVisible();
  await nav(student, 'kenali');
  await expect(
    student.getByText('1. Saya meninjau target setiap hari.', { exact: true }),
  ).toBeVisible();
  for (const field of await student.locator('fieldset').all())
    await field.locator('input[value="3"]').check();
  await student.getByRole('button', { name: 'Simpan jawaban', exact: true }).click();
  await expect(student.locator('.toast')).toContainText('Jawaban tersimpan');
  await nav(admin, 'a-laporan');
  const download = admin.waitForEvent('download');
  await admin.getByRole('button', { name: 'Unduh Excel', exact: true }).click();
  expect((await download).suggestedFilename()).toMatch(/\.xlsx$/);
  await nav(admin, 'a-audit');
  await expect(
    admin.getByRole('cell', { name: 'appointment.update', exact: true }).first(),
  ).toBeVisible();
  expect(errors).toEqual([]);
  await adminContext.close();
  await teacherContext.close();
  await studentContext.close();
});
