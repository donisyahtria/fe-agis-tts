/** Jadwal bersama siswa–guru; resource terpisah dari catatan pengingat manual lama. */
import { appState } from '../../app/state.js';
import { renderApp } from '../../app/navigation.js';
import { appShell, pageHeader } from '../../components/navigation.js';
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
  const rows = (data.items || []).map((item) => [
    `${safe(item.date)}<br>${safe(item.time)}`,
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
      `<div class="page-tools">${button(L('Perbarui data', 'Refresh data'), () => {
        invalidateResources();
        renderApp();
      })}${button(L('Ajukan jadwal', 'Request appointment'), () => editor(data), 't', r.status !== 'ready' ? 'disabled' : '')}</div>`,
    ) +
      resourceStatus(r) +
      notice(
        L(
          'Waktu mengikuti zona sekolah yang ditampilkan layanan. Perubahan jadwal kembali menunggu persetujuan.',
          'Times follow the school timezone provided by the service. Rescheduled appointments require confirmation again.',
        ),
      ) +
      `<section class="card"><p class="muted">${safe(data.timezone || 'Asia/Jakarta')}</p>${table([L('Tanggal / jam', 'Date / time'), teacher ? L('Siswa / topik', 'Student / topic') : L('Guru / topik', 'Counselor / topic'), L('Status', 'Status'), L('Pertemuan', 'Meeting'), L('Aksi', 'Actions')], rows)}</section>`,
  );
}
