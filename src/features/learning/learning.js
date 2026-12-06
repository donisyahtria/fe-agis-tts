/**
 * Target harian, evaluasi bertanggal, dan blok jadwal lengkap memakai resource terpisah.
 * Tidak menambahkan field ke User.data lama karena validasi backend lama akan membuang field tersebut.
 * Renderer → /student/learning; setiap aksi → endpoint target/evaluasi/blok pada kontrak frontend.
 */
import { appState } from '../../app/state.js';
import { renderApp } from '../../app/navigation.js';
import { appShell, pageHeader } from '../../components/navigation.js';
import { openEditor } from '../../components/editor.js';
import { toast } from '../../components/feedback.js';
import {
  label as L,
  safe,
  input,
  select,
  button,
  table,
  notice,
} from '../../components/resource-ui.js';
import {
  resource,
  resourceStatus,
  writeResource,
  invalidateResources,
} from '../../services/resources.js';
import { localDate } from '../../lib/study.js';
import { bindAction } from '../../lib/events.js';
let selectedDate = localDate();
const days = () => [
  L('Senin', 'Monday'),
  L('Selasa', 'Tuesday'),
  L('Rabu', 'Wednesday'),
  L('Kamis', 'Thursday'),
  L('Jumat', 'Friday'),
  L('Sabtu', 'Saturday'),
  L('Minggu', 'Sunday'),
];
const activities = () => [
  ['study', L('Belajar', 'Study')],
  ['task', L('Tugas', 'Assignment')],
  ['break', L('Istirahat', 'Break')],
  ['other', L('Kegiatan lain', 'Other activity')],
];

function editGoal(goal = {}) {
  openEditor(
    goal.id
      ? L('Edit target harian', 'Edit daily goal')
      : L('Tambah target harian', 'Add daily goal'),
    input('date', L('Tanggal', 'Date'), goal.date || selectedDate, 'date', 'required') +
      input(
        'text',
        L('Langkah kecil yang ingin dilakukan', 'A small step you want to take'),
        goal.text,
        'text',
        'required maxlength="300"',
      ),
    (data) =>
      writeResource(
        '/student/goals' + (goal.id ? '/' + encodeURIComponent(goal.id) : ''),
        goal.id ? 'PATCH' : 'POST',
        goal.id ? { ...data, revision: goal.revision ?? 0 } : data,
      ),
  );
}
function editEvaluation(evaluation = {}) {
  openEditor(
    L('Evaluasi harian', 'Daily reflection'),
    input('date', L('Tanggal', 'Date'), evaluation.date || selectedDate, 'date', 'required') +
      input(
        'worked',
        L('Strategi yang berhasil', 'What worked'),
        evaluation.worked,
        'text',
        'required maxlength="1000"',
      ) +
      input(
        'obstacle',
        L('Hambatan yang dialami', 'Obstacles'),
        evaluation.obstacle,
        'text',
        'maxlength="1000"',
      ) +
      input(
        'next',
        L('Langkah kecil untuk besok', 'One small step for tomorrow'),
        evaluation.next,
        'text',
        'required maxlength="1000"',
      ),
    ({ date, ...data }) =>
      writeResource('/student/evaluations/' + date, 'PUT', {
        ...data,
        revision:
          (resource('/student/learning').data?.evaluations || []).find((e) => e.date === date)
            ?.revision ?? 0,
      }),
  );
}
function editBlock(block = {}) {
  openEditor(
    block.id ? L('Edit blok jadwal', 'Edit time block') : L('Tambah blok jadwal', 'Add time block'),
    select(
      'day',
      L('Hari', 'Day'),
      days().map((d, i) => [i + 1, d]),
      block.day || 1,
    ) +
      `<div class="grid g2">${input('start', L('Mulai', 'Start'), block.start || '19:00', 'time', 'required')}${input('end', L('Selesai', 'End'), block.end || '19:30', 'time', 'required')}</div>` +
      select('activity', L('Kegiatan', 'Activity'), activities(), block.activity || 'study') +
      input(
        'text',
        L('Rincian kegiatan', 'Activity details'),
        block.text,
        'text',
        'required maxlength="300"',
      ),
    async (data) => {
      if (data.start >= data.end)
        throw new Error(
          L('Jam selesai harus setelah jam mulai.', 'The end time must be after the start time.'),
        );
      await writeResource(
        '/student/schedule-blocks' + (block.id ? '/' + encodeURIComponent(block.id) : ''),
        block.id ? 'PATCH' : 'POST',
        { ...data, day: Number(data.day), ...(block.id ? { revision: block.revision ?? 0 } : {}) },
      );
    },
  );
}
async function remove(path, revision) {
  if (!confirm(L('Hapus item ini?', 'Delete this item?'))) return;
  try {
    await writeResource(path + '?revision=' + revision, 'DELETE');
    renderApp();
  } catch (e) {
    toast(e.message);
  }
}

/** Arsip tidak ditimpa: tanggal adalah identitas evaluasi; target dan blok memiliki ID sendiri. */
export function renderLearningPage() {
  const r = resource('/student/learning'),
    data = r.data || {},
    ready = r.status === 'ready';
  const goals = (data.goals || []).filter((g) => g.date === selectedDate);
  const evaluations = [...(data.evaluations || [])].sort((a, b) => b.date.localeCompare(a.date));
  const blocks = [...(data.scheduleBlocks || [])].sort(
    (a, b) => a.day - b.day || a.start.localeCompare(b.start),
  );
  return appShell(
    pageHeader(
      L('Target & Evaluasi Harian', 'Daily Goals & Reflection'),
      L(
        'Mulai dengan target kecil, sesuaikan jadwal, lalu tinjau hasil belajarmu.',
        'Start with a small goal, adjust your schedule, and reflect on your progress.',
      ),
      button(L('Perbarui data', 'Refresh data'), () => {
        invalidateResources();
        renderApp();
      }),
    ) +
      resourceStatus(r) +
      `<section class="card"><div class="row" style="justify-content:space-between"><h2>${L('Target pada tanggal pilihan', 'Goals for the selected date')}</h2>${button(L('Tambah target', 'Add goal'), () => editGoal(), 't', ready ? '' : 'disabled')}</div><label class="date-filter">${L('Tanggal', 'Date')}<input type="date" value="${safe(selectedDate)}" ${bindAction(
        'change',
        function () {
          if (this.value) {
            selectedDate = this.value;
            renderApp();
          }
        },
      )}></label>${
        goals
          .map(
            (goal) =>
              `<div class="check-row"><input aria-label="${safe(goal.text)}" type="checkbox" ${goal.done ? 'checked' : ''} ${bindAction(
                'change',
                async function () {
                  this.disabled = true;
                  try {
                    await writeResource('/student/goals/' + encodeURIComponent(goal.id), 'PATCH', {
                      done: this.checked,
                      revision: goal.revision ?? 0,
                    });
                    renderApp();
                  } catch (e) {
                    this.checked = !this.checked;
                    this.disabled = false;
                    toast(e.message);
                  }
                },
              )}><div><b>${safe(goal.text)}</b></div>${button(L('Edit', 'Edit'), () => editGoal(goal))}${button(L('Hapus', 'Delete'), () => remove('/student/goals/' + encodeURIComponent(goal.id), goal.revision ?? 0), 'd')}</div>`,
          )
          .join('') || notice(L('Belum ada target pada tanggal ini.', 'No goals for this date.'))
      }</section>` +
      `<section class="card section-gap"><div class="row" style="justify-content:space-between"><h2>${L('Jadwal mingguan fleksibel', 'Flexible weekly schedule')}</h2>${button(L('Tambah blok waktu', 'Add time block'), () => editBlock(), 't', ready ? '' : 'disabled')}</div><p class="muted">${L('Tujuh hari dengan jam bebas, termasuk kegiatan dan istirahat. Pengingat tugas diatur pada Perencana & Alarm.', 'All seven days with flexible times, activities, and breaks. Task reminders are set in Planner & Alarms.')}</p>${table(
        [L('Hari', 'Day'), L('Waktu', 'Time'), L('Kegiatan', 'Activity'), L('Aksi', 'Actions')],
        blocks.map((b) => [
          safe(days()[b.day - 1]),
          `${safe(b.start)}–${safe(b.end)}`,
          `${safe(activities().find(([v]) => v === b.activity)?.[1] || b.activity)}: ${safe(b.text)}`,
          `<div class="page-tools">${button(L('Edit', 'Edit'), () => editBlock(b))}${button(L('Hapus', 'Delete'), () => remove('/student/schedule-blocks/' + encodeURIComponent(b.id), b.revision ?? 0), 'd')}</div>`,
        ]),
      )}</section>` +
      `<section class="card section-gap"><div class="row" style="justify-content:space-between"><h2>${L('Riwayat evaluasi harian', 'Daily reflection history')}</h2>${button(L('Isi evaluasi', 'Write reflection'), () => editEvaluation(evaluations.find((e) => e.date === selectedDate)), 't', ready ? '' : 'disabled')}</div>${evaluations.length ? evaluations.map((e) => `<details class="section-gap"><summary>${safe(e.date)} · ${safe(e.worked)}</summary><dl class="details-list"><dt>${L('Hambatan', 'Obstacles')}</dt><dd>${safe(e.obstacle || '—')}</dd><dt>${L('Langkah berikutnya', 'Next step')}</dt><dd>${safe(e.next)}</dd></dl>${button(L('Edit evaluasi', 'Edit reflection'), () => editEvaluation(e))}</details>`).join('') : notice(L('Evaluasi yang disimpan akan muncul di sini menurut tanggal.', 'Saved reflections will appear here by date.'))}</section>`,
  );
}
