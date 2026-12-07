import { naturalDate } from '../../components/student-interactions.js';
import {
  studentPage,
  section,
  empty,
  linkTo,
  icon,
  safe,
} from '../../components/student-workspace.js';
import { label as L } from '../../components/resource-ui.js';
/**
 * TUJUAN: Menghitung dan menampilkan persentase tugas selesai dalam tujuh hari terakhir.
 * DIPANGGIL DARI: Router untuk capaian; student-dashboard juga memakai weeklyCompletion().
 * TERHUBUNG KE: weeklyTasks dari lib/study.js membatasi rentang; membaca data siswa tanpa endpoint rekap khusus.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { navigate } from '../../app/navigation.js';
import { appState, getCurrentStudent } from '../../app/state.js';
import { appShell, pageHeader } from '../../components/navigation.js';
import { translate } from '../../i18n/index.js';
import { bindAction } from '../../lib/events.js';
import { weeklyTasks } from '../../lib/study.js';
/**
 * Hitung persentase tugas done dari weeklyTasks(m), bulatkan ke bilangan bulat; jika tidak ada tugas, hasilnya 0.
 */
function weeklyCompletion(m) {
  const tasks = weeklyTasks(m);
  return tasks.length ? Math.round((tasks.filter((x) => x.done).length / tasks.length) * 100) : 0;
}
/**
 * Susun capaian tujuh hari dan saran berdasarkan batas 75%. Menit fokus yang ditampilkan adalah total tersimpan, tidak disaring mingguan.
 */
function renderProgressPage() {
  const m = getCurrentStudent(),
    pct = weeklyCompletion(m),
    isMaximal = pct >= 75;
  const tasks = weeklyTasks(m),
    dn = tasks.filter((x) => x.done).length,
    tot = tasks.length;
  const state = !tot
    ? L('Belum ada aktivitas belajar tercatat', 'No study activity recorded yet')
    : dn === 0
      ? L('Siap untuk langkah pertama', 'Ready for your first step')
      : dn === tot
        ? L('Seluruh aktivitas selesai', 'All activities completed')
        : L('Sedang bertumbuh', 'Making progress');
  const hero = !tot
    ? empty(
        state,
        L(
          'Saat tugas mulai tercatat, perkembangan tujuh hari terakhirmu akan terlihat di sini.',
          'Once tasks are recorded, your last seven days of progress will appear here.',
        ),
        'rencana',
        L('Buka perencana', 'Open planner'),
      )
    : `<section class="sw-progress-hero"><div><p class="ds-eyebrow">${state}</p><h2 class="sw-stat">${pct}%</h2><label for="weekly-progress">${L('Keterlaksanaan jadwal', 'Schedule completion')}</label><progress id="weekly-progress" max="100" value="${pct}"></progress></div><div><h2>${dn} / ${tot}</h2><p>${L('tugas selesai · hari ini dan enam hari sebelumnya', 'tasks completed · today and the previous six days')}</p><p class="ds-help">${L('Dihitung dari tugas Perencana & Alarm, terpisah dari Target Harian.', 'Calculated from Planner & Alarms tasks, separately from Daily Goals.')}</p></div></section>`;
  const evaluation = tot
    ? section(
        (isMaximal ? translate('weeklyHighTitle') : translate('weeklyLowTitle')).replace(
          /^[^\p{L}\p{N}]+/u,
          '',
        ),
        `<p>${isMaximal ? translate('weeklyHighMsg') : translate('weeklyLowMsg')}</p><div class="sw-actions sw-spaced">${isMaximal ? linkTo('refleksi', translate('weeklyHighCta').replace(/^[^\p{L}\p{N}]+/u, '')) + linkTo('rencana', L('Lihat Jadwal Pekan Depan', 'View Next Week Plan')) : linkTo('rencana', translate('weeklyLowCta').replace(/^[^\p{L}\p{N}]+/u, '')) + linkTo('panduan', L('Baca Tips Mulai Belajar', 'Read Study Start Tips'))}</div>`,
        {
          description: isMaximal
            ? L('Evaluasi 1 Minggu: Maksimal', '7-Day Result: Optimal')
            : L('Evaluasi 1 Minggu: Perlu Penyesuaian', '7-Day Result: Needs Adjustment'),
        },
      )
    : '';
  return studentPage(
    translate('weeklyTitle'),
    translate('weeklySub'),
    `${hero}<div class="sw-layout sw-spaced"><div>${evaluation}${section(L('Aktivitas tujuh hari terakhir', 'Activities in the last seven days'), tasks.map((task) => `<div class="sw-check-row">${icon(task.done ? 'circle-check' : 'clock')}<div><strong>${safe(task.t)}</strong><p class="ds-muted">${safe(naturalDate(task.date))} · ${task.done ? L('Selesai', 'Completed') : L('Belum selesai', 'Not completed')}</p></div></div>`).join('') || `<p class="ds-muted">${L('Belum ada tugas dalam periode ini.', 'No tasks in this period.')}</p>`)}</div><div>${section(L('Ruang untuk fokus', 'Room to focus'), `<p class="sw-stat">${m.focus}</p><p>${L('menit fokus kumulatif', 'cumulative focus minutes')}</p><p class="ds-help">${L('Total seluruh sesi yang selesai, bukan statistik mingguan.', 'Total across completed sessions, not a weekly statistic.')}</p>${linkTo('fokus', L('Buka mode fokus', 'Open focus mode'))}`)}</div></div>`,
    '',
    'progress',
  );
}
export { weeklyCompletion, renderProgressPage };
