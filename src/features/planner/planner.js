import {
  studentPage,
  section,
  empty,
  draft,
  linkTo,
  discardStudentDraft,
} from '../../components/student-workspace.js';
import {
  button as uiButton,
  input as uiInput,
  checkbox as uiCheckbox,
  badge,
} from '../../components/ui/components.js';
/**
 * TUJUAN: Menampilkan tujuan belajar, blok jadwal, dan daftar tugas serta aksi perubahannya.
 * DIPANGGIL DARI: Router untuk rencana; bindAction menghubungkan input/tombol dengan aksi di file ini.
 * TERHUBUNG KE: getCurrentStudent memperbarui goal/plan/tasks; saveChanges menjadwalkan PUT /student; reminders memeriksa alarm tugas.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { renderApp, navigate } from '../../app/navigation.js';
import { appState, getCurrentStudent } from '../../app/state.js';
import { toast } from '../../components/feedback.js';
import { appShell, pageHeader } from '../../components/navigation.js';
import { enableNotifications, playAlarmSound } from '../reminders/reminders.js';
import { translate } from '../../i18n/index.js';
import { dayName, displayDay } from '../../lib/dates.js';
import { escapeHtml, query } from '../../lib/dom.js';
import { bindAction } from '../../lib/events.js';
import { localDate, weeklyTasks } from '../../lib/study.js';
import { saveChanges, flushChanges } from '../../services/sync.js';
import { sortTasks } from '../../lib/planning.js';
import { openEditor } from '../../components/editor.js';
import { input, label as L, button } from '../../components/resource-ui.js';
const weekDays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum'],
  dayPeriods = ['Sore', 'Malam'],
  activityTypes = ['—', 'Belajar', 'Tugas', 'Istirahat'];
/**
 * Susun input tujuan, blok jadwal, form tugas, dan daftar prioritas. Callback mengubah data siswa lalu memanggil saveChanges(); renderer sendiri mengembalikan HTML.
 */
function renderPlannerPage() {
  const m = getCurrentStudent(),
    ord = sortTasks(m.tasks),
    weekly = weeklyTasks(m);
  const priority = (task) =>
    task.imp && task.urg
      ? L('Kerjakan sekarang', 'Do now')
      : task.imp
        ? L('Jadwalkan', 'Schedule')
        : task.urg
          ? L('Selesaikan cepat', 'Do soon')
          : L('Bisa ditunda', 'Defer');
  const tasks = ord
    .map(
      (tk) =>
        `<article class="sw-task"><div><h3>${escapeHtml(tk.t)}</h3><div class="sw-task-meta"><span>${escapeHtml(displayDay(tk.day, appState.language))} ${escapeHtml(tk.date || '')} · ${escapeHtml(tk.time || '')}</span>${badge({ label: priority(tk), tone: tk.imp && tk.urg ? 'warning' : 'neutral' })}${tk.remind ? badge({ label: L('Pengingat aktif', 'Reminder on'), icon: 'clock' }) : ''}${tk.done ? badge({ label: L('Selesai', 'Completed'), tone: 'success' }) : ''}</div></div><div class="sw-actions">${uiButton({ label: L('Edit', 'Edit'), variant: 'ghost', icon: 'settings-2', onClick: () => editTask(tk) })}${uiButton({ label: L('Hapus', 'Delete'), variant: 'ghost', icon: 'trash-2', onClick: () => deleteTask(tk.id) })}</div></article>`,
    )
    .join('');
  const form = `<div class="sw-fields">${uiInput({ id: 'nt', label: L('Nama Kegiatan / Tugas', 'Task / Study Activity'), placeholder: L('mis. Latihan Soal Fisika Bab 3', 'e.g. Physics Chapter 3 Practice') })}<div class="sw-two">${uiInput({ id: 'ndate', type: 'date', label: L('Tanggal', 'Date'), value: localDate() })}${uiInput({ id: 'ntime', type: 'time', label: L('Jam', 'Time'), value: '19:00' })}</div><div>${uiCheckbox({ id: 'ni', label: L('Penting', 'Important'), checked: true })}${uiCheckbox({ id: 'nu', label: L('Mendesak', 'Urgent') })}${uiCheckbox({ id: 'nrem', label: L('Aktifkan Alarm & Notifikasi HP', 'Enable Mobile Alarm & Notification'), checked: true })}</div>${uiButton({ label: L('Simpan & Pasang Pengingat', 'Save & Set Reminder'), icon: 'plus', onClick: addTask })}</div>`;
  const checklist = weekly
    .map(
      (tk) =>
        `<div class="sw-check-row" data-done="${Boolean(tk.done)}"><label><input type="checkbox" ${tk.done ? 'checked' : ''} ${bindAction('change', () => toggleTask(tk.id))}><span>${escapeHtml(tk.t)}</span></label></div>`,
    )
    .join('');
  const schedule = `<div class="sw-week">${weekDays
    .map(
      (d) =>
        `<div class="sw-day"><h3>${L(d, { Sen: 'Mon', Sel: 'Tue', Rab: 'Wed', Kam: 'Thu', Jum: 'Fri' }[d])}</h3>${dayPeriods
          .map(
            (period) =>
              `<label>${L(period, period === 'Sore' ? 'Afternoon' : 'Evening')}<select ${bindAction(
                'change',
                function () {
                  setScheduleBlock(d + period, this.value);
                },
              )}>${activityTypes.map((type) => `<option value="${escapeHtml(type)}" ${m.plan[d + period] === type ? 'selected' : ''}>${L(type, { '—': '—', Belajar: 'Study', Tugas: 'Assignment', Istirahat: 'Break' }[type])}</option>`).join('')}</select></label>`,
          )
          .join('')}</div>`,
    )
    .join('')}</div>`;
  return studentPage(
    translate('navRencana'),
    L(
      'Susun satu langkah, beri waktu, dan jalani dengan ritmemu.',
      'Plan one step, make time for it, and find your rhythm.',
    ),
    `<div class="sw-layout"><div class="sw-stack">${section(L('Daftar Prioritas & Pengingat', 'Priority & Reminder List'), tasks || empty(L('Mulai dari satu kegiatan', 'Start with one activity'), L('Tambahkan tugas melalui formulir di halaman ini.', 'Add a task using the form on this page.')), { description: L('Penting/mendesak diutamakan; prioritas sama diurutkan berdasarkan tenggat.', 'Important/urgent tasks come first; equal priorities follow the nearest deadline.') })}${section(L('Checklist Belajar Minggu Ini', 'Weekly Study Checklist'), checklist || empty(L('Belum ada aktivitas belajar tercatat', 'No study activity recorded yet'), L('Checklist memakai tugas hari ini dan enam hari sebelumnya.', 'This checklist uses tasks from today and the previous six days.')), { description: weekly.length ? `${weekly.filter((t) => t.done).length} ${L('dari', 'of')} ${weekly.length} ${L('selesai · tujuh hari terakhir', 'completed · last seven days')}` : '' })}</div><div class="sw-stack">${section(L('Tambah tugas', 'Add a task'), draft(form, 'planner-task'), { description: L('Tetap buka aplikasi untuk pengingat; browser dapat menunda alarm di latar belakang.', 'Keep the app open for reminders; background tabs may delay alarms.') })}${section(
      L('Tujuan pekan ini', 'This week’s goal'),
      uiInput({
        id: 'goal',
        label: L('Tujuan belajar', 'Study goal'),
        value: m.goal,
        placeholder: L('mis. belajar 30 menit setiap hari', 'e.g. study 30 minutes every day'),
        onChange: function () {
          getCurrentStudent().goal = this.value;
          saveChanges();
          toast(L('Tujuan tersimpan', 'Goal queued for saving'));
        },
      }) +
        `<p class="ds-help">${L('Perubahan tujuan masuk antrean simpan ketika kamu meninggalkan isian.', 'Goal changes are queued for saving when you leave the field.')}</p>`,
    )}</div></div>${section(L('Jadwal Blok Waktu Mingguan', 'Weekly Time-Block Schedule'), schedule, { description: L('Lima hari, dua periode. Target bertanggal dan jadwal tujuh hari tetap berada di workspace terpisah.', 'Five days, two periods. Dated goals and seven-day schedules remain in a separate workspace.'), actions: linkTo('target-harian', L('Buka target harian', 'Open daily goals')) })}`,
    `<div class="sw-actions">${uiButton({
      label: L('Tambah tugas', 'Add task'),
      icon: 'plus',
      onClick: () => {
        document.getElementById('nt').scrollIntoView({ block: 'center' });
        document.getElementById('nt').focus({ preventScroll: true });
      },
    })}${uiButton({ label: appState.remindersEnabled ? L('Pengingat aktif', 'Reminders enabled') : L('Aktifkan pengingat', 'Enable reminders'), variant: 'secondary', icon: 'clock', onClick: enableNotifications })}${uiButton(
      {
        label: L('Tes Suara Alarm', 'Test Alarm Sound'),
        variant: 'ghost',
        onClick: () => {
          playAlarmSound('bell');
          toast(L('Alarm berbunyi!', 'Alarm played!'));
        },
      },
    )}</div>`,
    'planner',
  );
}
/**
 * Simpan aktivitas v pada key jadwal k (misalnya SenSore), lalu tandai data siswa untuk disimpan.
 */
function setScheduleBlock(k, v) {
  getCurrentStudent().plan[k] = v;
  saveChanges();
}
/**
 * Validasi isian minimum, buat tugas ber-ID waktu dengan status done/fired=false, masukkan ke tasks, antrekan simpan, lalu render daftar.
 */
function addTask() {
  const tx = query('#nt').value.trim();
  if (!tx)
    return toast(
      appState.language === 'id' ? 'Tulis nama kegiatan dulu' : 'Please enter an activity',
    );
  if (!query('#ndate').value || !query('#ntime').value)
    return toast(L('Lengkapi tanggal dan jam.', 'Enter a date and time.'));
  const m = getCurrentStudent();
  m.tasks.push({
    id: Date.now(),
    t: tx,
    imp: query('#ni').checked ? 1 : 0,
    urg: query('#nu').checked ? 1 : 0,
    day: dayName(query('#ndate').value),
    date: query('#ndate').value,
    time: query('#ntime').value,
    remind: query('#nrem').checked,
    fired: false,
    done: false,
  });
  saveChanges();
  discardStudentDraft('planner-task');
  renderApp();
  toast(
    appState.language === 'id'
      ? 'Jadwal & alarm pengingat disimpan! 🔔'
      : 'Schedule & alarm saved! 🔔',
  );
}
/**
 * Buang tugas dengan ID yang cocok dari data siswa, antrekan simpan, lalu render ulang.
 */
function deleteTask(id) {
  const m = getCurrentStudent();
  m.tasks = m.tasks.filter((x) => x.id !== id);
  saveChanges();
  renderApp();
}
/** Edit menggunakan bentuk task lama agar tetap kompatibel dengan backend yang sedang berjalan. */
function editTask(task) {
  openEditor(
    L('Edit tugas dan pengingat', 'Edit task and reminder'),
    input('t', L('Kegiatan', 'Activity'), task.t, 'text', 'required maxlength="300"') +
      input('date', L('Tanggal', 'Date'), task.date, 'date', 'required') +
      input('time', L('Jam', 'Time'), task.time, 'time', 'required') +
      `<div class="check-group"><label class="ck"><input type="checkbox" name="imp" ${task.imp ? 'checked' : ''}>${L('Penting', 'Important')}</label><label class="ck"><input type="checkbox" name="urg" ${task.urg ? 'checked' : ''}>${L('Mendesak', 'Urgent')}</label><label class="ck"><input type="checkbox" name="remind" ${task.remind ? 'checked' : ''}>${L('Aktifkan pengingat', 'Enable reminder')}</label></div>`,
    async (data) => {
      Object.assign(task, {
        t: data.t,
        date: data.date,
        time: data.time,
        day: dayName(data.date),
        imp: data.imp === 'on' ? 1 : 0,
        urg: data.urg === 'on' ? 1 : 0,
        remind: data.remind === 'on',
        fired: task.date === data.date && task.time === data.time ? task.fired : false,
      });
      saveChanges();
      await flushChanges();
    },
  );
}
/**
 * Balik done pada tugas ber-ID id. Perubahan disimpan dan persentase akan dihitung ulang saat dasbor/capaian dirender.
 */
function toggleTask(id) {
  const tk = getCurrentStudent().tasks.find((x) => x.id === id);
  tk.done = !tk.done;
  saveChanges();
  renderApp();
  if (tk.done) toast('Mantap! 🎉');
}
export { renderPlannerPage, toggleTask };
