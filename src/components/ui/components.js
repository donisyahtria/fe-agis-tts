/** Opt-in, stateless HTML renderers. Text is escaped; parameters named html/content are trusted markup.
 * Call mountUI after insertion. Callback actions reuse the application's event registry.
 * No app state, storage, API, authentication, or feature imports belong in this module.
 */
import { escapeHtml as safe } from '../../lib/dom.js';
import { bindAction } from '../../lib/events.js';
import { icon } from './icons.js';

let sequence = 0;
export const uiId = (prefix = 'ui') => `ds-${prefix}-${++sequence}`;
const tones = new Set(['neutral', 'success', 'warning', 'danger', 'info']);
const toneName = (tone) => (tones.has(tone) ? tone : 'neutral');
const action = (type, callback) => (callback ? bindAction(type, callback) : '');
const attr = (name, value) =>
  value === undefined || value === null ? '' : ` ${name}="${safe(value)}"`;
const bool = (name, value) => (value ? ` ${name}` : '');

export function button({
  label,
  variant = 'primary',
  icon: glyph,
  iconOnly = false,
  disabled = false,
  loading = false,
  type = 'button',
  onClick,
  id,
  controls,
  expanded,
} = {}) {
  const kind = ['primary', 'secondary', 'ghost', 'danger', 'honey'].includes(variant)
    ? variant
    : 'primary';
  return `<button class="ds-button ds-button--${kind}${iconOnly ? ' ds-button--icon' : ''}" type="${['button', 'submit', 'reset'].includes(type) ? type : 'button'}"${attr('id', id)}${bool('disabled', disabled || loading)}${loading ? ' aria-busy="true"' : ''}${iconOnly ? attr('aria-label', label) : ''}${attr('aria-controls', controls)}${attr('aria-expanded', expanded)} ${action('click', onClick)}>${loading ? `<span class="ds-spinner" aria-hidden="true">${icon('loader-circle')}</span>` : glyph ? icon(glyph) : ''}${iconOnly ? '' : `<span>${safe(label)}</span>`}</button>`;
}

export const iconButton = (options) => button({ ...options, iconOnly: true });

/** Shared framing only; the caller retains its dialog engine, scope and actions. */
export function dialogFrame({
  title,
  body,
  actions = '',
  closeLabel,
  onClose,
  className = '',
  headingClass = '',
  actionsClass = 'ds-actions',
}) {
  return `<div class="ds-root cp-dialog-frame ${className}"><header class="cp-dialog-heading ${headingClass}"><h2>${safe(title)}</h2>${button({ label: closeLabel, icon: 'x', iconOnly: true, variant: 'ghost', onClick: onClose })}</header>${body}${actions ? `<div class="${actionsClass} cp-dialog-actions">${actions}</div>` : ''}</div>`;
}

/** label is required; an explicit id/name allows legacy handlers and FormData contracts to be retained. */
function field(options, control) {
  const { label, help = '', error = '', id = uiId('field'), required = false } = options;
  const describedBy = [help && `${id}-help`, `${id}-error`].filter(Boolean).join(' ');
  const attributes = `${attr('id', id)}${attr('name', options.name || id)}${attr('aria-describedby', describedBy)}${attr('aria-invalid', Boolean(error))}${bool('required', required)}${bool('disabled', options.disabled)}${bool('readonly', options.readOnly)}`;
  return `<div class="ds-field"><label class="ds-label" for="${safe(id)}">${safe(label)}${required ? '<span aria-hidden="true"> *</span>' : ''}</label>${control(attributes)}${help ? `<p class="ds-help" id="${safe(id)}-help">${safe(help)}</p>` : ''}<p class="ds-field-error" id="${safe(id)}-error" role="alert"${error ? '' : ' hidden'}>${safe(error)}</p></div>`;
}

export function input(options = {}) {
  return field(
    options,
    (attributes) =>
      `<input class="ds-input" type="${['text', 'email', 'password', 'number', 'date', 'time', 'url', 'search', 'tel'].includes(options.type) ? options.type : 'text'}"${attributes}${attr('value', options.value ?? '')}${attr('placeholder', options.placeholder)}${attr('min', options.min)}${attr('max', options.max)}${attr('minlength', options.minLength)}${attr('maxlength', options.maxLength)}${attr('pattern', options.pattern)}${attr('autocomplete', options.autocomplete)} ${action('change', options.onChange)}>`,
  );
}

export function textarea(options = {}) {
  return field(
    options,
    (attributes) =>
      `<textarea class="ds-input ds-textarea"${attributes}${attr('placeholder', options.placeholder)}${attr('maxlength', options.maxLength)} rows="${Math.max(2, Number(options.rows) || 4)}" ${action('change', options.onChange)}>${safe(options.value ?? '')}</textarea>`,
  );
}

export function select(options = {}) {
  return field(
    options,
    (attributes) =>
      `<select class="ds-input ds-select"${attributes} ${action('change', options.onChange)}>${(options.options || []).map(([value, label]) => `<option value="${safe(value)}"${bool('selected', String(value) === String(options.value))}>${safe(label)}</option>`).join('')}</select>`,
  );
}

function choice(options, type, isSwitch = false) {
  const {
    id = uiId(type),
    name = id,
    label,
    help = '',
    value = 'on',
    checked,
    disabled,
    onChange,
  } = options;
  return `<label class="ds-choice${isSwitch ? ' ds-choice--switch' : ''}" for="${safe(id)}"><input class="ds-choice-input" type="${type}" id="${safe(id)}" name="${safe(name)}" value="${safe(value)}" aria-labelledby="${safe(id)}-label"${isSwitch ? ' role="switch"' : ''}${bool('checked', checked)}${bool('disabled', disabled)}${bool('required', options.required)}${help ? attr('aria-describedby', `${id}-help`) : ''} ${action('change', onChange)}>${isSwitch ? '<span class="ds-switch-track" aria-hidden="true"></span>' : ''}<span><span class="ds-label" id="${safe(id)}-label">${safe(label)}</span>${help ? `<span class="ds-help" id="${safe(id)}-help">${safe(help)}</span>` : ''}</span></label>`;
}
export const checkbox = (options = {}) => choice(options, 'checkbox');
export const radio = (options = {}) => choice(options, 'radio');
export const switchControl = (options = {}) => choice(options, 'checkbox', true);

/** Update one field locally; never rerender or clear the form to show a validation error. */
export function setFieldError(control, message = '') {
  const field = control.closest('.ds-field');
  const error = field?.querySelector('.ds-field-error');
  if (!error) return;
  control.setAttribute('aria-invalid', String(Boolean(message)));
  error.textContent = message;
  error.hidden = !message;
}

export function card({
  title = '',
  description = '',
  content = '',
  footer = '',
  tone = 'surface',
} = {}) {
  return `<section class="ds-card${tone === 'sage' ? ' ds-card--sage' : tone === 'honey' ? ' ds-card--honey' : ''}">${title ? `<h3 class="ds-subheading">${safe(title)}</h3>` : ''}${description ? `<p class="ds-muted">${safe(description)}</p>` : ''}${content}${footer ? `<footer class="ds-card-footer">${footer}</footer>` : ''}</section>`;
}

export function badge({ label, tone = 'neutral', icon: glyph } = {}) {
  return `<span class="ds-badge ds-tone--${toneName(tone)}">${glyph ? icon(glyph) : ''}${safe(label)}</span>`;
}

export function avatar({ name, size = 'normal' } = {}) {
  const initials = String(name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join('')
    .toLocaleUpperCase();
  return `<span class="ds-avatar${size === 'large' ? ' ds-avatar--large' : ''}" role="img" aria-label="${safe(name || '?')}">${safe(initials)}</span>`;
}

export function progress({ label, value = 0, max = 100, description = '' } = {}) {
  const total = Math.max(1, Number(max) || 100);
  const current = Math.min(total, Math.max(0, Number(value) || 0));
  const id = uiId('progress');
  return `<div class="ds-progress"><div class="ds-progress-label"><label for="${id}">${safe(label)}</label><span>${current} / ${total}</span></div><progress id="${id}" value="${current}" max="${total}"${description ? attr('aria-describedby', `${id}-help`) : ''}></progress>${description ? `<p class="ds-help" id="${id}-help">${safe(description)}</p>` : ''}</div>`;
}

/** Each panel stays mounted when switching tabs, preserving native field values and selection. */
export function tabs({ label, items = [], active = items[0]?.id, id = uiId('tabs') } = {}) {
  const selected =
    items.find((item) => item.id === active && !item.disabled) ||
    items.find((item) => !item.disabled);
  return `<div class="ds-tabs" data-ui-tabs><div class="ds-tab-list" role="tablist" aria-label="${safe(label)}">${items.map((item) => `<button class="ds-tab" type="button" id="${safe(id)}-tab-${safe(item.id)}" role="tab" aria-selected="${item === selected}" aria-controls="${safe(id)}-panel-${safe(item.id)}" tabindex="${item === selected ? '0' : '-1'}"${bool('disabled', item.disabled)}>${safe(item.label)}</button>`).join('')}</div>${items.map((item) => `<div class="ds-tab-panel" id="${safe(id)}-panel-${safe(item.id)}" role="tabpanel" aria-labelledby="${safe(id)}-tab-${safe(item.id)}" tabindex="0"${bool('hidden', item !== selected)}>${item.content || ''}</div>`).join('')}</div>`;
}

const cell = (value) =>
  value && typeof value === 'object' && 'html' in value ? value.html : safe(value);
export function table({ caption, columns = [], rows = [], emptyText = 'Belum ada data.' } = {}) {
  return `<div class="ds-table-scroll" role="region" aria-label="${safe(caption)}" tabindex="0"><table class="ds-table"><caption>${safe(caption)}</caption><thead><tr>${columns.map((label) => `<th scope="col">${safe(label)}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.map((row) => `<tr>${row.map((value) => `<td>${cell(value)}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${Math.max(1, columns.length)}">${safe(emptyText)}</td></tr>`}</tbody></table></div>`;
}

export function listItem({ title, description = '', leading = '', trailing = '' } = {}) {
  return `<li class="ds-list-item">${leading}<div class="ds-list-content"><strong>${safe(title)}</strong>${description ? `<p class="ds-muted">${safe(description)}</p>` : ''}</div>${trailing ? `<div class="ds-list-actions">${trailing}</div>` : ''}</li>`;
}

export function notice({ title, message = '', tone = 'info', actions = '' } = {}) {
  const kind = toneName(tone);
  const glyph =
    { success: 'circle-check', danger: 'circle-alert', warning: 'triangle-alert' }[kind] || 'info';
  return `<div class="ds-notice ds-tone--${kind}" role="${kind === 'danger' ? 'alert' : 'status'}">${icon(glyph)}<div><strong>${safe(title)}</strong>${message ? `<p>${safe(message)}</p>` : ''}${actions ? `<div class="ds-actions">${actions}</div>` : ''}</div></div>`;
}

export function emptyState({
  title,
  description = '',
  icon: glyph = 'book-open',
  actions = '',
} = {}) {
  return `<div class="ds-empty">${icon(glyph)}<h3 class="ds-subheading">${safe(title)}</h3><p class="ds-muted">${safe(description)}</p>${actions ? `<div class="ds-actions">${actions}</div>` : ''}</div>`;
}
export const errorState = ({ title, description, actions = '' }) =>
  notice({ title, message: description, tone: 'danger', actions });
export function skeleton({ lines = 3 } = {}) {
  return `<div class="ds-skeleton" aria-hidden="true">${Array.from({ length: Math.min(10, Math.max(1, Number(lines) || 3)) }, () => '<span></span>').join('')}</div>`;
}
export function loadingState({ label = 'Memuat…', lines = 3 } = {}) {
  return `<div class="ds-loading" role="status" aria-busy="true"><span class="ds-loading-label"><span class="ds-spinner" aria-hidden="true">${icon('loader-circle')}</span>${safe(label)}</span>${skeleton({ lines })}</div>`;
}

export function pageHeading({
  title,
  description = '',
  eyebrow = '',
  actions = '',
  level = 1,
} = {}) {
  const heading = [1, 2, 3].includes(level) ? level : 1;
  return `<header class="ds-page-heading"><div>${eyebrow ? `<p class="ds-eyebrow">${safe(eyebrow)}</p>` : ''}<h${heading} class="ds-heading">${safe(title)}</h${heading}>${description ? `<p class="ds-muted">${safe(description)}</p>` : ''}</div>${actions ? `<div class="ds-actions">${actions}</div>` : ''}</header>`;
}
export function sectionHeading({ title, description = '', number = '' } = {}) {
  return `<header class="ds-section-heading">${number ? `<span class="ds-section-number" aria-hidden="true">${safe(number)}</span>` : ''}<div><h2 class="ds-section-title">${safe(title)}</h2>${description ? `<p class="ds-muted">${safe(description)}</p>` : ''}</div></header>`;
}

/** Tooltip is supplemental; its trigger always has an accessible name without the tooltip. */
export function tooltip({ label, text, icon: glyph = 'info' } = {}) {
  const id = uiId('tooltip');
  return `<span class="ds-tooltip" data-ui-tooltip><button type="button" class="ds-button ds-button--ghost ds-button--icon" aria-label="${safe(label)}" aria-describedby="${id}">${icon(glyph)}</button><span class="ds-tooltip-content" id="${id}" role="tooltip">${safe(text)}</span></span>`;
}

export function dropdown({ label, items = [], id = uiId('dropdown') } = {}) {
  return `<div class="ds-dropdown" data-ui-dropdown><button type="button" class="ds-button ds-button--secondary" aria-haspopup="menu" aria-expanded="false" aria-controls="${safe(id)}">${safe(label)}${icon('chevron-down')}</button><div class="ds-dropdown-menu" role="menu" id="${safe(id)}" aria-label="${safe(label)}" hidden>${items.map((item) => `<button class="ds-menu-item" type="button" role="menuitem" tabindex="-1"${bool('disabled', item.disabled)} ${action('click', item.onSelect)}>${item.icon ? icon(item.icon) : ''}${safe(item.label)}</button>`).join('')}</div></div>`;
}
