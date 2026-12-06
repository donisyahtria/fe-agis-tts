/** Dialog editor dipakai admin, pertanyaan, target, dan jadwal. Kegagalan simpan mempertahankan isian. */
import { openModal, closeModal } from './modal.js';
import { bindAction } from '../lib/events.js';
import { safe, label, button } from './resource-ui.js';
import { renderApp } from '../app/navigation.js';
import { toast } from './feedback.js';

/** save menerima FormData terstruktur. Validasi HTML dijalankan sebelum event submit. */
export function openEditor(title, fields, save) {
  openModal(
    `<div class="form-dialog"><h2>${safe(title)}</h2><form id="resource-form" ${bindAction(
      'submit',
      async function (event) {
        event.preventDefault();
        const submit = this.querySelector('[type=submit]');
        if (submit.disabled) return;
        submit.disabled = true;
        this.querySelector('.field-error').textContent = '';
        try {
          await save(Object.fromEntries(new FormData(this)));
          closeModal();
          renderApp();
          toast(label('Perubahan tersimpan.', 'Changes saved.'));
        } catch (error) {
          this.querySelector('.field-error').textContent = error.message;
          submit.disabled = false;
        }
      },
    )}>${fields}<p class="field-error" role="alert"></p><div class="form-actions"><button class="btn" type="submit">${label('Simpan', 'Save')}</button>${button(label('Batal', 'Cancel'), closeModal)}</div></form></div>`,
  );
}
