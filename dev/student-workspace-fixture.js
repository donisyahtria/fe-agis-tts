/** Isolated Phase 07 review data. DEV/tests only; no HTTP or database access. */
import { createDashboardPreview } from './redesign-fixture.js';
export function createStudentWorkspacePreview({ empty = false, legacy = false } = {}) {
  const api = createDashboardPreview({ empty });
  const ready = (async () => {
    const { body: state } = await api('/api/state');
    const student = state.db.students[state.user.email];
    Object.assign(student, {
      notes: empty
        ? []
        : [
            {
              id: 201,
              t: 'Biologi · memahami sel',
              b: 'Membran mengatur zat yang masuk dan keluar.\nInti sel menyimpan informasi genetik.\nBaca kembali contoh sebelum latihan.',
              share: false,
            },
            {
              id: 202,
              t: 'Satu cara membagi waktu',
              b: 'Mulai dari latihan singkat, lalu beri ruang istirahat.',
              share: true,
            },
          ],
      bkReminders: empty
        ? []
        : [
            {
              id: 301,
              topic: 'Diskusi strategi belajar',
              date: student.tasks[0].date,
              day: student.tasks[0].day,
              time: '15:30',
              fired: false,
            },
          ],
      refl: empty
        ? null
        : {
            a: [
              'Mulai dari soal yang sudah dipahami.',
              'Kadang terlalu lama membuka ponsel.',
              'Siapkan meja sebelum belajar.',
            ],
            share: false,
          },
    });
    await api('/api/student', {
      method: 'PUT',
      body: JSON.stringify({ revision: state.revision, data: student }),
    });
    if (!empty) {
      await api('/api/student/evaluations/' + student.tasks[0].date, {
        method: 'PUT',
        body: JSON.stringify({
          worked: 'Mulai lebih awal',
          obstacle: 'Ponsel masih di meja',
          next: 'Simpan ponsel sebelum belajar',
          revision: 0,
        }),
      });
    }
  })();
  return async (url, options = {}) => {
    await ready;
    const response = await api(url, options);
    const path = new URL(String(url), 'http://fixture.invalid').pathname;
    if (path === '/api/state') {
      if (legacy) response.body.capabilities.questionnairesV2 = false;
      if (empty) response.body.db.students[response.body.user.email].outbox = [];
    }
    if (
      empty &&
      ['/api/student/learning', '/api/appointments'].includes(path) &&
      (!options.method || options.method === 'GET')
    ) {
      if (path.endsWith('/learning'))
        Object.assign(response.body, { goals: [], evaluations: [], scheduleBlocks: [] });
      else response.body.items = [];
    }
    return response;
  };
}
