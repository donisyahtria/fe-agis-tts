/** Dialog editor dipakai admin, pertanyaan, target, dan jadwal. Kegagalan simpan mempertahankan isian. */
import { openModal, closeModal } from './modal.js';
import { bindAction } from '../lib/events.js';
import { safe, label, button } from './resource-ui.js';
import { renderApp } from '../app/navigation.js';
import { toast } from './feedback.js';
import { appState } from '../app/state.js';
import { studentDialog } from './student-workspace.js';
import { staffDialog } from './staff-workspace.js';
import { mountFormValidation, showFormValidation } from './student-validation.js';
import {
  captureAccessContext,
  isCurrentAccess,
  sessionAccessError,
} from '../services/access-state.js';

/** save menerima FormData terstruktur. Validasi HTML dijalankan sebelum event submit. */
export function openEditor(title, fields, save) {
  const student = appState.user?.role === 'siswa';
  const staff = ['guru', 'admin'].includes(appState.user?.role);
  const show = student
    ? (body) => studentDialog(title, body)
    : staff
      ? (body) => staffDialog(title, body)
      : openModal;
  show(
    `<div class="form-dialog">${student || staff ? '' : `<h2>${safe(title)}</h2>`}<form id="resource-form" ${bindAction(
      'submit',
      async function (event) {
        event.preventDefault();
        const submit = this.querySelector('[type=submit]');
        if (submit.disabled) return;
        const context = captureAccessContext('/ui/editor');
        submit.disabled = true;
        submit.setAttribute('aria-busy', 'true');
        this.setAttribute('aria-busy', 'true');
        this.querySelector('.field-error').textContent = '';
        try {
          await save(Object.fromEntries(new FormData(this)));
          if (!this.isConnected || !isCurrentAccess(context) || sessionAccessError()) return;
          closeModal();
          renderApp();
          toast(label('Perubahan tersimpan.', 'Changes saved.'), { tone: 'success' });
        } catch (error) {
          if (!this.isConnected || !isCurrentAccess(context) || sessionAccessError()) return;
          this.querySelector('.field-error').textContent = error.message;
          if (student || staff) showFormValidation(this, error.message);
          submit.disabled = false;
          submit.setAttribute('aria-busy', 'false');
          this.setAttribute('aria-busy', 'false');
        }
      },
    )}>${fields}<p class="field-error" role="alert"></p><div class="form-actions"><button class="btn" type="submit">${label('Simpan', 'Save')}</button>${button(label('Batal', 'Cancel'), closeModal)}</div></form></div>`,
  );
  if (student || staff) mountFormValidation(document.getElementById('resource-form'));
}
