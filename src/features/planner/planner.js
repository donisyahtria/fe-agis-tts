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
  const m = getCurrentStudent();
  // Salin array sebelum sort agar urutan tasks di state tidak ikut berubah hanya karena dirender.
  // Skor prioritas = penting * 2 + mendesak: nilai 3, 2, 1, 0 ditampilkan dari terbesar.
  const ord = sortTasks(m.tasks);
  const weekly = weeklyTasks(m);
  // lab mengembalikan pasangan [teks label, kelas warna] untuk tiap kombinasi penting/mendesak.
  const lab = (tk) =>
    tk.imp && tk.urg
      ? [appState.language === 'id' ? 'Kerjakan sekarang' : 'Do now', 'o']
      : tk.imp
        ? [appState.language === 'id' ? 'Jadwalkan' : 'Schedule', 't']
        : tk.urg
          ? [appState.language === 'id' ? 'Selesaikan cepat' : 'Do soon', 'y']
          : [appState.language === 'id' ? 'Bisa ditunda' : 'Defer', ''];
  return appShell(
    pageHeader(
      translate('navRencana'),
      appState.language === 'id'
        ? 'Susun jadwal yang fleksibel. Pengingat bekerja saat halaman ini terbuka; suara dan notifikasi mengikuti izin browser.'
        : 'Plan flexible study blocks. Reminders work while this page is open, subject to browser permissions.',
      `<div class="row">
        <button class="btn t sm" ${bindAction('click', function (event) {
          enableNotifications();
        })}>${appState.remindersEnabled ? translate('notifActive') : translate('notifEnable')}</button>
        <button class="btn g sm" ${bindAction('click', function (event) {
          playAlarmSound('bell');
          toast('🔊 Alarm berbunyi!');
        })}>${translate('testAlarm')}</button>
      </div>`,
    ) +
      `<p class="notice">${L('Target bertanggal, jadwal tujuh hari, dan arsip evaluasi tersedia pada menu Target Harian.', 'Dated goals, seven-day schedules, and reflection history are in Daily Goals.')} ${button(L('Buka target harian', 'Open daily goals'), () => navigate('target-harian'))}</p><div class="card">
      <h3>🎯 ${appState.language === 'id' ? 'Tujuan pekan ini' : 'This week’s goal'}</h3>
      <input type="text" id="goal" value="${escapeHtml(m.goal)}" placeholder="${appState.language === 'id' ? 'mis. belajar 30 menit setiap hari' : 'e.g. study 30 minutes every day'}" style="margin-top:10px" ${bindAction(
        'change',
        function (event) {
          // Event change menyimpan nilai ketika perubahan input dikonfirmasi/kehilangan fokus, bukan tiap ketikan.
          getCurrentStudent().goal = this.value;
          saveChanges();
          toast(L('Tujuan tersimpan', 'Goal queued for saving'));
        },
      )}>
    </div>

    <div class="card" style="margin-top:18px">
      <h3>⏰ ${appState.language === 'id' ? 'Tambah Tugas & Pengingat Alarm HP' : 'Add Task & Mobile Alarm Reminder'}</h3>
      <p class="muted" style="font-size:.85rem">${appState.language === 'id' ? 'Atur tanggal dan jam. Tetap buka halaman ini agar pengingat bisa diperiksa. Browser dapat menunda alarm di latar belakang.' : 'Set a date and time. Keep this page open for reminders; background tabs may be delayed by the browser.'}</p>
      <div class="grid g2" style="margin-top:10px">
        <div>
          <label style="margin-top:0">${appState.language === 'id' ? 'Nama Kegiatan / Tugas' : 'Task / Study Activity'}</label>
          <input type="text" id="nt" placeholder="${appState.language === 'id' ? 'mis. Latihan Soal Fisika Bab 3' : 'e.g. Physics Chapter 3 Practice'}">
        </div>
        <div class="grid g2" style="gap:8px">
          <div>
            <label style="margin-top:0">${appState.language === 'id' ? 'Tanggal' : 'Date'}</label>
            <input type="date" id="ndate" value="${localDate()}">
          </div>
          <div>
            <label style="margin-top:0">${appState.language === 'id' ? 'Jam' : 'Time'}</label>
            <input type="time" id="ntime" value="19:00">
          </div>
        </div>
      </div>
      <div class="row" style="margin-top:12px">
        <label class="row" style="margin:0"><input type="checkbox" id="ni" checked> ${appState.language === 'id' ? 'Penting' : 'Important'}</label>
        <label class="row" style="margin:0"><input type="checkbox" id="nu"> ${appState.language === 'id' ? 'Mendesak' : 'Urgent'}</label>
        <label class="row" style="margin:0"><input type="checkbox" id="nrem" checked> 🔔 ${appState.language === 'id' ? 'Aktifkan Alarm & Notifikasi HP' : 'Enable Mobile Alarm & Notification'}</label>
        <button class="btn sm" ${bindAction('click', function (event) {
          addTask();
        })}>+ ${appState.language === 'id' ? 'Simpan & Pasang Pengingat' : 'Save & Set Reminder'}</button>
      </div>
    </div>

    <div class="grid g2" style="margin-top:18px">
      <div class="card">
        <h3>📋 ${appState.language === 'id' ? 'Daftar Prioritas & Pengingat' : 'Priority & Reminder List'}</h3>
        <p class="muted">${L('Penting/mendesak diutamakan; pada prioritas yang sama, tenggat lebih dekat tampil lebih dulu.', 'Important/urgent tasks come first; equal priorities are ordered by the nearest deadline.')}</p>
        <div style="margin-top:12px">
          ${
            ord
              .map(
                (tk) => `
            <div class="item" style="align-items:flex-start">
              <div class="tt">
                <div>${escapeHtml(tk.t)}</div>
                <div class="muted" style="font-size:.78rem;margin-top:2px">
                  🗓 ${escapeHtml(displayDay(tk.day, appState.language))} ${escapeHtml(tk.date || '')} • ⏰ ${escapeHtml(tk.time || '')}
                  ${tk.remind ? `<span class="chip t" style="margin-left:4px">🔔 Alarm ON</span>` : ''}
                </div>
              </div>
              <span class="chip ${lab(tk)[1]}">${lab(tk)[0]}</span>
              ${button(L('Edit', 'Edit'), () => editTask(tk))}
              <button class="btn d sm" ${bindAction('click', function (event) {
                deleteTask(tk.id);
              })}>✕</button>
            </div>
          `,
              )
              .join('') ||
            `<p class="muted">${appState.language === 'id' ? 'Belum ada tugas.' : 'No tasks yet.'}</p>`
          }
        </div>
      </div>
      <div class="card">
        <h3>✅ ${appState.language === 'id' ? 'Checklist Belajar Minggu Ini' : 'Weekly Study Checklist'}</h3>
        <div style="margin-top:12px">
          ${weekly
            .map(
              (tk) =>
                `<div class="item ${tk.done ? 'done' : ''}"><input type="checkbox" ${tk.done ? 'checked' : ''} ${bindAction(
                  'change',
                  function (event) {
                    toggleTask(tk.id);
                  },
                )}><span class="tt">${escapeHtml(tk.t)}</span></div>`,
            )
            .join('')}
        </div>
        <p class="muted" style="font-size:.85rem">${weekly.filter((x) => x.done).length} ${appState.language === 'id' ? 'dari' : 'of'} ${weekly.length} ${appState.language === 'id' ? 'selesai' : 'completed'}</p>
      </div>
    </div>

    <div class="card" style="margin-top:18px;overflow:auto">
      <h3>🗓 ${appState.language === 'id' ? 'Jadwal Blok Waktu Mingguan' : 'Weekly Time-Block Schedule'}</h3>
      <table class="sched" style="margin-top:10px">
        <tr><th></th>${weekDays.map((d) => `<th>${appState.language === 'id' ? d : { Sen: 'Mon', Sel: 'Tue', Rab: 'Wed', Kam: 'Thu', Jum: 'Fri' }[d]}</th>`).join('')}</tr>
        ${dayPeriods
          .map(
            (s) =>
              `<tr><td><b>${L(s, s === 'Sore' ? 'Afternoon' : 'Evening')}</b></td>${weekDays
                .map(
                  (d) =>
                    `<td><select ${bindAction('change', function (event) {
                      setScheduleBlock(`${d}${s}`, this.value);
                    })}>${activityTypes.map((ty) => `<option value="${ty}" ${m.plan[d + s] === ty ? 'selected' : ''}>${appState.language === 'id' ? ty : { '?': '?', Belajar: 'Study', Tugas: 'Assignment', Istirahat: 'Break' }[ty]}</option>`).join('')}</select></td>`,
                )
                .join('')}</tr>`,
          )
          .join('')}
      </table>
    </div>`,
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
