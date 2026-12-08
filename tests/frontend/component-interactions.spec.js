/** Phase 09: real presentation/lifecycle against isolated transport, never a database. */
import { test, expect } from '@playwright/test';
import { createStaffWorkspacePreview } from '../../dev/staff-workspace-fixture.js';
test.use({ timezoneId: 'Asia/Jakarta' });

async function setup(page, role = 'admin', override, empty = false) {
  const api = createStaffWorkspacePreview(role, { empty }),
    requests = [];
  page.interactionErrors = [];
  page.on('pageerror', (error) => page.interactionErrors.push(error.message));
  await page.route('**/api/**', async (route) => {
    const q = route.request(),
      path = new URL(q.url()).pathname;
    requests.push({ path, method: q.method(), body: q.postDataJSON() });
    const r =
      (await override?.(q, api)) ||
      (await api(q.url(), { method: q.method(), body: q.postData() || undefined }));
    await route.fulfill({
      status: r.status,
      contentType: 'application/json',
      body: JSON.stringify(r.body),
    });
  });
  await page.goto('/');
  await expect(page.locator('#sync-status')).toContainText(
    role === 'public' ? 'Siap digunakan' : 'Terhubung',
  );
  return { requests };
}
async function view(page, id) {
  await page.evaluate(async (v) => (await import('/src/app/navigation.js')).navigate(v), id);
  await expect(page.locator('main h1')).toBeVisible();
}
async function render(page) {
  await page.evaluate(async () => (await import('/src/app/navigation.js')).renderApp());
}
test.afterEach(async ({ page }) => expect(page.interactionErrors || []).toEqual([]));

for (const role of ['public', 'siswa', 'guru'])
  test(`shared ${role} dialog keeps labeling, background lock, focus loop and return`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await setup(page, role);
    const trigger = page
      .locator(role === 'public' ? '[data-public-language=id]' : '[data-language=id]:visible')
      .first();
    await trigger.focus();
    await page.evaluate(async (role) => {
      const { appState } = await import('/src/app/state.js');
      appState.language = 'en';
      const { button } = await import('/src/components/ui/components.js');
      const { closeModal } = await import('/src/components/modal.js');
      const actions = button({ label: 'Done', onClick: closeModal });
      const body = '<p>Isolated component example</p>';
      if (role === 'public')
        (await import('/src/components/public-shell.js')).publicDialog(
          'Review dialog',
          body,
          actions,
        );
      else if (role === 'siswa')
        (await import('/src/components/student-workspace.js')).studentDialog(
          'Review dialog',
          body,
          actions,
        );
      else
        (await import('/src/components/staff-workspace.js')).staffDialog(
          'Review dialog',
          body + '<div class="ds-actions cp-dialog-actions">' + actions + '</div>',
        );
    }, role);
    const dialog = page.getByRole('dialog');
    await expect(dialog).toHaveAccessibleName('Review dialog');
    await expect(dialog.getByRole('button', { name: 'Close dialog', exact: true })).toBeVisible();
    expect(await page.locator('#root').evaluate((el) => el.inert)).toBe(true);
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
    await dialog.getByRole('button', { name: 'Done', exact: true }).focus();
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('button', { name: 'Close dialog', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
    expect(await page.locator('#root').evaluate((el) => el.inert)).toBe(false);
  });

test('editor pending follows a real deferred save, rejects duplicate submit and clears busy on failure', async ({
  page,
}) => {
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const { requests } = await setup(page, 'admin', async (q) => {
    if (q.method() === 'POST' && new URL(q.url()).pathname === '/api/admin/schools') {
      await gate;
      return { status: 503, body: { error: 'Belum disimpan, coba lagi.' } };
    }
  });
  await view(page, 'a-sekolah');
  await page.getByRole('button', { name: 'Tambah sekolah', exact: true }).click();
  await page.locator('#resource-form [name=name]').fill('Sekolah contoh');
  await page.locator('#resource-form [name=code]').fill('CONTOH');
  const form = page.locator('#resource-form'),
    submit = form.locator('[type=submit]');
  await submit.click();
  await expect(submit).toBeDisabled();
  await expect(submit).toHaveAttribute('aria-busy', 'true');
  await form.dispatchEvent('submit');
  expect(
    requests.filter((r) => r.method === 'POST' && r.path === '/api/admin/schools'),
  ).toHaveLength(1);
  release();
  await expect(form.locator('.field-error')).toHaveText('Belum disimpan, coba lagi.');
  await expect(submit).toBeEnabled();
  await expect(submit).toHaveAttribute('aria-busy', 'false');
  await expect(form.locator('[name=name]')).toHaveValue('Sekolah contoh');
  await expect(form.locator('.field-error')).toBeFocused();
  await expect(page.locator('.toast.ds-tone--success')).toHaveCount(0);
});

test('staff native and contextual validation associates messages without changing existing rules', async ({
  page,
}) => {
  const { requests } = await setup(page, 'admin');
  await view(page, 'a-pengguna');
  await page.getByRole('button', { name: 'Tambah pengguna', exact: true }).click();
  const form = page.locator('#resource-form');
  await form.locator('[type=submit]').click();
  await expect(form.locator('[name=name]')).toHaveAttribute('aria-invalid', 'true');
  const errorCount = await form.locator('.ds-field-error').count();
  await form.locator('[type=submit]').click();
  await expect(form.locator('.ds-field-error')).toHaveCount(errorCount);
  await form.locator('[name=name]').fill('Nama contoh');
  await form.locator('[name=email]').fill('baru@fixture.test');
  await form.locator('[name=password]').fill('preview123');
  await form.locator('[type=submit]').click();
  await expect(form.locator('[name=schoolId]')).toBeFocused();
  await expect(form.locator('[name=schoolId]')).toHaveAttribute('aria-invalid', 'true');
  const id = await form.locator('[name=schoolId]').getAttribute('aria-describedby');
  await expect(page.locator('#' + id)).toHaveText('Pilih sekolah untuk siswa/guru.');
  await form.locator('[name=schoolId]').selectOption('school-1');
  await form.locator('[type=submit]').click();
  await expect(form.locator('[name=cls]')).toBeFocused();
  await expect(form.locator('[name=cls]')).toHaveAttribute('aria-invalid', 'true');
  await expect(form.locator('[name=name]')).toHaveValue('Nama contoh');
  await expect(form.locator('[name=password]')).toHaveValue('preview123');
  expect(requests.filter((r) => r.path === '/api/admin/users' && r.method === 'POST')).toEqual([]);
});

test('late editor completion cannot dismiss a new context dialog or emit success', async ({
  page,
}) => {
  await setup(page, 'admin');
  await page.evaluate(async () => {
    const { openEditor } = await import('/src/components/editor.js');
    window.oldSave = new Promise((resolve) => {
      window.finishOldSave = resolve;
    });
    openEditor(
      'Old editor',
      '<label>Value<input name="value" value="old"></label>',
      () => window.oldSave,
    );
  });
  await page.locator('#resource-form [type=submit]').click();
  await page.evaluate(async () => {
    const { appState } = await import('/src/app/state.js');
    appState.user = { ...appState.user, id: 'new-context' };
    (await import('/src/app/navigation.js')).renderApp();
    (await import('/src/components/staff-workspace.js')).staffDialog(
      'Current dialog',
      '<p>New context only</p>',
    );
    window.finishOldSave();
  });
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Current dialog');
  await expect(page.locator('.toast')).toHaveCount(0);
});

test('feedback keeps exact text, semantic tone, original lifetime and a single instance through rerender', async ({
  page,
}) => {
  await setup(page, 'siswa');
  const now = new Date();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(new Date());
  await page.evaluate(async () =>
    (await import('/src/components/feedback.js')).toast('<b>Contoh</b>', { tone: 'warning' }),
  );
  await expect(page.locator('.toast')).toHaveText('<b>Contoh</b>');
  await expect(page.locator('.toast b')).toHaveCount(0);
  await expect(page.locator('.toast')).toHaveClass(/ds-tone--warning/);
  await render(page);
  await expect(page.locator('.toast')).toHaveCount(1);
  await page.clock.runFor(1500);
  await page.evaluate(async () =>
    (await import('/src/components/feedback.js')).toast(new Error('Tidak tersimpan')),
  );
  await expect(page.locator('.toast')).toHaveAttribute('role', 'alert');
  await page.clock.runFor(1001);
  await expect(page.locator('.toast')).toHaveText('Tidak tersimpan');
  await page.clock.runFor(1499);
  await expect(page.locator('.toast')).toHaveCount(0);
});

test('feedback clears on identity and resource denial; obsolete responses cannot add a toast', async ({
  page,
}) => {
  await setup(page, 'guru');
  await page.evaluate(async () => {
    const { toast } = await import('/src/components/feedback.js');
    toast('PRIVATE_OLD_FEEDBACK');
    const { appState } = await import('/src/app/state.js');
    appState.user = { ...appState.user, schoolId: 'new-school' };
    (await import('/src/app/navigation.js')).renderApp();
    toast(Object.assign(new Error('PRIVATE_OBSOLETE'), { staleResponse: true }));
  });
  await expect(page.locator('.toast')).toHaveCount(0);
  await page.evaluate(async () => {
    const feedback = await import('/src/components/feedback.js');
    feedback.toast('PRIVATE_RESOURCE');
    const access = await import('/src/services/access-state.js');
    access.observeAccessFailure(
      '/messages/fixture',
      Object.assign(new Error('Access denied'), { status: 403 }),
      access.captureAccessContext('/messages/fixture'),
    );
  });
  await expect(page.locator('#root')).not.toContainText('PRIVATE_RESOURCE');
});

test('resource loading, failed load, explicit retry and successful empty result stay distinct', async ({
  page,
}) => {
  let release,
    attempts = 0;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  await setup(page, 'admin', async (q) => {
    if (new URL(q.url()).pathname === '/api/admin/users') {
      if (++attempts === 1) {
        await gate;
        return { status: 503, body: { error: 'Layanan sementara terganggu.' } };
      }
      return { status: 200, body: { items: [], total: 0, page: 1, limit: 25 } };
    }
  });
  await view(page, 'a-siswa');
  await expect(page.locator('.notice.loading')).toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('.mw-user-table')).toHaveCount(0);
  release();
  await expect(page.locator('.notice.error')).toHaveAttribute('role', 'alert');
  await expect(page.locator('.mw-user-table')).toHaveCount(0);
  await page.getByRole('button', { name: 'Coba lagi', exact: true }).click();
  await expect(page.locator('.mw-user-table')).toContainText('Belum ada data.');
  await expect(page.locator('.notice.error,.notice.loading')).toHaveCount(0);
  expect(attempts).toBe(2);
});

test('auth retains native password inputs across language and tabs without serializing values into drafts', async ({
  page,
}) => {
  await setup(page, 'public');
  await view(page, 'login-siswa');
  await page.locator('.seg button').last().click();
  await page.locator('#pw').fill('SYNTHETIC_SECRET_123');
  await page.locator('#pw2').fill('SYNTHETIC_SECRET_123');
  await page.evaluate(() => {
    window.passwordNode = document.getElementById('pw');
    window.passwordSerialized = false;
    const original = Map.prototype.set;
    Map.prototype.set = function (key, value) {
      try {
        if (JSON.stringify(value)?.includes('SYNTHETIC_SECRET_123'))
          window.passwordSerialized = true;
      } catch {}
      return original.call(this, key, value);
    };
  });
  await page.locator('[data-password-toggle=pw]').click();
  await page.locator('[data-public-language=en]').click();
  await expect(page.locator('#pw')).toHaveValue('SYNTHETIC_SECRET_123');
  expect(await page.evaluate(() => document.getElementById('pw') === window.passwordNode)).toBe(
    true,
  );
  await page.locator('.seg button').first().click();
  await page.locator('.seg button').last().click();
  await expect(page.locator('#pw')).toHaveValue('SYNTHETIC_SECRET_123');
  expect(await page.evaluate(() => window.passwordSerialized)).toBe(false);
  await view(page, 'login-guru');
  await expect(page.locator('#pw')).toHaveValue('');
  await view(page, 'login-siswa');
  await expect(page.locator('#pw')).toHaveValue('');
});

for (const role of ['siswa', 'guru'])
  test(`${role} reminder uses real 15-second check, original fired save, sound and notification with shared frame`, async ({
    page,
  }) => {
    await page.clock.install({ time: new Date('2026-12-08T10:00:00Z') });
    const { requests } = await setup(page, role);
    await page.evaluate(async (role) => {
      window.toneStarts = 0;
      window.notificationLog = [];
      window.AudioContext = class {
        currentTime = 0;
        destination = {};
        createOscillator() {
          return {
            frequency: { setValueAtTime() {} },
            connect() {},
            start() {
              window.toneStarts++;
            },
            stop() {},
          };
        }
        createGain() {
          return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} };
        }
      };
      window.Notification = class {
        static permission = 'granted';
        static requestPermission() {
          throw new Error('Must not request permission during alarm');
        }
        constructor(title, options) {
          window.notificationLog.push({ title, body: options.body });
        }
      };
      const { appState, getCurrentStudent } = await import('/src/app/state.js');
      const { localDate } = await import('/src/lib/study.js');
      const now = new Date();
      const reminder = {
        id: 909,
        student: 'Siswa contoh',
        topic: 'Jadwal aktual fixture',
        day: 'Selasa',
        date: localDate(now),
        time:
          String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0'),
        fired: false,
      };
      appState.language = 'en';
      appState.remindersEnabled = true;
      if (role === 'guru') appState.db.guruReminders = [reminder];
      else {
        const s = getCurrentStudent();
        s.tasks.forEach((t) => (t.remind = false));
        s.bkReminders = [reminder];
      }
    }, role);
    await page.clock.runFor(15000);
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('Jadwal aktual fixture');
    await expect(dialog).toContainText('2026-12-08');
    await expect(dialog).toContainText('17:00');
    await expect(dialog).toContainText('Reminders depend on an open tab.');
    await expect(dialog.getByRole('button', { name: 'OK, understood', exact: true })).toBeVisible();
    expect(await page.evaluate(() => window.toneStarts)).toBe(4);
    expect(await page.evaluate(() => window.notificationLog)).toHaveLength(1);
    await page.clock.runFor(1000);
    await expect(page.locator('#sync-status')).toHaveText('All changes saved');
    const write = requests.find(
      (r) => r.method === 'PUT' && r.path === (role === 'guru' ? '/api/school' : '/api/student'),
    );
    expect(
      role === 'guru' ? write.body.guruReminders[0].fired : write.body.data.bkReminders[0].fired,
    ).toBe(true);
    await page.clock.runFor(15000);
    expect(await page.evaluate(() => window.notificationLog)).toHaveLength(1);
    await page.getByRole('button', { name: 'OK, understood', exact: true }).click();
    await expect(dialog).toHaveCount(0);
  });

test('legacy button bridge preserves semantic variants, native disabled behavior, Honey and reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await setup(page, 'guru');
  await view(page, 'g-kelas');
  await page.getByRole('button', { name: 'Buat kelas baru', exact: false }).click();
  const primary = page.getByRole('dialog').getByRole('button', { name: 'Buat', exact: true });
  const secondary = page.getByRole('dialog').getByRole('button', { name: 'Batal', exact: true });
  expect(await primary.evaluate((el) => getComputedStyle(el).minHeight)).toBe('44px');
  expect(await primary.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(
    await secondary.evaluate((el) => getComputedStyle(el).backgroundColor),
  );
  expect(await primary.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe('0s');
  await page.keyboard.press('Escape');
  await page.evaluate(async () => {
    const { button } = await import('/src/components/ui/components.js');
    (await import('/src/components/staff-workspace.js')).staffDialog(
      'Variants',
      button({ label: 'Honey', variant: 'honey' }) +
        button({ label: 'Unavailable', disabled: true }),
    );
  });
  const honey = page.getByRole('button', { name: 'Honey', exact: true });
  expect(await honey.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
    'rgb(244, 219, 139)',
  );
  await expect(page.getByRole('button', { name: 'Unavailable', exact: true })).toBeDisabled();
});
