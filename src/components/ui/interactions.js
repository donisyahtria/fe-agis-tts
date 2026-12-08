/** UI-only lifecycle. Native inputs/dialogs keep drafts; no root rerender or feature state mutation. */
import { mountEvents, currentActionTrigger } from '../../lib/events.js';
import { escapeHtml as safe } from '../../lib/dom.js';
import { icon } from './icons.js';
import { uiId } from './components.js';

const mounted = new WeakMap();
let activeDialog;
/** Allow an existing legacy alarm/editor dialog to take priority over a shell overlay. */
export function closeActiveDialog() {
  activeDialog?.close();
}
const menuButtons = (menu) => [...menu.querySelectorAll('[role="menuitem"]:not(:disabled)')];

function fitPopup(element) {
  element.style.translate = 'none';
  const rect = element.getBoundingClientRect();
  if (!rect.width) return;
  const gap = parseFloat(getComputedStyle(element).getPropertyValue('--ds-space-4')) || 16;
  const left = Math.max(gap, Math.min(rect.left, innerWidth - gap - rect.width));
  element.style.translate = `${left - rect.left}px 0`;
}

function closeDropdown(dropdown, restore = false) {
  const trigger = dropdown.querySelector('[aria-haspopup="menu"]');
  trigger.setAttribute('aria-expanded', 'false');
  dropdown.querySelector('[role="menu"]').hidden = true;
  if (restore) trigger.focus();
}

function activateTab(tab, focus = true) {
  const widget = tab.closest('[data-ui-tabs]');
  for (const sibling of widget.querySelectorAll('[role="tab"]')) {
    const selected = sibling === tab;
    sibling.setAttribute('aria-selected', String(selected));
    sibling.tabIndex = selected ? 0 : -1;
    const panel = document.getElementById(sibling.getAttribute('aria-controls'));
    if (panel) panel.hidden = !selected;
  }
  if (focus) tab.focus();
  widget.dispatchEvent(
    new CustomEvent('ui:tabchange', {
      bubbles: true,
      detail: { panel: tab.getAttribute('aria-controls') },
    }),
  );
}

/** Idempotent per container. Returned cleanup aborts only this mount's document/root listeners. */
export function mountUI(container) {
  mounted.get(container)?.();
  mountEvents(container);
  const controller = new AbortController();
  const options = { signal: controller.signal };
  container.addEventListener(
    'click',
    (event) => {
      const tab = event.target.closest('[role="tab"]');
      if (tab && !tab.disabled) activateTab(tab);
      const trigger = event.target.closest('[aria-haspopup="menu"]');
      if (trigger) {
        const dropdown = trigger.closest('[data-ui-dropdown]');
        const open = trigger.getAttribute('aria-expanded') !== 'true';
        container.querySelectorAll('[data-ui-dropdown]').forEach((item) => closeDropdown(item));
        trigger.setAttribute('aria-expanded', String(open));
        const menu = dropdown.querySelector('[role="menu"]');
        menu.hidden = !open;
        if (open) {
          fitPopup(menu);
          menuButtons(dropdown)[0]?.focus();
        }
      }
      const item = event.target.closest('[role="menuitem"]');
      if (item && !item.disabled) closeDropdown(item.closest('[data-ui-dropdown]'), true);
      const tooltip = event.target.closest('[data-ui-tooltip]');
      if (tooltip) delete tooltip.dataset.dismissed;
    },
    options,
  );
  container.addEventListener(
    'keydown',
    (event) => {
      const tab = event.target.closest('[role="tab"]');
      if (tab && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        const tabs = [
          ...tab.closest('[role="tablist"]').querySelectorAll('[role="tab"]:not(:disabled)'),
        ];
        const next =
          event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? tabs.length - 1
              : (tabs.indexOf(tab) + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) %
                tabs.length;
        activateTab(tabs[next]);
      }
      const dropdown = event.target.closest('[data-ui-dropdown]');
      if (dropdown) {
        const trigger = dropdown.querySelector('[aria-haspopup="menu"]');
        const menu = dropdown.querySelector('[role="menu"]');
        const items = menuButtons(menu);
        if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
          event.preventDefault();
          trigger.setAttribute('aria-expanded', 'true');
          const wasHidden = menu.hidden;
          menu.hidden = false;
          fitPopup(menu);
          const index = items.indexOf(document.activeElement);
          const next =
            event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? items.length - 1
                : wasHidden || index < 0
                  ? event.key === 'ArrowUp'
                    ? items.length - 1
                    : 0
                  : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
          items[next]?.focus();
        } else if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          closeDropdown(dropdown, true);
        } else if (event.key === 'Tab') closeDropdown(dropdown, true);
      }
      const tooltip = event.target.closest('[data-ui-tooltip]');
      if (tooltip && event.key === 'Escape') {
        tooltip.dataset.dismissed = 'true';
        event.stopPropagation();
      }
    },
    options,
  );
  container.addEventListener(
    'focusout',
    (event) => {
      const dropdown = event.target.closest('[data-ui-dropdown]');
      if (dropdown && !dropdown.contains(event.relatedTarget)) closeDropdown(dropdown);
      const tooltip = event.target.closest('[data-ui-tooltip]');
      if (tooltip && !tooltip.contains(event.relatedTarget)) delete tooltip.dataset.dismissed;
    },
    options,
  );
  container.querySelectorAll('[data-ui-tooltip]').forEach((tooltip) => {
    const position = () => fitPopup(tooltip.querySelector('[role="tooltip"]'));
    tooltip.addEventListener('focusin', position, options);
    tooltip.addEventListener('pointerenter', position, options);
    tooltip.addEventListener(
      'pointerleave',
      () => {
        if (!tooltip.contains(document.activeElement)) delete tooltip.dataset.dismissed;
      },
      options,
    );
  });
  window.addEventListener(
    'resize',
    () => {
      container.querySelectorAll('[role="menu"], [role="tooltip"]').forEach(fitPopup);
    },
    options,
  );
  document.addEventListener(
    'pointerdown',
    (event) => {
      container.querySelectorAll('[data-ui-dropdown]').forEach((dropdown) => {
        if (!dropdown.contains(event.target)) closeDropdown(dropdown);
      });
    },
    options,
  );
  const dispose = () => {
    controller.abort();
    if (mounted.get(container) === dispose) mounted.delete(container);
  };
  mounted.set(container, dispose);
  return dispose;
}

/** Top-layer native dialog: browser traps focus and makes the background inert.
 * body/actions are trusted renderer markup; text parameters are always escaped.
 * close() cleans up synchronously, even if the previous trigger was removed by a render.
 */
export function openDialog({
  title,
  description = '',
  body = '',
  actions = '',
  closeLabel = 'Tutup dialog',
  initialFocus,
  returnFocus = currentActionTrigger() || document.activeElement,
  fallbackFocus,
  onClose,
} = {}) {
  activeDialog?.close();
  const dialog = document.createElement('dialog');
  const id = uiId('dialog');
  dialog.className = 'ds-root ds-dialog';
  dialog.setAttribute('aria-labelledby', `${id}-title`);
  if (description) dialog.setAttribute('aria-describedby', `${id}-description`);
  dialog.innerHTML = `<div class="ds-dialog-content"><header class="ds-dialog-heading"><div><h2 class="ds-section-title" id="${id}-title">${safe(title)}</h2>${description ? `<p class="ds-muted" id="${id}-description">${safe(description)}</p>` : ''}</div><button type="button" class="ds-button ds-button--ghost ds-button--icon" data-ui-close aria-label="${safe(closeLabel)}">${icon('x')}</button></header><div class="ds-dialog-body">${body}</div>${actions ? `<footer class="ds-dialog-actions">${actions}</footer>` : ''}</div>`;
  const oldOverflow = document.body.style.overflow;
  let closed = false;
  let dispose;
  const close = () => {
    if (closed) return;
    closed = true;
    dialog.close();
    dispose?.();
    dialog.remove();
    document.body.style.overflow = oldOverflow;
    if (activeDialog?.element === dialog) activeDialog = undefined;
    const target = returnFocus?.isConnected
      ? returnFocus
      : fallbackFocus?.isConnected
        ? fallbackFocus
        : document.querySelector('main');
    if (target) {
      if (target.tagName === 'MAIN' && !target.hasAttribute('tabindex')) target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
    onClose?.();
  };
  document.body.append(dialog);
  dispose = mountUI(dialog);
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });
  // Keep Tab at the dialog boundaries instead of letting a browser move focus to its chrome.
  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab' || event.defaultPrevented) return;
    const controls = [
      ...dialog.querySelectorAll(
        'button:not(:disabled),input:not(:disabled):not([type="hidden"]),select:not(:disabled),textarea:not(:disabled),a[href],[tabindex]:not([tabindex="-1"])',
      ),
    ].filter((element) => element.getClientRects().length && element.tabIndex >= 0);
    if (!controls.length) {
      event.preventDefault();
      dialog.focus();
    } else if (event.shiftKey && document.activeElement === controls[0]) {
      event.preventDefault();
      controls.at(-1).focus();
    } else if (!event.shiftKey && document.activeElement === controls.at(-1)) {
      event.preventDefault();
      controls[0].focus();
    }
  });
  dialog.addEventListener('close', close);
  dialog.addEventListener('click', (event) => {
    if (event.target.closest('[data-ui-close]')) close();
    if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
        close();
    }
  });
  document.body.style.overflow = 'hidden';
  dialog.showModal();
  (initialFocus
    ? dialog.querySelector(initialFocus)
    : dialog.querySelector('input:not(:disabled),textarea:not(:disabled),select:not(:disabled)')
  )?.focus();
  activeDialog = { element: dialog, close };
  return activeDialog;
}

/** Persistent, dismissible toast. Caller provides a live region already mounted in its UI scope.
 * No auto-dismiss by default, no navigation or save action is performed here.
 */
export function notify(
  region,
  { title, message = '', tone = 'success', dismissLabel = 'Tutup pemberitahuan' } = {},
) {
  const trigger = document.activeElement;
  const toast = document.createElement('div');
  const kind = ['success', 'info', 'warning', 'danger'].includes(tone) ? tone : 'info';
  toast.className = `ds-toast ds-tone--${kind}`;
  toast.innerHTML = `${icon(kind === 'success' ? 'circle-check' : kind === 'danger' ? 'circle-alert' : 'info')}<div><strong>${safe(title)}</strong>${message ? `<p>${safe(message)}</p>` : ''}</div><button type="button" class="ds-button ds-button--ghost ds-button--icon" aria-label="${safe(dismissLabel)}">${icon('x')}</button>`;
  toast.querySelector('button').addEventListener('click', () => {
    toast.remove();
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
  });
  region.append(toast);
  return () => toast.remove();
}
