/** Presentation adapter for existing counselor/admin renderers. No API or domain mutations. */
import { appState } from '../app/state.js';
import { appShell as shell } from './navigation.js';
import { navigateFromShell } from './app-shell.js';
import { label as L, safe } from './resource-ui.js';
import { pageHeading, button, emptyState, dialogFrame } from './ui/components.js';
import { openModal, closeModal } from './modal.js';
import { refreshData } from '../services/sync.js';
import { renderApp } from '../app/navigation.js';
import { manualRefresh } from '../app/actions.js';
import { invalidateResources } from '../services/resources.js';
import {
  currentAccessOwner,
  sessionAccessError,
  subscribeAccessChanges,
  isTransientResourceError,
} from '../services/access-state.js';

export function appShell(content) {
  if (legacyAccessError)
    content =
      pageHeader(
        L('Akses data perlu diperiksa', 'Data access needs checking'),
        L(
          'Data sebelumnya disembunyikan sampai pemeriksaan layanan berhasil.',
          'Previous data is hidden until the service verifies access.',
        ),
      ) +
      `<section class="card"><p class="notice error" role="alert">${safe(legacyAccessError.message)}</p>${button(
        {
          label: L('Periksa akses data', 'Check data access'),
          onClick: async () => {
            const owner = currentAccessOwner();
            try {
              if (
                (await refreshData()) &&
                owner === currentAccessOwner() &&
                !sessionAccessError()
              ) {
                legacyAccessError = null;
                legacyRefreshError = null;
              }
            } catch (error) {
              if (owner === currentAccessOwner()) legacyAccessError = error;
            }
            renderApp();
          },
        },
      )}</section>`;
  if (legacyRefreshError && !legacyAccessError)
    content = `<p class="notice error" role="status">${L('Data terakhir belum diperbarui, hanya baca.', 'Previous data has not been refreshed and is read-only.')} ${safe(legacyRefreshError.message)}</p><fieldset class="mw-readonly" disabled aria-label="${L('Data terakhir, hanya baca', 'Previous data, read-only')}">${content}</fieldset>`;
  return shell(
    `<div class="mw mw--${appState.user.role}" data-staff-workspace="${safe(appState.view)}" data-staff-owner="${safe(currentAccessOwner())}">${content}</div>`,
    { onRefresh: refreshStaffData },
  );
}
async function refreshStaffData() {
  const owner = currentAccessOwner();
  const result = await manualRefresh();
  if (owner !== currentAccessOwner() || sessionAccessError()) return;
  if (result === true) {
    legacyRefreshError = null;
    legacyAccessError = null;
    renderApp();
  } else if (result instanceof Error) {
    if (isTransientResourceError(result)) legacyRefreshError = result;
    else legacyAccessError = result;
    renderApp();
  }
}
export const pageHeader = (title, description, actions = '') =>
  pageHeading({
    title,
    description,
    actions,
    eyebrow:
      appState.user.role === 'guru'
        ? L('Ruang pendampingan', 'Counseling workspace')
        : L('Pengelolaan aplikasi', 'Application management'),
  });
export const staffRefresh = (onClick) =>
  button({
    label: L('Perbarui data', 'Refresh data'),
    icon: 'refresh-cw',
    variant: 'secondary',
    onClick,
  });
export const staffLink = (view, label, glyph = 'arrow-right', variant = 'secondary') =>
  button({ label, icon: glyph, variant, onClick: () => navigateFromShell(view) });
export const staffEmpty = (title, description) => emptyState({ title, description });
export const staffDraft = (content, key) =>
  `<div data-staff-draft="${safe(key)}">${content}<p class="ds-help mw-draft" data-staff-draft-status role="status"></p></div>`;
// Summary comes only from applied values. Closing this panel never submits or removes its form.
const filterPanels = new Map();
export function staffFilters(content, summary, key = appState.view) {
  const expanded = filterPanels.get(key) ?? !window.matchMedia('(max-width: 767px)').matches;
  return `<details class="mw-filter-panel" data-staff-filter="${safe(key)}" ${expanded ? 'open' : ''}><summary><strong>${L('Filter', 'Filters')}</strong><span>${safe(summary)}</span></summary>${content}</details>`;
}
export function staffDialog(title, content, { initialFocus = 'container' } = {}) {
  openModal(
    dialogFrame({
      title,
      body: content,
      closeLabel: L('Tutup dialog', 'Close dialog'),
      onClose: closeModal,
      className: 'mw mw-dialog',
      headingClass: 'mw-dialog-heading',
    }),
    { className: 'mw-modal', lockScroll: true, inertBackground: true, initialFocus },
  );
}

// Unsaved fields only. Never persisted, replayed as events, or reused across access contexts.
const drafts = new Map();
let legacyAccessError = null;
let legacyRefreshError = null;
export function staffDataUnavailable() {
  currentAccessOwner();
  return (
    ['guru', 'admin'].includes(appState.user?.role) &&
    Boolean(legacyAccessError || legacyRefreshError)
  );
}
subscribeAccessChanges((change) => {
  drafts.clear();
  filterPanels.clear();
  if (['identity', 'session', 'verified'].includes(change.type)) {
    legacyAccessError = null;
    legacyRefreshError = null;
    appState.selectedMessage = null;
    appState.editingTip = null;
  } else if (
    change.type === 'resource' &&
    /^\/(messages(?:\/|$)|school$|account$)/.test(change.path)
  ) {
    legacyAccessError = change.error;
  }
  // A denial on an item mutation must also discard its previously authorized list.
  // These paths have no GET collection handler; rereading collections cannot retry the denied write.
  if (
    change.type === 'resource' &&
    ['guru', 'admin'].includes(appState.user?.role) &&
    /^\/(?:admin\/(?:users|schools|product-checks)\/[^/?]+|teacher\/questions\/[^/?]+|appointments\/[^/?]+|admin\/reports\/export)(?:\?|$)/.test(
      change.path,
    )
  )
    invalidateResources({ discardData: true, error: change.error });
});
export function discardStaffDraft(prefix) {
  for (const key of drafts.keys())
    if (key === prefix || key.startsWith(prefix + ':')) drafts.delete(key);
}
export function transferStaffDraft(from, to) {
  const snapshot = drafts.get(from);
  if (snapshot) {
    drafts.delete(from);
    drafts.set(to, snapshot);
  }
}
const keyFor = (field, index) => field.id || field.name || String(index);
const fieldsFor = (group) =>
  [...group.querySelectorAll('input,textarea,select')].filter(
    (field) =>
      !field.disabled &&
      !field.readOnly &&
      !['password', 'file', 'hidden', 'submit', 'button'].includes(field.type),
  );
export function captureStaffFocus() {
  if (sessionAccessError()) return;
  const workspace = document.querySelector('[data-staff-workspace]');
  if (!workspace || workspace.dataset.staffOwner !== currentAccessOwner()) return;
  for (const group of workspace.querySelectorAll('[data-staff-draft]')) {
    const snapshot = drafts.get(group.dataset.staffDraft);
    if (!snapshot) continue;
    for (const [index, field] of fieldsFor(group).entries()) {
      const value = snapshot.get(keyFor(field, index));
      if (value) {
        value.focused = field === document.activeElement;
        value.selection = ['text', 'search', 'textarea'].includes(field.type)
          ? [field.selectionStart, field.selectionEnd]
          : null;
      }
    }
  }
}
export function mountStaffWorkspace(root) {
  const workspace = root.querySelector('[data-staff-workspace]');
  if (!workspace || sessionAccessError() || workspace.dataset.staffOwner !== currentAccessOwner())
    return;
  for (const group of workspace.querySelectorAll('[data-staff-draft]')) {
    const key = group.dataset.staffDraft;
    const fields = fieldsFor(group);
    const snapshot = drafts.get(key);
    const announce = () => {
      group.querySelector('[data-staff-draft-status]').textContent = L(
        'Isian belum disimpan · dipertahankan di tab ini sampai reload, keluar akun, atau perubahan akses.',
        'Unsaved input · kept in this tab until reload, sign out, or an access change.',
      );
    };
    for (const [index, field] of fields.entries()) {
      const value = snapshot?.get(keyFor(field, index));
      if (!value || value.type !== field.type) continue;
      if (['checkbox', 'radio'].includes(field.type)) field.checked = value.checked;
      else field.value = value.value;
      if (value.focused && !field.closest('details:not([open])')) {
        field.focus({ preventScroll: true });
        if (value.selection) field.setSelectionRange(...value.selection);
      }
    }
    if (snapshot?.size) announce();
    const capture = (event) => {
      const field = event.target;
      const index = fields.indexOf(field);
      if (
        index < 0 ||
        !group.isConnected ||
        workspace.dataset.staffOwner !== currentAccessOwner() ||
        sessionAccessError()
      )
        return;
      const values = drafts.get(key) || new Map();
      values.set(keyFor(field, index), {
        ...values.get(keyFor(field, index)),
        type: field.type,
        value: field.value,
        checked: field.checked,
        ...(field === document.activeElement ? { focused: true } : {}),
      });
      drafts.set(key, values);
      announce();
    };
    group.addEventListener('input', capture, true);
    group.addEventListener('change', capture, true);
  }
  for (const panel of workspace.querySelectorAll('[data-staff-filter]'))
    panel.querySelector(':scope > summary').addEventListener('click', () => {
      if (panel.isConnected && workspace.dataset.staffOwner === currentAccessOwner())
        filterPanels.set(panel.dataset.staffFilter, !panel.open);
    });
  for (const region of workspace.querySelectorAll('.table-scroll')) {
    region.tabIndex = 0;
    region.setAttribute('role', 'region');
    region.setAttribute(
      'aria-label',
      L('Tabel data, geser untuk kolom berikutnya', 'Data table, scroll for more columns'),
    );
  }
}
