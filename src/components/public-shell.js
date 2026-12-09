/** Public presentation only. Existing router, language and auth handlers remain authoritative. */
import { appState, authTabs } from '../app/state.js';
import { navigate } from '../app/navigation.js';
import { setLanguage } from '../i18n/index.js';
import { bindAction } from '../lib/events.js';
import { escapeHtml as safe } from '../lib/dom.js';
import { openModal, closeModal } from './modal.js';
import { button, dialogFrame } from './ui/components.js';
import { icon } from './ui/icons.js';
import { workLink } from './work-footer.js';

export const publicText = (id, en) => (appState.language === 'id' ? id : en);
export function publicDialog(title, body, actions = '') {
  openModal(
    dialogFrame({
      title,
      body,
      actions,
      closeLabel: publicText('Tutup dialog', 'Close dialog'),
      onClose: closeModal,
      className: 'cp-public-dialog',
    }),
    {
      className: 'cp-public-modal',
      lockScroll: true,
      inertBackground: true,
      initialFocus: 'container',
    },
  );
}
export function publicGo(view) {
  closeModal();
  navigate(view);
  const heading = document.querySelector('main h1');
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}
function sectionLink(target, label) {
  return `<a href="/#${target}" ${bindAction('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    closeModal();
    if (appState.view !== 'home') navigate('home');
    const section = document.getElementById(target);
    section?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
    if (section) {
      section.tabIndex = -1;
      section.focus({ preventScroll: true });
    }
  })}>${label}</a>`;
}
const links = () =>
  `${sectionLink('fitur', publicText('Manfaat', 'Benefits'))}${sectionLink('panduan-publik', publicText('Panduan', 'Guides'))}${sectionLink('dukungan-bk', publicText('Dukungan BK', 'Counseling'))}${workLink('tentang-karya', publicText('Tentang karya', 'About'))}`;
function chooseLogin() {
  publicDialog(
    publicText('Masuk sebagai', 'Sign in as'),
    `<p class="ds-muted">${publicText('Pilih peran untuk melanjutkan ke halaman login.', 'Choose your role to continue to the sign-in page.')}</p><div class="login-choices">${[
      [
        'siswa',
        'user',
        'Siswa',
        'Student',
        'Masuk untuk merencanakan dan melatih kebiasaan belajar.',
        'Sign in to plan and practice your study habits.',
      ],
      [
        'guru',
        'book-open',
        'Guru BK',
        'Counselor',
        'Masuk untuk mendampingi siswa dan mengelola layanan BK.',
        'Sign in to support students and manage counseling services.',
      ],
    ]
      .map(
        ([role, glyph, id, en, description, english]) =>
          `<button type="button" class="login-role" data-route="login-${role}" ${bindAction(
            'click',
            () => {
              if (role === 'siswa') authTabs.s = 'masuk';
              publicGo(`login-${role}`);
            },
          )}>${icon(glyph)}<strong>${publicText(id, en)}</strong><span class="ds-muted">${publicText(description, english)}</span></button>`,
      )
      .join('')}</div>`,
    button({ label: publicText('Tutup', 'Close'), variant: 'ghost', onClick: closeModal }),
  );
}
function mobileMenu() {
  publicDialog(
    publicText('Jelajahi Time to Study', 'Explore Time to Study'),
    `<nav class="cp-public-menu-links" aria-label="${publicText('Jelajah halaman', 'Explore pages')}">${links()}${sectionLink('privasi-publik', publicText('Informasi privasi', 'Privacy information'))}${workLink('ketentuan-penggunaan', publicText('Ketentuan penggunaan', 'Terms of use'))}</nav>`,
    button({ label: publicText('Tutup', 'Close'), variant: 'ghost', onClick: closeModal }),
  );
}
export function publicTopbar() {
  return `<header class="top cp-public-header ds-root" data-public><a class="cp-public-skip" href="#public-main" ${bindAction(
    'click',
    (event) => {
      event.preventDefault();
      const main = document.getElementById('public-main');
      main?.focus({ preventScroll: true });
      main?.scrollIntoView({ behavior: 'instant', block: 'start' });
    },
  )}>${publicText('Langsung ke konten', 'Skip to content')}</a><div class="wrap cp-public-bar"><a class="logo cp-public-brand" href="/" data-route="home" ${bindAction(
    'click',
    (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      publicGo('home');
    },
  )}>${icon('leaf')}<span>Time to Study</span></a><nav class="cp-public-links" aria-label="${publicText('Jelajah halaman', 'Explore pages')}">${links()}</nav><div class="cp-public-controls"><nav class="cp-public-account" aria-label="${publicText('Navigasi utama', 'Main navigation')}"><div class="lang-sw cp-languages" role="group" aria-label="${publicText('Bahasa', 'Language')}">${[
    'id',
    'en',
  ]
    .map(
      (language) =>
        `<button type="button" data-public-language="${language}" aria-pressed="${appState.language === language}" ${bindAction(
          'click',
          () => {
            setLanguage(language);
            document
              .querySelector(`[data-public-language="${language}"]`)
              ?.focus({ preventScroll: true });
          },
        )}>${language.toUpperCase()}</button>`,
    )
    .join(
      '',
    )}</div>${button({ label: publicText('Masuk', 'Login'), onClick: chooseLogin })}</nav><button type="button" class="ds-button ds-button--ghost ds-button--icon cp-public-menu-toggle" aria-haspopup="dialog" aria-label="${publicText('Buka menu publik', 'Open public menu')}" ${bindAction('click', mobileMenu)}>${icon('ellipsis')}</button></div></div></header>`;
}

// Passwords remain native input nodes during the same form's render. Never serialize them into drafts.
const drafts = new Map();
let observer;
const nativePasswords = new Map();
let authFocus;
export function capturePublicDraft() {
  authFocus = null;
  const auth = document.querySelector('.cp-auth');
  if (!auth) return;
  if (auth.dataset.view !== appState.view) {
    drafts.clear();
    nativePasswords.clear();
    return;
  }
  nativePasswords.set(auth.dataset.authKey, [...auth.querySelectorAll('#pw,#pw2')]);
  const focused = document.activeElement;
  if (auth.contains(focused)) {
    const selector = focused.id
      ? `#${focused.id}`
      : focused.dataset.passwordToggle
        ? `[data-password-toggle="${focused.dataset.passwordToggle}"]`
        : null;
    if (selector) authFocus = { key: auth.dataset.authKey, selector };
  }
  drafts.set(auth.dataset.authKey, {
    fields: [...auth.querySelectorAll('input,select,textarea')]
      .filter(
        (node) =>
          node.id &&
          !node.disabled &&
          !node.matches('[type="password"],#pw,#pw2') &&
          (node.tagName !== 'SELECT' || node.options.length),
      )
      .map((node) => ({
        id: node.id,
        value: node.value,
        checked: node.checked,
        type: node.type,
        selection: ['text', 'password', 'textarea'].includes(node.type)
          ? [node.selectionStart, node.selectionEnd]
          : null,
      })),
    error: auth.querySelector('#er')?.textContent || '',
    busy: auth.dataset.authBusy === 'true',
  });
}
export function mountPublicUI(root) {
  observer?.disconnect();
  document.body.classList.toggle('calm-public', Boolean(root.querySelector('[data-public]')));
  const auth = root.querySelector('.cp-auth');
  if (!auth) {
    drafts.clear();
    nativePasswords.clear();
    authFocus = null;
    return;
  }
  if (nativePasswords.has(auth.dataset.authKey))
    for (const field of nativePasswords.get(auth.dataset.authKey))
      auth.querySelector(`#${field.id}`)?.replaceWith(field);
  const draft = drafts.get(auth.dataset.authKey);
  if (draft) {
    for (const field of draft.fields) {
      const node = document.getElementById(field.id);
      if (!node) continue;
      if (
        node.tagName === 'SELECT' &&
        ![...node.options].some((option) => option.value === field.value)
      )
        continue;
      node.value = field.value;
      if (node.type === 'checkbox' || node.type === 'radio') node.checked = field.checked;
      if (field.selection) node.setSelectionRange(...field.selection);
    }
    auth.querySelector('#er').textContent = draft.error;
    if (draft.busy)
      auth.querySelectorAll('button').forEach((node) => {
        node.disabled = true;
      });
    auth.dataset.authBusy = String(draft.busy);
  }
  const submit = auth.querySelector('[data-auth-submit]');
  const label = submit.querySelector('span');
  const originalLabel = label.textContent;
  const error = auth.querySelector('#er');
  let lastError = error.textContent;
  const update = () => {
    const busy = auth.dataset.authBusy === 'true';
    submit.setAttribute('aria-busy', String(busy));
    auth.querySelector('form').setAttribute('aria-busy', String(busy));
    const nextLabel = busy ? publicText('Memproses…', 'Working…') : originalLabel;
    if (label.textContent !== nextLabel) label.textContent = nextLabel;
    if (error.textContent && error.textContent !== lastError) error.focus({ preventScroll: true });
    lastError = error.textContent;
    auth.querySelectorAll('[data-password-toggle]').forEach((toggle) => {
      const visible = document.getElementById(toggle.dataset.passwordToggle)?.type === 'text';
      toggle.setAttribute('aria-pressed', String(visible));
      toggle.setAttribute(
        'aria-label',
        publicText(
          visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi',
          visible ? 'Hide password' : 'Show password',
        ) +
          (toggle.dataset.passwordToggle === 'pw2'
            ? publicText(' konfirmasi', ' confirmation')
            : ''),
      );
    });
  };
  update();
  if (authFocus?.key === auth.dataset.authKey)
    auth.querySelector(authFocus.selector)?.focus({ preventScroll: true });
  authFocus = null;
  observer = new MutationObserver(update);
  observer.observe(auth, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['disabled', 'type'],
  });
}
