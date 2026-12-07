/** Standalone development entry. No application entry/router/auth/transport imports. */
if (!import.meta.env.DEV) throw new Error('Design system showcase is development-only.');

import '../src/styles/ui-fonts.css';
import '../src/styles/ui.css';
import './design-system.css';
import * as ui from '../src/components/ui/components.js';
import { icon, iconNames } from '../src/components/ui/icons.js';
import { mountUI, openDialog, notify } from '../src/components/ui/interactions.js';
import { bindAction } from '../src/lib/events.js';

const root = document.getElementById('design-system-root');
const alert = (title, tone = 'success', message = '') => {
  const region = document.getElementById('demo-notifications');
  region.replaceChildren();
  return notify(region, { title, tone, message });
};
const sampleAction = (label) => () =>
  alert(label, 'info', 'Contoh interaksi, tanpa penyimpanan data.');
const actionButton = (label, options = {}) =>
  ui.button({ label, onClick: sampleAction(label), ...options });
const section = (id, number, title, description, html) =>
  `<section class="sc-section" id="${id}">${ui.sectionHeading({ title, description, number })}${html}</section>`;

const colors = [
  ['Forest', 'primary', 'Aksi utama · identitas'],
  ['Sage', 'sage', 'Pilihan · aksen tenang'],
  ['Honey', 'honey', 'Penekanan secukupnya'],
  ['Cream', 'canvas', 'Latar ruang kerja'],
  ['White', 'surface', 'Permukaan konten'],
  ['Ink', 'text', 'Teks utama'],
  ['Muted', 'muted', 'Teks pendukung'],
  ['Border', 'border', 'Garis dekoratif'],
];
const swatch = ([title, token, description]) =>
  `<div class="sc-swatch"><div class="sc-swatch-color" style="background:var(--ds-${token})" aria-hidden="true"></div><strong>${title}</strong><span class="sc-token-value" data-color-token="--ds-${token}"></span><p class="ds-caption">${description}</p></div>`;

function demoDialog() {
  let dialog;
  dialog = openDialog({
    title: 'Satu langkah kecil',
    description: 'Contoh dialog. Isian ini hanya berada di halaman showcase.',
    body: `<form id="demo-dialog-form" class="ds-stack" novalidate ${bindAction(
      'submit',
      function (event) {
        event.preventDefault();
        const field = this.elements.activity;
        if (!field.value.trim()) {
          ui.setFieldError(field, 'Tuliskan langkah yang ingin dicoba.');
          field.focus();
          return;
        }
        dialog.close();
        alert(
          'Contoh dialog selesai',
          'success',
          'Tidak ada data akun atau rencana belajar yang diubah.',
        );
      },
    )}>${ui.input({ id: 'dialog-activity', name: 'activity', label: 'Langkah yang ingin dicoba', placeholder: 'Misalnya, membaca dua halaman', required: true })}${ui.textarea({ id: 'dialog-note', name: 'note', label: 'Catatan tambahan', help: 'Coba Tab, Shift+Tab, lalu Escape untuk menutup.' })}<div class="ds-actions">${ui.button({ label: 'Selesai mencoba', type: 'submit', icon: 'check' })}${ui.button({ label: 'Batal', variant: 'secondary', onClick: () => dialog.close() })}</div></form>`,
    initialFocus: '#dialog-activity',
  });
}

root.innerHTML = `
  <a class="sc-skip" href="#showcase-main">Lewati ke komponen</a>
  <header class="sc-top"><div class="sc-container sc-top-inner"><a class="sc-brand" href="#top" aria-label="Time to Study, awal showcase"><span class="sc-brand-mark">${icon('leaf')}</span>Time to Study<span class="sc-brand-divider" aria-hidden="true"></span><span class="sc-brand-caption">Design system</span></a><span class="sc-dev-label"><span aria-hidden="true"></span>Development only</span></div></header>
  <main class="sc-container" id="showcase-main" tabindex="-1">
    <section class="sc-hero" id="top">
      <div><p class="ds-eyebrow">Calm Productivity / Phase 02</p><h1 class="ds-display">Ruang untuk belajar<br>lebih tenang.</h1><p class="sc-intro ds-muted">Fondasi visual yang memberi ruang untuk fokus.<br class="sc-desktop-break"> Hangat, terarah, dan bertumbuh bersama langkah kecil.</p><div class="ds-actions sc-hero-actions"><a class="ds-button" href="#controls">Jelajahi komponen ${icon('arrow-right')}</a><a class="sc-text-link" href="#foundations">Lihat fondasi ${icon('chevron-down')}</a></div><p class="sc-hero-note ds-caption">Khusus review development. Semua isi adalah contoh komponen,<br class="sc-desktop-break"> tidak terhubung dengan akun, API, atau data belajar.</p></div>
      <div class="sc-hero-art" aria-label="Identitas visual forest, sage, dan honey"><span class="sc-art-caption ds-eyebrow">A little clarity, every day.</span><div class="sc-art-leaf" aria-hidden="true">${icon('leaf')}</div><div class="sc-art-bottom"><span class="sc-art-number">Aa<span>Manrope +<br>Plus Jakarta Sans</span></span><div class="sc-art-palette" aria-hidden="true"><span></span><span></span><span></span></div></div></div>
    </section>
    <nav class="sc-index" aria-label="Bagian design system"><span class="ds-caption">Di halaman ini</span>${[
      ['foundations', 'Fondasi'],
      ['typography', 'Tipografi'],
      ['controls', 'Tombol'],
      ['forms', 'Formulir'],
      ['surfaces', 'Konten'],
      ['data', 'Data'],
      ['feedback', 'Feedback'],
      ['interactions', 'Interaksi'],
      ['responsive', 'Responsif'],
    ]
      .map(([id, label]) => `<a href="#${id}">${label}</a>`)
      .join('')}</nav>

    ${section(
      'foundations',
      '01',
      'Warna yang memberi ruang',
      'Forest sebagai penanda arah. Sage dan honey sebagai aksen, bukan dekorasi yang bersaing.',
      `
      <div class="sc-palette">${colors.map(swatch).join('')}</div>
      <div class="sc-semantic-grid">${[
        ['success', 'Selesai', 'circle-check'],
        ['warning', 'Perlu perhatian', 'triangle-alert'],
        ['danger', 'Perlu diperbaiki', 'circle-alert'],
        ['info', 'Informasi', 'info'],
      ]
        .map(([tone, label, glyph]) =>
          ui.notice({ title: label, message: 'Status selalu disertai teks dan ikon.', tone }),
        )
        .join('')}</div>
      <div class="sc-foundation-notes"><div><h3 class="ds-label">State interaksi</h3><div class="sc-state-chips">${[
        ['Hover', 'hover'],
        ['Active', 'active'],
        ['Selected', 'selected'],
        ['Disabled', 'disabled'],
      ]
        .map(
          ([label, token]) =>
            `<span class="sc-state-sample" style="background:var(--ds-${token})">${label}</span>`,
        )
        .join(
          '',
        )}<span class="sc-focus-sample">Focus</span></div><p class="ds-caption">Overlay menggunakan forest transparan; batas input memakai token kontras tersendiri.</p></div><div><h3 class="ds-label">Ritme ruang</h3><div class="sc-spacing">${[1, 2, 3, 4, 6, 8, 12, 16].map((n) => `<div><span style="height:var(--ds-space-${n})"></span><small>${n * 4}</small></div>`).join('')}</div><p class="ds-caption">Kelipatan 4 px · radius 8 / 12 / 16 px · elevasi minimal</p></div></div>
    `,
    )}

    ${section(
      'typography',
      '02',
      'Jelas, tanpa perlu berteriak',
      'Manrope memberi karakter pada judul. Plus Jakarta Sans menjaga keterbacaan antarmuka.',
      `
      <div class="sc-type-list"><div><span class="ds-caption">Display · 40–56 / 1.2</span><p class="ds-display">Satu langkah setiap hari.</p></div><div><span class="ds-caption">Heading · 24–32 / 1.2</span><p class="ds-heading">Belajar dengan lebih terarah</p></div><div><span class="ds-caption">Subheading · 20 / 1.2</span><p class="ds-subheading">Mulai dari yang paling mungkin</p></div><div><span class="ds-caption">Body · 16 / 1.65</span><p>Rencana yang baik memberi ruang untuk belajar, beristirahat, dan menyesuaikan langkah.</p></div><div><span class="ds-caption">Label · 14 / 1.45</span><p class="ds-label">Langkah kecil berikutnya</p></div><div><span class="ds-caption">Caption · 13 / 1.65</span><p class="ds-caption">Waktu dan energi setiap orang dapat berbeda.</p></div><div><span class="ds-caption">Statistik · 32–40 · tabular</span><p class="ds-stat">25:00 <span class="sc-stat-caption ds-caption">contoh angka, bukan sesi aktif</span></p></div></div>
    `,
    )}

    ${section(
      'controls',
      '03',
      'Tindakan yang terasa jelas',
      'Hierarki yang tenang. Satu tindakan utama, dengan pilihan pendukung yang tetap mudah ditemukan.',
      `
      <div class="sc-demo-surface"><div class="sc-demo-row"><span class="sc-demo-label ds-caption">Variasi</span><div class="ds-actions">${actionButton('Mulai belajar', { icon: 'arrow-right' })}${actionButton('Lihat rencana', { variant: 'secondary' })}${actionButton('Kembali', { variant: 'ghost' })}${actionButton('Hapus contoh', { variant: 'danger', icon: 'trash-2' })}</div></div><div class="sc-demo-row"><span class="sc-demo-label ds-caption">State</span><div class="ds-actions">${ui.button({ label: 'Tidak tersedia', disabled: true })}${ui.button({ label: 'Menyimpan…', loading: true })}${ui.iconButton({ label: 'Tambah contoh', icon: 'plus', onClick: sampleAction('Contoh ditambahkan') })}${ui.iconButton({ label: 'Pengaturan contoh', icon: 'settings-2', variant: 'secondary', onClick: sampleAction('Contoh pengaturan') })}${ui.tooltip({ label: 'Tentang tombol', text: 'Target sentuh minimum 44 piksel. Tekan Escape untuk menyembunyikan tooltip.' })}</div></div><p class="ds-caption">Coba hover, klik, dan navigasi Tab untuk melihat state aktif serta indikator fokus.</p></div>
      <div class="sc-icon-strip">${iconNames.map((name) => `<span title="${name}">${icon(name)}</span>`).join('')}</div><p class="ds-caption sc-small-note">24 ikon outline Lucide lokal · 20 px · stroke konsisten · ikon aksi selalu memiliki nama aksesibel</p>
    `,
    )}

    ${section(
      'forms',
      '04',
      'Ruang untuk menuliskan niat',
      'Label yang jelas, pilihan yang eksplisit, dan pesan kesalahan yang membantu memperbaiki isian.',
      `
      <div class="ds-grid"><form id="demo-form" class="ds-card ds-stack" novalidate ${bindAction(
        'submit',
        function (event) {
          event.preventDefault();
          const title = this.elements.title,
            email = this.elements.email;
          ui.setFieldError(
            title,
            title.value.trim() ? '' : 'Tuliskan judul rencana terlebih dahulu.',
          );
          ui.setFieldError(
            email,
            email.value && email.validity.valid ? '' : 'Masukkan alamat email yang valid.',
          );
          if (!title.value.trim() || !email.value || !email.validity.valid) {
            (!title.value.trim() ? title : email).focus();
            return;
          }
          alert(
            'Contoh formulir valid',
            'success',
            'Isian tetap berada di halaman ini. Tidak ada request atau penyimpanan data.',
          );
        },
      )}><div><h3 class="ds-subheading">Niat belajar hari ini</h3><p class="ds-caption">Contoh formulir interaktif · tanpa penyimpanan</p></div>${ui.input({ id: 'demo-title', name: 'title', label: 'Judul rencana', placeholder: 'Misalnya, memahami satu konsep', required: true, help: 'Pilih langkah yang terasa realistis.' })}${ui.input({ id: 'demo-email', name: 'email', type: 'email', label: 'Email contoh', placeholder: 'nama@contoh.test', required: true, autocomplete: 'off' })}${ui.select(
        {
          id: 'demo-period',
          name: 'period',
          label: 'Waktu belajar',
          options: [
            ['afternoon', 'Sore'],
            ['evening', 'Malam'],
          ],
          value: 'evening',
        },
      )}${ui.textarea({ id: 'demo-notes', name: 'notes', label: 'Catatan', placeholder: 'Apa yang ingin kamu coba?', help: 'Coba isi formulir, lalu kirim dengan satu isian kosong.' })}${ui.button({ label: 'Uji validasi formulir', type: 'submit', icon: 'check' })}</form>
      <div class="ds-stack"><div class="ds-card ds-stack">${ui.input({ id: 'example-error', label: 'Contoh field bermasalah', value: '', error: 'Tuliskan judul agar mudah ditemukan kembali.' })}${ui.input({ id: 'example-disabled', label: 'Contoh field nonaktif', value: 'Tidak tersedia pada contoh ini', disabled: true })}${ui.input({ id: 'example-readonly', label: 'Contoh hanya baca', value: 'Ditentukan oleh pengelola', readOnly: true })}</div><div class="ds-card"><h3 class="ds-subheading">Pilihan dengan kendali penuh</h3>${ui.checkbox({ id: 'demo-share', name: 'share', label: 'Contoh pilihan berbagi', help: 'Hanya demonstrasi. Tidak mengubah izin pengguna.' })}<fieldset class="sc-fieldset"><legend class="ds-label">Contoh durasi pilihan</legend>${ui.radio({ id: 'demo-radio-1', name: 'demo-duration', label: 'Sesi singkat', value: 'short', checked: true })}${ui.radio({ id: 'demo-radio-2', name: 'demo-duration', label: 'Sesi lebih panjang', value: 'long' })}</fieldset>${ui.switchControl({ id: 'demo-switch', label: 'Contoh pengingat', help: 'Switch antarmuka, bukan notifikasi perangkat.' })}${ui.switchControl({ id: 'demo-switch-disabled', label: 'Pilihan nonaktif', disabled: true })}</div></div></div>
    `,
    )}

    ${section(
      'surfaces',
      '05',
      'Konten punya tempatnya',
      'Panel membantu mengelompokkan informasi. Ruang kosong tetap menjadi bagian dari desain.',
      `
      <div class="sc-card-grid">${ui.card({ title: 'Mulai dari satu halaman', description: 'Contoh kartu netral untuk informasi yang perlu dibaca dengan nyaman.', content: `<p class="ds-caption">SURFACE / WHITE</p>`, footer: actionButton('Coba tindakan', { variant: 'secondary', icon: 'book-open' }) })}${ui.card({ title: 'Ada ruang untuk bertumbuh', description: 'Sage menandai pilihan dan konteks pendukung tanpa mendominasi.', tone: 'sage', content: ui.badge({ label: 'Contoh pilihan', icon: 'check' }) })}${ui.card({ title: 'Langkah kecil tetap berarti', description: 'Honey memberi penekanan hangat pada satu pesan singkat.', tone: 'honey', content: `<p class="ds-caption">ACCENT / HONEY</p>` })}</div>
      <div class="sc-demo-surface sc-surface-details"><div><h3 class="ds-label">Badge & status</h3><div class="ds-actions">${ui.badge({ label: 'Pribadi' })}${ui.badge({ label: 'Selesai', tone: 'success', icon: 'circle-check' })}${ui.badge({ label: 'Menunggu', tone: 'warning', icon: 'clock' })}${ui.badge({ label: 'Perlu diperbaiki', tone: 'danger', icon: 'circle-alert' })}${ui.badge({ label: 'Informasi', tone: 'info', icon: 'info' })}</div></div><div><h3 class="ds-label">Avatar</h3><div class="ds-actions">${ui.avatar({ name: 'Alya Putri' })}${ui.avatar({ name: 'Guru BK' })}${ui.avatar({ name: 'Time to Study', size: 'large' })}<span class="ds-caption">Inisial dari label contoh;<br>bukan data akun.</span></div></div></div>
    `,
    )}

    ${section(
      'data',
      '06',
      'Informasi yang mudah dipahami',
      'Angka perlu konteks. Status, label, dan tindakan dapat dibaca tanpa bergantung pada warna.',
      `
      <div class="ds-grid"><div class="ds-card ds-stack"><h3 class="ds-subheading">Contoh progress</h3>${ui.progress({ label: 'Langkah pada contoh komponen', value: 3, max: 5, description: 'Nilai demonstrasi, bukan pencapaian pengguna.' })}${ui.progress({ label: 'Contoh belum dimulai', value: 0, max: 5 })}<ul class="ds-list">${ui.listItem({ title: 'Baca satu bagian', description: 'Contoh list item dengan avatar dan status.', leading: ui.avatar({ name: 'Alya Putri' }), trailing: ui.badge({ label: 'Contoh selesai', tone: 'success', icon: 'check' }) })}${ui.listItem({ title: 'Tuliskan satu ide', description: 'Aksi tetap dapat dijangkau pada layar kecil.', leading: icon('book-open'), trailing: ui.iconButton({ label: 'Buka contoh catatan', icon: 'arrow-right', variant: 'ghost', onClick: sampleAction('Contoh catatan dibuka') }) })}</ul></div><div class="ds-card"><h3 class="ds-subheading">Tabs yang menjaga isian</h3>${ui.tabs(
        {
          label: 'Contoh catatan',
          id: 'demo-tabs',
          items: [
            {
              id: 'write',
              label: 'Tulis',
              content: ui.textarea({
                id: 'tab-draft',
                label: 'Draft contoh',
                help: 'Isian tetap ada ketika kamu berpindah tab.',
              }),
            },
            {
              id: 'guide',
              label: 'Panduan',
              content:
                'Mulai dari satu ide yang ingin kamu ingat. Tab hanya mengubah panel yang terlihat, tanpa menggambar ulang isian.',
            },
            { id: 'locked', label: 'Nonaktif', disabled: true, content: '' },
          ],
        },
      )}</div></div>
      <div class="sc-table-example">${ui.table({
        caption: 'Contoh tabel komponen — bukan data siswa',
        columns: ['Aktivitas contoh', 'Kategori', 'Status', 'Aksi'],
        rows: [
          [
            'Membaca satu bagian',
            'Belajar',
            { html: ui.badge({ label: 'Selesai', tone: 'success', icon: 'check' }) },
            { html: actionButton('Detail bacaan', { variant: 'ghost' }) },
          ],
          [
            'Menuliskan rangkuman',
            'Catatan',
            { html: ui.badge({ label: 'Belum dimulai' }) },
            { html: actionButton('Detail rangkuman', { variant: 'ghost' }) },
          ],
          [
            'Meninjau langkah berikutnya',
            'Refleksi',
            { html: ui.badge({ label: 'Menunggu', tone: 'warning', icon: 'clock' }) },
            { html: actionButton('Detail refleksi', { variant: 'ghost' }) },
          ],
        ],
      })}</div><p class="ds-caption sc-small-note">Pada layar sempit, tabel dapat digulir di area berlabel. Semua kolom dan aksi tetap tersedia.</p>
    `,
    )}

    ${section(
      'feedback',
      '07',
      'Umpan balik yang membantu',
      'Keadaan kosong, proses memuat, dan kegagalan punya makna yang berbeda.',
      `
      <div class="sc-card-grid">${ui.card({ content: ui.emptyState({ title: 'Ruang untuk langkah pertama', description: 'Contoh empty state dengan ajakan yang jelas.', actions: actionButton('Coba tambah', { variant: 'secondary', icon: 'plus' }) }) })}${ui.card({ title: 'Contoh memuat', content: ui.loadingState({ label: 'Menyiapkan konten contoh…', lines: 4 }) })}${ui.card({ title: 'Contoh kegagalan', content: ui.errorState({ title: 'Konten belum dapat dimuat', description: 'Periksa koneksi, lalu coba lagi.', actions: ui.button({ label: 'Coba lagi', variant: 'secondary', onClick: sampleAction('Contoh percobaan ulang') }) }) })}</div>
      <div class="sc-notification-demo">${ui.notice({ title: 'Ini hanya ruang review', message: 'Showcase tidak membuat akun, mengirim pesan, atau mengubah data aplikasi.', tone: 'info' })}<div class="ds-actions">${ui.button({ label: 'Tampilkan toast sukses', variant: 'secondary', onClick: () => alert('Contoh tindakan berhasil', 'success', 'Toast tetap tersedia sampai kamu menutupnya.') })}${ui.button({ label: 'Tampilkan toast error', variant: 'ghost', onClick: () => alert('Contoh tindakan belum berhasil', 'danger', 'Tidak ada data yang hilang. Ini hanya demonstrasi.') })}</div></div>
    `,
    )}

    ${section(
      'interactions',
      '08',
      'Interaksi dengan kendali yang jelas',
      'Dialog, menu, dan tooltip dapat dipakai dengan pointer maupun keyboard.',
      `
      <div class="sc-demo-surface ds-grid"><div class="ds-stack"><h3 class="ds-subheading">Dialog & fokus</h3><p class="ds-muted">Fokus berpindah ke isian, tetap di dalam dialog, lalu kembali ke pemicunya saat ditutup.</p><div class="ds-actions">${ui.button({ label: 'Buka contoh dialog', icon: 'plus', onClick: demoDialog })}${ui.tooltip({ label: 'Petunjuk dialog', text: 'Gunakan Tab dan Shift+Tab untuk berpindah kontrol, atau Escape untuk menutup.' })}</div></div><div class="ds-stack"><h3 class="ds-subheading">Dropdown tindakan</h3><p class="ds-muted">Gunakan panah atas/bawah, Home/End, dan Escape. Klik di luar untuk menutup.</p><div>${ui.dropdown(
        {
          label: 'Tindakan contoh',
          id: 'demo-menu',
          items: [
            { label: 'Buka contoh', icon: 'book-open', onSelect: sampleAction('Contoh dibuka') },
            {
              label: 'Unduh contoh',
              icon: 'download',
              onSelect: sampleAction('Contoh tindakan unduh'),
            },
            { label: 'Tidak tersedia', disabled: true },
          ],
        },
      )}</div></div></div>
    `,
    )}

    ${section(
      'responsive',
      '09',
      'Tetap nyaman, di layar apa pun',
      'Komponen yang sama, komposisi yang menyesuaikan. Bukan rancangan application shell.',
      `
      <div class="sc-heading-example">${ui.pageHeading({ title: 'Contoh judul halaman', description: 'Deskripsi kontekstual dengan tindakan yang jelas.', eyebrow: 'Page heading', level: 3, actions: actionButton('Tindakan halaman', { variant: 'secondary', icon: 'plus' }) })}</div>
      <div class="sc-responsive-grid"><div class="sc-device sc-device--desktop"><div class="sc-device-label"><span>Komposisi lebar</span><span>Desktop</span></div><div class="sc-device-body"><div class="sc-mini-heading"><div><p class="ds-eyebrow">Contoh komposisi</p><h3 class="ds-subheading">Satu langkah hari ini</h3></div>${ui.iconButton({ label: 'Tambah contoh desktop', icon: 'plus', variant: 'secondary', onClick: sampleAction('Contoh desktop') })}</div>${ui.progress({ label: 'Progress demonstrasi', value: 2, max: 4 })}<ul class="ds-list">${ui.listItem({ title: 'Membaca tanpa terburu-buru', description: 'Contoh informasi pendukung.', leading: icon('book-open'), trailing: ui.badge({ label: 'Pribadi' }) })}</ul></div></div><div class="sc-device sc-device--mobile"><div class="sc-device-label"><span>Komposisi sempit</span><span>Mobile</span></div><div class="sc-device-body ds-stack"><p class="ds-eyebrow">Contoh komposisi</p><h3 class="ds-subheading">Mulai dengan yang kecil.</h3><p class="ds-muted">Konten dan tindakan tetap punya ruang.</p>${actionButton('Coba langkah berikutnya', { icon: 'arrow-right' })}</div></div></div>
    `,
    )}
    <footer class="sc-footer"><div><span class="sc-brand">${icon('leaf')}Time to Study</span><p class="ds-caption">Calm Productivity · Phase 02 / Design system</p></div><p class="ds-caption">Fondasi siap direview.<br>Application shell dan halaman existing belum dimigrasikan.</p><a href="#top" class="sc-text-link">Kembali ke atas ${icon('arrow-right')}</a></footer>
  </main><div id="demo-notifications" class="ds-notifications sc-toast-region" aria-live="polite" aria-atomic="false" aria-relevant="additions text" aria-label="Pemberitahuan contoh"></div>`;

const dispose = mountUI(root);
for (const item of root.querySelectorAll('[data-color-token]')) {
  item.textContent = getComputedStyle(root)
    .getPropertyValue(item.dataset.colorToken)
    .trim()
    .toUpperCase();
}
if (import.meta.hot) import.meta.hot.dispose(dispose);
