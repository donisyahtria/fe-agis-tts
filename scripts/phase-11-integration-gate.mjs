import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveConfig } from 'vite';

export default async function gate() {
  assert.equal(process.env.E2E_FRONTEND_PORT, '5181');
  assert.equal(process.env.BACKEND_URL, 'http://127.0.0.1:3011');
  const state = JSON.parse(readFileSync('test-results/phase-11/environment-serve.json', 'utf8'));
  assert.equal(state.createdByRunner, true);
  assert.equal(state.finishedAt, undefined);
  assert.match(state.database, /^tts_qa11_\d+_[a-f0-9]{12}$/);
  assert.equal(state.host, 'localhost');
  assert.equal(state.port, 5432);
  assert.equal(state.allDatabaseVariablesOverridden, true);
  const config = await resolveConfig({}, 'serve');
  assert.equal(config.server.proxy['/api'].target, 'http://127.0.0.1:3011');
  for (const base of ['http://127.0.0.1:3011', 'http://localhost:5181']) {
    const r = await fetch(base + '/api/health');
    assert.equal(r.status, 200);
    assert.deepEqual(await r.json(), { ok: true });
  }
}
