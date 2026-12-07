/** Presentation state only: no API writes, timer mutations, persistence or scoring. */
import { appState, focusTimer } from '../app/state.js';
import { label as L, safe } from './resource-ui.js';
import { button, loadingState } from './ui/components.js';
import { controlIcon } from './ui/control-icons.js';
import { resourceStatus, isCurrentResource } from '../services/resources.js';
import {
  currentAccessOwner,
  isTransientResourceError,
  subscribeAccessChanges,
} from '../services/access-state.js';

let owner = '';
const selections = new Map(),
  snapshots = new Map();
let cleanup = () => {};
subscribeAccessChanges((change) => {
  if (change.type === 'resource') snapshots.delete(change.path);
  else {
    snapshots.clear();
    selections.clear();
    cleanup();
  }
});
function scope() {
  const next = appState.user?.role === 'siswa' ? currentAccessOwner() : '';
  if (next !== owner) {
    selections.clear();
    snapshots.clear();
  }
  owner = next;
}
export function localSections(id, items, content) {
  return `<div class="sw-local-sections" data-local-sections="${id}"><div class="sw-local-nav" role="tablist" aria-label="${L('Bagian halaman', 'Page sections')}">${items.map(([key, label]) => `<button class="ds-button ds-button--ghost" type="button" role="tab" data-local-tab="${key}" id="${id}-tab-${key}" aria-selected="false">${safe(label)}</button>`).join('')}</div>${content}</div>`;
}
export const localPanel = (key, content, className = '') =>
  `<div class="${className}" data-local-panel="${key}">${content}</div>`;
export function activateLocalSection(id, key, focus = false) {
  const group = document.querySelector(`[data-local-sections="${id}"]`);
  scope();
  selections.set(id, key);
  if (!group) return;
  group.dataset.active = key;
  for (const tab of group.querySelectorAll('[data-local-tab]')) {
    const active = tab.dataset.localTab === key;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    if (focus && active) tab.focus();
  }
  for (const panel of group.querySelectorAll('[data-local-panel]'))
    panel.hidden = group.dataset.compact === 'true' && panel.dataset.localPanel !== key;
}
export function focusStudentField(id) {
  const field = document.getElementById(id);
  if (!field) return;
  const group = field.closest('[data-local-sections]'),
    panel = field.closest('[data-local-panel]');
  if (group && panel) activateLocalSection(group.dataset.localSections, panel.dataset.localPanel);
  const details = field.closest('details');
  if (details) {
    details.open = true;
    if (details.dataset.disclosureKey) selections.set(details.dataset.disclosureKey, true);
  }
  field.scrollIntoView({ block: 'center' });
  field.focus({ preventScroll: true });
}
export function refreshButton(onClick) {
  return button({ label: L('Perbarui data', 'Refresh data'), variant: 'ghost', onClick }).replace(
    '<span>',
    `${controlIcon('refresh')}<span>`,
  );
}
export function naturalDate(date, options = {}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return date || '—';
  const value = new Date(`${date}T12:00:00Z`);
  if (Number.isNaN(value.getTime())) return date;
  // A date-only value has no instant/timezone conversion. Preserve the service's calendar day.
  return new Intl.DateTimeFormat(appState.language === 'en' ? 'en-GB' : 'id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
    ...options,
  }).format(value);
}
export function studentData(record) {
  scope();
  if (record.status === 'ready' && isCurrentResource(record)) {
    snapshots.set(record.path, record.data);
    return record.data;
  }
  if (
    record.status === 'error' &&
    isTransientResourceError(record.error) &&
    isCurrentResource(record)
  )
    return snapshots.get(record.path) || null;
  if (record.status === 'error') snapshots.delete(record.path);
  return null;
}
export function studentResourceStatus(record) {
  scope();
  if (record.status === 'loading')
    return `<div class="sw-resource-state">${loadingState({ label: L('Memuat data…', 'Loading data…'), lines: 2 })}</div>`;
  if (record.status !== 'error') return '';
  return `<div class="sw-resource-state sw-resource-error" role="group" aria-label="${L('Data belum dapat diperbarui', 'Data could not be refreshed')}">${resourceStatus(record)}${studentData(record) ? `<p class="ds-help">${L('Menampilkan data terakhir yang berhasil dimuat. Belum diperbarui; perubahan dinonaktifkan sampai data terbaru tersedia.', 'Showing the last successfully loaded data. It is not up to date; changes are disabled until fresh data is available.')}</p>` : ''}</div>`;
}
export function reflectionPrivacy() {
  return `<aside class="sw-privacy-intro">${L('Refleksi pribadi, kecuali kamu memilih berbagi saat menyimpan. Nama disamarkan saat dibagikan; kelas dan isi tulisan masih dapat mengenalkanmu.', 'Your reflection is private unless you choose to share it when saving. Shared names are hidden; class and writing may still identify you.')}</aside>`;
}
export function reviewReflectionButton() {
  return button({
    label: L('Tinjau & simpan', 'Review & save'),
    variant: 'secondary',
    icon: 'shield-check',
    onClick: () => {
      const consent = document.querySelector('.sw-consent');
      consent?.scrollIntoView({ block: 'start' });
      consent?.querySelector('input')?.focus({ preventScroll: true });
    },
  });
}

export function mountStudentInteractions(root) {
  cleanup();
  scope();
  const workspace = root.querySelector('[data-student-workspace]');
  if (!workspace || !owner) {
    cleanup = () => {};
    return;
  }
  const disposers = [];
  for (const group of workspace.querySelectorAll('[data-local-sections]')) {
    const id = group.dataset.localSections,
      tabs = [...group.querySelectorAll('[data-local-tab]')];
    for (const [index, panel] of [...group.querySelectorAll('[data-local-panel]')].entries()) {
      panel.id = `${id}-panel-${index}`;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', `${id}-tab-${panel.dataset.localPanel}`);
    }
    for (const tab of tabs)
      tab.setAttribute(
        'aria-controls',
        [...group.querySelectorAll(`[data-local-panel="${tab.dataset.localTab}"]`)]
          .map((panel) => panel.id)
          .join(' '),
      );
    const selected = selections.get(id) || tabs[0].dataset.localTab;
    const disclosures = [...group.querySelectorAll('[data-compact-disclosure]')];
    disclosures.forEach((disclosure, index) => {
      disclosure.dataset.disclosureKey = `disclosure:${id}:${index}`;
    });
    let lastCompact;
    const resize = () => {
      const compact = workspace.getBoundingClientRect().width < 900;
      group.dataset.compact = String(compact);
      group.querySelector('[role=tablist]').hidden = !compact;
      activateLocalSection(id, selections.get(id) || selected);
      if (lastCompact !== compact)
        for (const disclosure of disclosures)
          disclosure.open = !compact || selections.get(disclosure.dataset.disclosureKey) === true;
      lastCompact = compact;
    };
    group.addEventListener('click', (event) => {
      const tab = event.target.closest('[data-local-tab]');
      if (tab) activateLocalSection(id, tab.dataset.localTab);
      const summary = event.target.closest('[data-compact-disclosure] > summary');
      if (summary)
        selections.set(summary.parentElement.dataset.disclosureKey, !summary.parentElement.open);
    });
    group.addEventListener('keydown', (event) => {
      const tab = event.target.closest('[data-local-tab]');
      if (!tab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const index =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? tabs.length - 1
            : (tabs.indexOf(tab) + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) %
              tabs.length;
      activateLocalSection(id, tabs[index].dataset.localTab, true);
    });
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(workspace);
    disposers.push(() => observer.disconnect());
  }
  const filter = workspace.querySelector('[data-task-filter]');
  if (filter) {
    filter.value = selections.get('task-filter') || 'all';
    const apply = () => {
      selections.set('task-filter', filter.value);
      const tasks = [...workspace.querySelectorAll('[data-task-done]')];
      let visible = 0;
      for (const task of tasks) {
        const done = task.dataset.taskDone === 'true',
          archive = task.dataset.taskArchive === 'true';
        task.hidden = !(
          filter.value === 'all' ||
          (filter.value === 'active' && !done && !archive) ||
          (filter.value === 'done' && done) ||
          (filter.value === 'archive' && archive)
        );
        if (!task.hidden) visible++;
      }
      const empty = workspace.querySelector('[data-task-filter-empty]');
      if (empty) empty.hidden = visible > 0 || !tasks.length;
      const count = workspace.querySelector('[data-task-filter-count]');
      if (count)
        count.textContent = tasks.length
          ? `${visible} / ${tasks.length} ${L('tugas ditampilkan', 'tasks shown')}`
          : '';
    };
    filter.addEventListener('change', apply);
    apply();
  }
  if (appState.view === 'fokus') {
    const stage = workspace.querySelector('.sw-focus-stage');
    const update = () => {
      const total = focusTimer.mode === 'fokus' ? 1500 : 300,
        paused = !focusTimer.run && focusTimer.left < total;
      const label = focusTimer.run
        ? L('Jeda', 'Pause')
        : paused
          ? L('Lanjutkan', 'Resume')
          : L('Mulai', 'Start');
      const trigger = stage.querySelector('#tg');
      if (trigger && (!trigger.querySelector('svg') || trigger.textContent !== label))
        trigger.innerHTML =
          controlIcon(focusTimer.run ? 'pause' : 'play') + `<span>${label}</span>`;
      const state = stage.querySelector('[data-timer-status]');
      const text = `${focusTimer.mode === 'fokus' ? L('Belajar', 'Study') : L('Istirahat', 'Break')} · ${focusTimer.run ? L('Berjalan', 'Running') : paused ? L('Dijeda', 'Paused') : L('Siap dimulai', 'Ready to start')}`;
      if (state && state.textContent !== text) state.textContent = text;
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(stage, { childList: true, subtree: true, characterData: true });
    disposers.push(() => observer.disconnect());
  }
  cleanup = () => disposers.forEach((dispose) => dispose());
}
