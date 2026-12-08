import {
  naturalDate,
  studentResourceStatus,
  studentData,
  refreshButton,
} from '../../components/student-interactions.js';
/** Jadwal bersama siswa–guru; resource terpisah dari catatan pengingat manual lama. */
import { appState } from '../../app/state.js';
import { renderApp } from '../../app/navigation.js';
import { appShell, pageHeader, staffRefresh } from '../../components/staff-workspace.js';
import { openEditor } from '../../components/editor.js';
import {
  label as L,
  safe,
  input,
  select,
  table,
  button,
  notice,
} from '../../components/resource-ui.js';
import {
  resource,
  resourceStatus,
  writeResource,
  invalidateResources,
} from '../../services/resources.js';
import { toast } from '../../components/feedback.js';
import { localDate } from '../../lib/study.js';
import { studentPage, section, empty, badge, linkTo } from '../../components/student-workspace.js';
const names = () => ({
  pending: L('Menunggu persetujuan', 'Awaiting confirmation'),
  confirmed: L('Disepakati', 'Confirmed'),
  completed: L('Selesai', 'Completed'),
  cancelled: L('Dibatalkan', 'Cancelled'),
});

/** ID peserta berasal dari daftar berizin milik server; server tetap memeriksa akses dan revisi. */
function editor(data, item = {}) {
  const teacher = appState.user.role === 'guru',
    people = teacher ? data.students || [] : data.counselors || [];
  openEditor(
    item.id
      ? L('Ajukan perubahan jadwal', 'Propose a new time')
      : L('Ajukan jadwal BK', 'Request a counseling appointment'),
    (item.id
      ? notice(
          L(
            'Perubahan jadwal memerlukan persetujuan ulang.',
            'A new time requires confirmation again.',
          ),
        )
      : select(
          teacher ? 'studentId' : 'teacherId',
          teacher ? L('Siswa', 'Student') : L('Guru BK', 'Counselor'),
          [
            ['', L('Pilih', 'Select')],
            ...people.map((p) => [p.id, p.name + (p.cls ? ' (' + p.cls + ')' : '')]),
          ],
          '',
          'required',
        )) +
      input('topic', L('Topik', 'Topic'), item.topic, 'text', 'required maxlength="300"') +
      `<div class="grid g2">${input('date', L('Tanggal', 'Date'), item.date || localDate(), 'date', `required min="${localDate()}"`)}${input('time', L('Jam lokal', 'Local time'), item.time || '15:30', 'time', 'required')}</div>` +
      input(
        'meetingUrl',
        L('Tautan pertemuan (opsional)', 'Meeting URL (optional)'),
        item.meetingUrl,
        'url',
        'placeholder="https://..."',
      ) +
      notice(
        L(
          'Periksa halaman ini untuk status terbaru. Notifikasi perangkat memerlukan izin dan tab terbuka.',
          'Check this page for updates. Device notifications require permission and an open tab.',
        ),
      ),
    (data) =>
      writeResource(
        '/appointments' + (item.id ? '/' + encodeURIComponent(item.id) : ''),
        item.id ? 'PATCH' : 'POST',
        { ...data, ...(item.id ? { revision: item.revision, status: 'pending' } : {}) },
      ),
  );
}
async function setStatus(item, status) {
  if (status === 'cancelled' && !confirm(L('Batalkan jadwal ini?', 'Cancel this appointment?')))
    return;
  try {
    await writeResource('/appointments/' + encodeURIComponent(item.id), 'PATCH', {
      status,
      revision: item.revision,
    });
    renderApp();
  } catch (e) {
    toast(e.message);
  }
}
export function renderAppointmentsPage() {
  const r = resource('/appointments', { freshOnEnter: true }),
    data = r.data || {},
    teacher = appState.user.role === 'guru';
  if (!teacher) return renderStudentAppointments(r, data);
  const rows = (data.items || []).map((item) => [
    `<time datetime="${safe(item.date)}T${safe(item.time)}">${safe(naturalDate(item.date))}<br><strong>${safe(item.time)}</strong></time>`,
    `${safe(teacher ? item.studentName : item.teacherName)}<p class="muted">${safe(item.topic)}</p>`,
    `<span class="chip ${item.status === 'confirmed' ? 't' : item.status === 'cancelled' ? 'o' : ''}">${safe(names()[item.status] || item.status)}</span>`,
    item.meetingUrl && /^https?:\/\//i.test(item.meetingUrl)
      ? `<a href="${safe(item.meetingUrl)}" target="_blank" rel="noopener noreferrer">${L('Buka pertemuan', 'Open meeting')}</a>`
      : '—',
    `<div class="page-tools">${teacher && item.status === 'pending' ? button(L('Setujui', 'Confirm'), () => setStatus(item, 'confirmed'), 't') : ''}${['pending', 'confirmed'].includes(item.status) ? button(L('Ubah jadwal', 'Reschedule'), () => editor(data, item)) + button(L('Batalkan', 'Cancel'), () => setStatus(item, 'cancelled'), 'd') : ''}${teacher && item.status === 'confirmed' ? button(L('Selesai', 'Complete'), () => setStatus(item, 'completed'), 't') : ''}</div>`,
  ]);
  return appShell(
    pageHeader(
      L('Jadwal BK Bersama', 'Counseling Appointments'),
      L(
        'Ajukan waktu, tunggu persetujuan, dan pantau perubahan jadwal.',
        'Request a time, wait for confirmation, and track changes.',
      ),
      `<div class="page-tools">${staffRefresh(() => {
        invalidateResources();
        renderApp();
      })}${button(L('Ajukan jadwal', 'Request appointment'), () => editor(data), '', r.status !== 'ready' ? 'disabled' : '')}</div>`,
    ) +
      resourceStatus(r) +
      notice(
        L(
          'Waktu mengikuti zona sekolah yang ditampilkan layanan. Perubahan jadwal kembali menunggu persetujuan.',
          'Times follow the school timezone provided by the service. Rescheduled appointments require confirmation again.',
        ),
      ) +
      (r.status === 'ready'
        ? `<section class="card"><h2>${L('Agenda konseling', 'Counseling agenda')}</h2><p class="muted">${L('Zona waktu', 'Timezone')}: ${safe(data.timezone || L('Belum tersedia', 'Not available'))}</p>${table([L('Tanggal / jam', 'Date / time'), teacher ? L('Siswa / topik', 'Student / topic') : L('Guru / topik', 'Counselor / topic'), L('Status', 'Status'), L('Pertemuan', 'Meeting'), L('Aksi', 'Actions')], rows, L('Belum ada jadwal bersama. Ajukan waktu untuk pendampingan siswa.', 'No shared appointments yet. Request a time to support a student.'))}</section>`
        : ''),
  );
}

/** Student agenda uses the same participant, revision and status handlers as the shared view. */
function renderStudentAppointments(r, data) {
  data = studentData(r) || data;
  const ready = r.status === 'ready',
    loaded = ready || Boolean(Object.keys(data).length);
  const items = (data.items || [])
    .map(
      (item) =>
        `<article class="sw-appointment"><time datetime="${safe(item.date)}T${safe(item.time)}">${safe(naturalDate(item.date))}<strong>${safe(item.time)}</strong></time><div><div class="sw-section-head"><div><h3>${safe(item.topic)}</h3><p class="ds-muted">${safe(item.teacherName)}</p></div>${badge({ label: names()[item.status] || item.status, tone: item.status === 'confirmed' || item.status === 'completed' ? 'success' : item.status === 'cancelled' ? 'danger' : 'warning' })}</div>${item.meetingUrl && /^https?:\/\//i.test(item.meetingUrl) ? `<a class="ds-button ds-button--secondary" href="${safe(item.meetingUrl)}" target="_blank" rel="noopener noreferrer">${L('Buka pertemuan', 'Open meeting')}</a>` : `<p class="ds-help">${L('Belum ada tautan pertemuan.', 'No meeting link provided.')}</p>`}<div class="sw-actions">${ready && ['pending', 'confirmed'].includes(item.status) ? button(L('Ubah jadwal', 'Reschedule'), () => editor(data, item)) + button(L('Batalkan', 'Cancel'), () => setStatus(item, 'cancelled'), 'd') : ''}</div></div></article>`,
    )
    .join('');
  return studentPage(
    L('Jadwal BK Bersama', 'Counseling Appointments'),
    L(
      'Ajukan waktu, tunggu persetujuan, dan pantau perubahan jadwal.',
      'Request a time, wait for confirmation, and track changes.',
    ),
    studentResourceStatus(r) +
      `<div class="sw-layout"><div>${section(L('Agenda konseling', 'Counseling agenda'), loaded ? items || empty(L('Belum ada jadwal bersama', 'No shared appointments yet'), L('Ajukan waktu untuk berdiskusi dengan guru BK.', 'Request a time to talk with your counselor.')) : '', { description: `${L('Zona waktu', 'Timezone')}: ${safe(data.timezone || L('Belum tersedia', 'Not available'))}` })}</div><aside>${section(L('Sebelum bertemu', 'Before you meet'), `<p>${L('Waktu mengikuti zona sekolah yang ditampilkan layanan. Perubahan jadwal kembali menunggu persetujuan.', 'Times follow the school timezone provided by the service. Rescheduled appointments require confirmation again.')}</p><p class="sw-spaced ds-help">${L('Halaman ini tidak membuat alarm otomatis. Catat pengingat pribadi pada halaman konsultasi; notifikasi memerlukan izin dan tab terbuka.', 'This page does not create automatic alarms. Record a personal reminder on the consultation page; notifications require permission and an open tab.')}</p>${linkTo('hubungi', L('Buka konsultasi & pengingat', 'Open consultations & reminders'))}`)}</aside></div>`,
    `<div class="sw-actions">${refreshButton(() => {
      invalidateResources();
      renderApp();
    })}${button(L('Ajukan jadwal', 'Request appointment'), () => editor(data), 't', ready ? '' : 'disabled')}</div>`,
    'appointments',
  );
}
