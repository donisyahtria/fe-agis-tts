/**
 * Transport pratinjau untuk pengembangan/test frontend saja. Tidak diimpor oleh entry produksi.
 * Seluruh nama/data sintetis dan hanya disimpan di memori; tidak pernah menghubungi PostgreSQL.
 * createPreviewApi dipakai preview.html dan tes browser melalui adapter fetch/route masing-masing.
 */
const copy = (value) => structuredClone(value);
const today = () => new Date().toLocaleDateString('en-CA');
const empty = () => ({
  goal: '',
  plan: {},
  tasks: [],
  bkReminders: [],
  notes: [],
  refl: null,
  habit: null,
  focus: 0,
  distractions: [],
  environment: [],
});
export function createPreviewApi(initialRole = 'admin') {
  const schools = [
    {
      id: 'school-1',
      name: 'SMA Pratinjau Nusantara',
      code: 'DEMO-01',
      address: 'Data contoh, bukan sekolah pengguna',
      active: true,
    },
    {
      id: 'school-2',
      name: 'SMA Pratinjau Cendekia',
      code: 'DEMO-02',
      address: 'Data contoh',
      active: true,
    },
  ];
  const users = [
    {
      id: 'admin-1',
      role: 'admin',
      name: 'Admin Pratinjau',
      email: 'admin@preview.test',
      active: true,
    },
    {
      id: 'teacher-1',
      role: 'guru',
      name: 'Guru Pratinjau',
      email: 'guru@preview.test',
      schoolId: 'school-1',
      school: schools[0].name,
      nip: 'DEMO-GURU',
      active: true,
    },
    {
      id: 'student-1',
      role: 'siswa',
      name: 'Siswa Pratinjau',
      email: 'siswa@preview.test',
      schoolId: 'school-1',
      cls: 'X-1',
      active: true,
    },
    {
      id: 'student-2',
      role: 'siswa',
      name: 'Siswa Sekolah Kedua',
      email: 'siswa2@preview.test',
      schoolId: 'school-2',
      cls: 'X-1',
      active: true,
    },
  ];
  let current = users.find((u) => u.role === initialRole) || null;
  const classes = [
    { n: 'X-1', open: true, siswa: 1 },
    { n: 'XI-1', open: true, siswa: 0 },
  ];
  const study = empty();
  study.tasks = [
    {
      id: 1,
      t: 'Contoh: latihan matematika',
      date: today(),
      time: '19:00',
      day: 'Kamis',
      imp: 1,
      urg: 0,
      remind: true,
      fired: false,
      done: false,
    },
  ];
  const learning = {
    goals: [
      { id: 'goal-1', date: today(), text: 'Contoh: mulai membaca selama 10 menit', done: false },
    ],
    evaluations: [],
    scheduleBlocks: [
      {
        id: 'block-1',
        day: 6,
        start: '09:00',
        end: '09:30',
        activity: 'study',
        text: 'Contoh: mengulang materi',
      },
    ],
  };
  const questions = [
    ...[
      'Saya tahu langkah pertama saat mulai belajar.',
      'Saya dapat membagi waktu belajar dan istirahat.',
      'Saya menjauhkan HP saat belajar.',
    ].map((textId, i) => ({
      id: 'habit-' + i,
      kind: 'habit',
      textId,
      textEn: [
        'I know my first step when starting to study.',
        'I balance study and break time.',
        'I keep my phone away when studying.',
      ][i],
      order: i + 1,
      version: 1,
      active: true,
    })),
    ...[
      'Strategi apa yang berhasil?',
      'Hambatan apa yang muncul?',
      'Apa langkah kecil berikutnya?',
    ].map((textId, i) => ({
      id: 'reflection-' + i,
      kind: 'reflection',
      textId,
      textEn: ['What worked?', 'What obstacles came up?', 'What is your next small step?'][i],
      order: i + 1,
      version: 1,
      active: true,
    })),
  ];
  const answers = {};
  const messages = [
    {
      id: 'message-1',
      studentId: 'student-1',
      recipientId: 'teacher-1',
      from: 'Siswa Pratinjau (X-1)',
      topic: 'Membagi waktu',
      text: 'Contoh konsultasi tentang jadwal belajar.',
      status: 'Baru',
      reply: '',
      revision: 0,
    },
  ];
  const appointments = [
    {
      id: 'appointment-1',
      studentId: 'student-1',
      teacherId: 'teacher-1',
      studentName: 'Siswa Pratinjau',
      teacherName: 'Guru Pratinjau',
      topic: 'Contoh: membagi waktu',
      date: today(),
      time: '15:30',
      status: 'pending',
      meetingUrl: '',
      revision: 0,
    },
  ];
  const checks = [],
    events = [];
  let revision = 0,
    schoolRevision = 0;
  let schoolState = {
    content: [{ id: 1, t: 'Contoh tips guru', b: 'Mulailah dari satu langkah kecil.', pub: true }],
    follow: [],
    guideAttachments: {},
    guruReminders: [],
  };
  const materialStates = new Map();
  const schoolMaterials = (schoolId) => {
    if (!materialStates.has(schoolId))
      materialStates.set(schoolId, { revision: 0, guideAttachments: {} });
    const state = materialStates.get(schoolId);
    if (schoolId === 'school-1') state.revision = schoolRevision;
    return state;
  };
  const result = (body = {}, status = 200) => ({ body: copy(body), status });
  const forbidden = () => result({ error: 'Akses tidak diizinkan.' }, 403);
  const id = () => String(Date.now()) + Math.random().toString(16).slice(2, 6);
  function audit(action, entityId) {
    events.unshift({
      id: id(),
      createdAt: new Date().toISOString(),
      actorName: current?.name || 'Pratinjau',
      schoolName: schools.find((s) => s.id === current?.schoolId)?.name || '',
      action,
      entityType: 'Pratinjau',
      entityId,
      entityLabel: entityId,
      summary: 'Perubahan data sintetis pada pratinjau frontend.',
    });
  }
  function paged(items, params) {
    const page = Math.max(1, Number(params.get('page')) || 1),
      limit = 20;
    return {
      items: items.slice((page - 1) * limit, page * limit),
      total: items.length,
      page,
      limit,
    };
  }
  function schoolRows() {
    return schools.map((s) => ({
      ...s,
      students: users.filter((u) => u.schoolId === s.id && u.role === 'siswa').length,
      teachers: users.filter((u) => u.schoolId === s.id && u.role === 'guru').length,
    }));
  }

  /** Tidak ada fallback ke jaringan nyata: endpoint yang belum dimodelkan selalu mengembalikan 404. */
  return async function handle(raw, options = {}) {
    const url = new URL(raw, 'http://preview.test'),
      path = url.pathname.replace(/^\/api/, ''),
      params = url.searchParams,
      method = options.method || 'GET';
    const body =
      typeof options.body === 'string' ? JSON.parse(options.body || '{}') : options.body || {};
    if (path === '/health') return result({ ok: true });
    if (path === '/state')
      return result({
        user: current,
        revision,
        schoolRevision,
        capabilities: {
          questionnairesV2: true,
          learningV2: true,
          appointments: true,
          multiSchool: true,
          privacyCascade: false,
        },
        db: {
          ...schoolState,
          guideAttachments: schoolMaterials(current?.schoolId || 'school-1').guideAttachments,
          classes: copy(classes),
          users: [],
          gurus:
            current?.role === 'siswa'
              ? users
                  .filter(
                    (user) =>
                      user.role === 'guru' && user.active && user.schoolId === current.schoolId,
                  )
                  .map(({ id, name }) => ({ id, name }))
              : current?.role === 'guru'
                ? [current]
                : [],
          students:
            current?.role === 'siswa'
              ? {
                  [current.email]: {
                    ...study,
                    outbox: messages
                      .filter((m) => m.studentId === current.id)
                      .map((m) => ({
                        id: m.id,
                        topic: m.topic,
                        recipientName: users.find((user) => user.id === m.recipientId)?.name || '',
                        text: m.text,
                        reply: m.reply,
                      })),
                  },
                }
              : {},
          inbox:
            current?.role === 'guru'
              ? messages
                  .filter(
                    (message) =>
                      users.find((user) => user.id === message.studentId)?.schoolId ===
                        current.schoolId &&
                      (!message.recipientId || message.recipientId === current.id),
                  )
                  .map((message) => ({
                    ...message,
                    recipientName:
                      users.find((user) => user.id === message.recipientId)?.name || '',
                  }))
              : [],
          shared:
            current?.role === 'guru' && answers.reflection?.share
              ? [
                  {
                    id: 'shared-1',
                    from: 'Tanpa nama (X-1)',
                    text: answers.reflection.answers.map((a) => a.value).join(' • '),
                  },
                ]
              : [],
          adminUnlocked: false,
        },
      });
    if (path === '/public/schools')
      return result({
        items: schools
          .filter((s) => s.active)
          .map((s) => ({
            id: s.id,
            name: s.name,
            classes: classes.map((c) => ({ name: c.n, open: c.open })),
          })),
      });
    if (path === '/auth/login' && method === 'POST') {
      const user = users.find((u) => u.email === body.email && u.role === body.role && u.active);
      if (!user || body.password !== 'preview123')
        return result({ error: 'Gunakan akun pratinjau dan kata sandi preview123.' }, 401);
      current = user;
      return result({ user });
    }
    if (path === '/auth/logout') {
      current = null;
      return result({ ok: true });
    }
    if (!current) return result({ error: 'Silakan masuk.' }, 401);
    if (path.startsWith('/admin/')) {
      if (current.role !== 'admin') return forbidden();
      if (path.startsWith('/admin/materials/')) {
        const schoolId = decodeURIComponent(path.split('/')[3]);
        const school = schools.find((s) => s.id === schoolId);
        if (!school) return result({ error: 'Materi sekolah tidak ditemukan.' }, 404);
        const state = schoolMaterials(schoolId);
        if (method === 'PUT') {
          if (body.revision !== state.revision)
            return result({ error: 'Data sudah berubah. Perbarui data.' }, 409);
          state.guideAttachments = copy(body.guideAttachments);
          state.revision++;
          if (schoolId === 'school-1') schoolRevision = state.revision;
          audit('materials.update', schoolId);
        }
        return result({ ...state, schoolId, schoolName: school.name });
      }
      if (path === '/admin/schools' && method === 'GET') return result({ items: schoolRows() });
      if (path.startsWith('/admin/schools') && method !== 'GET') {
        const target = schools.find((s) => s.id === path.split('/')[3]);
        if (method === 'POST') {
          if (!body.name || !body.code)
            return result({ error: 'Lengkapi nama dan kode sekolah.' }, 400);
          if (schools.some((s) => s.code === body.code))
            return result({ error: 'Kode sekolah sudah digunakan.' }, 409);
          schools.push({ ...body, id: id(), active: true });
        } else if (target) Object.assign(target, body);
        else return result({ error: 'Sekolah tidak ditemukan.' }, 404);
        audit(method + ' sekolah', target?.id || schools.at(-1).id);
        return result({ ok: true });
      }
      if (path === '/admin/users' && method === 'GET') {
        let items = users
          .filter(
            (u) =>
              (!params.get('role') || u.role === params.get('role')) &&
              (!params.get('schoolId') || u.schoolId === params.get('schoolId')) &&
              (!params.get('status') || u.active === (params.get('status') === 'active')) &&
              (!params.get('search') ||
                (u.name + ' ' + u.email)
                  .toLowerCase()
                  .includes(params.get('search').toLowerCase())),
          )
          .map((u) => ({ ...u, schoolName: schools.find((s) => s.id === u.schoolId)?.name || '' }));
        return result(paged(items, params));
      }
      if (path.startsWith('/admin/users') && method !== 'GET') {
        const target = users.find((u) => u.id === path.split('/')[3]);
        const { password, ...safeBody } = body;
        if (method === 'POST') {
          if (users.some((u) => u.email === body.email))
            return result({ error: 'Email sudah digunakan.' }, 409);
          users.push({ ...safeBody, id: id(), active: true });
        } else if (target) {
          if (target.id === current.id && body.active === false)
            return result({ error: 'Akun aktif tidak dapat dinonaktifkan sendiri.' }, 400);
          Object.assign(target, safeBody);
        } else return result({ error: 'Pengguna tidak ditemukan.' }, 404);
        audit(method + ' pengguna', target?.id || users.at(-1).id);
        return result({ ok: true });
      }
      if (path === '/admin/summary') {
        const scoped = users.filter(
          (u) => !params.get('schoolId') || u.schoolId === params.get('schoolId'),
        );
        const scopedMessages =
          params.get('schoolId') && params.get('schoolId') !== 'school-1' ? [] : messages;
        return result({
          metrics: {
            schools: schools.filter(
              (s) => !params.get('schoolId') || s.id === params.get('schoolId'),
            ).length,
            students: scoped.filter((u) => u.role === 'siswa').length,
            teachers: scoped.filter((u) => u.role === 'guru' && u.active).length,
            newRequests: scopedMessages.filter((m) => m.status === 'Baru').length,
            urgentRequests: 0,
            sharedReflections: answers.reflection?.share ? 1 : 0,
          },
          activity: Array.from({ length: 7 }, (_, i) => {
            const date = new Date();
            date.setDate(date.getDate() - 6 + i);
            return { date: date.toLocaleDateString('en-CA'), count: i === 6 ? events.length : 0 };
          }),
          requestsByStatus: ['Baru', 'Diproses', 'Selesai'].map((label) => ({
            label,
            count: scopedMessages.filter((m) => m.status === label).length,
          })),
        });
      }
      if (path === '/admin/reports')
        return result({
          items: schoolRows()
            .filter((s) => !params.get('schoolId') || s.id === params.get('schoolId'))
            .map((s) => ({
              schoolName: s.name,
              total: s.id === 'school-1' ? messages.length : 0,
              new: s.id === 'school-1' ? messages.filter((m) => m.status === 'Baru').length : 0,
              processing:
                s.id === 'school-1' ? messages.filter((m) => m.status === 'Diproses').length : 0,
              completed:
                s.id === 'school-1' ? messages.filter((m) => m.status === 'Selesai').length : 0,
            })),
        });
      if (path === '/admin/reports/export')
        return result(
          {
            error:
              'Pratinjau tidak mengunduh laporan nyata. Unduhan Excel akan berasal dari layanan laporan.',
          },
          501,
        );
      if (path === '/admin/audit')
        return result(
          paged(
            events.filter(
              (e) =>
                !params.get('action') ||
                (e.action + ' ' + e.actorName)
                  .toLowerCase()
                  .includes(params.get('action').toLowerCase()),
            ),
            params,
          ),
        );
      if (path === '/admin/product-checks') return result({ items: checks });
      if (path.startsWith('/admin/product-checks/')) {
        const key = path.split('/').at(-1);
        let check = checks.find((c) => c.id === key);
        if (!check) {
          check = { id: key };
          checks.push(check);
        }
        Object.assign(check, body, { checkedAt: new Date().toISOString() });
        audit('Periksa produk', key);
        return result({ ok: true });
      }
    }
    if (path.startsWith('/teacher/')) {
      if (current.role !== 'guru') return forbidden();
      if (path === '/teacher/questions' && method === 'GET')
        return result({
          items: questions.filter((q) => !params.get('kind') || q.kind === params.get('kind')),
        });
      if (path.startsWith('/teacher/questions') && method !== 'GET') {
        const target = questions.find((q) => q.id === path.split('/')[3]);
        if (method === 'POST') questions.push({ ...body, id: id(), active: true, version: 1 });
        else if (target) Object.assign(target, body, { version: target.version + 1 });
        else return result({ error: 'Pertanyaan tidak ditemukan.' }, 404);
        return result({ ok: true });
      }
      if (path === '/teacher/needs')
        return result({
          respondents: 15,
          suppressed: false,
          periodLabel: 'Data sintetis pratinjau',
          methodDescription:
            'Contoh tampilan agregat untuk pratinjau; bukan hasil penelitian atau jawaban siswa nyata.',
          themes: [
            { labelId: 'Memulai belajar', labelEn: 'Starting to study', percent: 40 },
            { labelId: 'Mengatur waktu', labelEn: 'Time management', percent: 60 },
            { labelId: 'Mengurangi gangguan HP', labelEn: 'Phone distractions', percent: 53.3 },
          ],
        });
    }
    if (path === '/questionnaires') {
      const kind = params.get('kind');
      return result({
        version: Math.max(1, ...questions.filter((q) => q.kind === kind).map((q) => q.version)),
        questions: questions
          .filter((q) => q.kind === kind && q.active)
          .sort((a, b) => a.order - b.order),
        ...answers[kind],
      });
    }
    if (path === '/student' || path.startsWith('/student/')) {
      if (current.role !== 'siswa') return forbidden();
      if (path === '/student' && method === 'PUT') {
        Object.assign(study, body.data);
        revision++;
        return result({ revision });
      }
      if (path.startsWith('/student/questionnaires/')) {
        answers[path.split('/').at(-1)] = body;
        return result({ ok: true });
      }
      if (path === '/student/learning') return result(learning);
      if (path.startsWith('/student/evaluations/')) {
        const date = path.split('/').at(-1);
        let item = learning.evaluations.find((e) => e.date === date);
        if (!item) {
          item = { date };
          learning.evaluations.push(item);
        }
        Object.assign(item, body);
        return result({ ok: true });
      }
      for (const [route, key] of [
        ['goals', 'goals'],
        ['schedule-blocks', 'scheduleBlocks'],
      ])
        if (path.startsWith('/student/' + route)) {
          const itemId = path.split('/')[3],
            list = learning[key],
            index = list.findIndex((i) => i.id === itemId);
          if (method === 'POST')
            list.push({ ...body, id: id(), ...(key === 'goals' ? { done: false } : {}) });
          else if (method === 'DELETE' && index >= 0) list.splice(index, 1);
          else if (index >= 0) Object.assign(list[index], body);
          else return result({ error: 'Data tidak ditemukan.' }, 404);
          return result({ ok: true });
        }
      if (path === '/student/data' && method === 'DELETE') {
        Object.assign(study, empty());
        messages.splice(0);
        learning.goals = [];
        learning.evaluations = [];
        learning.scheduleBlocks = [];
        revision++;
        return result({ ok: true });
      }
    }
    if (path.startsWith('/appointments')) {
      if (!['siswa', 'guru'].includes(current.role)) return forbidden();
      if (method === 'GET')
        return result({
          items: appointments.filter((a) =>
            current.role === 'guru' ? a.teacherId === current.id : a.studentId === current.id,
          ),
          counselors: users.filter((u) => u.role === 'guru' && u.schoolId === current.schoolId),
          students: users.filter((u) => u.role === 'siswa' && u.schoolId === current.schoolId),
          timezone: 'Asia/Jakarta',
        });
      const item = appointments.find((a) => a.id === path.split('/')[2]);
      if (method === 'POST')
        appointments.push({
          ...body,
          id: id(),
          teacherId: current.role === 'guru' ? current.id : body.teacherId,
          studentId: current.role === 'siswa' ? current.id : body.studentId,
          teacherName: users.find((u) => u.id === (body.teacherId || current.id))?.name,
          studentName: users.find((u) => u.id === (body.studentId || current.id))?.name,
          status: 'pending',
          revision: 0,
        });
      else if (item) {
        if (body.revision !== item.revision)
          return result({ error: 'Jadwal telah berubah. Perbarui data.' }, 409);
        if (current.role === 'siswa' && ['confirmed', 'completed'].includes(body.status))
          return forbidden();
        Object.assign(item, body, { revision: item.revision + 1 });
      } else return result({ error: 'Jadwal tidak ditemukan.' }, 404);
      return result({ ok: true });
    }
    if (path === '/school' && method === 'PUT') {
      if (current.role !== 'guru') return forbidden();
      const { guideAttachments, ...data } = body;
      if (
        guideAttachments !== undefined &&
        JSON.stringify(guideAttachments) !==
          JSON.stringify(schoolMaterials(current.schoolId).guideAttachments)
      )
        return forbidden();
      Object.assign(schoolState, data);
      classes.splice(0, classes.length, ...body.classes);
      schoolRevision++;
      return result({ revision: schoolRevision });
    }
    if (path === '/messages' && method === 'POST') {
      if (current.role !== 'siswa') return forbidden();
      const recipient = users.find(
        (user) =>
          user.id === body.recipientId &&
          user.role === 'guru' &&
          user.active &&
          user.schoolId === current.schoolId,
      );
      if (!recipient) return result({ error: 'Guru BK tujuan tidak tersedia.' }, 400);
      const existing = messages.find((message) => message.id === body.id);
      if (existing) {
        const same = ['recipientId', 'topic', 'text', 'shareReflection'].every(
          (key) => (existing[key] ?? false) === (body[key] ?? false),
        );
        return same
          ? result({ ok: true }, 200)
          : result({ error: 'ID pesan telah digunakan untuk isi berbeda.' }, 409);
      }
      messages.unshift({
        ...body,
        studentId: current.id,
        recipientName: recipient.name,
        from: current.name + ' (' + current.cls + ')',
        status: 'Baru',
        reply: '',
        revision: 0,
      });
      return result({ created: true }, 201);
    }
    if (path.startsWith('/messages/') && method === 'PATCH') {
      if (current.role !== 'guru') return forbidden();
      const item = messages.find((i) => i.id === path.split('/')[2]);
      if (
        !item ||
        (item.studentId !== current.id &&
          (users.find((user) => user.id === item.studentId)?.schoolId !== current.schoolId ||
            (item.recipientId && item.recipientId !== current.id)))
      )
        return forbidden();
      if (body.revision !== item.revision)
        return result({ error: 'Pesan telah berubah. Perbarui data.' }, 409);
      Object.assign(item, body, { revision: item.revision + 1 });
      return result({ ok: true });
    }
    if (path === '/account' && method === 'PATCH') {
      const { password, ...profile } = body;
      Object.assign(current, profile);
      return result({ user: current });
    }
    return result({ error: 'Layanan fitur belum tersedia pada pratinjau ini.' }, 404);
  };
}
