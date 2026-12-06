/** Uji aturan akses dan perhitungan yang dapat menimbulkan salah peran, tenggat, atau jumlah pengingat. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { canOpen, homeForRole } from '../src/app/access.js';
import { sortTasks, activeReminderCount } from '../src/lib/planning.js';
test('akses tiga peran tidak saling membuka halaman pengelolaan', () => {
  assert.equal(homeForRole('admin'), 'a-ringkasan');
  for (const role of ['siswa', 'guru', undefined]) assert.equal(canOpen('a-pengguna', role), false);
  assert.equal(canOpen('g-pertanyaan', 'siswa'), false);
  assert.equal(canOpen('rencana', 'admin'), false);
  assert.equal(canOpen('login-admin', undefined), true);
});
test('tenggat menjadi pembanding pada prioritas sama tanpa mengubah array asli', () => {
  const tasks = [
    { id: 1, imp: 1, urg: 0, date: '2026-12-07', time: '19:00', done: false },
    { id: 2, imp: 1, urg: 0, date: '2026-12-03', time: '19:00', done: false },
    { id: 3, imp: 1, urg: 1, date: '2026-12-09', done: false },
  ];
  assert.deepEqual(
    sortTasks(tasks).map((t) => t.id),
    [3, 2, 1],
  );
  assert.deepEqual(
    tasks.map((t) => t.id),
    [1, 2, 3],
  );
});
test('pengingat yang sudah berbunyi, selesai, atau berlalu tidak dihitung aktif', () => {
  const base = { date: '2026-12-03', time: '20:00', remind: true, done: false, fired: false };
  assert.equal(
    activeReminderCount(
      {
        tasks: [
          base,
          { ...base, fired: true },
          { ...base, done: true },
          { ...base, time: '09:00' },
        ],
        bkReminders: [{ date: '2026-12-04', time: '08:00', fired: false }],
      },
      '2026-12-03',
      '12:00',
    ),
    2,
  );
});
