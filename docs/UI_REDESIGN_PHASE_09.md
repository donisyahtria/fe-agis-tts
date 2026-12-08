# Phase 09 — UI Components & Interaction

8 Desember 2026 · `redesign/calm-productivity` · checkpoint masuk `570823b9d77078f84a746da70ac222d91ab1fb51`.

**Status: Phase 09 mendapat final visual approval melalui instruksi Phase 10, tanpa Phase 09.1. Checkpoint `2f3fe7d` commit/push diverifikasi sebelum Phase 10. Bukti berikutnya pada [laporan Phase 10](UI_REDESIGN_PHASE_10.md).** Hasil di bawah tetap catatan historis Phase 09, bukan pengujian ulang.

## Gerbang masuk dan sumber acuan

Instruksi Phase 09 menyatakan final visual approval Phase 08 dan 08.1. Sebelum menulis source, pemeriksaan menemukan working tree bersih dan commit `570823b` berjudul `feat: complete phase 08 and 08.1 teacher and admin workspace redesign`. `git ls-remote --heads origin redesign/calm-productivity` memverifikasi hash remote sama dengan HEAD lokal, bukan hanya remote-tracking. Pemeriksaan remote bersifat read-only; agen tidak commit/push checkpoint tersebut.

Acuan: [master brief](TIME_TO_STUDY_UI_REDESIGN.md), [inventaris audit existing](UI_REDESIGN_AUDIT.md), [roadmap](UI_REDESIGN_IMPLEMENTATION_PLAN.md), [checklist](UI_REDESIGN_CHECKLIST.md), [design system](UI_DESIGN_SYSTEM.md), [Phase 07.1](UI_REDESIGN_PHASE_07_1.md), [Phase 08/08.1](UI_REDESIGN_PHASE_08.md), [release policy](UI_REDESIGN_RELEASE_POLICY.md), [preview policy](UI_REDESIGN_PREVIEW_DEPLOYMENT.md), [rollback](UI_REDESIGN_ROLLBACK.md), [register proposal](status-kebutuhan.md), [proposal asli](<references/New_Revisi_Proposal_ASYURA NUR AGISHA_UTS_PTBK.pdf>) dan [HTML original](references/time-to-study.html).

Pemeriksaan terarah pada komponen/renderer/style/event/lifecycle terkait, tanpa audit menyeluruh ulang. Time to Study tetap prototipe akademik media digital BK strategi belajar efektif SMA. Tidak ada fitur, instrumen atau evaluasi akademik baru. Forest, Sage, Honey, Cream, Ink, Manrope, Plus Jakarta Sans dan komposisi halaman yang disetujui tetap.

## Inventaris relevan dan keputusan konsolidasi

| Area / modul existing | Inkonsistensi atau risiko | Keputusan |
| --- | --- | --- |
| `ui/components.js`, `ui.css`, tokens dan ikon outline lokal | Fondasi shared sudah mencakup button/field/choice/badge/table/status/tabs/dialog, termasuk Honey; tidak perlu design system baru. | Pakai kembali. Tambah hanya renderer stateless `dialogFrame` untuk heading, close dan actions; callback dan engine modal disediakan pemanggil. |
| `resource-ui.js` dan tombol `.btn` pada siswa/staff | Base button terduplikasi; hover secondary staff menjadi Forest, disabled/pending dan input invalid tidak selalu konsisten lintas wrapper. | Stylesheet bridge `component-consistency.css` memakai tokens untuk base/secondary/destructive/disabled/pressed/focus. Hapus base block button yang duplikat di stylesheet siswa/staff. Varian Sage staff tetap kontekstual; Honey Mode Fokus tidak diganti Forest. Native controls dan markup/callback existing dipertahankan. |
| `studentDialog`, `staffDialog`, `publicDialog` | Markup heading/close terulang; dialog publik belum memiliki close icon header/inert background seperti dialog workspace. | Gunakan frame bersama; class, initial focus, scroll lock, actions dan wrapper masing-masing tetap. Publik mendapat close icon berlabel ID/EN dan background inert. |
| `modal.js` dan native `openDialog` | Modal legacy masih memiliki backdrop ungu/blur/animasi; engine memiliki kebutuhan berbeda. | Netralisasi backdrop/permukaan/animasi legacy melalui tokens. Engine low-level tidak diganti. Modal shell/native top layer tetap terpisah dari editor/reader existing. |
| `editor.js`, `student-validation.js` | Staff editor belum mendapat field-level native validation; pesan pilih sekolah/kelas tidak terasosiasi; pending hanya disabled. Callback lama berpotensi menutup dialog baru bila editor sudah ditutup/berganti akses. | Pakai adapter validasi existing lintas role dengan alias generik. ID pesan unik, reuse pesan saat invalid berulang, aria-invalid/describedby, fokus field/form sesuai konteks. Pesan dan aturan existing tetap. Tambah aria-busy mengikuti await save dan gunakan access-context guard existing sebelum menampilkan hasil editor. Tidak mengubah save callback atau payload. |
| `feedback.js` / toast dan sync status | Toast teks tanpa semantic tone; stringifikasi error menghilangkan marker staleResponse; teks SVG dapat mengganggu adapter validasi yang membandingkan pesan tepat. | Pertahankan satu inline toast, mount ulang saat rerender dan lifetime 2,5 detik. Tambah ikon dekoratif serta success/info/warning/error eksplisit. Pesan memakai textContent, whitespace ikon tidak masuk teks pesan. Error object diteruskan agar respons obsolete tidak membuat toast. Pending/saved/error sync status tetap dari service existing; retry memakai callback yang sama, ditambah aria-busy dan styling shared. |
| Public/auth draft presentation | Password ikut disalin ke snapshot field; kebutuhan existing mempertahankan input ketika bahasa, tab dan resource rerender. | Password tidak masuk snapshot draft/serialisasi/storage. Pertahankan node input password native pada form login/daftar dalam konteks auth yang sama; node dibuang saat meninggalkan role/view auth. Tidak menyalin nilai password. Fokus kontrol dan caret tetap di konteksnya. Seluruh baseline autentikasi dipertahankan. |
| `resourceStatus`, notices, empty/error helpers | Loading belum punya busy presentation; alert resource tanpa ikon; beberapa legacy warna berbeda. | Loading notice berikon dan aria-busy, error role alert dan retry existing. Shared tokens/typography untuk notices dan feedback; resource data/cache/permission tidak diganti. Empty hanya setelah GET sukses kosong, bukan saat error/loading. |
| Alarm/reminder | Guru memakai emoji besar, modal legacy dan tombol OK Indonesia saat mode EN; siswa sudah punya dialog sendiri. | Gunakan frame/ikon clock lokal, waktu/konteks dari argumen actual handler, pesan keterbatasan browser dan tombol OK ID/EN. Actions, audio, Notification permission, interval/fired/save/date/time tetap. Tidak ada push/service worker/kalender baru. |
| Status, tabel, list dan filter | Komposisi sudah direview pada Phase 08.1. Class status lama memiliki arti kontekstual; tidak aman memetakan ulang semuanya berdasarkan warna. | Pertahankan label/domain dan semantic tokens yang sudah benar. Responsive kartu pengguna, tabel kelas tablet, pagination, filter explicit submit/applied summary dan draft tidak diganti. Tidak menambah status/klasifikasi atau auto-search. |
| Navigation, contextual tabs, ID/EN, back dan icon-only actions | Shell/grouping/active routes sudah diterima; fokus harus konsisten, reduced motion anchor publik masih smooth. | Shared focus ring, transition tokens/reduced motion. Anchor publik memakai auto saat reduced motion. Route, grouping, language callback, tabs/focus/back, ikon refresh dan touch geometry shell tetap. |

## Komponen yang sengaja tetap terpisah

- **Native `confirm()`** untuk delete/deactivation/cancel tetap synchronous dengan pesan, keputusan dan callback existing. Tidak diganti custom asynchronous confirmation yang memerlukan penulisan ulang mutasi.
- **`openDialog()` native** tetap untuk overlay shell, profil, dropdown/guide zoom sesuai lifecycle existing. **`openModal()` legacy adapter** tetap untuk form/reader/alarm. Keduanya berbagi token dan framing saat sesuai, bukan dipaksa menjadi satu engine.
- **Guide reader dan zoom** mempertahankan isi, lampiran, PDF/TXT, scroll dan fokus berantai. Simbol akademik/ilustrasi tidak dihapus. Tidak ada restrukturisasi materi atau hak edit baru.
- **DS `notify()` showcase** tetap persisten/dismissible sesuai kontraknya. **Toast aplikasi** tetap inline, satu instance dan 2,5 detik. Ini dua kebutuhan existing berbeda; tidak ditambahkan notification store atau sistem baru.
- **Field dan form** tetap native. Public auth, formulir siswa, staff filter dan editor punya kontrak draft/submit berbeda; yang disamakan adalah presentasi dan adapter validasi yang memang kompatibel.
- **Selected/toggle/status** mempertahankan native checked/aria-pressed/aria-current dan teks. Sage dan Honey tidak disamakan dengan disabled; tidak ada klasifikasi otomatis, ranking atau diagnosis.

## Feature parity, privasi dan bukti source

Semua 38 route, ketiga role, public/auth, kedua model planner, timer, consent, scoring, revision, permissions, eksport dan data source tetap. Perubahan `auth-actions.js` hanya meneruskan Error object ke feedback; alur login/daftar, validasi, role, cookie dan request tidak berubah. Perubahan `resources.js` hanya parameter presentasi loading notice; cache, invalidasi, write/download contract tidak diubah.

Pemeriksaan AST terhadap checkpoint membuktikan **`playAlarmSound`, `enableNotifications`, `startReminders` identik**. `src/features/focus/focus.js`, `services/api.js`, `access-state.js` dan `sync.js` tidak berubah. Interval tetap 15 detik; audio oscillator/gain/durasi nada, tanggal/jam lokal, fired dan antrean simpan tetap. Notifikasi browser tidak diminta ulang oleh alarm.

Editor menolak penyajian completion bila form lama sudah terlepas atau konteks akses berubah: hasil lama tidak menutup modal konteks baru, menampilkan sukses palsu atau mengembalikan data terlindungi. Feedback dibersihkan ketika identity/session berubah dan toast terkait resource dibersihkan pada penolakan akses. Snapshot read-only, 401/403/404/410, invalidasi cache, late response, independent consent, masking refleksi, self-protection admin dan download guard tetap mengandalkan mekanisme existing. UI hiding tetap bukan otorisasi server.

Pesan sukses semantik diberikan setelah operasi server terkonfirmasi pada editor, akun, balasan/pesan, jawaban, privacy clear dan hapus lampiran. Catatan/pengingat siswa yang masuk antrean tampil sebagai **menunggu penyimpanan**, tidak mengklaim request selesai. Materi akademik dan aturan validasi tidak diubah. Register P04 mencatat perbaikan label/alarm ID/EN yang benar-benar dilakukan, bukan klaim semua terjemahan atau evaluasi akademik selesai.

Password tetap hanya berada pada kontrol input native yang sedang diedit atau tab auth pasangannya dalam konteks role yang sama; tidak menjadi salinan string pada draft Map, localStorage, sessionStorage atau request di luar submit existing. Node kontrol tidak digunakan lintas role/keluar halaman auth. Nilai field lain, checkbox consent dan state reveal password tetap sesuai baseline.

## Pengujian

| Pemeriksaan | Hasil |
| --- | --- |
| Targeted interaction regression | **13/13 lulus**, exit 0, server Vite baru. |
| Seluruh browser regression | **223/223 lulus**, exit 0, 8,6 menit = baseline 210 + 13 tambahan, termasuk seluruh 22 access-cache regression. Log lokal `test-results/phase-09-regression-final.log`. Tidak ada file/assertion baseline diubah, skip atau retry tambahan. |
| Unit | **8/8 lulus**, `npm.cmd test`. |
| Exporter | **2/2 lulus**, `python -m unittest discover -s tests -p test_*.py`; temp sintetis, bukan database. |
| Production build | **Lulus**, 84 modul, JS 227,88 kB / gzip 77,82; CSS 102,64 kB / gzip 19,42. |
| Local release check | **Lulus**: build, proxy, tujuh diagram dan 18 lembar dua bahasa. Bukan verifikasi cloud atau release approval. |
| Capture visual | **12 PNG**, manifest sumber/viewport; tidak ada document overflow/pageerror pada capture. |
| Source preservation | AST reminder/audio/permission/interval identik; timer/API/access-state/sync tidak berubah. |

Tambahan tes mencakup framing/close/scroll lock/inert/focus loop/return public-siswa-guru, pending save dan duplicate-submit gate, native/contextual validation tanpa duplikasi error, completion editor konteks lama, semantic feedback/escaping/lifetime/rerender, identity/resource cleanup, loading/error/retry/empty, password tanpa snapshot string, alarm kedua role termasuk empat nada/Notification/fired/write payload, Honey/disabled/reduced motion.

Tes alarm menetapkan timezone **Asia/Jakarta** dan clock terisolasi: 10:00 UTC tampil 17:00 lokal. Waktu aplikasi tidak diubah agar menyesuaikan tes. Lifetime toast diuji dengan clock terkendali, bukan asumsi kecepatan eksekusi mesin.

Run awal menemukan tiga regresi presentasi (password/tab, fokus reveal pada respons terlambat, pencocokan pesan karena whitespace SVG); diperbaiki dan ketiga baseline lulus kembali tanpa mengubah assertion. Pemeriksaan feedback rerender memakai server baru karena HMR dapat memberi URL modul bertimestamp yang berbeda dari dynamic import fixture. Full suite final memakai source beku dan Vite baru; tidak menambah retry, skip atau melonggarkan timeout/assertion baseline.

## File berubah

| Kelompok | File / perubahan |
| --- | --- |
| Shared framing/controls | `src/components/ui/components.js`, `student-workspace.js`, `staff-workspace.js`, `public-shell.js`: frame, public inert/close, native auth field retention/focus, reduced-motion anchor. |
| Feedback/validation/editor | `src/components/feedback.js`, `student-validation.js`, `editor.js`, `resource-ui.js`: semantic feedback, native errors, busy/access guard dan loading notice. |
| Shared styles | Baru `src/styles/component-consistency.css`; `feedback.css`, `student-workspace.css`, `staff-workspace.css`, `src/main.js`. Tidak mengubah brand tokens atau komposisi halaman. |
| Alarm | `src/features/reminders/reminders.js`: hanya presentasi triggerSystemAlert/import frame. Tiga fungsi domain/permission/audio identik AST. |
| Call site feedback | `src/features/account/account.js`, `admin/admin-materials.js`, `admin/admin-pages.js`, `appointments/appointments.js`, `auth/auth-actions.js`, `consultations/student-consultations.js`, `consultations/teacher-consultations.js`, `learning/learning.js`, `notes/notes.js`, `privacy/privacy.js`, `questions/questions.js`: Error object/tone dan dua label antrean; callback/payload tetap. |
| Resource state presentation | `src/services/resources.js`: loading notice saja. |
| Bukti development | Baru `tests/frontend/component-interactions.spec.js`, `scripts/capture-phase-09.mjs`, `docs/redesign-phase-09/*`. Tidak ada entry/route showcase production baru. |
| Dokumentasi | Laporan ini; status approval/roadmap/checklist/design system/Phase 08 dan register P04 existing diperbarui. Tidak membuat audit atau register paralel. |

## Screenshot dan preview

Semua screenshot memakai fixture sintetis terisolasi atau showcase development existing, bukan data pengguna nyata. Script capture menunggu font dan transisi yang finite; spinner tidak menghentikan capture. Screenshot pending berasal dari request fixture yang sengaja ditahan, error dari GET 503, empty dari GET 200 kosong. Tidak ada fallback fixture dalam production.

| Bukti | Screenshot |
| --- | --- |
| Shared button variants existing | [Buttons](redesign-phase-09/shared-buttons.png) |
| Shared form, choices dan error/readonly/disabled | [Form states](redesign-phase-09/shared-form-states.png) |
| Native staff field errors dan shared modal | [Validation](redesign-phase-09/editor-validation.png) |
| Pending save sebenarnya pada fixture | [Pending](redesign-phase-09/editor-pending.png) |
| Confirmed success inline | [Success](redesign-phase-09/feedback-success.png) |
| Semantic error component example | [Error feedback](redesign-phase-09/feedback-error.png) |
| Initial loading dengan busy indicator | [Loading](redesign-phase-09/resource-loading.png) |
| Service failure dan retry | [Error state](redesign-phase-09/resource-error.png) |
| Successful empty result setelah retry | [Empty state](redesign-phase-09/resource-empty.png) |
| Alarm Guru BK | [Guru](redesign-phase-09/alarm-guru.png) |
| Alarm Siswa | [Siswa](redesign-phase-09/alarm-siswa.png) |
| Menu mobile dan active route existing | [Navigation](redesign-phase-09/navigation-menu.png) |

[Manifest](redesign-phase-09/manifest.json). Ulangi bila perlu: `node scripts/capture-phase-09.mjs` dengan Vite lokal 5173. Tidak perlu mengulang screenshot seluruh halaman.

Preview lokal:

- [Shared showcase](http://localhost:5173/design-system.html).
- [Guru BK](http://localhost:5173/preview.html?role=guru&scenario=workspace&view=g-dasbor).
- [Administrator](http://localhost:5173/preview.html?role=admin&scenario=workspace&view=a-pengguna).
- [Siswa](http://localhost:5173/preview.html?role=siswa&view=fokus).

Preview adalah development-only. Tidak ditambahkan menu/entry produksi, deployment, service worker, push, kalender, dependency atau component framework.

## Temuan Phase 10/11 dan batas bukti

- Phase 10 tetap: perangkat fisik/keyboard virtual iOS/Android, kompatibilitas browser, screen reader, pembesaran teks, touch/safe area dan audit responsive menyeluruh. Regresi viewport/fokus yang lulus di sini bukan penyelesaian Phase 10.
- Pesan native HTML validation mengikuti locale browser; contoh Chromium berbahasa Inggris dapat menampilkan kalimat native Inggris pada UI ID. Domain/custom validation dan label aplikasi memakai sistem ID/EN existing. Telaah browser/screen reader/terjemahan menyeluruh tetap tugas berikutnya, bukan perubahan aturan validasi di sini.
- Phase 11 tetap: backend/API/permission server nyata, persistence DB, integrasi HTTPS, alur lintas perangkat, unduhan nyata dan readiness environment. Test transport fixture tidak mengesahkan server-side authorization atau cloud.
- Penolakan pindah role/sekolah akun yang mempunyai data tetap ditentukan backend. Native confirm tetap memerlukan pemeriksaan perangkat/browser; Batal pada editor menutup UI sesuai existing, bukan klaim membatalkan request server yang terlanjur dikirim.
- Tidak ditemukan kebutuhan perubahan domain/backend untuk konsolidasi ini. Perbedaan akademik/proposal existing tetap pada register; validasi ahli materi, ahli media dan uji pengguna akademik belum dilaksanakan oleh pekerjaan ini dan tidak diberi hasil fiktif.

Hanya frontend pada branch redesign. Main, backup, production configuration dan release/rollback policy tetap; tidak ada commit, push, merge atau deployment oleh agen. **Berhenti setelah verifikasi final Phase 09 untuk review pemilik; jangan memulai Phase 10.** Visual approval bukan izin production release.


## Acceptance dan titik berhenti

- [x] Konsolidasi komponen dan interaksi relevan dilakukan dengan tokens/identitas serta komposisi halaman existing.
- [x] Alarm/reminder, feedback, pending, validasi, fokus dan late-context completion diperiksa tanpa mengubah domain/timer/permission/API.
- [x] Seluruh 223 browser, 8 unit, 2 exporter, production build dan local release check lulus.
- [x] Inventaris/keputusan, feature parity, daftar file, 12 screenshot/manifest, preview lokal serta batas Phase 10/11 terdokumentasi.
- [x] Backend working tree bersih; HEAD frontend tetap `570823b9d77078f84a746da70ac222d91ab1fb51`. Ref lokal main dan backup tetap `16264ffb4992637bf07178f15ebcfa13d020cf2e`. Tidak ada commit/push/merge/deployment atau perubahan production configuration oleh agen.
- [x] Final review dan approval pemilik untuk Phase 09, diterima melalui instruksi Phase 10 (tanpa Phase 09.1).

Titik berhenti di atas adalah catatan penyerahan historis Phase 09. Instruksi pemilik berikutnya mengizinkan Phase 10 setelah checkpoint `2f3fe7d` diverifikasi; bukti dan titik review terkini pada [laporan Phase 10](UI_REDESIGN_PHASE_10.md). Tidak ada persetujuan production release.
