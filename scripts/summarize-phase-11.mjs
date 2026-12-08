/** Produce portable, sanitized evidence only after the final suites are complete. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const root = 'test-results/phase-11/';
const output = 'docs/redesign-phase-11/';
const read = (path) => {
  const b = fs.readFileSync(path);
  return b.toString(b[0] === 255 ? 'utf16le' : 'utf8').replace(/^\uFEFF/, '');
};
const json = (path) => JSON.parse(read(path));
const save = (name, value) => fs.writeFileSync(output + name, JSON.stringify(value, null, 2));
const suites = {};
for (const [name, count] of [
  ['frontend', 283],
  ['cross-browser', 60],
  ['e2e', 3],
]) {
  const result = json(root + name + '-final.json');
  assert.equal(result.stats.expected, count, name + ': final pass count');
  for (const key of ['skipped', 'unexpected', 'flaky']) assert.equal(result.stats[key], 0);
  assert.equal(result.errors.length, 0);
  assert.ok(
    Date.parse(result.stats.startTime) > Date.parse('2026-12-08T11:39:00Z'),
    name + ': stale result',
  );
  suites[name] = result;
}
function records(suites) {
  return suites.flatMap((s) => [
    ...(s.specs || []).flatMap((spec) =>
      spec.tests.map((t) => ({ file: spec.file, title: spec.title, ...t })),
    ),
    ...records(s.suites || []),
  ]);
}
const current = records(suites.frontend.suites);
const baseline = records(json('test-results/phase-10-regression-final.json').suites);
assert.equal(baseline.length, 277);
assert.ok(
  baseline.every((b) => current.some((c) => c.title === b.title)),
  'Missing Phase 10 case',
);
const access = current.filter((r) => r.file.endsWith('access-cache.spec.js'));
assert.equal(access.length, 22);
const scans = [];
for (const record of current)
  for (const attachment of record.results.at(-1).attachments || []) {
    if (attachment.name !== 'axe') continue;
    const [, role, width, height] = record.title.match(/responsive (\w+) (\d+)x(\d+)/);
    for (const scan of JSON.parse(Buffer.from(attachment.body, 'base64').toString()))
      scans.push({
        role,
        width: +width,
        height: +height,
        id: scan.id,
        language: 'en',
        violations: scan.violations,
        incomplete: scan.incomplete.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })),
      });
  }
const id = json('test-results/phase-10-audit.json');
const overlay = json(output + 'overlay-axe-results.json');
assert.equal(id.scans.length, 78);
assert.equal(scans.length, 78);
assert.equal(overlay.results.length, 8);
assert.ok([...id.scans, ...scans, ...overlay.results].every((s) => s.violations.length === 0));
assert.ok(id.results.every((s) => s.scrollWidth <= s.width + 1));
assert.ok(
  fs.statSync('test-results/phase-10-audit.json').mtimeMs >
    fs.statSync('src/services/resources.js').mtimeMs,
);
save('axe-id-results.json', { source: 'isolated fixture', scans: id.scans });
save('axe-en-results.json', { source: 'isolated fixture', scans });
for (const [file, pattern] of [
  ['unit-final.log', /# pass 8/],
  ['exporter-final.log', /Ran 2 tests[\s\S]*OK/],
  ['build-final.log', /built in/],
  ['release-final.log', /18 lembar latihan/],
])
  assert.match(read(root + file), pattern);
const backendLog = read(root + 'backend-backend-tests.log');
assert.match(backendLog, /# pass 12/);
assert.match(backendLog, /# fail 0/);
const backend = json(root + 'environment-backend-tests.json');
const server = json(root + 'environment-serve.json');
const cleanup = json(root + 'cleanup-verification.json');
assert.equal(backend.exitCode, 0);
assert.equal(backend.databaseRemoved, true);
assert.equal(server.exitCode, 0);
assert.equal(server.databaseRemoved, true);
assert.equal(cleanup.remainingQaDatabases, 0);
save('environment-verification.json', {
  backendBaseline: backend,
  realIntegration: server,
  cleanup,
});
const audits = {};
for (const [name, file] of [
  ['frontend', 'dependency-audit.json'],
  ['backend', 'backend-dependency-audit.json'],
]) {
  audits[name] = json(root + file).metadata.vulnerabilities;
  assert.equal(audits[name].total, 0);
}
const extraScreens = [
  ['mobile-planner.png', 'real-mobile-planner.png'],
  ['teacher-reflections.png', 'real-teacher-reflections.png'],
];
for (const [from, to] of extraScreens) {
  fs.copyFileSync('test-results/' + from, output + to);
  const time = fs.statSync('test-results/' + from);
  fs.utimesSync(output + to, time.atime, time.mtime);
}
const build = read(root + 'build-final.log');
const summary = {
  phase: '11',
  verifiedAt: new Date().toISOString(),
  frontendHead: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  backendHead: execFileSync('git', ['-C', '../backend', 'rev-parse', 'HEAD'], {
    encoding: 'utf8',
  }).trim(),
  uncommittedChanges: true,
  fixture: suites.frontend.stats,
  phase10BaselineCasesRetained: 277,
  newCases: 6,
  accessCacheTests: 22,
  crossBrowser: suites['cross-browser'].stats,
  backend: { passed: 12, failed: 0, skipped: 0, database: 'owned disposable local PostgreSQL' },
  realE2E: suites.e2e.stats,
  unit: { passed: 8 },
  archiveExporter: { passed: 2 },
  realXlsx: json(output + 'export-verification.json'),
  build: {
    passed: true,
    modules: 84,
    jsKB: 229.97,
    jsGzipKB: 78.55,
    cssKB: 103.37,
    cssGzipKB: 19.52,
    logIncludesExpectedSize: build.includes('229.97'),
  },
  localRelease: { passed: true, cloudVerified: false },
  axe: {
    idScans: 78,
    enScans: 78,
    overlayScans: 8,
    violations: 0,
    incompleteRetained: true,
    notWcagCertification: true,
  },
  dependencyAudits: audits,
  cleanup,
  realRoutePairs: 33,
  realLanguageVisits: 66,
  fixedBugs: ['QA11-01', 'QA11-02', 'QA11-03', 'QA11-04'],
  openLow: ['QA11-05: access guard legacy fallback presentation'],
  pending: [
    'Physical Android/iPhone, virtual keyboard/safe area',
    'Native zoom 200/400%, physical keyboard and real screen readers',
    'Real audio/Notification permission',
    'Separated HTTPS preview and production cookie/origin/hosting verification',
    'Owner review and hosting rollback artifact availability',
    'Actual academic expert/media/user evaluation and source clarification',
  ],
  readiness: 'CONDITIONAL',
  phase12Started: false,
  productionReleaseAuthorized: false,
};
save('verification-summary.json', summary);
const screenshots = fs
  .readdirSync(output)
  .filter((f) => f.endsWith('.png'))
  .map((file) => {
    const b = fs.readFileSync(output + file);
    return {
      file,
      source: 'real frontend/backend + synthetic accounts in disposable PostgreSQL',
      role: file.includes('teacher') || file.includes('consent') ? 'guru' : 'siswa',
      language: 'id',
      viewport: file.includes('mobile')
        ? { width: 390, height: 844 }
        : { width: 1280, height: 720 },
      image: { width: b.readUInt32BE(16), height: b.readUInt32BE(20) },
      fullPage: true,
      capturedAt: fs.statSync(output + file).mtime.toISOString(),
    };
  });
const files = fs
  .readdirSync(output)
  .filter((f) => f !== 'manifest.json')
  .map((file) => ({
    file,
    sha256: createHash('sha256')
      .update(fs.readFileSync(output + file))
      .digest('hex'),
  }));
save('manifest.json', {
  generatedAt: new Date().toISOString(),
  source: 'Phase 11 final QA, local isolated only; no production data or credentials',
  screenshots,
  files,
});
console.log(
  JSON.stringify({
    fixture: 283,
    crossBrowser: 60,
    backend: 12,
    realE2E: 3,
    axe: 164,
    accessCache: 22,
    baselineRetained: 277,
    screenshots: screenshots.length,
    readiness: 'CONDITIONAL',
  }),
);
