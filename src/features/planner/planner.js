/**
 * TUJUAN: Menampilkan tujuan belajar, blok jadwal, dan daftar tugas serta aksi perubahannya.
 * DIPANGGIL DARI: Router untuk rencana; bindAction menghubungkan input/tombol dengan aksi di file ini.
 * TERHUBUNG KE: getCurrentStudent memperbarui goal/plan/tasks; saveChanges menjadwalkan PUT /student; reminders memeriksa alarm tugas.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { renderApp } from '../../app/navigation.js';
import { appState, getCurrentStudent } from '../../app/state.js';
import { toast } from '../../components/feedback.js';
import { appShell, pageHeader } from '../../components/navigation.js';
import { enableNotifications, playAlarmSound } from '../reminders/reminders.js';
import { translate } from '../../i18n/index.js';
import { dayName } from '../../lib/dates.js';
import { escapeHtml, query } from '../../lib/dom.js';
import { bindAction } from '../../lib/events.js';
import { localDate } from '../../lib/study.js';
import { saveChanges } from '../../services/sync.js';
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
  const ord = [...m.tasks].sort((a, b) => b.imp * 2 + b.urg - (a.imp * 2 + a.urg));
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
      `<div class="card">
      <h3>🎯 ${appState.language === 'id' ? 'Tujuan pekan ini' : 'This week’s goal'}</h3>
      <input type="text" id="goal" value="${escapeHtml(m.goal)}" placeholder="${appState.language === 'id' ? 'mis. belajar 30 menit setiap hari' : 'e.g. study 30 minutes every day'}" style="margin-top:10px" ${bindAction(
        'change',
        function (event) {
          // Event change menyimpan nilai ketika perubahan input dikonfirmasi/kehilangan fokus, bukan tiap ketikan.
          getCurrentStudent().goal = this.value;
          saveChanges();
          toast('Tujuan tersimpan');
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
        <div class="grid g3" style="gap:8px">
          <div>
            <label style="margin-top:0">${appState.language === 'id' ? 'Hari' : 'Day'}</label>
            <select id="nday">${['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'].map((d) => `<option>${d}</option>`).join('')}</select>
          </div>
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
        <div style="margin-top:12px">
          ${
            ord
              .map(
                (tk) => `
            <div class="item" style="align-items:flex-start">
              <div class="tt">
                <div>${escapeHtml(tk.t)}</div>
                <div class="muted" style="font-size:.78rem;margin-top:2px">
                  🗓 ${escapeHtml(tk.day || '')} ${escapeHtml(tk.date || '')} • ⏰ ${escapeHtml(tk.time || '')}
                  ${tk.remind ? `<span class="chip t" style="margin-left:4px">🔔 Alarm ON</span>` : ''}
                </div>
              </div>
              <span class="chip ${lab(tk)[1]}">${lab(tk)[0]}</span>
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
          ${m.tasks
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
        <p class="muted" style="font-size:.85rem">${m.tasks.filter((x) => x.done).length} ${appState.language === 'id' ? 'dari' : 'of'} ${m.tasks.length} ${appState.language === 'id' ? 'selesai' : 'completed'}</p>
      </div>
    </div>

    <div class="card" style="margin-top:18px;overflow:auto">
      <h3>🗓 ${appState.language === 'id' ? 'Jadwal Blok Waktu Mingguan' : 'Weekly Time-Block Schedule'}</h3>
      <table class="sched" style="margin-top:10px">
        <tr><th></th>${weekDays.map((d) => `<th>${d}</th>`).join('')}</tr>
        ${dayPeriods
          .map(
            (s) =>
              `<tr><td><b>${s}</b></td>${weekDays
                .map(
                  (d) =>
                    `<td><select ${bindAction('change', function (event) {
                      setScheduleBlock(`${d}${s}`, this.value);
                    })}>${activityTypes.map((ty) => `<option ${m.plan[d + s] === ty ? 'selected' : ''}>${ty}</option>`).join('')}</select></td>`,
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
  if (!query('#ndate').value || !query('#ntime').value) return toast('Lengkapi tanggal dan jam.');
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
export { renderPlannerPage };
