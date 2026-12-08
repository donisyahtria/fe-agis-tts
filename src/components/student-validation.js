/** Associates existing validation messages with controls. Never changes validation rules or payloads. */
import { label as L } from './resource-ui.js';
import { uiId } from './ui/components.js';

function associate(control, message, error) {
  if (!error.id) error.id = uiId('validation');
  error.dataset.studentValidation = '';
  error.textContent = message;
  error.hidden = false;
  control.setAttribute('aria-invalid', 'true');
  const described = new Set(
    (control.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean),
  );
  described.add(error.id);
  control.setAttribute('aria-describedby', [...described].join(' '));
}
export {
  mountStudentValidation as mountFormValidation,
  showStudentValidation as showFormValidation,
};
export function showStudentValidation(form, message) {
  const error = form.querySelector('.field-error');
  if (!error) return;
  error.textContent = message;
  error.hidden = false;
  const fieldName = [
    [L('Pilih sekolah untuk siswa/guru.', 'Choose a school for students/counselors.'), 'schoolId'],
    [L('Isi kelas siswa.', 'Enter the student class.'), 'cls'],
  ].find(([text]) => text === message)?.[1];
  const field = fieldName && form.elements?.namedItem(fieldName);
  if (field && field.getClientRects().length) {
    (field.closest('label') || field).after(error);
    associate(field, message, error);
    field.focus();
    return;
  }
  const range = form.querySelector('[data-validation-range]');
  if (
    range &&
    [
      L('Jam selesai harus setelah jam mulai.', 'The end time must be after the start time.'),
    ].includes(message)
  ) {
    range.append(error);
    for (const control of range.querySelectorAll('input')) associate(control, message, error);
    range.querySelector('[name=end]').focus();
  } else {
    error.tabIndex = -1;
    error.focus({ preventScroll: true });
  }
}
function clear(control) {
  control.removeAttribute('aria-invalid');
  const described = (control.getAttribute('aria-describedby') || '').split(/\s+/);
  for (const id of described) {
    const node = document.getElementById(id);
    if (node?.dataset.studentValidation !== undefined) {
      node.hidden = true;
      node.textContent = '';
    }
  }
}
// Localize the inline explanation only. Native validity/constraints and browser popup stay intact.
function nativeMessage(control) {
  const state = control.validity;
  if (state.valueMissing) return L('Lengkapi isian ini.', 'Please complete this field.');
  if (state.typeMismatch && control.type === 'email')
    return L('Masukkan alamat email yang valid.', 'Enter a valid email address.');
  if (state.typeMismatch && control.type === 'url')
    return L('Masukkan alamat web yang valid.', 'Enter a valid web address.');
  if (state.tooShort)
    return L(
      `Gunakan minimal ${control.minLength} karakter.`,
      `Use at least ${control.minLength} characters.`,
    );
  if (state.tooLong)
    return L(
      `Gunakan maksimal ${control.maxLength} karakter.`,
      `Use at most ${control.maxLength} characters.`,
    );
  if (state.rangeUnderflow)
    return L(`Masukkan nilai minimal ${control.min}.`, `Enter a value of at least ${control.min}.`);
  if (state.rangeOverflow)
    return L(`Masukkan nilai maksimal ${control.max}.`, `Enter a value of at most ${control.max}.`);
  if (state.patternMismatch || state.stepMismatch || state.badInput)
    return L('Periksa format atau nilai isian ini.', 'Check the format or value of this field.');
  return control.validationMessage;
}
export function mountStudentValidation(root) {
  const nativeInvalid = (event) => {
    const control = event.target;
    if (!control.matches('input,textarea,select')) return;
    let error = control.closest('.ds-field')?.querySelector('.ds-field-error');
    error ||= (control.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .map((id) => document.getElementById(id))
      .find((node) => node?.dataset.studentValidation !== undefined);
    if (!error) {
      error = document.createElement('p');
      error.className = 'ds-field-error';
      error.setAttribute('role', 'alert');
      control.after(error);
    }
    error.dataset.studentValidation = '';
    associate(control, nativeMessage(control), error);
  };
  root.addEventListener('invalid', nativeInvalid, true);
  root.addEventListener('input', (event) => {
    const control = event.target;
    if (control.matches('input,textarea,select')) clear(control);
    const range = control.closest('[data-validation-range]');
    if (range) {
      range.querySelectorAll('input').forEach(clear);
      const error = range.querySelector('.field-error');
      if (error) error.textContent = '';
    }
  });
}
export function presentLegacyValidation(action, mappings) {
  return function (...args) {
    const before = document.querySelector('.toast');
    const result = action.apply(this, args);
    const after = () => {
      const toast = document.querySelector('.toast');
      if (!toast || toast === before) return;
      const mapping = mappings.find((item) => item.messages.includes(toast.textContent));
      if (!mapping) return;
      let first;
      for (const id of mapping.fields) {
        const control = document.getElementById(id);
        if (!control || control.value.trim()) continue;
        let error = control.closest('.ds-field')?.querySelector('.ds-field-error');
        if (!error) {
          error = document.createElement('p');
          error.className = 'ds-field-error';
          error.setAttribute('role', 'alert');
          control.after(error);
        }
        error.dataset.studentValidation = '';
        associate(control, toast.textContent, error);
        first ||= control;
      }
      first?.focus();
    };
    if (result?.then) result.then(after);
    else after();
    return result;
  };
}
