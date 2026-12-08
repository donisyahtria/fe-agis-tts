/** Local release preparation only. All browser API requests use isolated fixtures. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createServer, preview } from 'vite';
import { chromium, expect } from '@playwright/test';
import { createPreviewApi } from '../dev/preview-api.js';
import { createStudentWorkspacePreview } from '../dev/student-workspace-fixture.js';
import { createStaffWorkspacePreview } from '../dev/staff-workspace-fixture.js';

const root = fileURLToPath(new URL('../', import.meta.url));
process.chdir(root);
const evidence = 'docs/redesign-phase-12', temporary = 'test-results/phase-12';
fs.mkdirSync(evidence, { recursive: true });
fs.mkdirSync(temporary, { recursive: true });
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', windowsHide: true }).trim();
const sha = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const write = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
const candidate = git('rev-parse', 'HEAD'), original = git('rev-parse', 'main');
assert.equal(git('branch', '--show-current'), 'redesign/calm-productivity');
assert.equal(original, git('rev-parse', 'backup/ui-live-v1'));
assert.equal(candidate, 'dd0a7aeca8b91d3001c8ddd56603816ca0ad3bcd');

// Archive source without checkout, worktree, dependency installs, or Git ref changes.
const snapshot = path.resolve(temporary, 'v1-source');
fs.mkdirSync(snapshot, { recursive: true });
const archive = path.resolve(temporary, 'v1-source.zip');
execFileSync('git', ['archive', '--format=zip', '--output', archive, original,
  'src', 'public', 'index.html', 'dev', 'vite.config.js', 'package.json'], { windowsHide: true });
execFileSync('python', ['-c',
  'import pathlib,sys,zipfile; p=pathlib.Path(sys.argv[2]).resolve(); z=zipfile.ZipFile(sys.argv[1]); assert all((p/n).resolve().is_relative_to(p) for n in z.namelist()); z.extractall(p)',
  archive, snapshot], { windowsHide: true });

function files(dir) { return fs.readdirSync(dir, { withFileTypes: true }).flatMap(f => {
  const p = path.join(dir, f.name); return f.isDirectory() ? files(p) : [p.replaceAll('\\', '/')];
}); }
const builtFiles = files('dist');
assert(!builtFiles.some(f => /(?:^|\/)(?:dev|docs|tests|research-data|preview\.html|design-system\.html|\.env[^/]*)($|\/)|\.(?:map|sql|zip)$/i.test(f)));
const scripts = builtFiles.filter(f => /\.(?:js|css|html|json)$/.test(f));
for (const file of scripts) {
  const text = fs.readFileSync(file, 'utf8');
  assert(!/createPreviewApi|createStudentWorkspacePreview|createStaffWorkspacePreview|preview123|@preview\.test|postgres(?:ql)?:\/\/|PRIVATE_GUARD_|preview-entry|design-system-entry|\/dev\/preview/.test(text), `Development/private marker in ${file}`);
}
const assetManifest = builtFiles.map(file => ({ file, bytes: fs.statSync(file).size, sha256: sha(file) }));
write(`${evidence}/build-artifacts.json`, { candidate, generatedAt: new Date().toISOString(),
  sourceUnchangedFromPhase11: true, buildOutput: 'dist', forbiddenMarkersDetected: 0,
  note: 'Static file/known-marker audit, not universal secret scanning or security certification', files: assetManifest });

const cases = [
  ['landing', 'public', 'home'], ['login', 'public', 'login-siswa'],
  ['student-dashboard', 'siswa', 'beranda'], ['planner', 'siswa', 'rencana'],
  ['focus', 'siswa', 'fokus'], ['notes', 'siswa', 'rangkum'], ['reflection', 'siswa', 'refleksi'],
  ['teacher-dashboard', 'guru', 'g-dasbor'], ['teacher-inbox', 'guru', 'g-masuk'],
  ['admin-dashboard', 'admin', 'a-ringkasan'], ['admin-users-mobile', 'admin', 'a-pengguna', 390, 844],
];
const screenshots = [], checks = [];
let rc, v1, browser;
async function setup(role, origin, viewport = { width: 1440, height: 900 }) {
  const context = await browser.newContext({ baseURL: origin, viewport });
  const page = await context.newPage(), errors = [], assetErrors = [], network = [];
  const api = role === 'public' ? createPreviewApi('public') : role === 'siswa'
    ? createStudentWorkspacePreview() : createStaffWorkspacePreview(role);
  const control = { deny: false, unavailable: false, guest: false, stateReads: 0 };
  const guest = createPreviewApi('public');
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (!r.url().includes('/api/') && r.status() >= 400) assetErrors.push({ status: r.status(), path: new URL(r.url()).pathname }); });
  await page.route('**/*', async route => {
    const q = route.request(), url = new URL(q.url());
    if (url.origin !== origin) { network.push(url.origin); return route.abort(); }
    if (!url.pathname.startsWith('/api/')) return route.continue();
    if (url.pathname === '/api/state') control.stateReads++;
    if (control.unavailable) return route.fulfill({ status: 503, json: { error: 'Layanan uji sementara tidak tersedia.' } });
    if (control.deny) return route.fulfill({ status: 401, json: { error: 'Silakan masuk kembali.', messageEn: 'Please sign in again.' } });
    const r = await (control.guest ? guest : api)(q.url(), { method: q.method(), body: q.postData() || undefined });
    return route.fulfill({ status: r.status, json: r.body });
  });
  return { page, context, errors, assetErrors, network, control };
}
async function settle(page) {
  await expect(page.getByRole('heading').first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
}
async function navigate(page, view, version, width) {
  if (version === 'v1') {
    await page.evaluate(async view => (await import('/src/app/navigation.js')).navigate(view), view);
  } else if (view !== 'home') {
    if (width < 768) await page.locator('[data-shell-menu]').click();
    const target = width < 768
      ? page.locator(`dialog [data-route="${view}"]`).first()
      : page.locator(`[data-route="${view}"]:visible`).first();
    await target.click();
  }
  await settle(page);
}
async function capture(page, name, version, role, width, height) {
  const file = `${version}-${name}.png`;
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: `${evidence}/${file}`, fullPage: true, animations: 'disabled' });
  screenshots.push({ file, version, role, language: 'id', viewport: { width, height }, fullPage: true,
    capturedAt: new Date().toISOString(), sourceCommit: version === 'v1' ? original : candidate,
    source: version === 'v1' ? 'Git main source snapshot on local Vite; current isolated synthetic API fixture; not a historical live-deployment capture' : 'Production dist on local Vite preview; isolated synthetic API fixture; not real backend integration' });
}
try {
  rc = await preview({ root, configFile: path.join(root, 'vite.config.js'), preview: { host: '127.0.0.1', port: 5182, strictPort: true } });
  v1 = await createServer({ root: snapshot, configFile: path.join(snapshot, 'vite.config.js'), server: { host: '127.0.0.1', port: 5183, strictPort: true } });
  await v1.listen();
  browser = await chromium.launch({ channel: 'msedge' });
  for (const version of ['v1', 'v2']) for (const [name, role, view, width = 1440, height = 900] of cases) {
    const origin = `http://127.0.0.1:${version === 'v1' ? 5183 : 5182}`;
    const s = await setup(role, origin, { width, height });
    try {
      await s.page.goto('/'); await settle(s.page);
      await navigate(s.page, view, version, width);
      await expect(s.page.locator('.work-footer')).toContainText('Doni Syahtria');
      await expect(s.page.locator('.work-footer')).toContainText('Asyura Nur Agisha');
      if (version === 'v2') {
        for (const language of ['en', 'id']) {
          await s.page.locator(`[data-language="${language}"]:visible,[data-public-language="${language}"]:visible`).first().click();
          await expect(s.page.locator('html')).toHaveAttribute('lang', language);
          await settle(s.page);
        }
        assert.equal(await s.page.evaluate(() => document.documentElement.scrollWidth), width, `${name} overflow`);
        assert.equal(s.assetErrors.length, 0, JSON.stringify(s.assetErrors));
        assert.equal(s.network.length, 0, 'RC should not load external resources');
      }
      assert.equal(s.errors.length, 0, JSON.stringify(s.errors));
      await capture(s.page, name, version, role, width, height);
      checks.push({ version, case: name, role, result: 'PASS', languagesChecked: version === 'v2' ? ['id', 'en'] : ['id'], externalOriginsBlocked: [...new Set(s.network)] });
      console.log('PASS', version, name);
    } finally { await s.context.close(); }
  }
  for (const pathname of ['/', '/admin/login', '/tentang-karya', '/ketentuan-penggunaan']) {
    const s = await setup('public', 'http://127.0.0.1:5182');
    try {
      await s.page.goto(pathname); await settle(s.page); await s.page.reload(); await settle(s.page);
      await expect(s.page.locator('.cp-shell')).toHaveCount(0);
      if (pathname === '/admin/login') await expect(s.page.locator('[data-view="login-admin"]')).toBeVisible();
      assert.equal(s.errors.length + s.assetErrors.length, 0);
      checks.push({ case: `direct-and-refresh ${pathname}`, result: 'PASS' });
    } finally { await s.context.close(); }
  }
  for (const role of ['siswa', 'guru', 'admin']) {
    const s = await setup(role, 'http://127.0.0.1:5182');
    try {
      await s.page.goto('/'); await settle(s.page); await s.page.reload(); await settle(s.page);
      await expect(s.page.locator('.cp-shell')).toBeVisible();
      assert.equal(s.control.stateReads, 2);
      checks.push({ case: `protected-session-refresh ${role}`, result: 'PASS', note: 'Internal workspace view resets to role home by existing bootstrap; no invented private URL' });
    } finally { await s.context.close(); }
  }
  for (const language of ['id', 'en']) {
    const s = await setup('guru', 'http://127.0.0.1:5182', { width: 390, height: 844 });
    try {
      await s.page.goto('/'); await settle(s.page);
      await s.page.locator(`[data-language="${language}"]:visible`).click();
      s.control.deny = true;
      await s.page.getByRole('button', { name: language === 'id' ? 'Perbarui data' : 'Refresh data', exact: true }).click();
      await expect(s.page.locator('[data-session-unavailable]')).toBeVisible();
      await expect(s.page.locator('.cp-shell')).toHaveCount(0);
      await expect(s.page.locator('body')).toHaveCSS('background-color', 'rgb(247, 247, 242)');
      s.control.deny = false; s.control.guest = true;
      await s.page.locator('[data-session-unavailable] a').click();
      await settle(s.page); await expect(s.page.locator('.cp-shell')).toHaveCount(0);
      await expect(s.page.locator('[data-session-unavailable]')).toHaveCount(0);
      checks.push({ case: `dist-session-denial-and-existing-recovery ${language}`, result: 'PASS' });
    } finally { await s.context.close(); }
  }
  const s = await setup('public', 'http://127.0.0.1:5182');
  try {
    s.control.unavailable = true;
    await s.page.goto('/');
    await expect(s.page.getByRole('button', { name: 'Hubungkan ulang', exact: true })).toBeVisible();
    await expect(s.page.locator('.cp-shell')).toHaveCount(0);
    s.control.unavailable = false;
    await s.page.getByRole('button', { name: 'Hubungkan ulang', exact: true }).click(); await settle(s.page);
    checks.push({ case: 'dist-bootstrap-error-and-existing-retry', result: 'PASS' });
  } finally { await s.context.close(); }
  write(`${evidence}/release-verification.json`, { verifiedAt: new Date().toISOString(), candidate, original,
    browser: { engine: 'Edge', version: browser.version() }, sourceChanges: false,
    fixtureOnly: true, allApiIntercepted: true, backendStarted: false, databaseUsed: false,
    hostedIntegrationVerified: false, phase11SuitesRerun: false, checks });
  write(`${evidence}/manifest.json`, { generatedAt: new Date().toISOString(), screenshots,
    note: 'V1 source reproduction and V2 built UI use isolated synthetic fixtures, not production accounts. No academic evaluation inferred.',
    files: fs.readdirSync(evidence).filter(f => f !== 'manifest.json').sort().map(file => ({ file, sha256: sha(`${evidence}/${file}`) })) });
  console.log('Local release preparation PASS:', checks.length, 'checks;', screenshots.length, 'comparison screenshots');
} finally {
  await browser?.close(); await v1?.close();
  if (rc) await new Promise(resolve => rc.httpServer.close(resolve));
}
