/** Real HTTP/UI integration with the current backend and disposable local Phase 11 database. */
import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

const origin = 'http://localhost:5181';
const adminPassword = process.env.E2E_ADMIN_PASSWORD;
const userPassword = process.env.E2E_QA_PASSWORD;
async function api(context, path, method = 'GET', data, expected = 200) {
  const response = await context.request.fetch(origin + '/api' + path, {
    method,
    headers: { origin },
    ...(data ? { data } : {}),
  });
  expect(response.status(), `${method} ${path.split('?')[0]}`).toBe(expected);
  return response.headers()['content-type']?.includes('json') ? response.json() : response.body();
}
async function signIn(context, role, email, password = userPassword) {
  await api(context, '/auth/login', 'POST', { role, email, password });
}
async function nav(page, view) {
  if (!(await page.locator(`[data-route="${view}"]:visible`).count()))
    await page.locator('[data-shell-menu]').click();
  await page.locator(`[data-route="${view}"]:visible`).first().click();
}

test.beforeAll(() => {
  expect(process.env.E2E_FRONTEND_PORT).toBe('5181');
  expect(process.env.BACKEND_URL).toBe('http://127.0.0.1:3011');
  if (!adminPassword || adminPassword.length < 6 || adminPassword.length > 128)
    throw new Error('Runtime admin QA password is missing or outside backend validation limits.');
  if (!userPassword || userPassword.length < 6 || userPassword.length > 128)
    throw new Error('Runtime user QA password is missing or outside backend validation limits.');
  const evidence = JSON.parse(readFileSync('test-results/phase-11/environment-serve.json', 'utf8'));
  expect(evidence.createdByRunner).toBe(true);
  expect(evidence.finishedAt).toBeUndefined();
  expect(evidence.database).toMatch(/^tts_qa11_\d+_[a-f0-9]{12}$/);
  expect(evidence.allDatabaseVariablesOverridden).toBe(true);
});

test('real registration and targeted consultations enforce roster, persistence, inbox scope and retry contract', async ({
  browser,
}) => {
  test.setTimeout(180000);
  const stamp = Date.now();
  const admin = await browser.newContext();
  const student = await browser.newContext();
  const teacherA = await browser.newContext();
  const teacherB = await browser.newContext();
  const teacherOutside = await browser.newContext();
  try {
    await api(admin, '/auth/login', 'POST', {
      role: 'admin',
      email: 'admin-e2e@example.com',
      password: adminPassword,
    });
    const schoolA = await api(
      admin,
      '/admin/schools',
      'POST',
      { name: `QA Sinkronisasi ${stamp}`, code: `SYNC${stamp}A` },
      201,
    );
    const schoolB = await api(
      admin,
      '/admin/schools',
      'POST',
      { name: `QA Sekolah Lain ${stamp}`, code: `SYNC${stamp}B` },
      201,
    );
    const schoolList = await api(admin, '/public/schools');
    const registeredSchool = schoolList.items.find((school) => school.id === schoolA.id);
    expect(
      registeredSchool.classes.filter((classroom) => classroom.open).map((c) => c.name),
    ).toEqual(expect.arrayContaining(['X', 'XI', 'XII']));
    await api(
      student,
      '/auth/register',
      'POST',
      {
        email: `unavailable-class-${stamp}@example.test`,
        password: userPassword,
        role: 'siswa',
        name: `Kelas tidak tersedia ${stamp}`,
        cls: 'X-NOT-OPEN',
        schoolId: schoolA.id,
        consent: true,
        consentVersion: 'OWNER-CHANGE-REQUEST-01-QA',
      },
      400,
    );
    const counselorA = await api(
      admin,
      '/admin/users',
      'POST',
      {
        name: `Guru Tujuan ${stamp}`,
        email: `counselor-a-${stamp}@example.test`,
        password: userPassword,
        role: 'guru',
        schoolId: schoolA.id,
      },
      201,
    );
    const counselorB = await api(
      admin,
      '/admin/users',
      'POST',
      {
        name: `Guru Rekan ${stamp}`,
        email: `counselor-b-${stamp}@example.test`,
        password: userPassword,
        role: 'guru',
        schoolId: schoolA.id,
      },
      201,
    );
    const counselorOutside = await api(
      admin,
      '/admin/users',
      'POST',
      {
        name: `Guru Luar ${stamp}`,
        email: `counselor-out-${stamp}@example.test`,
        password: userPassword,
        role: 'guru',
        schoolId: schoolB.id,
      },
      201,
    );

    const studentPage = await student.newPage();
    const errors = [];
    studentPage.on('pageerror', (error) => errors.push(error.message));
    await studentPage.goto(origin);
    await nav(studentPage, 'login-siswa');
    await studentPage.locator('.seg button').last().click();
    await expect(studentPage.locator('#schoolId option[value="' + schoolA.id + '"]')).toHaveCount(
      1,
    );
    await studentPage.locator('#schoolId').selectOption(schoolA.id);
    await studentPage.locator('#kl').selectOption('XI');
    const studentEmail = `student-sync-${stamp}@example.test`;
    await studentPage.locator('#nm').fill(`Siswa QA ${stamp}`);
    await studentPage.locator('#em').fill(studentEmail);
    await studentPage.locator('#pw').fill(userPassword);
    await studentPage.locator('#pw2').fill(userPassword);
    await studentPage.locator('#ag').check();
    const registrationResponse = studentPage.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === '/api/auth/register' &&
        response.request().method() === 'POST',
    );
    await studentPage.getByRole('button', { name: 'Daftar & Mulai Belajar' }).click();
    expect((await registrationResponse).status()).toBe(201);
    await expect(studentPage.locator('.cp-shell')).toBeVisible();
    const registrationState = await api(student, '/state');
    const studentUser = registrationState.user;
    expect(studentUser).toMatchObject({ schoolId: schoolA.id, cls: 'XI' });
    expect(registrationState.db.gurus.map((guru) => guru.id)).toEqual(
      expect.arrayContaining([counselorA.id, counselorB.id]),
    );
    expect(registrationState.db.gurus.map((guru) => guru.id)).not.toContain(counselorOutside.id);

    await nav(studentPage, 'hubungi');
    const counselorOptions = await studentPage.locator('#recipientId option').allTextContents();
    expect(counselorOptions.slice(1).sort()).toEqual([counselorA.name, counselorB.name].sort());
    await studentPage.locator('#recipientId').selectOption(counselorA.id);
    const messageText = `Pesan bertarget QA ${stamp}`;
    await studentPage.locator('#pm').fill(messageText);
    const sendResponse = studentPage.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === '/api/messages' &&
        response.request().method() === 'POST',
    );
    await studentPage.getByRole('button', { name: 'Kirim Pesan' }).click();
    const sent = await sendResponse;
    expect(sent.status()).toBe(201);
    expect(sent.request().postDataJSON().recipientId).toBe(counselorA.id);
    await expect(studentPage.locator('.sw-message').filter({ hasText: messageText })).toContainText(
      counselorA.name,
    );
    await studentPage.reload();
    await nav(studentPage, 'hubungi');
    await expect(studentPage.locator('.sw-message').filter({ hasText: messageText })).toContainText(
      counselorA.name,
    );
    const body = (await student.request.get(origin + '/api/state').then((r) => r.json())).db
      .students[studentUser.email].outbox[0];
    expect(body.recipientName).toBe(counselorA.name);

    const apiMessageId = String(Date.now() + 1000);
    const targetPayload = {
      id: apiMessageId,
      recipientId: counselorA.id,
      topic: 'Topik retry QA',
      text: `Pesan retry ${stamp}`,
      shareReflection: false,
    };
    await api(student, '/messages', 'POST', targetPayload, 201);
    await api(student, '/messages', 'POST', targetPayload, 200);
    await api(student, '/messages', 'POST', { ...targetPayload, text: 'Payload berubah' }, 409);
    const retryState = await api(student, '/state');
    expect(
      retryState.db.students[studentUser.email].outbox.filter((item) => item.id === apiMessageId),
    ).toHaveLength(1);
    await api(
      student,
      '/messages',
      'POST',
      { ...targetPayload, id: String(Date.now() + 2000), recipientId: counselorOutside.id },
      400,
    );

    await signIn(teacherA, 'guru', counselorA.email);
    await signIn(teacherB, 'guru', counselorB.email);
    await signIn(teacherOutside, 'guru', counselorOutside.email);
    const stateA = await api(teacherA, '/state');
    const stateB = await api(teacherB, '/state');
    const stateOutside = await api(teacherOutside, '/state');
    const message = stateA.db.inbox.find((item) => item.text === messageText);
    expect(message?.recipientName).toBe(counselorA.name);
    expect(stateB.db.inbox.some((item) => item.text === messageText)).toBe(false);
    expect(stateOutside.db.inbox.some((item) => item.text === messageText)).toBe(false);
    await api(
      teacherB,
      '/messages/' + message.id,
      'PATCH',
      { revision: message.revision, reply: 'Tidak berhak', status: 'Selesai' },
      409,
    );
    await api(
      teacherOutside,
      '/messages/' + message.id,
      'PATCH',
      { revision: message.revision, reply: 'Lintas sekolah', status: 'Selesai' },
      409,
    );

    const teacherPage = await teacherA.newPage();
    teacherPage.on('pageerror', (error) => errors.push(error.message));
    await teacherPage.goto(origin);
    await nav(teacherPage, 'g-masuk');
    await expect(teacherPage.locator('.mw-message-list')).toContainText('Membagi waktu');
    await teacherPage.locator('.mw-message-select').filter({ hasText: 'Membagi waktu' }).click();
    await expect(teacherPage.locator('.mw-message-detail')).toContainText(messageText);
    await expect(teacherPage.locator('.mw-message-detail')).toContainText(counselorA.name);
    await teacherPage.locator('#rp').fill(`Balasan QA ${stamp}`);
    await teacherPage.getByRole('button', { name: 'Kirim balasan' }).click();
    await expect(teacherPage.locator('.toast')).toContainText('Balasan terkirim');
    const studentAfterReply = await api(student, '/state');
    expect(
      studentAfterReply.db.students[studentUser.email].outbox.find((m) => m.id === message.id)
        .reply,
    ).toBe(`Balasan QA ${stamp}`);
    await api(
      teacherA,
      '/messages/' + message.id,
      'PATCH',
      { revision: message.revision, reply: 'Revisi yang sudah kedaluwarsa', status: 'Selesai' },
      409,
    );

    const legacyId = String(Date.now() + 3000);
    await api(
      student,
      '/messages',
      'POST',
      { id: legacyId, topic: 'Pesan legacy QA', text: `Legacy ${stamp}`, shareReflection: false },
      201,
    );
    expect((await api(teacherA, '/state')).db.inbox.some((item) => item.id === legacyId)).toBe(
      true,
    );
    expect((await api(teacherB, '/state')).db.inbox.some((item) => item.id === legacyId)).toBe(
      true,
    );

    const secondStudent = await api(
      admin,
      '/admin/users',
      'POST',
      {
        name: `Siswa Kedua ${stamp}`,
        email: `student-second-${stamp}@example.test`,
        password: userPassword,
        role: 'siswa',
        schoolId: schoolA.id,
        cls: 'XI',
      },
      201,
    );
    await api(student, '/auth/logout', 'POST');
    await signIn(student, 'siswa', secondStudent.email);
    await studentPage.reload();
    await nav(studentPage, 'hubungi');
    await expect(studentPage.locator('main')).not.toContainText(messageText);
    await expect(studentPage.locator('main')).not.toContainText(`Balasan QA ${stamp}`);
    expect(errors).toEqual([]);

    await api(admin, '/admin/users/' + counselorA.id, 'PATCH', { active: false });
    await api(teacherA, '/teacher/needs', 'GET', undefined, 401);
    const currentRoster = await api(student, '/state');
    expect(currentRoster.db.gurus.map((guru) => guru.id)).not.toContain(counselorA.id);
    expect(currentRoster.db.gurus.map((guru) => guru.id)).toContain(counselorB.id);
    expect(currentRoster.db.students[secondStudent.email].outbox).toHaveLength(0);
    await api(
      student,
      '/messages',
      'POST',
      {
        id: String(Date.now() + 4000),
        recipientId: counselorA.id,
        topic: 'Penerima nonaktif QA',
        text: `Pesan ke guru nonaktif ${stamp}`,
        shareReflection: false,
      },
      400,
    );
    expect((await api(teacherB, '/state')).db.inbox.some((item) => item.id === message.id)).toBe(
      false,
    );
  } finally {
    for (const context of [admin, student, teacherA, teacherB, teacherOutside])
      await context.close();
  }
});
