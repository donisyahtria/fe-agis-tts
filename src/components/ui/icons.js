/** Local subset of Lucide 0.468.0. ISC/MIT notices: src/assets/licenses/lucide-LICENSE.txt. */
import paths from './lucide-icons.json';
import { escapeHtml } from '../../lib/dom.js';

export const iconNames = Object.freeze(Object.keys(paths));

/** Icons are decorative by default; name the containing button, not the SVG. */
export function icon(name = 'leaf', { label = '' } = {}) {
  const path = paths[name] || paths.info;
  return `<svg class="ds-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" focusable="false" ${label ? `role="img" aria-label="${escapeHtml(label)}"` : 'aria-hidden="true"'}>${path}</svg>`;
}
