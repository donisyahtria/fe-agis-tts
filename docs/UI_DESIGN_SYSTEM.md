# Calm Productivity — UI Design System

> Phase 09: komponen aplikasi kini memakai bridge tokens, shared dialog frame, validasi/feedback dan alarm yang dikonsolidasikan secara proporsional. Lihat [laporan Phase 09](UI_REDESIGN_PHASE_09.md). `dialogFrame({title,body,actions,closeLabel,onClose,className,headingClass,actionsClass})` hanya renderer; engine modal/callback tetap milik pemanggil. Toast aplikasi tetap inline 2,5 detik, berbeda dari `notify()` showcase yang persisten. Catatan Phase 02 di bawah adalah histori, bukan status integrasi terkini.

> Pembaruan Phase 03/04: fondasi ini kini dipakai shell produksi dan pilot dashboard siswa. Font lokal dan ikon ikut bundle aplikasi; showcase/fixture tetap development-only. Pernyataan isolasi produksi di bawah mencatat kondisi **historis Phase 02**. Lihat [hasil integrasi dan pengujian Phase 03/04](UI_REDESIGN_PHASE_03_04.md). Varian tombol `honey` memakai token Honey/Text existing; `closeActiveDialog()` memungkinkan alarm/dialog lama mengambil prioritas atas overlay shell.

Phase 02 · 7 Desember 2026 · branch `redesign/calm-productivity`.

Fondasi design system dan showcase development tersedia. **Application shell, autentikasi, 38 view existing, dan styling global aplikasi belum dimigrasikan.** Phase 03 belum dimulai.

Sumber arah: [master brief](TIME_TO_STUDY_UI_REDESIGN.md), [audit](UI_REDESIGN_AUDIT.md), [implementation plan](UI_REDESIGN_IMPLEMENTATION_PLAN.md), dan [checklist](UI_REDESIGN_CHECKLIST.md). Lingkup Phase 02 yang disetujui pengguna memisahkan design system dari shell/pilot yang diusulkan pada rencana awal.

## Menjalankan dan mereview showcase

Dari direktori workspace:

```powershell
cd frontend
npm.cmd run dev
```

Buka **[http://localhost:5173/design-system.html](http://localhost:5173/design-system.html)**. Halaman ini tidak memerlukan backend, akun, login, database, atau kredensial. Development server tetap memakai konfigurasi Vite existing; tidak ada script/package baru yang wajib diinstal. Jika server Vite Anda sudah berjalan pada alamat tersebut, cukup buka URL showcase.

Suite browser memakai Vite `http://127.0.0.1:5174`; showcase juga dapat dibuka di `/design-system.html` pada server tersebut ketika aktif. Jangan membuka file HTML langsung melalui `file://`, karena ES modules dan aset diproses Vite.

Yang dapat dicoba:

- Tombol/ikon: hover, pressed, keyboard focus, disabled, dan loading.
- Form: kosongkan judul/email lalu uji validasi; lengkapi dan kirim kembali. Teks lain, checkbox, radio, dan switch tetap berada di DOM.
- Tabs: isi draft, pindah panel dengan klik atau panah/Home/End; kembali untuk memeriksa draft.
- Dialog: Tab/Shift+Tab, validasi, Batal, tombol tutup, klik backdrop, dan Escape; fokus kembali ke pemicu.
- Dropdown: Enter/Space atau ArrowDown/ArrowUp, Home/End, pilih aksi, Escape, Tab, dan klik di luar.
- Tooltip: hover/focus dan Escape. Informasi tooltip hanya pelengkap, bukan label utama.
- Toast: tampilkan sukses/error lalu tutup; tidak hilang otomatis sebelum selesai dibaca.
- Layar sempit: semua kontrol tersedia; tabel memakai scroll lokal berlabel; contoh komposisi desktop/mobile bukan application shell.

Seluruh isi diberi konteks **contoh komponen**. Menekan tombol tidak mengirim request API, menyimpan data, memulai timer, mengubah consent, atau mengaktifkan notifikasi perangkat.

## Arsitektur dan kompatibilitas transisi

```text
design-system.html                       entry khusus development
└── dev/design-system.js                  komposisi, contoh interaksi, DEV guard
    ├── dev/design-system.css             layout showcase saja
    ├── src/styles/ui-fonts.css           font lokal opsional
    ├── src/styles/ui.css
    │   └── src/styles/tokens.css         semantic tokens terpusat
    └── src/components/ui/
        ├── components.js                HTML renderers / field validation
        ├── interactions.js              mount, native dialog, toast
        ├── icons.js                     helper SVG
        └── lucide-icons.json            24 ikon lokal
```

Renderer stateless mengikuti pola string HTML + `bindAction()` existing. `mountUI()` menggunakan `mountEvents()` existing untuk callback, lalu memasang perilaku tabs/dropdown/tooltip. Tidak ada import dari `app/state`, router, auth, service HTTP, sync, timer, atau domain.

Class komponen memakai prefix **`ds-`**, layout showcase memakai **`sc-`**, dan token memakai **`--ds-`**. Root komponen harus mempunyai `.ds-root`. Token tidak mengganti `--p`, `--t`, `--bg`, atau variable legacy lainnya.

`src/main.js`, `src/styles/index.css`, `index.html`, router/guard/auth, dan seluruh renderer fitur existing tidak mengimpor design system baru pada Phase 02. Karena itu tidak ada migrasi global atau perubahan lifecycle draft/timer/revision. Tes isolasi juga mengimpor `ui.css` di halaman siswa fixture dan membandingkan warna, sidebar, serta state sebelum/sesudah.

Build Vite existing tetap hanya membangun entry produksi `index.html`. `design-system.html` bukan build input atau aset `public/`, dan entry showcase mempunyai `import.meta.env.DEV` guard. Tes memeriksa HTML, JS, dan daftar aset `dist/` agar showcase, font/ikon baru, dan transport fixture tidak masuk bundle produksi. Tidak ada route baru di router aplikasi maupun Vercel.

## Tokens

Semua nilai warna berada pada `src/styles/tokens.css`. Komponen baru memakai token, bukan literal warna. Nilai border **`#E3E7DE`** mengikuti instruksi Phase 02 terbaru; nilai brief awal `#E1E5DC` tidak dipakai sebagai token border baru.

| Token                                        | Nilai                 | Pemakaian                             |
| -------------------------------------------- | --------------------- | ------------------------------------- |
| `--ds-primary`                               | `#284E40`             | CTA, link, ikon, identitas            |
| `--ds-primary-hover` / `--ds-primary-active` | `#203F34` / `#183128` | Hover/pressed CTA                     |
| `--ds-on-primary`                            | `#FFFFFF`             | Teks/ikon di primary dan danger       |
| `--ds-sage` / `--ds-selected`                | `#DCE7D5`             | Aksen dan pilihan                     |
| `--ds-on-selected`                           | `#203F34`             | Teks pada pilihan                     |
| `--ds-honey`                                 | `#F4DB8B`             | Penekanan kecil, dengan teks gelap    |
| `--ds-canvas` / `--ds-surface`               | `#F7F7F2` / `#FFFFFF` | Latar dan panel                       |
| `--ds-text` / `--ds-muted`                   | `#202923` / `#68746B` | Teks utama/pendukung                  |
| `--ds-border`                                | `#E3E7DE`             | Garis dekoratif, bukan batas input    |
| `--ds-input-border`                          | `#7C887E`             | Batas kontrol yang memerlukan kontras |
| `--ds-focus` / `--ds-focus-gap`              | forest / white        | Ring 3 px dengan gap 4 px             |
| `--ds-hover` / `--ds-active`                 | `#EEF2E9` / `#E3EADC` | State permukaan secondary/ghost       |
| `--ds-disabled` / `--ds-on-disabled`         | `#E9ECE5` / `#59645C` | Kontrol nonaktif tanpa opacity teks   |
| `--ds-success` / `--ds-success-surface`      | `#38634A` / `#EAF2E8` | Konfirmasi/selesai                    |
| `--ds-warning` / `--ds-warning-surface`      | `#73530B` / `#FBF1D1` | Perlu perhatian                       |
| `--ds-danger` / `--ds-danger-surface`        | `#B42318` / `#FCEEEA` | Error/destructive                     |
| `--ds-danger-hover`                          | `#8E1C13`             | Hover/pressed danger                  |
| `--ds-info` / `--ds-info-surface`            | `#315968` / `#EAF1F3` | Informasi                             |
| `--ds-overlay`                               | `rgb(24 40 31 / 48%)` | Backdrop dialog                       |

Jangan menggunakan muted dengan opacity tambahan. Jangan memakai teks putih di honey/sage atau border dekoratif sebagai satu-satunya batas input. Status selalu mempunyai teks; ikon menambah pengenalan, tidak menggantikan label.

### Tipografi dan geometri

| Kelompok                       | Token / nilai                                                                                             |
| ------------------------------ | --------------------------------------------------------------------------------------------------------- |
| Heading/display                | `--ds-font-heading`: Manrope, system fallback; weight 700                                                 |
| Body/UI                        | `--ds-font-body`: Plus Jakarta Sans, system fallback; weight 400/500/600                                  |
| Display                        | `--ds-text-display`: 40–56 px responsif                                                                   |
| Page heading                   | `--ds-text-heading`: 24–32 px responsif                                                                   |
| Subheading/section             | `--ds-text-subheading`: 20 px                                                                             |
| Body / small / label / caption | 16 / 14 / 14 / 13 px                                                                                      |
| Statistik                      | `--ds-text-stat`: 32–40 px, tabular numbers                                                               |
| Line height                    | heading 1.2, body 1.65, label 1.45                                                                        |
| Spacing                        | `--ds-space-0/1/2/3/4/5/6/8/10/12/16/20`: 0/4/8/12/16/20/24/32/40/48/64/80 px                             |
| Radius                         | small 8, control 12, card 16 px; round hanya avatar/thumb                                                 |
| Border                         | 1 px; strong 2 px; focus 3 px                                                                             |
| Shadow                         | none, sm, overlay; warna netral 7%, tanpa shadow berwarna/gradient dekoratif                              |
| Lebar                          | container 1200, reading 680, sidebar 248 px (token untuk tahap berikutnya, belum shell)                   |
| Breakpoint                     | mobile 480, tablet 768, desktop 1024 px                                                                   |
| Z-index                        | base 0, sticky 10, dropdown 20, tooltip 30, notification 40, dialog 50; native dialog berada di top layer |
| Motion                         | fast 120, normal 180, slow 280 ms; spinner 1000 ms; easing terpusat                                       |
| Kontrol / ikon                 | target minimum 44 px; ikon 20 px, outline stroke 1.75                                                     |

Breakpoint custom properties mendokumentasikan kontrak dan dapat dibaca JavaScript. Media query menggunakan angka literal pasangan yang sama (479/767/1023 untuk max-width), karena `var()` tidak digunakan sebagai kondisi media. Layout showcase boleh memiliki ukuran ilustrasi/tabel khusus; angka tersebut bukan override spacing komponen produk.

`prefers-reduced-motion` menonaktifkan animation/transition pada subtree `.ds-root`, termasuk spinner; teks loading tetap terlihat. Font memakai `font-display: swap` dan fallback `system-ui`, `-apple-system`, `Segoe UI`, sans-serif.

## API komponen

Import renderer dari `src/components/ui/components.js`, interaksi dari `interactions.js`, dan ikon dari `icons.js`.

| Komponen / export                    | Opsi penting                                                                                                                                          | Perilaku/state                                                                                                  |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `button`, `iconButton`               | `label, variant, icon, type, disabled, loading, onClick, id, controls, expanded`                                                                      | primary/secondary/ghost/danger; native disabled; loading punya `aria-busy`; icon button memakai label aksesibel |
| `input`                              | `id, name, label, value, type, help, error, required, disabled, readOnly, placeholder, min/max, minLength/maxLength, pattern, autocomplete, onChange` | text/email/password/number/date/time/url/search/tel; label/help/error terkait ID                                |
| `textarea`                           | opsi field + `rows, maxLength`                                                                                                                        | Draft tetap native; resize vertikal                                                                             |
| `select`                             | opsi field + `options: [[value,label]], value, onChange`                                                                                              | Native select; value tidak diterjemahkan otomatis                                                               |
| `checkbox`, `radio`, `switchControl` | `id, name, label, help, value, checked, disabled, required, onChange`                                                                                 | Native input; switch memakai role switch; nama terpisah dari deskripsi                                          |
| `setFieldError`                      | `(controlElement, message)`                                                                                                                           | Update `aria-invalid`, role alert dan teks lokal; tidak render ulang form                                       |
| `card`                               | `title, description, content, footer, tone`                                                                                                           | surface/sage/honey; tidak semua konten harus card                                                               |
| `badge`                              | `label, tone, icon`                                                                                                                                   | neutral/success/warning/danger/info; label eksplisit                                                            |
| `tabs`                               | `label, id, items:[{id,label,content,disabled}], active`                                                                                              | Roving tabindex, ArrowLeft/Right, Home/End, panel tetap terpasang                                               |
| `progress`                           | `label, value, max, description`                                                                                                                      | Native progress dengan label dan angka; nilai dijepit 0–max                                                     |
| `avatar`                             | `name, size`                                                                                                                                          | Inisial maksimal dua kata, role img + nama; normal/large                                                        |
| `table`                              | `caption, columns, rows, emptyText`                                                                                                                   | Caption, th scope, scroll region bernama/focusable, empty row                                                   |
| `listItem`                           | `title, description, leading, trailing`                                                                                                               | `<li>`; pemanggil memasukkannya ke `<ul class="ds-list">`                                                       |
| `notice`                             | `title, message, tone, actions`                                                                                                                       | Notification inline; danger role alert, lainnya status                                                          |
| `emptyState`, `errorState`           | `title, description, actions` (+ icon untuk empty)                                                                                                    | Aksi disediakan pemanggil; tidak berpura-pura memuat/menyimpan                                                  |
| `loadingState`, `skeleton`           | `label, lines` / `lines`                                                                                                                              | Busy state, spinner + teks, skeleton dekoratif aria-hidden                                                      |
| `pageHeading`                        | `title, description, eyebrow, actions, level`                                                                                                         | Default h1; level 2/3 untuk komposisi contoh yang sudah punya h1                                                |
| `sectionHeading`                     | `title, description, number`                                                                                                                          | H2; nomor dekoratif opsional                                                                                    |
| `tooltip`                            | `label, text, icon`                                                                                                                                   | Accessible trigger; tampil saat hover/focus; Escape dismiss; informasi tetap supplemental                       |
| `dropdown`                           | `label, id, items:[{label,icon,disabled,onSelect}]`                                                                                                   | Menu button; keyboard/outside/selection dismissal                                                               |
| `mountUI`                            | `(container)` → cleanup function                                                                                                                      | Mount callbacks/interaksi; idempotent per container; cleanup listener document/root saat unmount                |
| `openDialog`                         | `{title,description,body,actions,closeLabel,initialFocus,returnFocus,fallbackFocus,onClose}`                                                          | Return `{element,close}`; native modal, focus management, scroll lock; satu dialog design system aktif          |
| `notify`                             | `(liveRegion,{title,message,tone,dismissLabel})` → remove function                                                                                    | Toast persisten/dismissible; tidak merebut fokus saat muncul; tutup kembali fokus ke pemicu yang masih ada      |
| `icon`, `iconNames`                  | `(name,{label?})` / daftar                                                                                                                            | SVG dekoratif default, optional role img; subset Lucide lokal                                                   |
| `uiId`                               | `(prefix)`                                                                                                                                            | ID unik sementara; gunakan ID eksplisit bila handler/FormData existing memerlukannya                            |

### Contoh renderer dan event existing

```js
import { button, input, textarea, setFieldError } from './components/ui/components.js';
import { mountUI } from './components/ui/interactions.js';
import { bindAction } from './lib/events.js';

// Jalankan sesudah container tersedia; callback save tetap milik fitur pemanggil.
container.classList.add('ds-root');
container.innerHTML = `<form id="example-form" novalidate ${bindAction(
  'submit',
  async function (event) {
    event.preventDefault();
    const title = this.elements.title;
    if (!title.value.trim()) {
      setFieldError(title, 'Tuliskan judul terlebih dahulu.');
      title.focus();
      return;
    }
    setFieldError(title, '');
    // Panggil handler existing di sini ketika halaman dimigrasikan pada tahap berikutnya.
  },
)}>
  ${input({ id: 'example-title', name: 'title', label: 'Judul', required: true })}
  ${textarea({ id: 'example-notes', name: 'notes', label: 'Catatan' })}
  ${button({ label: 'Simpan', type: 'submit' })}
</form>`;
const disposeUI = mountUI(container);
// Panggil disposeUI() saat container dibongkar.
```

Import `ui.css` dan opsional `ui-fonts.css` hanya pada entry/area yang memang dimigrasikan. Contoh di atas adalah panduan integrasi, bukan perubahan alur penyimpanan aplikasi pada Phase 02. Pada router existing, koordinasikan mount sesudah DOM masuk; jangan memanggil `resetBindings()` dari komponen karena itu milik router.

Setiap instance field/tab/menu harus memiliki ID unik. Label dan copy dinamis diterima sebagai parameter; pemanggil menyediakan teks ID/EN dari mekanisme bahasa existing. Tidak ada translator atau key penyimpanan baru di design system.

### Dialog dan notifikasi

```js
import { button, input } from './components/ui/components.js';
import { openDialog, notify } from './components/ui/interactions.js';

const dialog = openDialog({
  title: 'Judul dialog',
  body: input({ id: 'dialog-title', name: 'title', label: 'Judul' }),
  actions: button({ label: 'Batal', variant: 'secondary', onClick: () => dialog.close() }),
  initialFocus: '#dialog-title',
});

// Live region ini harus sudah terpasang di dalam .ds-root sebelum notify dipanggil:
// <div class="ds-notifications" aria-live="polite" aria-atomic="false"></div>
notify(region, { title: 'Pesan dari pemanggil', tone: 'info' });
```

Dialog memakai `showModal()` untuk top layer/background inert, dilengkapi penjaga batas Tab/Shift+Tab agar fokus berputar di antara kontrol dialog. Wrapper mengatur body scroll lock, close/backdrop/Escape, cleanup, serta return focus/fallback ke main jika pemicu dihapus. Form tidak dibangun ulang ketika error. Penempatan toast (inline/fixed) ditentukan pemanggil; fixed toast hanya layout showcase, bukan perubahan feedback aplikasi existing.

### Teks aman dan trusted markup

`label`, `title`, `description`, `message`, value, dan atribut field di-escape dengan helper existing `escapeHtml`. Parameter `content`, `body`, `footer`, `actions`, `leading`, `trailing`, serta cell tabel `{html: ...}` adalah **markup terpercaya dari renderer**, bukan teks mentah server/pengguna. Cell tabel berupa string biasa otomatis di-escape. Ikon hanya dipilih dari allowlist data SVG vendor; nama tak dikenal memakai ikon info.

API komponen tidak melakukan fetch, navigation, storage, consent, timer, atau penyimpanan. Handler fitur tetap bertanggung jawab atas validasi domain, pending/saved/error, izin, konflik revision, dan sumber data aktual.

## Font dan ikon lokal

- Manrope variable TTF: 164.700 byte; Plus Jakarta Sans variable TTF: 176.288 byte. Keduanya dimuat lokal dari `src/assets/fonts/`, tanpa CDN pada showcase.
- 24 ikon Lucide diambil dari rilis **0.468.0**, commit `f12b0de177fbc2a6795e99be065887e72b237123`; hanya path SVG yang dibutuhkan disertakan. Tidak ada paket UI/runtime dependency tambahan dan tidak ada perubahan lockfile.
- Sumber font dari repository [Google Fonts](https://github.com/google/fonts), ikon dari [Lucide](https://github.com/lucide-icons/lucide/tree/0.468.0). URL commit per aset dan hash raw sumber tersedia pada `src/assets/licenses/SOURCES.json`.
- Lisensi lengkap ikut disimpan; lihat [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md) dan `src/assets/licenses/`.

Untuk pengambilan ulang aset secara eksplisit (tidak diperlukan untuk dev/build/test biasa):

```powershell
python scripts/vendor-ui-assets.py
```

Script mengambil dari commit yang dicatat bila manifest tersedia. Ia mengunduh seluruh aset sebelum menulis, memeriksa bentuk font/SVG, serta mencatat SHA-256 raw source. Koneksi jaringan hanya diperlukan untuk perintah pembaruan/pengambilan ulang ini.

## Pengujian dan hasil

Perintah dari `frontend/`:

```powershell
npm.cmd test
python -m unittest discover -s tests -p test_*.py
npm.cmd run build
npm.cmd run check:release
npm.cmd run test:frontend
```

Build dijalankan sebelum suite browser karena tes isolasi produksi membaca hasil `dist/`. Suite frontend berisi **26 test existing yang tidak diubah** dan **12 test baru** di `tests/frontend/design-system.spec.js`.

| Pemeriksaan                   | Hasil akhir Phase 02                                                                                                                                                                             |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 8 unit test existing          | Lulus 8/8                                                                                                                                                                                        |
| 2 tes exporter existing       | Lulus 2/2; repo sintetis temp, bukan arsip/kredensial proyek                                                                                                                                     |
| Production build              | Lulus; 59 modul; nama/hash dan ukuran aset aplikasi sama dengan baseline Phase 01                                                                                                                |
| Local release check           | Lulus; bukan cloud deployment check                                                                                                                                                              |
| 26 browser frontend existing  | Lulus 26/26; assertion/file tes existing tetap                                                                                                                                                   |
| 12 browser design system baru | Suite gabungan **38/38**, exit 0, 3,3 menit; sesudah perbaikan final, seluruh **12/12** tes UI diulang dan lulus (52,5 detik), termasuk batas Tab, kontras CTA aktual, dan posisi tooltip mobile |
| Format file Phase 02          | Lulus pemeriksaan Prettier pada file Phase 02                                                                                                                                                    |
| Backend E2E / database nyata  | Tidak dijalankan; tetap di luar batas pekerjaan                                                                                                                                                  |

Cakupan tes baru:

1. Rendering 1440/768/390/320 px, font lokal benar-benar loaded, tidak ada API request/pageerror/overflow dokumen, label kontrol, nama tombol dan target 44 px. Kontras CTA berbentuk link diperiksa pada computed style elemen aktual untuk menangkap kesalahan cascade.
2. Validasi form tanpa kehilangan draft atau pilihan checkbox/radio/switch; error terhubung kontrol dan dapat diperbaiki.
3. Roving keyboard tabs, skip disabled tab, Home/End dan draft tetap.
4. Dropdown keyboard/selection/outside/Escape, tooltip focus/Escape dan batas horizontal mobile, toast dismiss.
5. Native dialog focus initial/return, Tab/Shift+Tab berputar di batas kontrol, latar inert, invalid draft, close/reopen/backdrop, ukuran mobile dan scroll lock.
6. **24 pasangan warna**: 20 pasangan teks diuji ≥4,5:1 dan 4 pasangan control/focus ≥3:1. Muted/canvas sekitar 4,55:1; jangan menambahkan opacity.
7. Reduced motion, escaping teks/atribut, serta fallback focus ketika trigger dialog sudah dihapus.
8. Isolasi CSS/state legacy dan pengecualian showcase/font/ikon/fixture dari production bundle.

Hasil ini pengujian teknis frontend terisolasi, bukan sertifikasi WCAG seluruh produk atau verifikasi server. Tidak ada assertion existing yang dihapus atau dilonggarkan.

## Screenshot

Artefak dibuat dari Edge headless dengan font lokal termuat, tanpa data backend:

- [Showcase desktop — 1440 px, seluruh halaman](design-system/showcase-desktop.png)
- [Showcase mobile — 390 px, seluruh halaman](design-system/showcase-mobile.png)
- [Dialog desktop](design-system/dialog-desktop.png)
- [Dialog mobile](design-system/dialog-mobile.png)

Screenshot dihasilkan ulang oleh test design system pada run berikutnya. Periksa pada zoom asli karena gambar seluruh halaman cukup panjang. File ini adalah bukti review, bukan baseline pixel-diff yang menggantikan pengujian perilaku.

## Daftar file Phase 02

| Status | File / kelompok                                                                                          | Tujuan                                                 |
| ------ | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Baru   | `src/styles/tokens.css`                                                                                  | Centralized semantic tokens                            |
| Baru   | `src/styles/ui.css`                                                                                      | Component styles, state, responsive dan reduced motion |
| Baru   | `src/styles/ui-fonts.css`                                                                                | Optional local font-face                               |
| Baru   | `src/components/ui/components.js`                                                                        | Seluruh renderers primitives/data/state/heading        |
| Baru   | `src/components/ui/interactions.js`                                                                      | Mount lifecycle, native dialog dan toast               |
| Baru   | `src/components/ui/icons.js`, `lucide-icons.json`                                                        | Local Lucide subset                                    |
| Baru   | `src/assets/fonts/Manrope.ttf`, `PlusJakartaSans.ttf`                                                    | Font variable lokal                                    |
| Baru   | `src/assets/licenses/manrope-OFL.txt`, `plus-jakarta-sans-OFL.txt`, `lucide-LICENSE.txt`, `SOURCES.json` | Lisensi dan provenance                                 |
| Baru   | `design-system.html`, `dev/design-system.js`, `dev/design-system.css`                                    | Showcase development terpisah                          |
| Baru   | `scripts/vendor-ui-assets.py`                                                                            | Pengambilan ulang aset pinned secara eksplisit         |
| Baru   | `tests/frontend/design-system.spec.js`                                                                   | 12 tes baru                                            |
| Baru   | `docs/UI_DESIGN_SYSTEM.md`, 4 PNG `docs/design-system/`                                                  | Panduan, hasil dan screenshot                          |
| Diubah | `THIRD_PARTY_NOTICES.md`                                                                                 | Tambahan atribusi font/ikon                            |

Tiga dokumen Phase 01 sudah berada dalam working tree sebelum Phase 02 dan tidak diubah. Artefak `dist/` dan `test-results/` tetap ignored. Tidak ada perubahan `package.json`, lockfile, Vite/Playwright config, entry produksi, auth/API, business logic, atau file backend.

## Batas dan risiko yang masih ada

- Design system sengaja opt-in. Kekurangan UI existing yang ditemukan pada audit tetap ada sampai halaman dimigrasikan pada tahap berikutnya; warna baru belum mengganti tema aplikasi.
- Dialog baru memerlukan dukungan native `<dialog>.showModal()`, `inert` browser, dan CSS modern. Pengujian otomatis memakai Edge; Safari/iOS, Firefox, forced colors, pembaca layar fisik, zoom 200%, dan perangkat sentuh nyata belum diverifikasi pada Phase 02. Fallback font tersedia, tetapi pengujian ini berfokus pada font lokal loaded.
- Dialog design system dan modal legacy belum disatukan. Jangan menumpuk keduanya saat integrasi berikutnya; adapter/migrasi modal adalah pekerjaan terpisah yang perlu mempertahankan lifecycle fitur.
- `mountUI` harus dipanggil sesudah markup masuk DOM dan cleanup saat container dibongkar. Nama/ID eksplisit serta trusted markup harus dikelola konsisten oleh renderer pemanggil.
- Breakpoint CSS memakai literal pasangan token; perubahan breakpoint harus menjaga nilai dokumentasi dan media query tetap sama.
- Tabel memilih scroll lokal agar seluruh kolom tetap utuh. Pola stacked list untuk kebutuhan halaman tertentu belum menjadi migrasi halaman pada tahap ini.
- Ukuran dua font TTF sekitar 333 KiB total sebelum kompresi; tidak masuk build produksi sekarang. Optimasi WOFF2/subset dapat dipertimbangkan saat font dipakai produksi, dengan menjaga lisensi dan karakter ID/EN.
- Validasi server, persetujuan nyata, persistensi, konflik dua akun/sekolah dan timer/reminder domain tidak diubah atau diuji melalui database aktual di tahap ini. Suite frontend existing hanya memakai fixture terisolasi.

**Batas akhir:** Phase 02 berhenti pada design system, dokumentasi, showcase, screenshot, dan pengujian. Tidak melanjutkan ke Phase 03 Application Shell tanpa persetujuan pengguna.
