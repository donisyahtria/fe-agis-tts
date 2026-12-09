/** Run existing backend tooling against an owned, disposable LOCAL QA database only. */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFileSync, mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const frontend = fileURLToPath(new URL('../', import.meta.url));
const backend = resolve(frontend, '../backend');
const requireBackend = createRequire(resolve(backend, 'package.json'));
const { parse } = requireBackend('dotenv');
const { PrismaClient } = requireBackend('@prisma/client');
const source = parse(readFileSync(resolve(backend, '.env')));
const local = new URL(source.DATABASE_URL || '');
if (
  !['postgres:', 'postgresql:'].includes(local.protocol) ||
  !['localhost', '127.0.0.1', '[::1]'].includes(local.hostname) ||
  (local.port && local.port !== '5432')
)
  throw Error('QA requires local PostgreSQL on port 5432.');
const name = `tts_qa11_${process.pid}_${randomBytes(6).toString('hex')}`;
local.pathname = '/postgres';
local.search = '';
const control = new PrismaClient({ datasourceUrl: local.href });
const output = resolve(frontend, 'test-results/phase-11');
mkdirSync(output, { recursive: true });
const mode = process.argv[2];
if (!['backend-tests', 'serve', 'owner-change-integration'].includes(mode))
  throw Error('Use backend-tests, serve, or owner-change-integration.');
const log = resolve(output, `backend-${mode}.log`);
writeFileSync(log, '');
let transientCredentials = [];
const safe = (s) => {
  let text = s.toString().replace(/postgres(?:ql)?:\/\/[^\s"']+/g, '[database URL redacted]');
  for (const credential of transientCredentials)
    if (credential) text = text.replaceAll(credential, '[QA credential redacted]');
  return text;
};
let owned = false,
  child,
  finishing;
async function cleanup() {
  if (owned && /^tts_qa11_\d+_[a-f0-9]{12}$/.test(name)) {
    await control.$executeRawUnsafe(`DROP DATABASE "${name}" WITH (FORCE)`);
    owned = false;
  }
  await control.$disconnect();
}
function run(args, cwd = backend, runEnv = env) {
  return new Promise((res, rej) => {
    child = spawn(process.execPath, args, { cwd, env: runEnv, stdio: ['pipe', 'pipe', 'pipe'] });
    for (const stream of [child.stdout, child.stderr])
      stream.on('data', (data) => appendFileSync(log, safe(data)));
    child.on('error', rej);
    child.on('exit', (code) => {
      child = null;
      res(code ?? 1);
    });
  });
}
const database = new URL(local);
database.pathname = '/' + name;
// Explicitly override ALL effective database variants; dotenv cannot replace these.
const env = {
  ...process.env,
  DATABASE_URL: database.href,
  TEST_DATABASE_URL: database.href,
  DIRECT_DATABASE_URL: database.href,
  DIRECT_URL: database.href,
  NODE_ENV: 'test',
  VERCEL: '',
  APP_ORIGIN: 'http://localhost:5181',
  E2E_FRONTEND_PORT: '5181',
  E2E_BACKEND_PORT: '3011',
  PORT: '3011',
  SEED_DEMO: 'false',
  TEACHER_INVITE_CODE: 'qa11-synthetic-only',
};
async function runOwnerChangeIntegration(evidence) {
  const adminPassword = randomBytes(32).toString('base64url');
  const qaPassword = randomBytes(32).toString('base64url');
  transientCredentials = [adminPassword, qaPassword];
  const backendEnv = {
    ...env,
    ADMIN_EMAIL: 'admin-e2e@example.com',
    ADMIN_NAME: 'Admin E2E',
    ADMIN_PASSWORD: adminPassword,
  };
  const prismaCli = requireBackend.resolve('prisma/build/index.js');
  const setupCommands = [
    [prismaCli, 'migrate', 'deploy'],
    ['prisma/seed.js'],
    ['scripts/create-admin.mjs'],
  ];
  for (const args of setupCommands) {
    const code = await run(args, backend, backendEnv);
    if (code !== 0) throw Error('Disposable QA database preparation failed; see sanitized runner log.');
  }

  const server = spawn(process.execPath, ['src/index.js'], {
    cwd: backend,
    env: backendEnv,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  for (const stream of [server.stdout, server.stderr])
    stream.on('data', (data) => appendFileSync(log, safe(data)));
  const stopServer = async () => {
    if (server.exitCode !== null) return;
    server.kill();
    await Promise.race([
      new Promise((resolveExit) => server.once('exit', resolveExit)),
      new Promise((resolveTimeout) => setTimeout(resolveTimeout, 5000)),
    ]);
    if (server.exitCode === null) server.kill('SIGKILL');
  };

  try {
    let healthy = false;
    for (let attempt = 0; attempt < 60; attempt++) {
      if (server.exitCode !== null)
        throw Error('Disposable QA backend stopped during startup; see sanitized runner log.');
      try {
        const response = await fetch('http://127.0.0.1:3011/api/health', {
          signal: AbortSignal.timeout(1000),
        });
        if (response.ok) {
          healthy = true;
          break;
        }
      } catch {}
      await new Promise((resolveDelay) => setTimeout(resolveDelay, 500));
    }
    if (!healthy) throw Error('Disposable QA backend did not become healthy.');

    const testEnv = {
      ...env,
      BACKEND_URL: 'http://127.0.0.1:3011',
      E2E_ADMIN_PASSWORD: adminPassword,
      E2E_QA_PASSWORD: qaPassword,
    };
    delete testEnv.ADMIN_PASSWORD;
    const playwrightCli = resolve(frontend, 'node_modules/@playwright/test/cli.js');
    const testOutput = 'test-results/owner-change-request-01/runtime-credential-closure';
    const code = await run(
      [playwrightCli, 'test', 'tests/e2e/owner-change-request.spec.js', '--config=playwright.config.js', `--output=${testOutput}`],
      frontend,
      testEnv,
    );
    evidence.existingTool =
      'local PostgreSQL disposable database, Prisma migrate deploy, backend seed/admin bootstrap, and focused Playwright integration';
    evidence.integrationExitCode = code;
    return code;
  } finally {
    await stopServer();
    transientCredentials = [];
  }
}
const finish = () =>
  (finishing ||= (async () => {
    if (child) child.stdin.write('stop\n');
  })());
process.on('SIGINT', finish);
process.on('SIGTERM', finish);
process.stdin.on('data', (data) => {
  if (data.toString().trim() === 'stop') finish();
});
try {
  const identity = await control.$queryRawUnsafe(
    'SELECT inet_server_addr()::text AS address, inet_server_port() AS port',
  );
  if (!['127.0.0.1/32', '::1/128'].includes(identity[0].address) || identity[0].port !== 5432)
    throw Error('Database connection did not reach loopback.');
  await control.$executeRawUnsafe(`CREATE DATABASE "${name}"`);
  owned = true;
  const evidence = {
    mode,
    host: 'localhost',
    port: 5432,
    database: name,
    createdByRunner: true,
    sourceDatabaseNeverMutated: true,
    allDatabaseVariablesOverridden: true,
    frontend: 'http://localhost:5181',
    backend: 'http://127.0.0.1:3011',
    seedDemo: false,
    existingTool:
      mode === 'serve'
        ? 'scripts/prepare-e2e.mjs'
        : mode === 'owner-change-integration'
          ? 'focused Owner Change Request 01 real integration on runner-owned disposable PostgreSQL'
          : 'node --test tests/*.test.js',
    startedAt: new Date().toISOString(),
  };
  const evidencePath = resolve(
    output,
    `environment-${mode === 'owner-change-integration' ? 'serve' : mode}.json`,
  );
  writeFileSync(evidencePath, JSON.stringify(evidence, null, 2));
  console.log(
    `Isolated local QA database created (${mode}); sanitized log: test-results/phase-11/backend-${mode}.log`,
  );
  const files = ['tests/api.test.js', 'tests/pdf-api.test.js', 'tests/production-config.test.js'];
  const code =
    mode === 'serve'
      ? await run(['scripts/prepare-e2e.mjs'])
      : mode === 'owner-change-integration'
        ? await runOwnerChangeIntegration(evidence)
        : await run(['--test', ...files]);
  process.exitCode = code;
  evidence.exitCode = code;
  evidence.finishedAt = new Date().toISOString();
  await cleanup();
  evidence.databaseRemoved = true;
  writeFileSync(evidencePath, JSON.stringify(evidence, null, 2));
  console.log(`Backend ${mode} exit ${code}; owned QA database removed.`);
} finally {
  process.stdin.pause();
  await cleanup();
}
