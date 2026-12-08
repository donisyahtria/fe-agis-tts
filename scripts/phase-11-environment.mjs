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
if (!['backend-tests', 'serve'].includes(mode)) throw Error('Use backend-tests or serve.');
const log = resolve(output, `backend-${mode}.log`);
writeFileSync(log, '');
const safe = (s) =>
  s.toString().replace(/postgres(?:ql)?:\/\/[^\s"']+/g, '[database URL redacted]');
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
function run(args) {
  return new Promise((res, rej) => {
    child = spawn(process.execPath, args, { cwd: backend, env, stdio: ['pipe', 'pipe', 'pipe'] });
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
    existingTool: mode === 'serve' ? 'scripts/prepare-e2e.mjs' : 'node --test tests/*.test.js',
    startedAt: new Date().toISOString(),
  };
  writeFileSync(resolve(output, `environment-${mode}.json`), JSON.stringify(evidence, null, 2));
  console.log(
    `Isolated local QA database created (${mode}); sanitized log: test-results/phase-11/backend-${mode}.log`,
  );
  const files = ['tests/api.test.js', 'tests/pdf-api.test.js', 'tests/production-config.test.js'];
  const code = await run(mode === 'serve' ? ['scripts/prepare-e2e.mjs'] : ['--test', ...files]);
  process.exitCode = code;
  evidence.exitCode = code;
  evidence.finishedAt = new Date().toISOString();
  await cleanup();
  evidence.databaseRemoved = true;
  writeFileSync(resolve(output, `environment-${mode}.json`), JSON.stringify(evidence, null, 2));
  console.log(`Backend ${mode} exit ${code}; owned QA database removed.`);
} finally {
  process.stdin.pause();
  await cleanup();
}
