/** Student presentation only. Existing feature handlers own data, validation and persistence. */
import { appState } from '../app/state.js';
import { appShell } from './navigation.js';
import { navigateFromShell } from './app-shell.js';
import { label as L } from './resource-ui.js';
import { escapeHtml as safe } from '../lib/dom.js';
import { pageHeading, button, emptyState, badge } from './ui/components.js';
import { icon } from './ui/icons.js';
import { openModal, closeModal } from './modal.js';
import { mountStudentInteractions } from './student-interactions.js';
import { mountStudentValidation } from './student-validation.js';
import { subscribeAccessChanges } from '../services/access-state.js';

export { L, safe, icon, button, badge };
const families = [
  [
    ['rencana', 'Perencana & Alarm', 'Planner & Alarms'],
    ['target-harian', 'Target Harian', 'Daily Goals'],
  ],
  [
    ['kenali', 'Kenali Kebiasaan', 'Study Habits'],
    ['capaian', 'Pencapaian', 'Progress'],
    ['refleksi', 'Refleksi', 'Reflection'],
  ],
  [
    ['hubungi', 'Konsultasi', 'Consultations'],
    ['jadwal-bk', 'Jadwal BK', 'Appointments'],
  ],
];
export function studentPage(title, description, content, actions = '', variant = '') {
  const family = families.find((items) => items.some(([view]) => view === appState.view));
  return appShell(
    `<div class="sw ${variant ? `sw--${variant}` : ''}" data-student-workspace="${safe(appState.view)}">${pageHeading({ title, description, eyebrow: L('Ruang belajarmu', 'Your study space'), actions })}${family ? `<nav class="sw-subnav" aria-label="${L('Halaman terkait', 'Related pages')}">${family.map(([view, id, en]) => `<span>${button({ label: L(id, en), variant: view === appState.view ? 'primary' : 'ghost', onClick: () => navigateFromShell(view), expanded: undefined }).replace('<button ', `<button data-workspace-route="${view}" ${view === appState.view ? 'aria-current="page"' : ''} `)}</span>`).join('')}</nav>` : ''}${content}</div>`,
  );
}
export function section(title, content, { description = '', actions = '', className = '' } = {}) {
  return `<section class="sw-section ${className}"><header class="sw-section-head"><div><h2>${safe(title)}</h2>${description ? `<p class="ds-muted">${safe(description)}</p>` : ''}</div>${actions ? `<div class="sw-actions">${actions}</div>` : ''}</header>${content}</section>`;
}
export function empty(title, description, view, cta) {
  return emptyState({
    title,
    description,
    actions: view
      ? button({ label: cta, variant: 'secondary', onClick: () => navigateFromShell(view) })
      : '',
  });
}
export function draft(content, key) {
  return `<div data-student-draft="${safe(key)}">${content}<p class="sw-draft ds-help" data-draft-status role="status"></p></div>`;
}
export const linkTo = (view, label) =>
  button({ label, variant: 'ghost', icon: 'arrow-right', onClick: () => navigateFromShell(view) });
export function studentDialog(title, body, actions = '') {
  openModal(
    `<div class="ds-root"><header class="sw-dialog-heading"><h2>${safe(title)}</h2>${button({ label: L('Tutup dialog', 'Close dialog'), icon: 'x', iconOnly: true, variant: 'ghost', onClick: closeModal })}</header>${body}${actions ? `<div class="sw-actions">${actions}</div>` : ''}</div>`,
    { className: 'sw-modal', lockScroll: true, inertBackground: true, initialFocus: 'container' },
  );
}

// Unsaved UI values live in this tab only, scoped to account and explicit form/version keys.
// No storage, network, domain mutation, change dispatch, or timer action occurs here.
const drafts = new Map();
subscribeAccessChanges((change) => {
  if (change.type !== 'resource') drafts.clear();
  else if (change.path.startsWith('/questionnaires?')) {
    const kind = new URLSearchParams(change.path.split('?')[1]).get('kind');
    if (['habit', 'reflection'].includes(kind)) discardStudentDraft('questionnaire-' + kind);
  }
});
let owner = '';
const identity = () =>
  appState.user?.role === 'siswa'
    ? `${appState.user.id || appState.user.email}:${appState.user.schoolId || ''}`
    : '';
function checkOwner() {
  const next = identity();
  if (owner !== next) drafts.clear();
  owner = next;
}
export function discardStudentDraft(key) {
  checkOwner();
  for (const stored of drafts.keys())
    if (stored === key || stored.startsWith(`${key}:`)) drafts.delete(stored);
}
export function discardAllStudentDrafts() {
  drafts.clear();
}
const controls = (group) =>
  [...group.querySelectorAll('input,textarea,select')].filter(
    (el) => !el.disabled && !['password', 'file', 'submit', 'button', 'hidden'].includes(el.type),
  );
const controlKey = (el, index) =>
  el.id || `${el.name}:${el.type}:${el.type === 'radio' ? el.value : index}`;
export function mountStudentWorkspace(root) {
  checkOwner();
  mountStudentInteractions(root);
  const workspace = root.querySelector('[data-student-workspace]');
  if (!owner || !workspace) return;
  mountStudentValidation(workspace);
  for (const group of workspace.querySelectorAll('[data-student-draft]')) {
    const key = group.dataset.studentDraft;
    const fields = controls(group);
    const snapshot = drafts.get(key);
    for (const [index, el] of fields.entries()) {
      const saved = snapshot?.get(controlKey(el, index));
      if (!saved || saved.type !== el.type) continue;
      if (el.type === 'checkbox' || el.type === 'radio') el.checked = saved.checked;
      else el.value = saved.value;
    }
    const status = group.querySelector('[data-draft-status]');
    const showStatus = () => {
      if (status)
        status.textContent = L(
          'Draft di tab ini · belum disimpan. Tetap tersedia saat berpindah halaman; hilang saat reload atau keluar akun.',
          'Draft in this tab · not saved. Kept when switching pages; cleared on reload or sign out.',
        );
    };
    if (snapshot) showStatus();
    const capture = () => {
      drafts.set(
        key,
        new Map(
          fields.map((el, index) => [
            controlKey(el, index),
            { type: el.type, value: el.value, checked: el.checked },
          ]),
        ),
      );
      showStatus();
    };
    group.addEventListener('input', capture);
    group.addEventListener('change', capture);
  }
}
