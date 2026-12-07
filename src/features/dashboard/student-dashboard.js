/** Phase 04 pilot: reads the existing planner snapshot; daily-goal resources stay separate. */
import { navigateFromShell as navigate } from '../../components/app-shell.js';
import { appState, getCurrentStudent } from '../../app/state.js';
import { appShell } from '../../components/navigation.js';
import {
  button,
  badge,
  checkbox,
  progress,
  emptyState,
  pageHeading,
  sectionHeading,
} from '../../components/ui/components.js';
import { icon } from '../../components/ui/icons.js';
import { studyIllustration } from '../../components/ui/study-illustration.js';
import { weeklyCompletion } from '../progress/progress.js';
import { toggleTask } from '../planner/planner.js';
import { escapeHtml as safe } from '../../lib/dom.js';
import { weeklyTasks, localDate } from '../../lib/study.js';
import { activeReminderCount, sortTasks } from '../../lib/planning.js';

const text = (id, en) => (appState.language === 'id' ? id : en);
const link = (view, id, en, variant = 'ghost', glyph = 'arrow-right') =>
  button({ label: text(id, en), variant, icon: glyph, onClick: () => navigate(view) });
function scheduleRows(plan) {
  const days = [
    ['Sen', 'Senin', 'Monday'],
    ['Sel', 'Selasa', 'Tuesday'],
    ['Rab', 'Rabu', 'Wednesday'],
    ['Kam', 'Kamis', 'Thursday'],
    ['Jum', 'Jumat', 'Friday'],
  ];
  const types = { Belajar: 'Study', Tugas: 'Assignments', Istirahat: 'Rest' };
  return days.flatMap(([key, id, en]) =>
    ['Sore', 'Malam'].flatMap((period) => {
      const value = plan?.[key + period];
      return !value || value === '—'
        ? []
        : [
            {
              day: text(id, en),
              period: period === 'Sore' ? text('Sore', 'Afternoon') : text('Malam', 'Evening'),
              activity: text(value, types[value] || value),
            },
          ];
    }),
  );
}
export function renderStudentDashboard() {
  const student = getCurrentStudent();
  const now = new Date();
  const today = localDate(now);
  const tasks = sortTasks(student.tasks.filter((task) => task.date === today));
  const weekly = weeklyTasks(student);
  const done = weekly.filter((task) => task.done).length;
  const percent = weeklyCompletion(student);
  const replies = student.outbox.filter((message) => message.reply).length;
  const alarms = activeReminderCount(
    student,
    today,
    `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
  );
  const schedule = scheduleRows(student.plan);
  const tips = appState.db.content.filter((entry) => entry.pub);
  const date = now.toLocaleDateString(appState.language === 'id' ? 'id-ID' : 'en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const agenda = tasks.length
    ? `<ul class="cp-agenda-list">${tasks
        .slice(0, 5)
        .map((task) => {
          const id = `dashboard-task-${task.id}`;
          return `<li class="cp-agenda-task ${task.done ? 'is-complete' : ''}">${checkbox({
            id,
            label: task.t,
            checked: task.done,
            onChange: () => {
              toggleTask(task.id);
              document.getElementById(id)?.focus({ preventScroll: true });
            },
          })}<div class="cp-task-meta"><time datetime="${safe(today)}${task.time ? `T${safe(task.time)}` : ''}">${safe(task.time || text('Tanpa jam', 'No time set'))}</time>${badge({ label: task.done ? text('Selesai', 'Completed') : task.imp && task.urg ? text('Penting & mendesak', 'Important & urgent') : task.imp ? text('Penting', 'Important') : task.urg ? text('Mendesak', 'Urgent') : text('Fleksibel', 'Flexible'), tone: task.done ? 'success' : task.imp || task.urg ? 'warning' : 'neutral' })}</div></li>`;
        })
        .join(
          '',
        )}</ul>${tasks.length > 5 ? `<p class="ds-muted cp-remaining">${tasks.length - 5} ${text('tugas lain tersedia di perencana.', 'more tasks in your planner.')}</p>` : ''}`
    : emptyState({
        title: text('Ada ruang untuk rencana baru', 'Room for a new plan'),
        description: text(
          'Belum ada tugas untuk hari ini. Tambahkan satu langkah kecil yang ingin kamu kerjakan.',
          'No tasks today. Add one small step you would like to work on.',
        ),
        icon: 'calendar-days',
        actions: link('rencana', 'Tambah tugas', 'Add a task', 'secondary', 'plus'),
      });
  const weeklyContent = weekly.length
    ? `<div class="cp-weekly-stat"><strong>${percent}<span>%</span></strong>${icon('circle-check')}</div>${progress({ label: text('Tugas terselesaikan', 'Tasks completed'), value: percent, description: `${done} ${text('dari', 'of')} ${weekly.length} ${text('tugas selesai.', 'tasks completed.')}` })}<p class="cp-weekly-note">${text('Setiap usaha berarti. Ikuti ritmemu.', 'Every effort counts. Go at your own pace.')}</p>${link('capaian', 'Lihat perkembangan', 'View progress')}`
    : emptyState({
        title: text('Mulai dari langkah kecil', 'Start with a small step'),
        description: text(
          'Belum ada aktivitas belajar tercatat dalam tujuh hari terakhir. Buat rencana saat kamu siap.',
          'No study activity recorded in the last seven days. Make a plan whenever you are ready.',
        ),
        icon: 'leaf',
        actions: link('rencana', 'Buat rencana belajar', 'Make a study plan', 'secondary', 'plus'),
      });
  return appShell(`
    <div class="cp-dashboard-heading">${pageHeading({ title: `${text('Hai,', 'Hi,')} ${appState.user.name}`, description: text('Atur ritmemu. Mulai dari satu langkah kecil.', 'Find your rhythm. Start with one small step.') })}<time datetime="${today}">${safe(date)}</time></div>
    <div class="cp-dashboard-grid">
      <section class="cp-spotlight" aria-labelledby="focus-heading"><div class="cp-spotlight-main"><div class="cp-spotlight-copy"><p class="cp-overline">${icon('leaf')}${text('RUANG FOKUSMU', 'YOUR FOCUS SPACE')}</p><h2 id="focus-heading">${text('Satu hal dulu.', 'One thing at a time.')}</h2><p>${text('Beri ruang untuk fokus 25 menit. Istirahat juga bagian dari proses.', 'Make room for 25 minutes of focus. Rest is part of the process, too.')}</p>${link('fokus', 'Mulai sesi fokus', 'Start a focus session', 'honey')}</div>${studyIllustration()}</div><div class="cp-spotlight-foot"><span>${icon('clock')}${student.focus} ${text('menit fokus terkumpul', 'focus minutes so far')}</span>${student.goal ? `<span>${text('Tujuan pekan ini', 'This week’s goal')}: ${safe(student.goal)}</span>` : ''}</div></section>
      <section class="cp-agenda" aria-labelledby="agenda-heading"><div class="cp-section-top"><h2 id="agenda-heading">${text('Agenda hari ini', 'Today’s agenda')}</h2>${link('rencana', 'Buka perencana', 'Open planner')}</div>${agenda}</section>
      <section class="cp-weekly ${weekly.length ? '' : 'cp-weekly--empty'}" aria-labelledby="weekly-heading"><p class="ds-eyebrow">${text('LANGKAH KECIL, BERTUMBUH', 'SMALL STEPS, STEADY GROWTH')}</p><h2 id="weekly-heading">${text('Tujuh hari terakhir', 'The last seven days')}</h2>${weeklyContent}</section>
      <section class="cp-study-schedule" aria-labelledby="schedule-heading"><div class="cp-section-top"><h2 id="schedule-heading">${text('Pola belajar pekan ini', 'This week’s study rhythm')}</h2>${icon('calendar-days')}</div><p class="ds-muted cp-schedule-caption">${text('Blok sore & malam · Senin–Jumat', 'Afternoon & evening blocks · Monday–Friday')}</p>${
        schedule.length
          ? `<ul class="cp-schedule-list">${schedule
              .slice(0, 4)
              .map(
                (row) =>
                  `<li><div><strong>${safe(row.day)}</strong><span>${safe(row.period)}</span></div><span>${safe(row.activity)}</span></li>`,
              )
              .join(
                '',
              )}</ul>${schedule.length > 4 ? `<p class="ds-help">${schedule.length - 4} ${text('blok lain di perencana.', 'more blocks in the planner.')}</p>` : ''}`
          : `<p class="cp-schedule-empty">${text('Belum ada blok belajar. Susun waktu yang terasa nyaman untukmu.', 'No study blocks yet. Set a rhythm that feels right for you.')}</p>`
      }${link('rencana', 'Atur jadwal belajar', 'Plan study blocks')}<div class="cp-reminder-summary">${icon('clock')}<span>${alarms} ${text('pengingat aktif', 'active reminders')}</span></div><div class="cp-separate-model"><p class="ds-help">${text('Target bertanggal & jadwal tujuh hari dikelola terpisah.', 'Dated goals & seven-day schedules are managed separately.')}</p>${link('target-harian', 'Buka Target Harian', 'Open Daily Goals')}</div></section>
      <section class="cp-support" aria-labelledby="support-heading">${sectionHeading({ title: text('Dukungan untuk perjalananmu', 'Support along the way'), description: text('Ide belajar dan teman berdiskusi, saat kamu membutuhkannya.', 'Study ideas and someone to talk to, whenever you need them.') }).replace('<h2 ', '<h2 id="support-heading" ')}<div class="cp-support-grid"><div class="cp-tips"><p class="ds-eyebrow">${text('CATATAN GURU BK', 'FROM YOUR COUNSELOR')}</p>${tips.length ? tips.map((entry) => `<article><h3>${safe(entry.t)}</h3><p>${safe(entry.b)}</p></article>`).join('') : `<p class="ds-muted">${text('Tips akan muncul setelah dipublikasikan oleh guru BK.', 'Tips will appear once your counselor publishes them.')}</p>`}</div><div class="cp-support-links"><div>${icon('book-open')}<h3>${text('Belajar dengan arah', 'Find your direction')}</h3><p class="ds-muted">${text('Temukan strategi yang sesuai dengan cara belajarmu.', 'Explore strategies that fit the way you learn.')}</p>${link('panduan', 'Jelajahi panduan', 'Explore study guides')}</div><div>${icon('mail')}<h3>${text('Tidak harus sendiri', 'You have support')}</h3><p class="ds-muted">${replies} ${text('balasan guru BK tersedia di riwayat konsultasi.', 'counselor replies in your consultation history.')}</p>${link('hubungi', 'Hubungi Guru BK', 'Contact counselor')}</div></div></div></section>
    </div>`);
}
