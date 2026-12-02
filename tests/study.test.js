/**
 * TUJUAN: Memeriksa aturan tanggal lokal dan rentang tugas tujuh hari dengan test runner Node.
 * DIPANGGIL DARI: npm test dari root repo frontend.
 * TERHUBUNG KE: lib/study.js yang sama digunakan dashboard/progress/reminders; pengujian browser penuh tersedia di tests/e2e pada repo frontend ini.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { localDate, weeklyTasks } from '../src/lib/study.js';

test('tanggal lokal tidak bergeser mengikuti UTC', () => {
  const local = new Date(2026, 10, 30, 0, 5);
  assert.equal(localDate(local), '2026-11-30');
});
test('pencapaian hanya menghitung tanggal hari ini dan enam hari sebelumnya', () => {
  const student = {
    tasks: ['2026-11-23', '2026-11-24', '2026-11-30', '2026-12-01'].map((date) => ({ date })),
  };
  assert.deepEqual(
    weeklyTasks(student, new Date(2026, 10, 30)).map((t) => t.date),
    ['2026-11-24', '2026-11-30'],
  );
});
