/** Synthetic visual-review scenario. Imported exclusively by DEV preview and isolated browser tests. */
import { createPreviewApi } from './preview-api.js';
export function createDashboardPreview({ empty = false } = {}) {
  const api = createPreviewApi('siswa');
  const ready = (async () => {
    const { body: state } = await api('/api/state');
    const data = state.db.students[state.user.email];
    const date = (offset = 0) => {
      const now = new Date();
      now.setDate(now.getDate() + offset);
      return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    };
    const task = (id, t, offset, done, imp = false, urg = false, time = '19:00') => ({
      id,
      t,
      date: date(offset),
      day: new Date(date(offset) + 'T12:00:00').toLocaleDateString('id-ID', { weekday: 'long' }),
      time,
      done,
      imp,
      urg,
      remind: false,
      fired: false,
    });
    Object.assign(
      data,
      empty
        ? { tasks: [], goal: '', plan: {}, focus: 0 }
        : {
            goal: 'Belajar konsisten, tanpa terburu-buru.',
            focus: 75,
            tasks: [
              task(101, 'Latihan persamaan kuadrat', 0, false, true, true, '19:00'),
              task(102, 'Baca kembali catatan Biologi', 0, false, true, false, '20:00'),
              task(103, 'Rangkum materi Bahasa Indonesia', 0, true, false, false, '16:00'),
              task(104, 'Ulas materi minggu ini', -1, true),
              task(105, 'Latihan soal singkat', -3, true),
              task(106, 'Baca satu bab', -5, false),
              task(107, 'Tugas pekan depan', 2, false),
              task(108, 'Arsip pekan lalu', -8, true),
            ],
            plan: {
              SenSore: 'Belajar',
              SelMalam: 'Tugas',
              RabSore: 'Istirahat',
              KamMalam: 'Belajar',
            },
          },
    );
    // Mutates this adapter's memory only. Never touches an HTTP transport or real database.
    await api('/api/student', {
      method: 'PUT',
      body: JSON.stringify({ revision: state.revision, data }),
    });
  })();
  return async (url, options) => {
    await ready;
    return api(url, options);
  };
}
