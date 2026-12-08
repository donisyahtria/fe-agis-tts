/** Shared presentation shell. Overlay/collapse never navigate or rerender feature DOM. */
import { appState } from '../app/state.js';
import { navigate } from '../app/navigation.js';
import { setLanguage } from '../i18n/index.js';
import { logout } from '../features/auth/auth-actions.js';
import { manualRefresh } from '../app/actions.js';
import { enableNotifications } from '../features/reminders/reminders.js';
import { bindAction } from '../lib/events.js';
import { escapeHtml as safe } from '../lib/dom.js';
import { avatar, button } from './ui/components.js';
import { icon } from './ui/icons.js';
import { openDialog } from './ui/interactions.js';
import { roleNavigation, groupNames, mobileNavigation } from './navigation-items.js';

let compact = false;
let overlay;
const text = (id, en) => (appState.language === 'id' ? id : en);
const label = (entry) => entry[appState.language === 'id' ? 'id' : 'en'];
function go(view) {
  overlay?.close();
  navigate(view);
  const heading = document.querySelector('.cp-main h1') || document.querySelector('.cp-main');
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}

/** Preserve unsaved native controls during the existing synchronous language rerender only.
 * No dispatch/change, persistence, consent changes, or replay during submit/refresh/navigation. */
function changeLanguage(language) {
  const main = document.querySelector('.cp-main');
  const controls = [...(main?.querySelectorAll('input,textarea,select') || [])];
  const drafts = controls.map((node, index) => ({
    id: node.id,
    name: node.name,
    tag: node.tagName,
    type: node.type,
    index,
    value: node.value,
    checked: node.checked,
    selected: node.tagName === 'SELECT' ? [...node.options].map((o) => o.selected) : null,
    selection: ['text', 'search', 'tel', 'url', 'password', 'textarea'].includes(node.type)
      ? [node.selectionStart, node.selectionEnd]
      : null,
    focused: node === document.activeElement,
  }));
  const view = appState.view;
  const owner = appState.user?.email;
  overlay?.close();
  setLanguage(language);
  if (view !== appState.view || owner !== appState.user?.email) return;
  const next = [...document.querySelectorAll('.cp-main input,.cp-main textarea,.cp-main select')];
  for (const draft of drafts) {
    const node = draft.id ? next.find((el) => el.id === draft.id) : next[draft.index];
    if (!node || node.tagName !== draft.tag || node.type !== draft.type || node.name !== draft.name)
      continue;
    if (node.type !== 'file') node.value = draft.value;
    if (draft.checked !== undefined) node.checked = draft.checked;
    if (draft.selected)
      [...node.options].forEach((o, i) => {
        o.selected = draft.selected[i] || false;
      });
    if (draft.selection) node.setSelectionRange(...draft.selection);
    if (draft.focused) {
      node.focus({ preventScroll: true });
    }
  }
  if (!drafts.some((d) => d.focused))
    document.querySelector(`[data-language="${language}"]`)?.focus({ preventScroll: true });
}
function languages() {
  return `<div class="cp-languages" role="group" aria-label="${text('Bahasa', 'Language')}">${['id', 'en'].map((lang) => `<button type="button" data-language="${lang}" aria-pressed="${appState.language === lang}" ${bindAction('click', () => changeLanguage(lang))}>${lang.toUpperCase()}</button>`).join('')}</div>`;
}
function routeButton(entry, extra = '') {
  const current = appState.view === entry.view;
  const count =
    entry.view === 'g-masuk' ? appState.db.inbox.filter((m) => m.status === 'Baru').length : 0;
  return `<button type="button" class="nv cp-nav-item ${current ? 'on' : ''}" data-route="${entry.view}" aria-label="${safe(label(entry))}" ${current ? 'aria-current="page"' : ''} ${bindAction('click', () => go(entry.view))}>${icon(entry.glyph)}<span class="cp-nav-label">${safe(label(entry))}</span>${count ? `<span class="cp-count">${count}</span>` : ''}${extra}</button>`;
}
function groups(nav, role) {
  return groupNames[role]
    .map(
      (names, index) =>
        `<div class="cp-nav-group"><p class="cp-group-title">${safe(names[appState.language === 'id' ? 0 : 1])}</p>${nav
          .filter((entry) => entry.group === index)
          .map((entry) => routeButton(entry))
          .join('')}</div>`,
    )
    .join('');
}
function signOut() {
  overlay?.close();
  logout();
}
function profile() {
  const user = appState.user;
  const route = user.role === 'siswa' ? 'privasi' : user.role === 'guru' ? 'g-akun' : null;
  overlay = openDialog({
    title: text('Profil & pengaturan', 'Profile & settings'),
    closeLabel: text('Tutup profil', 'Close profile'),
    body: `<div class="cp-profile-detail">${avatar({ name: user.name, size: 'large' })}<h3>${safe(user.name)}</h3><p>${safe(user.email)}</p><p class="ds-muted">${safe(roleName())}</p></div>`,
    actions: `${route ? button({ label: text('Buka pengaturan', 'Open settings'), icon: 'settings-2', onClick: () => go(route) }) : ''}${button({ label: text('Keluar', 'Log out'), variant: 'ghost', onClick: signOut })}`,
  });
}
function reminders() {
  overlay = openDialog({
    title: text('Pengingat belajar', 'Study reminders'),
    description: text(
      'Pengingat bekerja saat aplikasi terbuka. Suara dan notifikasi mengikuti izin browser.',
      'Reminders work while the app is open. Sound and notifications depend on browser permissions.',
    ),
    body: `<p>${text('Status pengingat', 'Reminder status')}: <strong>${appState.remindersEnabled ? text('Aktif', 'Enabled') : text('Belum aktif', 'Not enabled')}</strong></p>`,
    closeLabel: text('Tutup pengingat', 'Close reminders'),
    actions: button({
      label: text('Aktifkan / periksa izin', 'Enable / check permission'),
      onClick: () => {
        overlay.close();
        enableNotifications();
      },
    }),
  });
}
function menu() {
  const role = appState.user.role;
  const trigger = document.querySelector('[data-shell-menu]');
  trigger?.setAttribute('aria-expanded', 'true');
  overlay = openDialog({
    title: text('Semua menu', 'All navigation'),
    closeLabel: text('Tutup menu', 'Close menu'),
    body: `<nav aria-label="${text('Navigasi lengkap', 'Full navigation')}">${groups(roleNavigation[role], role)}</nav>`,
    actions: `<div class="cp-menu-tools">${languages()}${button({ label: text('Profil & pengaturan', 'Profile & settings'), variant: 'ghost', icon: 'user', onClick: profile })}${button({ label: text('Keluar', 'Log out'), variant: 'ghost', onClick: signOut })}</div>`,
    onClose: () => trigger?.setAttribute('aria-expanded', 'false'),
  });
  overlay.element.classList.add('cp-menu-dialog');
}
function roleName() {
  return appState.user.role === 'admin'
    ? text('Admin Pusat', 'Administrator')
    : appState.user.role === 'guru'
      ? text('Guru BK', 'Counselor')
      : `${text('Kelas', 'Class')} ${appState.user.cls || '—'}`;
}
function collapse(event) {
  compact = !compact;
  document.body.classList.toggle('cp-compact', compact);
  document.querySelector('.cp-shell').dataset.compact = String(compact);
  const trigger = event.currentTarget;
  trigger.setAttribute('aria-expanded', String(!compact));
  trigger.setAttribute(
    'aria-label',
    text(
      compact ? 'Perluas sidebar' : 'Perkecil sidebar',
      compact ? 'Expand sidebar' : 'Collapse sidebar',
    ),
  );
  trigger.innerHTML = icon(compact ? 'chevron-right' : 'chevron-left');
}
export function appShell(body, { onRefresh = manualRefresh } = {}) {
  const role = appState.user.role;
  const nav = roleNavigation[role];
  const active = nav.find((entry) => entry.view === appState.view) || nav[0];
  let mobileActive = appState.view;
  if (role === 'siswa') {
    if (appState.view === 'target-harian') mobileActive = 'rencana';
    if (['kenali', 'refleksi'].includes(appState.view)) mobileActive = 'capaian';
  }
  const primary = mobileNavigation[role];
  return `<div class="cp-shell ds-root" data-compact="${compact}">
    <a class="cp-skip" href="#app-main" ${bindAction('click', (event) => {
      event.preventDefault();
      const main = document.getElementById('app-main');
      main?.focus({ preventScroll: true });
      main?.scrollIntoView({ behavior: 'instant', block: 'start' });
    })}>${text('Langsung ke konten', 'Skip to content')}</a>
    <aside class="side cp-sidebar" aria-label="${text('Sidebar aplikasi', 'Application sidebar')}">
      <button type="button" class="cp-brand" data-route="${nav[0].view}" aria-label="Time to Study" ${bindAction('click', () => go(nav[0].view))}>${icon('leaf')}<span>Time to Study<small>${text('Ruang untuk bertumbuh', 'Room to grow')}</small></span></button>
      <button type="button" class="cp-collapse" aria-expanded="${!compact}" aria-label="${text(compact ? 'Perluas sidebar' : 'Perkecil sidebar', compact ? 'Expand sidebar' : 'Collapse sidebar')}" ${bindAction('click', collapse)}>${icon(compact ? 'chevron-right' : 'chevron-left')}</button>
      <nav class="cp-sidebar-nav" aria-label="${text('Navigasi aplikasi', 'Application navigation')}">${groups(nav, role)}</nav>
      <div class="cp-sidebar-account"><button type="button" class="cp-profile" aria-label="${text('Buka profil', 'Open profile')}" aria-haspopup="dialog" ${bindAction('click', profile)}>${avatar({ name: appState.user.name })}<span class="cp-profile-text"><strong>${safe(appState.user.name)}</strong><small>${safe(roleName())}</small></span>${icon('chevron-right')}</button><button type="button" class="cp-logout" ${bindAction('click', signOut)}>${icon('arrow-right')}<span>${text('Keluar', 'Log out')}</span></button></div>
    </aside>
    <div class="cp-workspace"><header class="cp-header"><div class="cp-context"><span>Time to Study</span><strong>${safe(label(active))}</strong></div><div class="cp-header-tools">
      ${['g-masuk', 'g-refl', 'g-dasbor'].includes(appState.view) ? button({ label: text('Perbarui data', 'Refresh data'), variant: 'ghost', icon: 'refresh-cw', onClick: onRefresh }) : ''}
      ${languages()}${role === 'siswa' ? button({ label: text('Pengingat belajar', 'Study reminders'), variant: 'ghost', icon: 'clock', iconOnly: true, onClick: reminders }) : ''}
      <button type="button" class="cp-header-profile" aria-haspopup="dialog" aria-label="${text('Buka profil', 'Open profile')}" ${bindAction('click', profile)}>${avatar({ name: appState.user.name })}</button>
    </div></header>
    <main class="main cp-main ${appState.view === 'beranda' ? 'cp-dashboard' : 'cp-legacy'}" id="app-main" tabindex="-1">${body}</main></div>
    <nav class="tabbar cp-bottom-nav" aria-label="${text('Navigasi utama', 'Main navigation')}">${primary
      .map(([view, id, en]) => {
        const entry = nav.find((n) => n.view === view);
        return `<button type="button" data-route="${view}" aria-label="${text(id, en)}" ${mobileActive === view ? 'aria-current="page"' : ''} ${bindAction('click', () => go(view))}>${icon(entry.glyph)}<span>${view === 'capaian' ? text('Progres', 'Progress') : text(id, en)}</span></button>`;
      })
      .join(
        '',
      )}<button type="button" data-shell-menu aria-haspopup="dialog" aria-expanded="false" ${!primary.some(([view]) => view === mobileActive) ? 'aria-current="page"' : ''} ${bindAction('click', menu)}>${icon('ellipsis')}<span>Menu</span></button></nav>
  </div>`;
}
/** Called after each router render, including public pages reached while signed in. */
export function mountAppShell(root) {
  const active = Boolean(root.querySelector('.cp-shell'));
  document.body.classList.toggle('calm-app', active);
  document.body.classList.toggle('cp-compact', active && compact);
  // A refresh may replace the underlying page while an overlay is open.
  if (overlay && !document.querySelector('.cp-shell')) overlay.close();
}

export { go as navigateFromShell };
