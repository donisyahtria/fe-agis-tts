/**
 * TUJUAN: Halaman Admin Pusat sesuai menu PDF: ringkasan, siswa, sekolah, pengguna, laporan, audit, dan uji.
 * TERHUBUNG: router a-* → resource cache → /admin/*; kontrak respons dijelaskan di docs/kontrak-api-frontend.md.
 * Tidak membaca data belajar pribadi atau membuat angka statistik contoh saat layanan tidak tersedia.
 */
import { appState } from '../../app/state.js';
import { renderApp } from '../../app/navigation.js';
import {
  appShell,
  pageHeader,
  staffLink,
  staffDraft,
  staffFilters,
  staffRefresh,
  staffDialog,
} from '../../components/staff-workspace.js';
import { openEditor } from '../../components/editor.js';
import { toast } from '../../components/feedback.js';
import {
  safe,
  label as L,
  input,
  select,
  table,
  notice,
  metric,
  button,
} from '../../components/resource-ui.js';
import {
  resource,
  resourceStatus,
  writeResource,
  invalidateResources,
  downloadExcel,
} from '../../services/resources.js';
import { bindAction } from '../../lib/events.js';
import { adminFilters as filters, adminQuery } from './admin-state.js';

const roleNames = () => [
  ['siswa', L('Siswa', 'Student')],
  ['guru', L('Guru BK', 'Counselor')],
  ['admin', L('Admin Pusat', 'Central administrator')],
];
const statusName = (active) => (active ? L('Aktif', 'Active') : L('Nonaktif', 'Inactive'));
const schoolOptions = () => [
  ['', L('Semua sekolah', 'All schools')],
  ...(resource('/admin/schools').data?.items || []).map((s) => [s.id, s.name]),
];

/** Filter berlaku pada query server; mengetik saja tidak memicu request sampai form diterapkan. */
function filterForm({ users = false, dates = false, audit = false } = {}) {
  return staffFilters(
    staffDraft(
      `<form class="filters" ${bindAction('submit', function (event) {
        event.preventDefault();
        Object.assign(filters, Object.fromEntries(new FormData(this)), { page: 1 });
        renderApp();
      })}>${select('schoolId', L('Sekolah', 'School'), schoolOptions(), filters.schoolId)}
  ${
    users
      ? input('search', L('Cari nama / email', 'Search name / email'), filters.search) +
        select(
          'role',
          L('Peran', 'Role'),
          appState.view === 'a-siswa'
            ? roleNames().filter(([role]) => role === 'siswa')
            : [['', L('Semua peran', 'All roles')], ...roleNames()],
          appState.view === 'a-siswa' ? 'siswa' : filters.role,
          appState.view === 'a-siswa' ? 'disabled' : '',
        ) +
        select(
          'status',
          L('Status', 'Status'),
          [
            ['', L('Semua status', 'All statuses')],
            ['active', L('Aktif', 'Active')],
            ['inactive', L('Nonaktif', 'Inactive')],
          ],
          filters.status,
        )
      : ''
  }
  ${dates ? input('from', L('Dari tanggal', 'From'), filters.from, 'date') + input('to', L('Sampai tanggal', 'To'), filters.to, 'date') : ''}
  ${audit ? input('action', L('Cari aktivitas / pelaku', 'Search action / actor'), filters.action) : ''}
  <button class="btn sm" type="submit">${L('Terapkan', 'Apply')}</button></form>`,
      'admin-filters:' + appState.view + ':' + adminQuery(),
    ),
    appliedFilterSummary({ users, dates, audit }),
  );
}

function appliedFilterSummary({ users, dates, audit }) {
  const school = (resource('/admin/schools').data?.items || []).find(
    (s) => s.id === filters.schoolId,
  );
  return [
    filters.schoolId ? school?.name || filters.schoolId : L('Semua sekolah', 'All schools'),
    ...(dates
      ? [
          L('Periode', 'Period') +
            ': ' +
            (filters.from || L('awal', 'start')) +
            ' \u2013 ' +
            (filters.to || L('kini', 'present')),
        ]
      : []),
    ...(users
      ? [
          roleNames().find(
            ([id]) => id === (appState.view === 'a-siswa' ? 'siswa' : filters.role),
          )?.[1] || L('Semua peran', 'All roles'),
          filters.status ? statusName(filters.status === 'active') : '',
          filters.search,
        ]
      : []),
    ...(audit ? [filters.action] : []),
  ]
    .filter(Boolean)
    .join(' \u00b7 ');
}

function tools(extra = '') {
  return `<div class="page-tools">${extra}${staffRefresh(() => {
    invalidateResources();
    renderApp();
  })}</div>`;
}
function shell(title, description, content, actions = '') {
  return appShell(pageHeader(title, description, tools(actions)) + content);
}
function pagination(data) {
  const page = filters.page,
    total = data?.total ?? 0,
    limit = data?.limit || 20;
  return `<div class="form-actions">${button(
    L('Sebelumnya', 'Previous'),
    () => {
      filters.page--;
      renderApp();
    },
    'g',
    page <= 1 ? 'disabled' : '',
  )}<span>${L('Halaman', 'Page')} ${page} · ${safe(total)} ${L('data', 'records')}</span>${button(
    L('Berikutnya', 'Next'),
    () => {
      filters.page++;
      renderApp();
    },
    'g',
    page * limit >= total ? 'disabled' : '',
  )}</div>`;
}

/** Grafik hanya dibuat dari titik data yang dikirim server; daftar nilai tersedia untuk pembaca layar. */
function activityChart(items = []) {
  if (!items.length)
    return notice(L('Belum ada aktivitas pada periode ini.', 'No activity in this period.'));
  const max = Math.max(1, ...items.map((i) => i.count));
  const step = Math.max(1, Math.ceil(items.length / 4));
  return `<figure class="mw-activity"><figcaption class="ds-help">${safe(items[0].date)} \u2013 ${safe(items.at(-1).date)}</figcaption><svg class="chart" viewBox="0 0 700 260" role="img" aria-label="${L('Jumlah aktivitas per hari', 'Activity count by date')}"><title>${safe(items.map((i) => `${i.date}: ${i.count ?? '\u2014'}`).join('; '))}</title>${items
    .map((i, index) => {
      const width = 640 / items.length,
        height = (i.count / max) * 140,
        x = 30 + index * width;
      const tick = index % step === 0;
      return `<rect x="${x + 8}" y="${200 - height}" width="${Math.max(3, width - 16)}" height="${height}" rx="5" fill="var(--p)"/><g class="mw-chart-label ${tick ? 'mw-chart-tick' : ''}"><text x="${x + width / 2}" y="${190 - height}" text-anchor="middle">${safe(i.count ?? '\u2014')}</text><text x="${x + width / 2}" y="230" text-anchor="middle"><tspan class="mw-chart-date-desktop">${safe(i.date.slice(5))}</tspan><tspan class="mw-chart-date-mobile">${safe(i.date.slice(8))}</tspan></text></g>`;
    })
    .join(
      '',
    )}</svg><details class="mw-chart-data"><summary>${L('Lihat tanggal dan nilai lengkap', 'View full dates and values')}</summary>${table(
    [L('Tanggal', 'Date'), L('Jumlah', 'Count')],
    items.map((i) => [safe(i.date), safe(i.count ?? '\u2014')]),
  )}</details></figure>`;
}

export function renderAdminDashboard() {
  const r = resource('/admin/summary?' + adminQuery()),
    data = r.data || {},
    m = data.metrics || {};
  const cards = [
    [L('Sekolah terdaftar', 'Registered schools'), m.schools],
    [L('Guru BK aktif', 'Active counselors'), m.teachers],
    [L('Siswa terdaftar', 'Registered students'), m.students],
    [L('Permintaan baru', 'New requests'), m.newRequests],
    [L('Permintaan mendesak', 'Urgent requests'), m.urgentRequests],
    [L('Refleksi dibagikan', 'Shared reflections'), m.sharedReflections],
  ];
  return shell(
    L('Ringkasan Admin Pusat', 'Central Admin Overview'),
    L(
      'Ringkasan sekolah, pengguna, dan layanan BK.',
      'An overview of schools, users, and counseling services.',
    ),
    filterForm({ dates: true }) +
      resourceStatus(r) +
      `<div class="mw-metrics mw-admin-metrics">${cards.map((c) => metric(...c)).join('')}</div><nav class="mw-quicklinks" aria-label="${L('Akses cepat pengelolaan', 'Management shortcuts')}">${staffLink('a-sekolah', L('Sekolah mitra', 'Partner schools'), 'book-open')}${staffLink('a-pengguna', L('Kelola pengguna', 'Manage users'), 'user')}${staffLink('a-laporan', L('Laporan layanan', 'Service reports'), 'download')}</nav>${r.status === 'ready' && m.urgentRequests == null ? notice(L('Klasifikasi permintaan mendesak belum ditetapkan. Angka ini tidak dihitung otomatis dari isi pesan.', 'Urgency classification has not been defined. It is not inferred automatically from message text.')) : ''}<div class="grid g2 section-gap"><section class="card"><h2>${L('Aktivitas layanan', 'Service activity')}</h2>${r.status === 'ready' ? activityChart(data.activity) : notice(L('Grafik menunggu data.', 'Waiting for chart data.'))}</section><section class="card"><h2>${L('Status permintaan', 'Request statuses')}</h2>${
        r.status === 'ready'
          ? table(
              [L('Status', 'Status'), L('Jumlah', 'Count')],
              (data.requestsByStatus || []).map((i) => [safe(i.label), safe(i.count)]),
            )
          : ''
      }</section></div>`,
    button(
      L('Unduh Excel', 'Download Excel'),
      () => downloadExcel('/admin/reports/export?' + adminQuery()).catch((e) => toast(e)),
      '',
      r.status !== 'ready' ? 'disabled' : '',
    ),
  );
}

/** Form pengguna menampilkan sekolah/NIP sesuai peran; password edit tidak wajib dan tidak dibaca dari server. */
function editUser(user = {}) {
  const schools = (resource('/admin/schools').data?.items || []).filter((s) => s.active !== false);
  // Admin tetap dapat menambah admin lain meskipun sekolah pertama belum dibuat.
  openEditor(
    user.id ? L('Edit pengguna', 'Edit user') : L('Tambah pengguna', 'Add user'),
    `<div class="grid g2">${input('name', L('Nama', 'Name'), user.name, 'text', 'required maxlength="100"')}${input('email', 'Email', user.email, 'email', 'required autocomplete="off"')}${select(
      'role',
      L('Peran', 'Role'),
      user.id === appState.user.id ? roleNames().filter(([role]) => role === 'admin') : roleNames(),
      user.role || (schools.length ? 'siswa' : 'admin'),
      bindAction('change', function () {
        updateUserFields(this.form, schools);
      }),
    )}${select('schoolId', L('Sekolah', 'School'), [['', L('Pilih sekolah', 'Choose a school')], ...schools.map((s) => [s.id, s.name])], user.schoolId)}${input('cls', L('Kelas (siswa)', 'Class (student)'), user.cls)}${input('nip', L('NIP (guru, opsional)', 'Teacher ID (optional)'), user.nip)}</div>${input('password', user.id ? L('Kata sandi baru (opsional)', 'New password (optional)') : L('Kata sandi awal', 'Initial password'), '', 'password', `${user.id ? '' : 'required'} minlength="6" autocomplete="new-password"`)}`,
    async (data) => {
      if (data.role !== 'admin' && !data.schoolId)
        throw new Error(
          L('Pilih sekolah untuk siswa/guru.', 'Choose a school for students/counselors.'),
        );
      if (data.role === 'siswa' && !data.cls.trim())
        throw new Error(L('Isi kelas siswa.', 'Enter the student class.'));
      if (!data.password) delete data.password;
      await writeResource(
        '/admin/users' + (user.id ? '/' + encodeURIComponent(user.id) : ''),
        user.id ? 'PATCH' : 'POST',
        data,
      );
    },
  );
  updateUserFields(document.getElementById('resource-form'), schools);
}
function updateUserFields(form, schools) {
  if (!form) return;
  const role = form.elements.role.value;
  const school = form.elements.schoolId;
  if (school.value) school.dataset.chosenSchool = school.value;
  school.innerHTML = (
    role === 'admin'
      ? [['', L('Tidak terkait sekolah (admin)', 'No school (admin)')]]
      : [['', L('Pilih sekolah', 'Choose a school')], ...schools.map((s) => [s.id, s.name])]
  )
    .map(([value, label]) => `<option value="${safe(value)}">${safe(label)}</option>`)
    .join('');
  school.value = role === 'admin' ? '' : school.dataset.chosenSchool || '';
  school.setAttribute('aria-required', String(role !== 'admin'));
  for (const [name, applicable] of [
    ['cls', role === 'siswa'],
    ['nip', role === 'guru'],
  ]) {
    const field = form.elements[name];
    if (field.value) field.dataset.roleValue = field.value;
    field.closest('label').hidden = !applicable;
    field.value = applicable ? field.dataset.roleValue || '' : '';
    field.setAttribute('aria-required', String(name === 'cls' && applicable));
  }
}

async function toggleUser(user) {
  if (user.id === appState.user.id)
    return toast(
      L(
        'Akun yang sedang digunakan tidak dapat dinonaktifkan.',
        'You cannot deactivate your current account.',
      ),
    );
  if (!confirm(L('Ubah status akun ini?', 'Change the status of this account?'))) return;
  try {
    await writeResource('/admin/users/' + encodeURIComponent(user.id), 'PATCH', {
      active: !user.active,
    });
    renderApp();
  } catch (e) {
    toast(e);
  }
}
export function renderAdminUsers() {
  return renderUsers(false);
}
export function renderAdminStudents() {
  return renderUsers(true);
}
function renderUsers(studentsOnly) {
  const r = resource('/admin/users?' + adminQuery(studentsOnly ? { role: 'siswa' } : {}));
  const rows = (r.data?.items || []).map((u) => [
    `<strong>${safe(u.name)}</strong><br><span class="muted mw-user-email">${safe(u.email)}</span>`,
    safe(roleNames().find(([v]) => v === u.role)?.[1] || u.role),
    `${safe(u.schoolName || '—')}<br>${safe(u.cls || u.nip || '')}`,
    `<span class="chip ${u.active ? 't' : 'o'}">${safe(statusName(u.active))}</span>`,
    studentsOnly
      ? '—'
      : `<div class="page-tools">${button(L('Edit', 'Edit'), () => editUser(u))}${button(u.active ? L('Nonaktifkan', 'Deactivate') : L('Aktifkan', 'Activate'), () => toggleUser(u), u.active ? 'd' : 'g', u.id === appState.user.id ? 'disabled' : '')}</div>`,
  ]);
  return shell(
    studentsOnly
      ? L('Data Siswa', 'Student Directory')
      : L('Manajemen Pengguna', 'User Management'),
    L(
      'Kelola akun dan keanggotaan sekolah tanpa membuka catatan pribadi siswa.',
      'Manage accounts and school membership without opening private study notes.',
    ),
    filterForm({ users: true }) +
      resourceStatus(r) +
      (r.status === 'ready'
        ? `<div class="card">${userTable(rows)}${pagination(r.data)}</div>`
        : ''),
    studentsOnly
      ? ''
      : button(
          L('Tambah pengguna', 'Add user'),
          () => editUser(),
          '',
          r.status !== 'ready' ? 'disabled' : '',
        ),
  );
}

function userTable(rows) {
  const headers = [
    L('Nama / email', 'Name / email'),
    L('Peran', 'Role'),
    L('Sekolah / kelas', 'School / class'),
    L('Status', 'Status'),
    L('Aksi', 'Actions'),
  ];
  return `<div class="table-scroll mw-user-table"><table role="table"><thead role="rowgroup"><tr role="row">${headers.map((h) => `<th role="columnheader" scope="col">${safe(h)}</th>`).join('')}</tr></thead><tbody role="rowgroup">${rows.length ? rows.map((row) => `<tr role="row">${row.map((cell, i) => `<td role="cell" data-label="${safe(headers[i])}">${cell}</td>`).join('')}</tr>`).join('') : `<tr role="row"><td role="cell" colspan="5">${L('Belum ada data.', 'No data yet.')}</td></tr>`}</tbody></table></div>`;
}

function editSchool(school = {}) {
  openEditor(
    school.id ? L('Edit sekolah', 'Edit school') : L('Tambah sekolah', 'Add school'),
    input(
      'name',
      L('Nama sekolah', 'School name'),
      school.name,
      'text',
      'required maxlength="150"',
    ) +
      input(
        'code',
        L('Kode sekolah', 'School code'),
        school.code,
        'text',
        'required maxlength="40"',
      ) +
      input('address', L('Alamat (opsional)', 'Address (optional)'), school.address),
    (data) =>
      writeResource(
        '/admin/schools' + (school.id ? '/' + encodeURIComponent(school.id) : ''),
        school.id ? 'PATCH' : 'POST',
        data,
      ),
  );
}
export function renderAdminSchools() {
  const r = resource('/admin/schools');
  const rows = (r.data?.items || []).map((s) => [
    `${safe(s.name)}<br><span class="muted">${safe(s.code)}</span>`,
    safe(s.address || '—'),
    safe(s.students ?? '—'),
    safe(s.teachers ?? '—'),
    safe(statusName(s.active)),
    `<div class="page-tools">${button(L('Edit', 'Edit'), () => editSchool(s))}${button(
      s.active ? L('Nonaktifkan', 'Deactivate') : L('Aktifkan', 'Activate'),
      async () => {
        if (
          !confirm(
            L(
              'Ubah status sekolah? Akun dan data tetap disimpan.',
              'Change school status? Existing accounts and data will be retained.',
            ),
          )
        )
          return;
        try {
          await writeResource('/admin/schools/' + encodeURIComponent(s.id), 'PATCH', {
            active: !s.active,
          });
          renderApp();
        } catch (e) {
          toast(e);
        }
      },
      s.active ? 'd' : 'g',
    )}</div>`,
  ]);
  return shell(
    L('Sekolah Mitra', 'Partner Schools'),
    L(
      'Kelola identitas, status, dan ringkasan keanggotaan sekolah.',
      'Manage school identity, status, and enrollment summaries.',
    ),
    resourceStatus(r) +
      (r.status === 'ready'
        ? `<div class="card">${table([L('Sekolah', 'School'), L('Alamat', 'Address'), L('Siswa', 'Students'), L('Guru', 'Counselors'), L('Status', 'Status'), L('Aksi', 'Actions')], rows)}</div>`
        : ''),
    button(
      L('Tambah sekolah', 'Add school'),
      () => editSchool(),
      '',
      r.status !== 'ready' ? 'disabled' : '',
    ),
  );
}
export function renderAdminReports() {
  const r = resource('/admin/reports?' + adminQuery());
  return shell(
    L('Laporan Layanan BK', 'Counseling Reports'),
    L(
      'Rekap layanan per sekolah dan periode; isi konsultasi pribadi tidak ditampilkan.',
      'Service totals by school and period; private consultation content is excluded.',
    ),
    filterForm({ dates: true }) +
      resourceStatus(r) +
      (r.status === 'ready'
        ? `<div class="card">${table(
            [
              L('Sekolah', 'School'),
              L('Permintaan', 'Requests'),
              L('Baru', 'New'),
              L('Diproses', 'In progress'),
              L('Selesai', 'Completed'),
            ],
            (r.data?.items || []).map((i) => [
              safe(i.schoolName),
              safe(i.total),
              safe(i.new),
              safe(i.processing),
              safe(i.completed),
            ]),
          )}</div>`
        : ''),
    button(
      L('Unduh Excel', 'Download Excel'),
      () => downloadExcel('/admin/reports/export?' + adminQuery()).catch((e) => toast(e)),
      '',
      r.status !== 'ready' ? 'disabled' : '',
    ),
  );
}
export function renderAdminAudit() {
  const r = resource('/admin/audit?' + adminQuery());
  return shell(
    L('Audit Log Sistem', 'System Audit Log'),
    L(
      'Riwayat tindakan pengelolaan. Kata sandi dan isi konsultasi tidak ditampilkan.',
      'Management activity history. Passwords and consultation content are excluded.',
    ),
    filterForm({ dates: true, audit: true }) +
      resourceStatus(r) +
      (r.status === 'ready'
        ? `<div class="card">${table(
            [
              L('Waktu', 'Time'),
              L('Pelaku', 'Actor'),
              L('Sekolah', 'School'),
              L('Aktivitas', 'Action'),
              L('Objek', 'Entity'),
            ],
            (r.data?.items || []).map((i) => [
              safe(i.createdAt),
              safe(i.actorName),
              safe(i.schoolName || '—'),
              safe(i.action),
              button(i.entityLabel || i.entityType, () =>
                staffDialog(
                  L('Detail aktivitas', 'Activity details'),
                  `<dl class="details-list">${[
                    [L('Pelaku', 'Actor'), i.actorName],
                    [L('Aksi', 'Action'), i.action],
                    ['ID', i.entityId],
                    [L('Ringkasan', 'Summary'), i.summary || '—'],
                  ]
                    .map(([k, v]) => `<dt>${safe(k)}</dt><dd>${safe(v)}</dd>`)
                    .join('')}</dl>`,
                ),
              ),
            ]),
          )}${pagination(r.data)}</div>`
        : ''),
  );
}

const checks = [
  ['roles', 'Akses tiga peran', 'Three-role access'],
  ['schools', 'Pemisahan sekolah', 'School separation'],
  ['privacy', 'Persetujuan dan penghapusan data', 'Consent and data removal'],
  ['learning', 'Rencana, fokus, dan evaluasi', 'Planning, focus, and evaluation'],
  ['counseling', 'Konsultasi dan jadwal', 'Consultations and appointments'],
  ['questions', 'Pertanyaan dan rekap kelas', 'Questions and class summaries'],
  ['reports', 'Laporan dan Excel', 'Reports and Excel'],
  ['audit', 'Pencatatan audit', 'Audit recording'],
  ['language', 'Bahasa dan navigasi ponsel', 'Language and mobile navigation'],
];
export function renderAdminProduct() {
  const r = resource('/admin/product-checks');
  return shell(
    L('Panduan & Uji Produk', 'Product Guide & Checks'),
    L(
      'Catat hasil pemeriksaan manual; validasi ahli dan uji siswa tetap memerlukan bukti tersendiri.',
      'Record manual checks; expert validation and student trials require separate evidence.',
    ),
    `<div class="card"><h2>${L('Urutan penyiapan', 'Setup steps')}</h2><ol class="guide-steps"><li>${L('Tambahkan sekolah mitra dan akun guru.', 'Add partner schools and counselor accounts.')}</li><li>${L('Guru membuka kelas dan meninjau pertanyaan. Admin mengisi lampiran pada Kelola Materi.', 'Counselors open classes and review questions. Administrators add attachments in Learning Materials.')}</li><li>${L('Uji alur siswa–guru, akses sekolah, privasi, laporan, dan unduhan.', 'Check student–counselor flows, school access, privacy, reports, and downloads.')}</li><li>${L('Catat temuan, perbaikan, dan bukti penilaian ahli/pengguna.', 'Record findings, fixes, and evidence from experts and users.')}</li></ol><p class="notice">${L('Checklist di bawah mencatat pengujian teknis manual. Validasi ahli materi BK, validasi ahli media, serta uji pengguna terbatas dan evaluasi kelayakan akademik memerlukan instrumen dan bukti pelaksanaan tersendiri. Tes otomatis lulus bukan bukti efektivitas belajar.', 'The checklist below records manual technical checks. BK subject-matter validation, media expert validation, limited user trials and academic feasibility evaluation require their own instruments and evidence. Passing automated tests does not prove learning effectiveness.')}</p></div>` +
      resourceStatus(r) +
      (r.status === 'ready'
        ? `<div class="card section-gap"><h2>${L('Daftar pemeriksaan', 'Check list')}</h2>${checks
            .map(([id, idText, enText]) => {
              const check = (r.data?.items || []).find((c) => c.id === id);
              return `<div class="check-row"><div><b>${L(idText, enText)}</b><p class="muted">${safe(check?.note || L('Belum diperiksa.', 'Not checked.'))}</p><small>${safe(check?.checkedAt || '')}</small></div>${button(
                check?.status === 'passed'
                  ? L('Lulus', 'Passed')
                  : check?.status === 'failed'
                    ? L('Perlu perbaikan', 'Needs work')
                    : L('Catat hasil', 'Record result'),
                () =>
                  openEditor(
                    L('Hasil pemeriksaan', 'Check result'),
                    select(
                      'status',
                      L('Hasil', 'Result'),
                      [
                        ['not_checked', L('Belum diperiksa', 'Not checked')],
                        ['passed', L('Lulus', 'Passed')],
                        ['failed', L('Perlu perbaikan', 'Needs work')],
                      ],
                      check?.status || 'not_checked',
                    ) +
                      input(
                        'note',
                        L('Catatan / rujukan bukti', 'Note / evidence reference'),
                        check?.note,
                        'text',
                        'required',
                      ),
                    (data) => writeResource('/admin/product-checks/' + id, 'PUT', data),
                  ),
                'g',
                r.status !== 'ready' ? 'disabled' : '',
              )}</div>`;
            })
            .join('')}</div>`
        : ''),
  );
}
