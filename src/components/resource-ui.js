/** Komponen formulir/tabel baru. Semua teks dari server diloloskan sebelum menjadi HTML. */
import { appState } from '../app/state.js';
import { escapeHtml } from '../lib/dom.js';
import { bindAction } from '../lib/events.js';
import { icon } from './ui/icons.js';
export const label = (id, en) => (appState.language === 'id' ? id : en);
export const safe = escapeHtml;

/** Tombol aksi mendaftarkan callback pada event registry, bukan inline JavaScript. */
export function button(text, action, kind = 'g', attrs = '') {
  return `<button type="button" class="btn ${kind} sm" ${attrs} ${bindAction('click', action)}>${safe(text)}</button>`;
}
export function input(name, title, value = '', type = 'text', attrs = '') {
  return `<label>${safe(title)}<input name="${safe(name)}" type="${safe(type)}" value="${safe(value)}" ${attrs}></label>`;
}
export function select(name, title, options, value = '', attrs = '') {
  return `<label>${safe(title)}<select name="${safe(name)}" ${attrs}>${options.map(([v, t]) => `<option value="${safe(v)}" ${String(value) === String(v) ? 'selected' : ''}>${safe(t)}</option>`).join('')}</select></label>`;
}
export function table(headers, rows, emptyText = label('Belum ada data.', 'No data yet.')) {
  return `<div class="table-scroll"><table><thead><tr>${headers.map((h) => `<th scope="col">${safe(h)}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${headers.length}" class="empty-state">${safe(emptyText)}</td></tr>`}</tbody></table></div>`;
}
export function notice(text, kind = '') {
  const glyph =
    kind === 'error'
      ? 'circle-alert'
      : kind === 'success'
        ? 'circle-check'
        : kind === 'loading'
          ? 'loader-circle'
          : 'info';
  return `<p class="notice ${kind}" role="${kind === 'error' ? 'alert' : 'status'}"${kind === 'loading' ? ' aria-busy="true"' : ''}>${icon(glyph)}<span>${safe(text)}</span></p>`;
}
export function metric(title, value) {
  return `<div class="card metric"><span class="muted">${safe(title)}</span><strong>${safe(value ?? '—')}</strong></div>`;
}
