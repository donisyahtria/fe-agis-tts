/** Local evidence only, isolated synthetic API, no real accounts/database. */
import { chromium, firefox, webkit } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { setup, view } from './phase-10-support.mjs';
const directory = 'docs/redesign-phase-10',
  manifest = [];
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
async function session(role, width = 390, height = 844, override) {
  const context = await browser.newContext({
    baseURL: 'http://127.0.0.1:5174',
    viewport: { width, height },
    timezoneId: 'Asia/Jakarta',
  });
  const page = await context.newPage();
  await setup(page, role, override);
  return page;
}
async function capture(page, file, role, route, description, fullPage = false) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.allSettled(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished),
    );
  });
  await page.screenshot({ path: `${directory}/${file}.png`, fullPage });
  manifest.push({
    file: `${file}.png`,
    role,
    route,
    description,
    viewport: page.viewportSize(),
    fullPage,
    browser: `Edge ${browser.version()}`,
    language: await page.locator('html').getAttribute('lang'),
    source: 'isolated synthetic API; no real account or database',
  });
}
try {
  const publicPage = await session('public', 320, 568);
  await capture(
    publicPage,
    'public-320',
    'public',
    'home',
    'Narrow public header, language, login and complete menu',
  );
  await view(publicPage, 'login-siswa');
  await publicPage.locator('.seg button').last().click();
  await publicPage.locator('#pw2').focus();
  await capture(
    publicPage,
    'registration-320',
    'public',
    'login-siswa',
    'Native registration/password/consent and scrolling at 320px',
  );
  await publicPage.setViewportSize({ width: 390, height: 844 });
  await view(publicPage, 'login-admin');
  await capture(publicPage, 'auth-390', 'public', 'login-admin', 'Auth and public header at 390px');
  await publicPage.context().close();
  const student = await session('siswa', 768, 1024);
  await view(student, 'rencana');
  await capture(student, 'planner-tablet', 'siswa', 'rencana', 'Planner tablet portrait');
  await student.setViewportSize({ width: 390, height: 844 });
  await view(student, 'refleksi');
  await capture(
    student,
    'reflection-full-page',
    'siswa',
    'refleksi',
    'Complete long student reflection and consent, mobile full page',
    true,
  );
  await student.setViewportSize({ width: 390, height: 450 });
  await view(student, 'hubungi');
  await student.locator('#pm').fill('Contoh draft pesan sintetis, belum dikirim.');
  await student.locator('#pm').focus();
  await capture(
    student,
    'message-reduced-height',
    'siswa',
    'hubungi',
    'Reduced layout viewport and focused draft; NOT a physical virtual keyboard test',
  );
  await student.setViewportSize({ width: 320, height: 568 });
  await view(student, 'fokus');
  await student.locator('#tg').focus();
  await capture(
    student,
    'focus-keyboard',
    'siswa',
    'fokus',
    'Visible Honey keyboard focus on Forest timer surface',
  );
  await student.setViewportSize({ width: 1920, height: 1080 });
  await view(student, 'beranda');
  await capture(
    student,
    'student-desktop-1920',
    'siswa',
    'beranda',
    'Large desktop approved composition and bounded content',
  );
  await student.context().close();
  const teacher = await session('guru', 768, 1024);
  await view(teacher, 'g-kelas');
  await capture(teacher, 'teacher-tablet', 'guru', 'g-kelas', 'Class table at tablet width');
  await teacher.setViewportSize({ width: 390, height: 844 });
  await view(teacher, 'g-masuk');
  await teacher.locator('.mw-message-select').first().click();
  await capture(
    teacher,
    'teacher-inbox-mobile',
    'guru',
    'g-masuk',
    'Mobile consultation detail and reply',
  );
  await teacher.setViewportSize({ width: 320, height: 568 });
  await teacher.locator('[data-shell-menu]').click();
  await teacher.getByRole('dialog').locator('[data-route=g-akun]').focus();
  await capture(
    teacher,
    'menu-last-items',
    'guru',
    'g-masuk',
    'Actual menu scroll to Proposal Survey, Guides, Account; fixed account tools remain accessible',
  );
  await teacher.keyboard.press('Escape');
  await teacher.evaluate(async () =>
    (await import('/src/features/reminders/reminders.js')).triggerSystemAlert(
      'Pengingat belajar',
      'Contoh jadwal sintetis, pukul 17.00.',
    ),
  );
  await capture(
    teacher,
    'alarm-ack-focus',
    'guru',
    'g-masuk',
    'Alarm acknowledgement receives visible focus, context and close remain',
  );
  await teacher.keyboard.press('Escape');
  await teacher.setViewportSize({ width: 1440, height: 900 });
  await view(teacher, 'g-dasbor');
  await capture(
    teacher,
    'teacher-desktop-1440',
    'guru',
    'g-dasbor',
    'Desktop summary and contrast on applied filters',
  );
  await teacher.context().close();
  const admin = await session('admin');
  await view(admin, 'a-pengguna');
  await capture(
    admin,
    'admin-users-mobile',
    'admin',
    'a-pengguna',
    'User cards and applied filter summary',
  );
  await view(admin, 'a-sekolah');
  await admin.getByRole('button', { name: 'Tambah sekolah', exact: true }).click();
  await admin.locator('#resource-form [type=submit]').click();
  await capture(
    admin,
    'validation-localized',
    'admin',
    'a-sekolah',
    'Localized inline required error plus unchanged native constraint feedback',
  );
  await admin.keyboard.press('Escape');
  await admin.setViewportSize({ width: 1280, height: 800 });
  await admin.addStyleTag({ content: 'html {font-size:200%}' });
  await view(admin, 'a-pengguna', 'en');
  await capture(
    admin,
    'text-200-percent',
    'admin',
    'a-pengguna',
    'Root text 200 percent; this is text resizing, not browser zoom',
  );
  await admin.evaluate(() => (document.documentElement.style.fontSize = '100%'));
  await view(admin, 'a-pengguna', 'en');
  await admin.evaluate(() => {
    const sizes = [...document.querySelectorAll('body *')]
      .filter((e) => e instanceof HTMLElement)
      .map((e) => [e, parseFloat(getComputedStyle(e).fontSize)]);
    for (const [e, size] of sizes) e.style.fontSize = `${size * 2}px`;
    // Capture the initial enlarged-text view, rather than the prior screen's scroll anchor.
    document.querySelector('.cp-sidebar').scrollTop = 0;
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  await capture(
    admin,
    'computed-text-200',
    'admin',
    'a-pengguna',
    'All HTML computed font sizes doubled including px; stress emulation, not native browser zoom',
  );
  await admin.evaluate(() => {
    document.documentElement.style.fontSize = '100%';
    document.querySelectorAll('body *').forEach((e) => e.style.removeProperty('font-size'));
  });
  await admin.setViewportSize({ width: 320, height: 568 });
  await view(admin, 'a-laporan', 'en');
  await capture(
    admin,
    'reflow-320',
    'admin',
    'a-laporan',
    '320 CSS px reflow equivalent; local data table scroll retained',
  );
  const failure = await session('admin', 390, 844, (q) =>
    new URL(q.url()).pathname === '/api/admin/users'
      ? { status: 503, body: { error: 'Gangguan sementara fixture. Data belum dapat dimuat.' } }
      : null,
  );
  await view(failure, 'a-siswa');
  await failure.getByRole('button', { name: 'Coba lagi', exact: true }).focus();
  await capture(
    failure,
    'error-retry',
    'admin',
    'a-siswa',
    'Error remains distinct from empty, retry gap and keyboard focus',
  );
  await failure.context().close();
  await admin.context().close();
  for (const [name, type] of Object.entries({ Firefox: firefox, WebKit: webkit })) {
    const other = await type.launch({ timeout: 20000 });
    try {
      const context = await other.newContext({
        baseURL: 'http://127.0.0.1:5174',
        viewport: { width: 390, height: 844 },
      });
      const page = await context.newPage();
      await setup(page, 'public');
      await view(page, 'login-siswa');
      await page.evaluate(() => document.fonts.ready);
      const file = `auth-${name.toLowerCase()}.png`;
      await page.screenshot({ path: `${directory}/${file}` });
      manifest.push({
        file,
        role: 'public',
        route: 'login-siswa',
        description: 'Representative auth cross-browser',
        viewport: page.viewportSize(),
        browser: `${name} ${other.version()}`,
        language: 'id',
        source: 'isolated synthetic API; no real account or database',
      });
    } finally {
      await other.close();
    }
  }
  await writeFile(
    `${directory}/manifest.json`,
    JSON.stringify(
      { phase: '10', capturedAt: new Date().toISOString(), screenshots: manifest },
      null,
      2,
    ),
  );
  console.log(`${manifest.length} screenshots captured`);
} finally {
  await browser.close();
}
