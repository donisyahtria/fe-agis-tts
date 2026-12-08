/** Phase 08 visual/test fixtures only. All writes below target the in-memory preview adapter. */
import { createPreviewApi } from './preview-api.js';
export function createStaffWorkspacePreview(role = 'guru', { empty = false } = {}) {
  const api = createPreviewApi(role);
  const ready = (async () => {
    if (empty) return;
    if (role === 'guru') {
      await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          role: 'siswa',
          email: 'siswa@preview.test',
          password: 'preview123',
        }),
      });
      const { body: questionnaire } = await api('/api/questionnaires?kind=reflection');
      await api('/api/student/questionnaires/reflection', {
        method: 'PUT',
        body: JSON.stringify({
          version: questionnaire.version,
          revision: questionnaire.revision ?? 0,
          answers: questionnaire.questions.map((q) => ({
            questionId: q.id,
            value:
              'Contoh refleksi sintetis: memulai dari satu tugas kecil dan mengurangi distraksi.',
          })),
          share: true,
          allowAggregate: false,
        }),
      });
      await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ role: 'guru', email: 'guru@preview.test', password: 'preview123' }),
      });
      const { body: state } = await api('/api/state');
      await api('/api/school', {
        method: 'PUT',
        body: JSON.stringify({
          revision: state.schoolRevision,
          classes: state.db.classes,
          content: [
            {
              id: 1,
              t: 'Contoh: mulai dari satu langkah kecil',
              b: 'Pilih satu tugas yang paling membantu hari ini. Sisihkan waktu singkat, lalu beri diri kesempatan beristirahat.',
              pub: true,
            },
            {
              id: 2,
              t: 'Contoh: lingkungan belajar yang nyaman',
              b: 'Siapkan buku, kurangi distraksi dan pilih tempat yang mendukung konsentrasi.',
              pub: false,
            },
          ],
          follow: [
            {
              id: 101,
              text: 'Contoh: diskusikan rencana belajar yang realistis bersama siswa.',
              done: false,
            },
            { id: 102, text: 'Contoh: siapkan panduan untuk pertemuan berikutnya.', done: true },
          ],
          guruReminders: [
            {
              id: 201,
              student: 'Contoh: siswa X-1',
              topic: 'Contoh: diskusi strategi membagi waktu',
              date: '2026-12-15',
              time: '15:30',
              day: 'Selasa',
              fired: false,
            },
          ],
        }),
      });
    } else if (role === 'admin') {
      await api('/api/admin/materials/school-1', {
        method: 'PUT',
        body: JSON.stringify({
          revision: 0,
          guideAttachments: {
            0: [
              {
                id: 301,
                type: 'file',
                title: 'Contoh: lembar latihan belajar',
                url: 'https://example.org/latihan.pdf',
                note: 'Tautan contoh untuk demonstrasi; bukan sumber akademik.',
              },
              {
                id: 302,
                type: 'note',
                title: 'Contoh: catatan pendamping',
                url: '',
                note: 'Materi tambahan memerlukan peninjauan ahli sebelum digunakan sebagai bukti kelayakan.',
              },
            ],
          },
        }),
      });
      await api('/api/admin/product-checks/roles', {
        method: 'PUT',
        body: JSON.stringify({
          status: 'not_checked',
          note: 'Contoh catatan demonstrasi. Bukan hasil evaluasi akademik.',
        }),
      });
    }
  })();
  return async (url, options = {}) => {
    await ready;
    const result = await api(url, options);
    const path = new URL(url, 'http://preview.local').pathname;
    // The real contract deliberately leaves urgency classification undefined.
    if (path === '/api/admin/summary' && result.body.metrics)
      result.body.metrics.urgentRequests = null;
    if (empty && result.status === 200 && (!options.method || options.method === 'GET')) {
      if (path === '/api/state') {
        for (const key of ['classes', 'inbox', 'shared', 'follow', 'guruReminders', 'content'])
          result.body.db[key] = [];
      } else if (Array.isArray(result.body.items)) result.body.items = [];
      if (path === '/api/teacher/needs')
        Object.assign(result.body, { suppressed: true, themes: [] });
    }
    return result;
  };
}
