/** Kredit publik pada semua halaman; tautan memakai router agar antrean simpan tetap hidup saat berpindah halaman. */
import { appState } from '../app/state.js';
import { navigate } from '../app/navigation.js';
import { bindAction } from '../lib/events.js';
import { PUBLIC_INFO_PATHS } from '../lib/entry-route.js';
import { workIdentity as work } from '../content/work-identity.js';

export function workLink(view, text) {
  return `<a href="${PUBLIC_INFO_PATHS[view]}" data-route="${view}" ${bindAction(
    'click',
    (event) => {
      // Ctrl/Cmd/Shift membuka tautan melalui perilaku browser biasa.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      navigate(view);
    },
  )}>${text}</a>`;
}

export function renderWorkFooter() {
  const id = appState.language === 'id';
  return `<footer class="work-footer" aria-label="${id ? 'Identitas karya' : 'Work credits'}">
    <p><strong>Time to Study</strong> · Media Digital BK · UIN Raden Intan Lampung</p>
    <p>Created by <strong>${work.developer}</strong></p>
    <p>${id ? 'Konsep, proposal dan HTML awal' : 'Concept, proposal and initial HTML'}: <strong>${work.author}</strong></p>
    <nav aria-label="${id ? 'Informasi karya' : 'Work information'}">
      ${workLink('tentang-karya', id ? 'Tentang Karya & Kontribusi' : 'About & Contributions')}
      ${workLink('ketentuan-penggunaan', id ? 'Ketentuan Penggunaan' : 'Terms of Use')}
    </nav>
    <p class="work-version">${id ? 'Versi' : 'Version'} ${work.version} · ${id ? 'Dokumentasi atribusi' : 'Attribution documentation'} ${work.documentationDate}</p>
    <p class="work-version">© 2026 · ${id ? 'Hak atas kontribusi orisinal masing-masing pembuat; hak pihak ketiga tetap berlaku.' : 'Rights in each creator’s original contributions; third-party rights remain applicable.'}</p>
  </footer>`;
}
