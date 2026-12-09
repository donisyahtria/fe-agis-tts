/** Real HTTP/UI + existing Express/PostgreSQL. No API interception or fixture transport. */
import { test, expect } from '@playwright/test';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { routes } from '../../scripts/phase-10-support.mjs';

const origin = 'http://localhost:5181';
const output = 'docs/redesign-phase-11';
const password = 'qa11-synthetic-only-123';
const nav = async (p, id) => {
  if (!(await p.locator(`[data-route="${id}"]:visible`).count()))
    await p.locator('[data-shell-menu]').click();
  await p.locator(`[data-route="${id}"]:visible`).first().click();
  await expect(p.locator('main h1')).toBeVisible();
};
async function api(context, path, method = 'GET', data, expected = 200) {
  const r = await context.request.fetch(origin + '/api' + path, {
    method,
    headers: { origin },
    ...(data ? { data } : {}),
  });
  expect(r.status(), `${method} ${path.split('?')[0]}`).toBe(expected);
  return r.headers()['content-type']?.includes('json') ? r.json() : r.body();
}
async function signIn(context, role, email, pw = password) {
  await api(context, '/auth/login', 'POST', { role, email, password: pw });
}
test.beforeAll(async () => {
  expect(process.env.E2E_FRONTEND_PORT).toBe('5181');
  expect(process.env.BACKEND_URL).toBe('http://127.0.0.1:3011');
  const e = JSON.parse(readFileSync('test-results/phase-11/environment-serve.json', 'utf8'));
  expect(e.createdByRunner).toBe(true);
  expect(e.finishedAt).toBeUndefined();
  expect(e.database).toMatch(/^tts_qa11_\d+_[a-f0-9]{12}$/);
  expect(e.host).toBe('localhost');
  expect(e.allDatabaseVariablesOverridden).toBe(true);
  mkdirSync(output, { recursive: true });
});

test('11 real integration: school isolation, all role routes, consent, revisions, session invalidation and export', async ({
  browser,
}) => {
  test.setTimeout(240000);
  const contexts = await Promise.all(Array.from({ length: 6 }, () => browser.newContext()));
  const [admin, ta, tb, sa, sb, other] = contexts;
  const stamp = Date.now();
  const errors = [],
    inventory = [],
    checks = [];
  const check = (id) => {
    checks.push({ id, status: 'passed' });
    console.log('QA verified:', id);
  };
  try {
    await signIn(admin, 'admin', 'admin-e2e@example.com', 'e2e-admin-only-123');
    const cookie = (await admin.cookies()).find((c) => c.name === 'tts_session');
    expect({ httpOnly: cookie.httpOnly, sameSite: cookie.sameSite, secure: cookie.secure }).toEqual(
      { httpOnly: true, sameSite: 'Strict', secure: false },
    );
    expect(cookie.expires * 1000 - Date.now()).toBeGreaterThan(6 * 86400000);
    check(
      'HTTP-local cookie is HttpOnly, SameSite Strict, seven-day expiry; HTTPS Secure remains source-only',
    );
    const schools = [];
    const users = {};
    for (const [i, teacher, student] of [
      [0, ta, sa],
      [1, tb, sb],
    ]) {
      const school = await api(
        admin,
        '/admin/schools',
        'POST',
        { name: `Sekolah QA ${i}`, code: `QA${stamp}${i}` },
        201,
      );
      schools.push(school);
      const t = await api(
        admin,
        '/admin/users',
        'POST',
        {
          name: `Guru QA ${i}`,
          email: `qa-t${i}-${stamp}@example.com`,
          password,
          role: 'guru',
          schoolId: school.id,
        },
        201,
      );
      await signIn(teacher, 'guru', t.email);
      let state = await api(teacher, '/state');
      await api(teacher, '/school', 'PUT', {
        revision: state.schoolRevision,
        classes: [{ n: 'X-QA', open: true }],
        content: state.db.content,
        follow: state.db.follow,
        guruReminders: state.db.guruReminders,
      });
      const s = await api(
        admin,
        '/admin/users',
        'POST',
        {
          name: `Siswa QA ${i}`,
          email: `qa-s${i}-${stamp}@example.com`,
          password,
          role: 'siswa',
          schoolId: school.id,
          cls: 'X-QA',
        },
        201,
      );
      await signIn(student, 'siswa', s.email);
      users['t' + i] = t;
      users['s' + i] = s;
    }
    const sameSchool = await api(
      admin,
      '/admin/users',
      'POST',
      {
        name: 'Siswa QA lain',
        email: `qa-other-${stamp}@example.com`,
        password,
        role: 'siswa',
        schoolId: schools[0].id,
        cls: 'X-QA',
      },
      201,
    );
    await signIn(other, 'siswa', sameSchool.email);
    const pages = await Promise.all([admin, ta, sa].map((c) => c.newPage()));
    const [ap, tp, sp] = pages;
    for (const p of pages) p.on('pageerror', (e) => errors.push(e.message));
    for (const [role, p] of [
      ['admin', ap],
      ['guru', tp],
      ['siswa', sp],
    ]) {
      await p.goto('/');
      await expect(p.locator('.cp-shell')).toBeVisible();
      for (const lang of ['id', 'en']) {
        await p.getByRole('button', { name: lang.toUpperCase(), exact: true }).first().click();
        for (const view of routes[role]) {
          await nav(p, view);
          await expect(p.locator('html')).toHaveAttribute('lang', lang);
          await expect(p.locator('main')).not.toContainText('Memuat data');
          inventory.push({ role, view, language: lang, source: 'real-backend' });
        }
      }
      await p.getByRole('button', { name: 'ID', exact: true }).first().click();
    }
    check('32 private role destinations in ID/EN (32 unique; the guide route belongs to students)');
    // Fixed student-directory role follows the server query, including explicit apply + reload.
    await nav(ap, 'a-pengguna');
    await ap.locator('.filters [name=role]').selectOption('guru');
    await ap.locator('.filters button[type=submit]').click();
    await nav(ap, 'a-siswa');
    await expect(ap.locator('.filters [name=role]')).toHaveValue('siswa');
    await expect(ap.locator('.filters [name=role]')).toBeDisabled();
    const query = ap.waitForResponse(
      (r) => r.url().includes('/api/admin/users?') && r.request().method() === 'GET',
    );
    await ap.locator('.filters [name=search]').fill('Siswa QA');
    await ap.locator('.filters button[type=submit]').click();
    expect(new URL((await query).url()).searchParams.get('role')).toBe('siswa');
    await expect(ap.locator('.mw-filter-panel > summary')).toContainText('Siswa');
    await nav(ap, 'a-pengguna');
    await expect(ap.locator('.filters [name=role]')).toHaveValue('guru');
    await ap.reload();
    await nav(ap, 'a-siswa');
    await expect(ap.locator('.filters [name=role]')).toHaveValue('siswa');
    check('directory applied/draft/query/route/refresh parity');

    const today = new Date().toISOString().slice(0, 10);
    await nav(sp, 'target-harian');
    await sp.getByRole('button', { name: 'Tambah target', exact: true }).click();
    await sp.locator('#resource-form [name=text]').fill('Target persistence QA');
    await sp.locator('#resource-form button[type=submit]').click();
    await expect(
      sp.getByRole('checkbox', { name: 'Target persistence QA', exact: true }),
    ).toBeVisible();
    const learning = await api(sa, '/student/learning');
    let goal = learning.goals.find((g) => g.text === 'Target persistence QA');
    expect(goal.date).toBe(today);
    await api(
      other,
      '/student/goals/' + goal.id,
      'PATCH',
      { revision: goal.revision, done: true },
      404,
    );
    await api(
      sb,
      '/student/goals/' + goal.id,
      'PATCH',
      { revision: goal.revision, done: true },
      404,
    );
    await api(ta, '/student/learning', 'GET', undefined, 403);
    await api(admin, '/student/learning', 'GET', undefined, 403);
    goal = await api(sa, '/student/goals/' + goal.id, 'PATCH', {
      revision: goal.revision,
      text: goal.text,
    });
    const rejected = sp.waitForResponse(
      (r) => r.url().endsWith('/student/goals/' + goal.id) && r.request().method() === 'PATCH',
    );
    const box = sp.getByRole('checkbox', { name: 'Target persistence QA', exact: true });
    await expect(box).not.toBeChecked();
    await box.click();
    expect((await rejected).status()).toBe(409);
    await expect(box).not.toBeChecked();
    await expect(sp.locator('.toast')).toBeVisible();
    await sp.getByRole('button', { name: 'Perbarui data', exact: true }).click();
    await box.check();
    await expect
      .poll(
        async () => (await api(sa, '/student/learning')).goals.find((g) => g.id === goal.id).done,
      )
      .toBe(true);
    await sp.reload();
    await nav(sp, 'target-harian');
    await expect(box).toBeChecked();
    await sp.screenshot({ path: output + '/real-goal-persistence.png', fullPage: true });
    check(
      'real 409 native click rolls back, refresh/retry persists; same-school and cross-school IDOR denied',
    );

    // Reflection share and aggregate permission are independent, including withdrawal.
    let q = await api(sa, '/questionnaires?kind=reflection');
    const answers = q.questions.map((a, i) => ({
      questionId: a.id,
      value: i ? '' : 'Refleksi sintetis QA',
    }));
    for (const [share, allowAggregate] of [
      [false, false],
      [false, true],
      [true, false],
      [true, true],
      [false, false],
    ]) {
      q = await api(sa, '/questionnaires?kind=reflection');
      await api(sa, '/student/questionnaires/reflection', 'PUT', {
        version: q.version,
        revision: q.revision,
        answers,
        share,
        allowAggregate,
      });
      const state = await api(ta, '/state');
      expect(JSON.stringify(state).includes('Refleksi sintetis QA')).toBe(share);
      expect(JSON.stringify(await api(tb, '/state')).includes('Refleksi sintetis QA')).toBe(false);
      expect(JSON.stringify(await api(admin, '/state')).includes('Refleksi sintetis QA')).toBe(
        false,
      );
      await nav(tp, 'g-refl');
      await tp.getByRole('button', { name: 'Perbarui data', exact: true }).click();
      if (share) await expect(tp.locator('main')).toContainText('Refleksi sintetis QA');
      else await expect(tp.locator('main')).not.toContainText('Refleksi sintetis QA');
    }
    await tp.screenshot({ path: output + '/real-consent-withdrawn.png', fullPage: true });
    check('all four independent consent pairs and withdrawal clear teacher UI after refresh');
    // Cross-school consultation rejection follows existing 409 contract, not invented 403.
    const messageId = String(Date.now());
    await api(
      sa,
      '/messages',
      'POST',
      { id: messageId, topic: 'Belajar', text: 'Konsultasi sintetis QA', shareReflection: false },
      201,
    );
    const ts = await api(ta, '/state');
    const message = ts.db.inbox.find((m) => m.id === messageId);
    expect(message).toBeTruthy();
    await api(
      tb,
      '/messages/' + messageId,
      'PATCH',
      { reply: 'Tidak diizinkan', status: 'Selesai', revision: message.revision },
      409,
    );
    await nav(tp, 'g-masuk');
    await tp.getByRole('button', { name: 'Perbarui data', exact: true }).click();
    await tp.locator('#rp').fill('Balasan sintetis QA');
    await tp.getByRole('button', { name: 'Kirim balasan', exact: true }).click();
    await nav(sp, 'hubungi');
    await sp.getByRole('button', { name: 'Perbarui data', exact: true }).click();
    await expect(sp.locator('main')).toContainText('Balasan sintetis QA');
    await sp.screenshot({ path: output + '/real-consultation-reply.png', fullPage: true });
    expect((await api(tb, '/state')).db.inbox.some((m) => m.id === messageId)).toBe(false);
    check('consultation reply persisted and cross-school update denied');

    await api(sa, '/admin/reports/export', 'GET', undefined, 403);
    await api(ta, '/admin/reports/export', 'GET', undefined, 403);
    const denied = await browser.newContext();
    await api(denied, '/admin/reports/export', 'GET', undefined, 401);
    await denied.addCookies([{ name: 'tts_session', value: 'a'.repeat(64), url: origin }]);
    await api(denied, '/student/learning', 'GET', undefined, 401);
    await denied.close();
    const report = await api(admin, '/admin/reports?schoolId=' + schools[0].id);
    expect(JSON.stringify(report)).not.toContain('Konsultasi sintetis QA');
    const workbook = await api(admin, '/admin/reports/export?schoolId=' + schools[0].id);
    expect(workbook.subarray(0, 2).toString()).toBe('PK');
    writeFileSync('test-results/phase-11/real-export.xlsx', workbook);
    check('real filtered XLSX and download authorization (ZIP structure validated separately)');

    await nav(sp, 'rangkum');
    await sp.locator('#rt').fill('Catatan persistence QA');
    await sp.locator('#rb').fill('Isi sintetis untuk memeriksa penyimpanan.');
    await expect(sp.locator('#rs')).not.toBeChecked();
    await sp.getByRole('button', { name: 'Simpan Rangkuman', exact: true }).click();
    await expect(sp.locator('#sync-status')).toContainText('Semua perubahan tersimpan');
    expect(JSON.stringify(await api(ta, '/state'))).not.toContain('Catatan persistence QA');
    expect(JSON.stringify(await api(admin, '/state'))).not.toContain('Catatan persistence QA');
    await api(sa, '/auth/logout', 'POST');
    await signIn(sa, 'siswa', users.s0.email);
    await sp.reload();
    await nav(sp, 'rangkum');
    await expect(sp.locator('main')).toContainText('Catatan persistence QA');
    await nav(sp, 'target-harian');
    await expect(box).toBeChecked();
    check(
      'private note and goal persist after logout/login; teacher/admin do not receive private note',
    );

    // Backend actually revokes session on deactivation; protected DOM and draft must disappear.
    await nav(sp, 'rangkum');
    await sp.locator('#rt').fill('Draft akun QA lama');
    // Capture the existing refresh action while the session is still valid.
    // The note draft stays in frontend memory across this navigation.
    await nav(sp, 'target-harian');
    await expect(sp.getByRole('button', { name: 'Perbarui data', exact: true })).toBeVisible();
    await api(admin, '/admin/users/' + users.s0.id, 'PATCH', { active: false });
    await api(sa, '/student/learning', 'GET', undefined, 401);
    await sp.getByRole('button', { name: 'Perbarui data', exact: true }).click();
    await expect(sp.locator('#rt')).toHaveCount(0);
    await expect(sp.locator('body')).not.toContainText('Draft akun QA lama');
    await expect(sp.locator('body')).not.toContainText('Refleksi sintetis QA');
    await sp.screenshot({ path: output + '/real-session-denied.png', fullPage: true });
    await signIn(sa, 'siswa', users.s1.email);
    await sp.reload();
    await nav(sp, 'rangkum');
    await expect(sp.locator('#rt')).toHaveValue('');
    await expect(sp.locator('body')).not.toContainText('Konsultasi sintetis QA');
    await api(
      admin,
      '/admin/users/' + (await api(admin, '/state')).user.id,
      'PATCH',
      { active: false },
      400,
    );
    check(
      'deactivation invalidates real session, old protected DOM/draft removed, other-account draft empty',
    );
    expect(errors).toEqual([]);
    writeFileSync(
      output + '/real-integration-summary.json',
      JSON.stringify(
        {
          source: 'existing Express + dedicated local PostgreSQL; no interception',
          inventory,
          checks,
          pageErrors: errors,
          completedAt: new Date().toISOString(),
        },
        null,
        2,
      ),
    );
  } catch (error) {
    console.log('QA assertion failed before cleanup:', error.message.slice(0, 600));
    throw error;
  } finally {
    for (const context of contexts) await context.close();
  }
});
