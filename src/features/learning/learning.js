import {
  naturalDate,
  studentData,
  studentResourceStatus,
  refreshButton,
} from '../../components/student-interactions.js';
import { button as uiButton } from '../../components/ui/components.js';
import { studentPage, section, empty, linkTo, icon } from '../../components/student-workspace.js';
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
      `<div class="grid g2" data-validation-range>${input('start', L('Mulai', 'Start'), block.start || '19:00', 'time', 'required')}${input('end', L('Selesai', 'End'), block.end || '19:30', 'time', 'required')}</div>` +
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
    toast(e);
  }
}

/** Arsip tidak ditimpa: tanggal adalah identitas evaluasi; target dan blok memiliki ID sendiri. */
export function renderLearningPage() {
  const r = resource('/student/learning'),
    data = studentData(r) || {},
    ready = r.status === 'ready',
    loaded = ready || Boolean(Object.keys(data).length);
  const goals = (data.goals || []).filter((g) => g.date === selectedDate);
  const evaluations = [...(data.evaluations || [])].sort((a, b) => b.date.localeCompare(a.date));
  const blocks = [...(data.scheduleBlocks || [])].sort(
    (a, b) => a.day - b.day || a.start.localeCompare(b.start),
  );
  const goalRows = goals
    .map(
      (goal) =>
        `<div class="sw-check-row"><label><input aria-label="${safe(goal.text)}" type="checkbox" ${ready ? '' : 'disabled'} ${goal.done ? 'checked' : ''} ${bindAction(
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
              toast(e);
            }
          },
        )}><span>${safe(goal.text)}</span></label><div class="sw-actions">${ready ? uiButton({ label: L('Edit', 'Edit'), icon: 'settings-2', iconOnly: true, variant: 'ghost', onClick: () => editGoal(goal) }) + uiButton({ label: L('Hapus', 'Delete'), icon: 'trash-2', iconOnly: true, variant: 'ghost', onClick: () => remove('/student/goals/' + encodeURIComponent(goal.id), goal.revision ?? 0) }) : ''}</div></div>`,
    )
    .join('');
  const date = `<label class="sw-date-filter" for="learning-date">${L('Tanggal', 'Date')}</label><input id="learning-date" type="date" value="${safe(selectedDate)}" ${bindAction(
    'input',
    function () {
      if (this.value) {
        selectedDate = this.value;
        // Update before blur: WebKit emits change during the next button's pointer action.
        renderApp();
        document.getElementById('learning-date')?.focus({ preventScroll: true });
      }
    },
  )}>`;
  const schedule = blocks.length
    ? `<table class="sw-block-table" role="table"><thead><tr>${[L('Hari', 'Day'), L('Waktu', 'Time'), L('Kegiatan', 'Activity'), L('Aksi', 'Actions')].map((text) => `<th scope="col">${text}</th>`).join('')}</tr></thead><tbody>${blocks.map((b) => `<tr role="row"><td role="cell" data-label="${L('Hari', 'Day')}">${safe(days()[b.day - 1])}</td><td role="cell" data-label="${L('Waktu', 'Time')}">${safe(b.start)}–${safe(b.end)}</td><td role="cell" data-label="${L('Kegiatan', 'Activity')}"><strong>${safe(b.text)}</strong><p class="ds-muted">${safe(activities().find(([value]) => value === b.activity)?.[1] || b.activity)}</p></td><td role="cell" data-label="${L('Aksi', 'Actions')}"><div class="sw-actions">${ready ? button(L('Edit', 'Edit'), () => editBlock(b)) + button(L('Hapus', 'Delete'), () => remove('/student/schedule-blocks/' + encodeURIComponent(b.id), b.revision ?? 0), 'd') : ''}</div></td></tr>`).join('')}</tbody></table>`
    : empty(
        L('Jadwalmu masih terbuka', 'Your schedule is open'),
        L(
          'Tambahkan blok waktu untuk salah satu dari tujuh hari.',
          'Add a time block for any of the seven days.',
        ),
      );
  const history = evaluations
    .map(
      (e) =>
        `<details class="sw-evaluation"><summary>${safe(naturalDate(e.date))} · ${safe(e.worked)}</summary><dl class="sw-details-list"><div><dt>${L('Hambatan', 'Obstacles')}</dt><dd>${safe(e.obstacle || '—')}</dd></div><div><dt>${L('Langkah berikutnya', 'Next step')}</dt><dd>${safe(e.next)}</dd></div></dl>${ready ? button(L('Edit evaluasi', 'Edit reflection'), () => editEvaluation(e)) : ''}</details>`,
    )
    .join('');
  return studentPage(
    L('Target & Evaluasi Harian', 'Daily Goals & Reflection'),
    L(
      'Mulai dengan target kecil, sesuaikan jadwal, lalu tinjau hasil belajarmu.',
      'Start with a small goal, adjust your schedule, and reflect on your progress.',
    ),
    studentResourceStatus(r) +
      `<div class="sw-layout"><div>${section(`${L('Target', 'Goals')} · ${naturalDate(selectedDate)}`, `<div class="sw-date-toolbar">${date}</div>` + (loaded ? (goals.length ? `<p class="sw-spaced ds-muted">${goals.filter((g) => g.done).length} / ${goals.length} ${L('target selesai', 'goals completed')}</p>${goalRows}` : empty(L('Belum ada target pada tanggal ini.', 'No goals for this date.'), L('Pilih satu langkah kecil yang ingin kamu kerjakan.', 'Choose one small step you want to work on.'))) : ''), { actions: button(L('Tambah target', 'Add goal'), () => editGoal(), 't', ready ? '' : 'disabled') })}</div><aside>${section(L('Satu hari, satu kesempatan', 'One day, one opportunity'), `<p>${L('Target dan evaluasi disimpan berdasarkan tanggal. Arsip hari lain tetap tersedia saat kamu berpindah tanggal.', 'Goals and reflections are saved by date. Other days remain available when you switch dates.')}</p><div class="sw-hint sw-spaced">${icon('info')}<p>${L('Model ini terpisah dari tugas dan alarm di Perencana & Alarm.', 'This model is separate from tasks and reminders in Planner & Alarms.')}</p></div>${linkTo('rencana', L('Buka perencana & alarm', 'Open planner & alarms'))}`)}</aside></div>` +
      section(L('Jadwal mingguan fleksibel', 'Flexible weekly schedule'), loaded ? schedule : '', {
        description: L(
          'Tujuh hari, dengan waktu belajar dan istirahat pilihanmu. Pengingat tugas diatur pada Perencana & Alarm.',
          'Seven days with your own study and break times. Task reminders are set in Planner & Alarms.',
        ),
        actions: button(
          L('Tambah blok waktu', 'Add time block'),
          () => editBlock(),
          't',
          ready ? '' : 'disabled',
        ),
      }) +
      section(
        L('Riwayat evaluasi harian', 'Daily reflection history'),
        loaded
          ? history ||
              empty(
                L('Evaluasi tersimpan akan muncul di sini', 'Saved reflections will appear here'),
                L(
                  'Catat yang berhasil, hambatan, dan langkah berikutnya menurut tanggal.',
                  'Record what worked, obstacles, and your next step by date.',
                ),
              )
          : '',
        {
          actions: button(
            L('Isi evaluasi', 'Write reflection'),
            () => editEvaluation(evaluations.find((e) => e.date === selectedDate)),
            't',
            ready ? '' : 'disabled',
          ),
        },
      ),
    refreshButton(() => {
      invalidateResources();
      renderApp();
    }),
    'daily',
  );
}
