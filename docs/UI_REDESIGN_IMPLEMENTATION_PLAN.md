# Rencana Implementasi UI/UX — Calm Productivity

Rencana awal: 7 Desember 2026. Status 8 Desember 2026: **Phase 11 dan QA11-05 final technical/visual approved. Checkpoint `dd0a7ae` di remote dan working tree bersih terverifikasi saat entry Phase 12. Persiapan release/penyerahan lokal tersedia pada [laporan Phase 12](UI_REDESIGN_PHASE_12.md); hosted preview, pemeriksaan manual, final owner acceptance dan production release masih pending.**

Acuan: [master brief](TIME_TO_STUDY_UI_REDESIGN.md), [audit dan inventaris 38 view](UI_REDESIGN_AUDIT.md), [checklist dan acceptance criteria](UI_REDESIGN_CHECKLIST.md).

## 1. Sasaran dan aturan kerja

Time to Study merupakan **prototipe media digital Bimbingan dan Konseling untuk strategi belajar efektif bagi peserta didik SMA dalam lingkup tugas akademik**, bukan produk EdTech komersial. Redesign seluruh halaman existing mempertahankan **Calm Productivity sebagai identitas visual final**, dengan pengalaman yang tenang, natural, dan profesional untuk siswa, guru BK, dan admin pusat. Semua fitur dan fungsi existing harus tetap dapat dipakai dengan data aktual.

Acuan kesesuaian akademik adalah [proposal asli](<references/New_Revisi_Proposal_ASYURA NUR AGISHA_UTS_PTBK.pdf>) dan [HTML original](references/time-to-study.html). Inventaris aplikasi aktual menentukan fitur yang harus dipertahankan; acuan akademik tidak menjadi alasan menghapus fitur secara sepihak. [Status 54 kebutuhan](status-kebutuhan.md) tetap menjadi register perbedaan proposal dan implementasi, dengan tautan ke audit historis dan keputusan terbuka. Jika perubahan berikutnya menyentuh suatu kebutuhan, catat ID/sumber proposal, perilaku aktual, selisih, alasan/keputusan pemilik, bukti dan status tindak lanjut di register tersebut; jangan membuat audit atau register paralel.

Aturan yang berlaku pada setiap paket:

- Seluruh perubahan hanya di repository `frontend/`, tetap di branch `redesign/calm-productivity`. Pertahankan `main` sebagai production existing dan `backup/ui-live-v1` sebagai cadangan original. Jangan checkout, commit, push atau merge ke `main`, menghapus backup, force push atau rewrite history.
- Pertahankan [release policy](UI_REDESIGN_RELEASE_POLICY.md), [preview deployment terpisah](UI_REDESIGN_PREVIEW_DEPLOYMENT.md), dan [rollback runbook](UI_REDESIGN_ROLLBACK.md). Jangan mengubah konfigurasi deployment production. Visual approval bukan persetujuan production release; release memerlukan persetujuan eksplisit pemilik setelah seluruh hasil redesign disetujui.
- Backend, database/schema, API contract (endpoint/metode/payload), autentikasi/guard, permission, consent, storage key, validasi/domain, revision, hak sekolah/pemilik, algoritme fitur, timer, draft dan kedua model perencanaan tetap dipertahankan. Jangan membangun ulang backend atau mengganti framework.
- Jangan menambah fitur di luar kebutuhan proposal tanpa persetujuan, menghapus fitur existing secara sepihak, atau melakukan refactoring besar tanpa kebutuhan teknis yang jelas. Selisih proposal tidak otomatis menjadi pekerjaan fitur baru dalam redesign. Prioritaskan usability, stabilitas, aksesibilitas, keamanan data dan kesesuaian akademik; hindari overengineering serta refinement visual berulang tanpa temuan konkret.
- Riwayat otorisasi fase mengikuti instruksi pemilik; instruksi Phase 12 terakhir hanya mengizinkan release preparation dan academic handover. Tidak mengizinkan commit/push, deployment preview/resource hosted atau production release otomatis.
- `dev/preview-api.js` dan intersepsi API hanya untuk tes/preview development existing. Entry produksi tetap menggunakan layanan aktual; tidak ada fallback data sintetis saat error.
- Perubahan label/tata letak/semantik markup boleh; callback aksi existing tetap digunakan. Perbaikan state UI draft/fokus dibatasi presentasi dan dicatat secara eksplisit. Masalah domain di luar UI dibuat catatan terpisah.
- Tidak menambah dependency secara default. Bila kemudian diperlukan, dokumentasikan kebutuhan, alternatif, dampak bundle/lisensi, dan scope sebelum implementasi dependency itu.
- Jangan menciptakan fitur yang tidak ada: chat realtime, upload biner, reset password email, custom timer, auto-reminder janji/blok, spaced repetition, tracking baca, ranking, atau role owner baru.

## 2. Arsitektur UI yang direkomendasikan

### 2.1 Batas presentasi dan data

```text
styles/tokens.css (baru) + base/layout/feature CSS existing yang dimigrasi
                         ↓
components: primitives + navigation + modal/editor + feedback/footer
                         ↓
features/* dan pages/*: komposisi visual baru, callback/data source existing
                         ↓
app router/navigation/state + services + lib domain tetap menjadi kontrak
```

Tidak perlu layer framework, global state manager, atau router baru. Komponen tetap fungsi penghasil HTML yang mendaftarkan callback melalui `bindAction`, kemudian dimount lifecycle existing. `escapeHtml/safe` tetap membedakan teks dinamis dari markup terpercaya.

| Area          | Lokasi sasaran frontend                                                                          | Bentuk perubahan                                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Tema          | Baru `src/styles/tokens.css`; migrasi `base.css`, import awal di `index.css`                     | Token semantik untuk warna, tipografi, spacing, radius, elevasi, fokus, motion                                                  |
| Ikon          | Baru `src/components/icons.js` bila diperlukan                                                   | Helper outline SVG lokal dengan daftar ikon terbatas; dekoratif `aria-hidden`, ikon aksi punya nama di tombol                   |
| Primitives    | Evolusi `src/components/resource-ui.js`; modul kecil tambahan hanya saat dipakai lintas fitur    | Button/Field/Status/EmptyState; jangan membuat library abstrak besar sebelum kebutuhan nyata                                    |
| Navigasi      | `src/components/navigation.js`; metadata dapat diekstrak ke `src/components/navigation-items.js` | Satu daftar tujuan/peran/group/label/ikon; desktop, mobile, Menu dan subnav membaca daftar yang sama                            |
| Dialog/editor | `modal.js`, `editor.js`, `styles/feedback.css`                                                   | Lifecycle existing, dialog styles, accessible title, focus fallback, scroll lock, background isolation                          |
| Feedback      | `feedback.js`, `styles/responsive.css`/`feedback.css`                                            | Pending/saved/error/retry dan toast inline tetap; koordinasikan selector `.main`, `.auth .card`, `.modal .card`                 |
| Halaman       | File renderer pada inventaris audit                                                              | Susun ulang markup/kelas/copy; handlers dan request tetap                                                                       |
| Konten/aset   | `public/`, `features/guides/*`, opsional `scripts/build-docs.mjs`                                | Utamakan reuse SVG/PDF existing; jika visual materi diubah, generator dan output terkait harus konsisten, isi/path/kredit tetap |
| Pengujian     | `tests/frontend/`, `tests/e2e/` jika locator perlu beradaptasi                                   | Uji perilaku bermakna, jangan sekadar menyamakan snapshot dengan implementasi                                                   |

`services/api.js`, `sync.js`, mekanisme cache resource, `app/access.js`, auth-actions, `lib/study.js`, `lib/planning.js`, serta timer/reminder logic adalah area sensitif yang tidak direfactor hanya untuk kebutuhan visual. Pengerasan invalidasi akses/cache frontend yang diperlukan pada Phase 07.1 sudah diverifikasi dan dicatat dalam [laporan fase](UI_REDESIGN_PHASE_07_1.md#verifikasi-tambahan-sebelum-final-approval-akses-dan-cache); kontrak API, autentikasi dan permission existing tetap. File renderer yang mencampur markup dan handler boleh berubah pada bagian presentasi; review diff harus memastikan blok perilaku tetap.

### 2.2 Rancangan token dan tipografi

| Kelompok   | Nilai/rancangan                                                                                                                                                                                                        |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Permukaan  | `--color-canvas: #F7F7F2`, `--color-surface: #FFFFFF`                                                                                                                                                                  |
| Aksi utama | `--color-primary: #284E40`, hover `#203F34`, foreground putih                                                                                                                                                          |
| Aksen      | Sage `#DCE7D5`, honey `#F4DB8B`; foreground gelap, dipakai terbatas                                                                                                                                                    |
| Teks       | `#202923`, muted `#68746B` tanpa opacity tambahan pada teks kecil                                                                                                                                                      |
| Status     | Danger `#B42318`, success `#38634A`; warning/info menggunakan pasangan teks/latar yang diukur dan label eksplisit                                                                                                      |
| Batas      | Dekoratif `#E1E5DC`; token input-border dan focus-ring tersendiri yang cukup kontras                                                                                                                                   |
| Font       | Manrope heading; Plus Jakarta Sans body/UI; system sans-serif fallback. Utamakan aset lokal berlisensi sesuai bila disediakan; saat ini belum ada font lokal. Sumber/loading font ditetapkan sebelum pilot dan dicatat |
| Ukuran     | Body 14–16 px, secondary 13–14; heading halaman 28–32 desktop/24–28 mobile; section 18–20; hero 40–56 responsif                                                                                                        |
| Spacing    | 4/8/12/16/24/32/48/64 px; padding mobile 16 px                                                                                                                                                                         |
| Geometri   | Card 12–16 px; kontrol 8–12 px; sidebar 240–256 px; konten ±1200 px sesuai jenis halaman; area baca lebih sempit                                                                                                       |
| Motion     | Transisi pendek dan halus, tanpa bounce/lift dominan; reduced-motion tetap                                                                                                                                             |
| Interaksi  | Target sentuh sekitar/minimum target proyek 44 × 44 px; focus-visible, pressed, disabled, loading dan selected eksplisit                                                                                               |

Strategi CSS bertahap:

1. Definisikan token baru, lalu petakan alias warna lama (`--p/--p2/--pl/--t/--tl/--o/--ol/--y/--yl/--pk/--pkl/--bg/--card/--tx/--mu/--bd/--r/--sh`) supaya halaman yang belum dimigrasi tetap terbaca. Alias bukan desain final semua status.
2. Hapus gradient/blur/shadow literal pada fondasi dan markup pilot, lalu per keluarga halaman. Warna status dipetakan berdasarkan arti, bukan sekadar mengganti semua varian dengan hijau.
3. Pindahkan style layout/warna inline berulang ke class semantik. Inline untuk nilai data seperti lebar progress atau sudut timer boleh tetap setelah range/value tervalidasi existing.
4. Jaga urutan cascade tetap jelas; hindari menambahkan stylesheet override raksasa di akhir. Jangan memperkenalkan `!important` menyeluruh atau menyembunyikan overflow untuk menutupi layout rusak.
5. Hapus alias/selector lama hanya setelah tidak lagi digunakan oleh semua renderer/dialog. SVG materi dan PDF tidak mengikuti CSS global, sehingga diperiksa tersendiri.

### 2.3 Kontrak primitives minimum

| Pola        | Kontrak yang harus tersedia                                                                                        | Reuse existing                                                           |
| ----------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| Button      | Primary, secondary, ghost, danger, icon; type eksplisit; busy/disabled; nama aksesibel                             | `button()` dan `.btn`                                                    |
| Field       | ID unik, label terhubung, help/error melalui describedby, required/invalid, nilai dan FormData tetap               | `input()`, `select()`, textarea + password markup                        |
| Selection   | Radio/checkbox native, fieldset/legend, segmented control dengan state terpilih                                    | `.opt`, `.ck`, `.seg`                                                    |
| Layout      | PageHeader, Section/Panel, responsive Grid/Stack; satu h1 per view                                                 | `pageHeader()`, `.card`, utilities existing                              |
| Status/data | Badge dengan teks, Metric null=`—`, ProgressBar dengan angka/periode, Notice                                       | `metric()`, `notice()`, `.chip`, `.bar2`                                 |
| Async state | Loading, empty dengan tindakan relevan, error/retry, unavailable, suppressed, saving/saved                         | `resourceStatus()`, feedback existing; jangan mengganti error dengan nol |
| Dialog      | Label/title, close/Escape/backdrop, trap/return focus, scroll/inert, field error menjaga draft                     | `openModal()`, `openEditor()`                                            |
| Table/list  | Header bermakna, semua kolom/aksi dapat dijangkau, scroll lokal berlabel atau stacked view; pagination/filter utuh | `table()`, filters/pagination existing                                   |

## 3. Struktur informasi dan navigasi

Semua grouping di bawah adalah presentasi, bukan penggantian key view/URL/hak akses. Halaman informasi karya tetap melalui footer dan URL existing.

### 3.1 Desktop

| Role  | Kelompok         | Tujuan existing                                            |
| ----- | ---------------- | ---------------------------------------------------------- |
| Siswa | Utama            | `beranda`, `panduan`                                       |
| Siswa | Rencana Belajar  | `rencana`, `target-harian`                                 |
| Siswa | Fokus & Catatan  | `fokus`, `rangkum`                                         |
| Siswa | Perkembangan     | `kenali`, `capaian`, `refleksi`                            |
| Siswa | Pendampingan     | `hubungi`, `jadwal-bk`                                     |
| Siswa | Akun             | `privasi`; ID/EN, role/profil ringkas, Keluar              |
| Guru  | Utama            | `g-dasbor`, `g-kelas`                                      |
| Guru  | Layanan BK       | `g-masuk`, `g-jadwal`, `g-pengingat`, `g-refl`, `g-tl`     |
| Guru  | Konten           | `panduan`, `g-konten`, `g-pertanyaan`                      |
| Guru  | Rekap            | `g-kebutuhan` (data pengguna), `g-rekap` (Angket Proposal) |
| Guru  | Akun             | `g-akun`; ID/EN, Keluar                                    |
| Admin | Ringkasan        | `a-ringkasan`                                              |
| Admin | Sekolah & Akun   | `a-sekolah`, `a-siswa`, `a-pengguna`                       |
| Admin | Konten           | `a-materi`                                                 |
| Admin | Laporan & Sistem | `a-laporan`, `a-audit`, `a-panduan`; ID/EN, Keluar         |

Shell: sidebar putih dengan group title tenang, active sage, contextual header dengan judul dan identitas role, konten scroll normal, dan footer atribusi yang tetap terbaca. Jangan menambah menu profil kosong untuk siswa/admin.

### 3.2 Mobile/tablet

| Role  | Maksimum 5 item tetap                                                                                  | Isi Menu                                                                                                                                      |
| ----- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Siswa | Beranda → `beranda`; Rencana → `rencana`; Fokus → `fokus`; Perkembangan → `capaian`; Menu              | Seluruh 12 tujuan dikelompokkan; termasuk Target Harian, Panduan, Rangkum, Kenali, Refleksi, Konsultasi, Jadwal BK, Privasi; ID/EN dan Keluar |
| Guru  | Dasbor → `g-dasbor`; Kotak Masuk → `g-masuk`; Jadwal → `g-jadwal`; Tindak Lanjut → `g-tl`; Menu        | Seluruh 13 tujuan, termasuk Pengingat Manual, Panduan, kelas/konten/rekap/akun; ID/EN dan Keluar                                              |
| Admin | Ringkasan → `a-ringkasan`; Sekolah → `a-sekolah`; Pengguna → `a-pengguna`; Laporan → `a-laporan`; Menu | Seluruh 8 tujuan, termasuk Data Siswa, Materi, Audit, Panduan & Uji; ID/EN dan Keluar                                                         |

Ketentuan interaksi:

- Header mobile menampilkan konteks dan akses bahasa/profil/Menu yang bisa dijangkau keyboard. Bottom nav tidak scroll horizontal dan tidak memotong label menjadi kata pertama secara otomatis.
- `rencana/target-harian` memiliki subnav yang jelas; `kenali/capaian/refleksi` memiliki subnav Perkembangan. Semua tetap melakukan `navigate(view)` ke key existing.
- Active group konsisten: Target Harian menandai Rencana; Kenali/Refleksi menandai Perkembangan. Subview tetap punya nama aktif spesifik. Halaman sekunder dapat menandai Menu sesuai metadata.
- Membuka/menutup **Menu tidak memanggil `navigate()`** agar timer tidak berhenti hanya karena membuka navigasi. Memilih tujuan berbeda mengikuti `navigate()` existing dan tetap menghentikan timer seperti baseline.
- Safe-area bawah dan padding konten/footer dihitung dari tinggi nav; kontrol terakhir tidak tertutup. Dialog Menu menggunakan lifecycle fokus yang sama dengan modal, tanpa modal bertumpuk.
- Gunakan breakpoint yang dibuktikan oleh konten pada 1440/768/390; angka 860 existing dapat dievaluasi tanpa menghilangkan akses pada ukuran transisi.

## 4. Roadmap phase resmi

Roadmap berikut menggantikan penamaan paket kerja awal P0–P9, bukan menggabungkan atau menghapus phase. Rincian arsitektur dan spesifikasi halaman di dokumen ini tetap berlaku sepanjang sesuai scope yang disetujui. Setiap phase menghasilkan diff dan bukti yang dapat direview; daftar rencana bukan izin eksekusi atau production release.

### 4.1 Jejak phase awal

- **Phase 00 — referensi awal:** proposal dan HTML original dipertahankan. Tidak ditemukan laporan Phase 00 tersendiri pada repository; tidak mengarang pelaksanaan atau approval historis.
- **Phase 01 — Audit & Discovery:** [audit/inventaris](UI_REDESIGN_AUDIT.md), rencana dan checklist ini menjadi baseline historis; tidak diaudit ulang dalam penyelarasan scope.
- **Phase 02 — Calm Productivity Design System:** [design system](UI_DESIGN_SYSTEM.md) menjadi fondasi identitas visual yang disetujui.
- **Phase 03 — Application Shell** dan **Phase 04 — Student Dashboard:** masing-masing tetap phase tersendiri, dengan bukti pada [laporan bersama Phase 03 & 04](UI_REDESIGN_PHASE_03_04.md).
- **Phase 05 — Visual Refinement & Design Approval:** bukti pada [laporan Phase 05](UI_REDESIGN_PHASE_05.md).
- **Phase 06 — Public Pages & Authentication Redesign:** bukti pada [laporan Phase 06](UI_REDESIGN_PHASE_06.md), dengan mekanisme autentikasi existing dipertahankan.
- **Phase 07 — Student Workspace Redesign:** bukti pada [laporan Phase 07](UI_REDESIGN_PHASE_07.md); refinement yang diminta ditangani di Phase 07.1.

### 4.2 Phase saat ini sampai penyerahan akhir

| Phase (tetap terpisah)                           | Cakupan dan deliverable                                                                                                                                                                                                                                                                          | Gate / status                                                                                                                                                                                                                                                       |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Phase 07.1 — Student Workspace UX Refinement** | Refinement sebelas workspace siswa sesuai hasil review, termasuk draft, state data dan perlindungan akses/cache frontend; [laporan dan screenshot existing](UI_REDESIGN_PHASE_07_1.md) menjadi bukti.                                                                                            | **Technical dan final visual approval diterima.** Bukti tetap pada laporan Phase 07.1; instruksi pemilik mengizinkan Phase 08.                                                                                                                                      |
| **Phase 08 — Teacher & Admin Workspace**         | Redesign seluruh 13 tujuan guru BK dan delapan halaman admin existing: dashboard, kelas, inbox/detail/balasan, jadwal dan pengingat manual, shared/follow-up, tips/questions, kedua rekap, akun; sekolah, materi, laporan, audit dan checklist admin. Gunakan shared components existing.        | **Final visual approval Phase 08 dan 08.1 diterima** melalui instruksi Phase 09. Checkpoint `570823b` commit/push terverifikasi; bukti pada [laporan Phase 08](UI_REDESIGN_PHASE_08.md). Semua CRUD, scope, consent, revisi dan self-protection tetap.              |
| **Phase 09 — UI Components & Interaction**       | Konsolidasi penggunaan buttons, fields, tables/lists, tabs, dialogs, notices dan loading/empty/error/unavailable/success di halaman existing. Selesaikan inkonsistensi interaksi, validasi kontekstual, focus restoration dan keyboard tanpa membangun library/arsitektur baru.                  | **Final visual approval diterima** melalui instruksi Phase 10; checkpoint `2f3fe7d` commit/push diverifikasi. Bukti historis pada [laporan Phase 09](UI_REDESIGN_PHASE_09.md).                                                                                      |
| **Phase 10 — Responsive & Accessibility**        | Pemeriksaan dan perbaikan lintas halaman/peran pada desktop, tablet dan mobile: reflow, teks panjang/ID–EN/zoom, safe area, bottom nav, scroll, touch target, kontras, semantik, keyboard, pembaca layar dan reduced motion. Gunakan bukti viewport dan perangkat yang benar-benar diuji.        | **Final visual approval diterima** melalui instruksi Phase 11; checkpoint `e8618a5` terverifikasi pada remote. Bukti/pending manual historis pada [laporan Phase 10](UI_REDESIGN_PHASE_10.md).                                                                      |
| **Phase 11 — Quality Assurance**                 | Regresi menyeluruh seluruh route/fitur/role dan state data sesuai checklist; unit/browser/exporter yang relevan, production build dan local release check; verifikasi parity serta penutupan temuan. Integrasi server hanya pada lingkungan terisolasi yang diotorisasi.                         | QA frontend dan backend existing pada database testing lokal disposable; hasil final, permission/persistence, traceability dan pending checks pada [laporan Phase 11](UI_REDESIGN_PHASE_11.md). Menunggu final review pemilik; bukan izin release.                  |
| **Phase 12 — Final Release & Academic Handover** | Kandidat final untuk review pemilik, preview terpisah, release notes, panduan penggunaan, source/atribusi dan paket penyerahan existing; register perbedaan proposal–implementasi, hasil teknis, status/bukti evaluasi akademik, keterbatasan, serta rollback runbook yang siap sebelum release. | Setelah QA dan review seluruh hasil redesign. Ikuti release policy: **visual approval bukan production release approval**; deployment production hanya atas persetujuan eksplisit pemilik. Evaluasi akademik yang belum dilakukan tetap dilaporkan belum dilakukan. |

Phase 11 dan QA11-05 telah mendapat final technical/visual approval. Hasil backend disposable lokal dan fixture tetap terpisah pada laporan Phase 11. Phase 12 menyiapkan kandidat aplikasi `dd0a7ae`, build/check dan smoke dist lokal, panduan pengguna/akademik, perbandingan V1/V2 serta plan preview/rollback. Tidak ada source aplikasi berubah atau deployment dilakukan. Regresi fixture tidak menggantikan integrasi HTTPS hosted atau validasi akademik.

## 5. Spesifikasi per keluarga halaman

| Keluarga          | Urutan informasi/tindakan                                                                                                | Batas fungsi penting                                                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard siswa   | Nama/tanggal → next action berdasarkan task/keadaan akun → agenda hari ini → ringkasan 7 hari/menit total/balasan → tips | Jangan mencampur target resource ke metrik tasks lama; priority tetap helper existing; akun kosong diberi CTA tanpa angka simulasi |
| Perencanaan       | Pilih Rencana atau Target Harian → hari/tanggal → list/status/priority → tambah/edit → jadwal                            | Agenda hanyalah representasi data; tindakan tiap item memakai handler asal; blok waktu tidak menjanjikan alarm otomatis            |
| Fokus             | Mode → angka → start/pause/reset → total → checklist pendukung                                                           | Perilaku navigate/durasi/akumulasi tetap; hindari aria-live yang membacakan setiap detik                                           |
| Perkembangan      | Subnav → periode + nilai nyata → feedback → tindakan → izin share/agregasi bila relevan                                  | Tidak menambah streak/chart historis yang tidak didukung; threshold dan instrument tetap                                           |
| Catatan           | Form topik/isi/share → simpan → list catatan dengan status/hapus                                                         | Tidak menambah editor update tanpa alur aktual; konten pengguna tidak diterjemahkan otomatis                                       |
| Konsultasi/janji  | Pesan/riwayat atau daftar janji → detail/status → aksi → konteks privasi/reminder                                        | Satu balasan per pesan; perubahan janji menunggu persetujuan ulang; manual reminders bukan janji                                   |
| Guru management   | PageHeader + aksi → filter bila ada → list/table → detail/editor → feedback                                              | Tidak menambah assignment kasus, delete pertanyaan/kelas, atau hak materi admin                                                    |
| Admin             | Konteks sekolah/periode → toolbar → data → pagination → editor                                                           | Filter export sama; a-siswa read-only; null urgent bukan nol; audit tanpa teks sensitif                                            |
| Privasi           | Siapa melihat apa → riwayat consent jika didukung → cakupan hapus → konfirmasi                                           | Tidak mengubah default izin, janji anonimitas atau penghapusan yang tidak didukung                                                 |
| Panduan/informasi | Judul/deskripsi → konten/ilustrasi → langkah/contoh → lampiran/unduhan → kembali                                         | Semua 9 topik, ID/EN, PDF/TXT/path dan atribusi tetap; tidak mengarang completion                                                  |

## 6. Strategi verifikasi dan bukti review

### 6.1 Di setiap checkpoint

1. Periksa diff sebelum menjalankan: hanya `frontend/`, perubahan UI yang relevan, tidak ada handler/payload/role/storage key berubah.
2. Jalankan `npm.cmd test` dan `npm.cmd run build` pada checkpoint yang mengubah komponen bersama atau keluarga fitur selesai. Jangan menjalankan ulang tanpa perubahan/alasan baru.
3. Jalankan suite browser frontend pada checkpoint fitur yang bermakna. Untuk perubahan satu area, gunakan subset test relevan; suite penuh menjadi bagian Phase 11. Tambahkan pengujian perilaku hanya untuk gap penting: Menu/semua tujuan, draft jaringan lambat, fokus dialog, timer, dan izin. Hasil teknis Phase 07.1 yang diterima tetap menjadi bukti; jangan mengulangnya tanpa perubahan, regresi atau alasan teknis baru.
4. Simpan screenshot desktop 1440, tablet 768, mobile 390 sesuai direktori bukti masing-masing phase; sertakan role, view, bahasa, data source, dan state. Bukti yang sudah ada tetap dipertahankan. Screenshot review font final perlu memakai font berhasil dimuat serta satu pemeriksaan fallback.
5. Catat acceptance pass/fail/blocked, command/exit/count, screenshot/path, dan batas bukti; jangan menandai server integration lulus dari fixture.

### 6.2 Strategi backend nyata dalam batas pengguna

Suite `test:ui` yang ada membuat akun/sekolah/janji/data di PostgreSQL. **Jangan jalankan selama larangan perubahan database pada sesi ini berlaku**, termasuk menjalankan bootstrap atau `dev:e2e` yang menyiapkan schema baru. Tidak perlu mengubah backend untuk melakukan redesign.

Validasi tahap ini dan implementasi frontend dapat memakai fixture pengujian existing secara terisolasi; produksi tetap data nyata. Untuk membuktikan persistensi/otorisasi server setelah redesign, perlu eksekusi pada lingkungan uji terisolasi yang penggunaan mutasinya secara eksplisit diizinkan. Bila izin itu tidak ada, laporkan integrasi mutasi sebagai **belum diuji**, jangan mengklaim parity integrasi penuh. Pengujian read-only dengan akun yang tersedia dapat melengkapi, tetapi tidak menggantikan bukti CRUD lintas sesi.

### 6.3 Bukti yang diserahkan pada pilot dan akhir

- Daftar file berubah dan batas presentasi/kontrak yang diperiksa.
- Matriks 38 view dan surface shared per role, termasuk semua modal/empty/error/loading/unavailable/suppressed.
- Screenshot before/after representative dengan viewport/bahasa/sumber data yang sama.
- Hasil build/unit/browser/release, gap dan temuan existing terpisah dari regresi baru.
- Daftar fitur yang tetap tersedia, serta bukti nyata bila pengujian integrasi diizinkan.
- Temuan usability siswa/guru bila sudah dilakukan; tidak mengisi hasil manusia dengan asumsi.

### 6.4 Pemisahan bukti teknis dan evaluasi akademik

Gunakan [paket pengujian dan penilaian existing](pengujian/README.md) serta [panduan penyerahan](penyerahan/README.md), tanpa membuat dokumen evaluasi paralel.

| Jenis bukti           | Tujuan dan pelaksana                                                                                                          | Batas klaim / catatan yang disimpan                                                                                                                       |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pengujian teknis      | Pengembang/penguji memeriksa fungsi, regresi, build, akses, kompatibilitas, responsivitas dan aksesibilitas teknis            | Perintah, versi, tanggal, lingkungan, hasil aktual dan keterbatasan. Fixture tidak membuktikan integrasi server atau efektivitas belajar.                 |
| Validasi ahli materi  | Ahli BK menilai kesesuaian materi, bahasa, etika dan strategi belajar dengan proposal/instrumen yang disetujui                | Identitas/peran penilai sesuai ketentuan penelitian, instrumen, penilaian nyata, komentar dan tindak lanjut; bukan hasil build atau penilaian pengembang. |
| Validasi ahli media   | Ahli media menilai tampilan, navigasi, keterbacaan dan kelayakan media                                                        | Formulir/hasil penilaian nyata dan revisi; visual approval pemilik tidak otomatis menjadi validasi ahli media.                                            |
| Uji pengguna akademik | Peserta didik SMA serta pendamping sesuai rancangan penelitian mencoba aplikasi melalui prosedur dan persetujuan yang berlaku | Respons/observasi nyata, konteks/perangkat, metode dan keterbatasan; screenshot otomatis bukan respons pengguna.                                          |

Status evaluasi akademik mengikuti bukti pelaksanaan pada dokumen existing. Formulir kosong, alat analisis dan rencana uji bukan hasil evaluasi. Jangan membuat skor, respons, persetujuan, kategori kelayakan atau klaim efektivitas yang belum diperoleh. Kegiatan yang belum dilakukan dicatat **belum dilaksanakan/belum tersedia buktinya** pada penyerahan; build lulus tidak menutup kewajiban akademik tersebut. Penyelarasan ini tidak melakukan evaluasi akademik baru.

## 7. Kendali risiko dan urutan rollback

- Risiko utama R01–R14 pada audit menjadi daftar review wajib; fondasi dan shell terutama melindungi auth selector, lifecycle render/dialog, timer, dan reachability. Gunakan audit yang sudah ada, tanpa mengulang discovery menyeluruh.
- Sebelum memindahkan field ke dialog baru, pastikan query ID, FormData name, busy handling, dan focus/error tetap; jangan memisahkan visual dari callback secara serentak dalam satu rewrite besar.
- Untuk draft/filter hilang, reproduksi dengan transport tertunda terlebih dahulu. Pertahankan kebijakan akses/cache yang sudah diverifikasi pada Phase 07.1: data sementara hanya untuk konteks akun/role aktif dan kegagalan sementara yang diizinkan; denial/resource tidak tersedia membersihkan data terkait. Jangan mengembalikan snapshot akun lama atau menambah penyimpanan privat baru untuk kebutuhan visual.
- Hindari menggandakan render seluruh shell atau memasang ulang reminder/global listener. Buka Menu memakai state/overlay UI, bukan route baru.
- Jika paket memicu regresi, hentikan penyebaran ke halaman lain, koreksi diff paket tersebut, lalu ulangi cek relevan. Jangan reset repo/database atau menimpa perubahan pengguna. Revert hanya perubahan milik paket melalui patch terarah.
- Penghapusan palette/kelas legacy dilakukan setelah parity halaman; jangan menghapus konten/fitur karena dianggap tidak cocok visual.

## 8. Titik review yang diminta

1. **Sekarang:** final owner review [Phase 12](UI_REDESIGN_PHASE_12.md), panduan/paket akademik, perbandingan V1/V2 dan [checklist penerimaan](UI_REDESIGN_CHECKLIST.md#penerimaan-pemilik-phase-12).
2. **Setelah approval terpisah:** siapkan/aktifkan preview hosted yang target, database QA dan origin-nya telah diverifikasi; jalankan HTTPS/session smoke dan pemeriksaan manusia yang tersedia. Jangan membuat resource atau deployment sebelum approval.
3. **Production release:** hanya setelah kandidat, hasil hosted/manual, residual risks dan rollback artifact ditinjau serta pemilik menyetujui branch/target/tindakan release secara eksplisit. Evaluasi akademik tetap kegiatan terpisah.

Usulan font/ikon tidak membutuhkan pergantian framework atau dependency runtime. Keputusan tentang metode penelitian, klasifikasi urgensi, auto-reminder, reset password email, atau fitur domain baru tidak masuk redesign ini.

Pekerjaan saat ini berhenti pada persiapan lokal dan dokumentasi Phase 12 untuk final owner review. Development READY, technical release CONDITIONAL, owner acceptance PENDING OWNER APPROVAL dan academic evaluation readiness CONDITIONAL. Roadmap tidak digabung/dihapus; 07.1, 08.1 dan QA11-05 adalah refinement existing. Production belum dirilis; tidak ada Phase 12.1/13, commit, push, merge atau deployment otomatis.
