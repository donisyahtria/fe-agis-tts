# Phase 07 — Student Workspace Redesign

7 Desember 2026 · branch `redesign/calm-productivity` · baseline `b2b07775cf9a22815784279502cbc3a6c1ca5cc5`.

Phase 06 telah disetujui secara visual melalui instruksi Phase 07. Implementasi ini mencakup sebelas workspace siswa yang belum diredesign; dashboard tetap memakai hasil Phase 03–05. **Berhenti untuk visual review setelah Phase 07. Phase 08 belum dimulai. Persetujuan visual bukan izin production release.**

Acuan: [master brief](TIME_TO_STUDY_UI_REDESIGN.md), [audit 38 view](UI_REDESIGN_AUDIT.md), [implementation plan](UI_REDESIGN_IMPLEMENTATION_PLAN.md), [checklist](UI_REDESIGN_CHECKLIST.md), [design system](UI_DESIGN_SYSTEM.md), [Phase 03/04](UI_REDESIGN_PHASE_03_04.md), [Phase 05](UI_REDESIGN_PHASE_05.md), [Phase 06](UI_REDESIGN_PHASE_06.md), [release policy](UI_REDESIGN_RELEASE_POLICY.md), [rencana preview terpisah](UI_REDESIGN_PREVIEW_DEPLOYMENT.md), dan [rollback](UI_REDESIGN_ROLLBACK.md).

## Hasil dan inventaris view

Inventaris tetap **38 view unik**, termasuk **12 tujuan siswa**. Tidak ada route/API/auth/framework baru. URL internal aplikasi normal tetap mengikuti router existing; parameter `view` pada URL review di bawah hanya diproses entry development.

| View siswa      | Status                         | Komposisi dan subview yang dipertahankan                                                                                                                        |
| --------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `beranda`       | Dipertahankan dari Phase 03–05 | Dashboard, agenda/checklist, hero, progress dan shell tidak didesain ulang                                                                                      |
| `rencana`       | Redesigned                     | Daftar prioritas utama, checklist tujuh hari, komposer tugas di panel kedua, quick action menuju form, tujuan pekan, jadwal lima hari/dua periode, editor tugas |
| `target-harian` | Redesigned                     | Target tanggal pilihan, status selesai, editor target, jadwal fleksibel tujuh hari, editor blok, arsip dan editor evaluasi harian                               |
| `fokus`         | Redesigned                     | Stage Forest, ring berdasarkan detik aktual, timer besar, CTA Honey, fokus/rehat, checklist gangguan/lingkungan, dialog alarm                                   |
| `rangkum`       | Redesigned                     | Ruang menulis plain text, daftar rangkuman, status pribadi/dibagikan, simpan dan hapus                                                                          |
| `kenali`        | Redesigned                     | Enam pertanyaan legacy atau pertanyaan berversi dari layanan, opsi 1–4, feedback existing, izin agregasi V2                                                     |
| `capaian`       | Redesigned                     | Empat keadaan capaian, progress actual tujuh hari, daftar aktivitas, rekomendasi existing, menit fokus kumulatif                                                |
| `refleksi`      | Redesigned                     | Jurnal legacy tiga jawaban atau pertanyaan V2, jawaban versi sebelumnya, status tersimpan, izin berbagi dan agregasi terpisah                                   |
| `panduan`       | Redesigned untuk siswa         | Sembilan topik bernomor editorial, reader materi Phase 06, PDF/TXT, visual existing, lampiran/video/link, close control sticky                                  |
| `hubungi`       | Redesigned                     | Inbox riwayat pesan/balasan, komposer dengan quick action Tulis pesan, penjelasan pembaruan manual, pengingat BK pribadi dan akses jadwal bersama               |
| `jadwal-bk`     | Redesigned untuk siswa         | Agenda tanggal/jam/zona, guru/topik/status/link, ajukan/perubahan/batal, editor dan penjelasan persetujuan ulang                                                |
| `privasi`       | Redesigned                     | Identitas akun read-only, akses data, tautan pilihan berbagi, riwayat consent jika didukung, cakupan hapus dan konfirmasi existing                              |

Subnav menghubungkan perencana/target, kebiasaan/capaian/refleksi, dan konsultasi/jadwal. Key view, guard, bottom navigation, grouping sidebar, profil, bahasa, pengingat dan logout tetap memakai shell yang disetujui.

## Matriks feature parity

| Area                 | Sebelum                                                                                                | Sesudah / kontrak yang dipertahankan                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Tugas legacy         | Tujuan, prioritas penting/mendesak, date/time, alarm, add/edit/delete, checklist                       | Seluruh aksi tetap; `sortTasks`, `/student`, revision, `fired`, `done`, enum dan tanggal existing tetap                                    |
| Jadwal legacy        | Senin–Jumat, Sore/Malam                                                                                | Semua sepuluh sel tetap; mobile menjadi daftar hari, bukan tabel melebar                                                                   |
| Target harian        | Resource `/student/learning`, tanggal pilihan dan revision                                             | Tetap terpisah dari tugas legacy; create/edit/check/delete menggunakan endpoint dan revision asal                                          |
| Blok fleksibel       | Tujuh hari, start/end/activity/text, validasi start < end                                              | Tetap; tabel desktop menjadi baris bertumpuk berlabel di mobile, tanpa alarm otomatis baru                                                 |
| Evaluasi harian      | Identitas tanggal, worked/obstacle/next, arsip                                                         | Tetap; tanggal tujuan menentukan revisi evaluasi, tidak menimpa arsip tanggal lain                                                         |
| Fokus                | Mode 25/5, start/pause/resume melalui tombol existing, reset, deadline, navigate menghentikan interval | Algoritme tetap; DOM `tm/tg/ring/fm` dan `--deg` tetap. Ring memakai state actual, bukan animasi simulasi                                  |
| Rekaman fokus        | +25 hanya saat sesi fokus selesai; total kumulatif                                                     | Tetap; tidak menambahkan riwayat sesi, streak, konfigurasi durasi, atau persistence timer yang belum tersedia                              |
| Pengingat            | Suara, izin browser, preferensi existing, `fired`, tab terbuka                                         | Tetap; dialog siswa mendapat presentasi shared. Denied permission tetap mengikuti fallback suara existing                                  |
| Catatan              | Create/delete, isi plain text, share eksplisit                                                         | Tetap. **Edit rangkuman dan review/spaced repetition belum tersedia dalam implementasi existing**, sehingga tidak ditambahkan tombol palsu |
| Kebiasaan legacy     | Enam pertanyaan, empat opsi, validasi lengkap, threshold feedback >=3                                  | Instrumen, pilihan, scoring dan rekomendasi tetap; tidak ada diagnosis atau multi-step baru                                                |
| Kuesioner V2         | ID/version/revision, previousResponse, izin agregasi                                                   | Tetap, termasuk native validation, error/retry dan teks asli jawaban versi sebelumnya                                                      |
| Capaian              | `weeklyTasks` + `weeklyCompletion`, hari ini + enam sebelumnya, cabang rekomendasi 75%                 | Rumus/periode tetap; hanya presentasi periode kosong yang mengganti 0/0 dengan pesan dan CTA. Tugas tersedia tetapi belum selesai tetap 0% |
| Refleksi             | Legacy tiga jawaban minimal satu; V2 sesuai required server                                            | Tetap; share tidak dicentang otomatis, consent agregasi terpisah, snapshot pada pesan lama tidak diubah                                    |
| Konsultasi           | POST `/messages`, retry/idempotensi/double-click guard, satu balasan terkini, refresh manual           | Tetap; tidak menampilkan bubble real-time, online/typing/read receipt, atau polling baru                                                   |
| Pengingat BK pribadi | Add/delete topik/date/time di data siswa                                                               | Tetap terpisah dari janji bersama; tidak membuat booking atau video conference baru                                                        |
| Janji bersama        | Peserta berizin, date/time/link, status dan revision                                                   | Siswa tetap hanya ajukan/reschedule/cancel. Confirm/complete milik guru tidak ditambahkan untuk siswa                                      |
| Panduan              | Sembilan topik, dua bahasa, visual/langkah/contoh, PDF/TXT, attachment safe HTTP(S)                    | Sumber konten/aset/atribusi/exporter tetap. Reader siswa reuse presentasi Phase 06; reader guru tetap existing                             |
| Privasi              | Riwayat sesuai capability, scope server/cascade fallback, flush→DELETE→refresh, akun tetap             | Tetap. Pilihan share tidak dipindahkan atau diubah defaultnya. Hapus data tetap membutuhkan konfirmasi                                     |
| Akun siswa           | Identitas/profil, bahasa, pengingat, logout; tidak ada self-service edit profil/password siswa         | Akses existing tetap pada shell. Identitas read-only diperjelas di privasi; tidak membuat endpoint akun atau alur autentikasi baru         |
| Async/error          | Loading, unavailable, error/retry, revision conflict, status antrean simpan                            | Tetap; data gagal tidak digantikan fixture, empty state, atau statistik nol                                                                |

## Arsitektur presentasi dan draft

`student-workspace.js` menyediakan komposisi halaman, subnav, section, empty state, dialog siswa, serta state draft UI sementara. Primitives dan ikon tetap dari `components/ui/`; seluruh warna/font berasal dari tokens Phase 02. Styles baru dibatasi `.sw` dan `.sw-modal`; tidak mengganti CSS dashboard, public/auth, atau halaman guru/admin.

Setiap halaman memiliki susunan sesuai fungsi: agenda/panel komposer, timer immersive, list/editor catatan, jurnal lebar baca, pertanyaan berkelompok, capaian dengan progress aktual, dan inbox konsultasi. Tidak ditambahkan dependency, gradient dekoratif, bitmap eksternal, chart fiktif atau gamifikasi. Conic ring fokus merepresentasikan sisa waktu aktual yang memang diperbarui timer existing.

Draft hanya berada di memori tab, dengan identitas akun/sekolah dan key form eksplisit. Nilai teks, pilihan radio/select dan consent dipulihkan pada render bahasa, render ulang, atau kunjungan kembali ke view. Kuesioner dipisahkan berdasarkan jenis/version/revision agar draft versi lama tidak diterapkan pada versi baru. Pemulihan tidak men-dispatch `change`, tidak mengirim request, tidak mengubah data tersimpan, dan tidak menggunakan storage key baru.

Draft form dibuang pada titik commit sukses existing, pergantian akun/logout, atau penghapusan data yang berhasil. Reload/penutupan tab tidak mempertahankan draft. Editor existing tetap menjaga nilai saat validasi/request gagal; Batal/Escape menutup editor tanpa menyimpan, sesuai kontrak sebelumnya. Draft form tugas yang berada di halaman tidak terpengaruh pembukaan/penutupan editor tugas lain.

Dialog siswa menggunakan `openModal` existing dengan opsi opt-in: body scroll lock, root background inert, focus trap, Escape/backdrop, return focus, scroll internal, dan close control sticky. Default dialog guru/admin/publik tidak diubah. Bila pemicu hilang akibat render ulang, dialog siswa mengembalikan fokus ke heading utama. Alarm siswa tetap mengambil prioritas atas overlay shell melalui mekanisme existing; hanya presentasinya yang diarahkan ke dialog siswa.

Handler timer, task, note, refleksi, kuesioner, janji, privasi dan model learning tidak direfactor. Hook `discardStudentDraft` hanya membersihkan draft UI setelah commit existing. Pemeriksaan AST lokal membandingkan 29 fungsi dengan HEAD baseline setelah mengabaikan metadata lokasi/formatter dan hook cleanup draft: **29 identik**. Ini melengkapi pengujian perilaku; bukan pengganti uji integrasi backend.

## URL review lokal

Semua URL berikut memakai **DATA CONTOH** dalam adapter development terisolasi, tanpa request ke backend atau database. Entry aplikasi normal `/` tetap memakai API actual. `preview.html` tidak masuk build produksi.

| Halaman                      | URL                                                                                                        |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Dashboard yang dipertahankan | [Beranda](http://127.0.0.1:5174/preview.html?role=siswa&scenario=workspace&view=beranda)                   |
| Perencana & Alarm            | [Perencana](http://127.0.0.1:5174/preview.html?role=siswa&scenario=workspace&view=rencana)                 |
| Target Harian                | [Target dan evaluasi](http://127.0.0.1:5174/preview.html?role=siswa&scenario=workspace&view=target-harian) |
| Mode Fokus                   | [Fokus](http://127.0.0.1:5174/preview.html?role=siswa&scenario=workspace&view=fokus)                       |
| Rangkum & Ulang              | [Catatan](http://127.0.0.1:5174/preview.html?role=siswa&scenario=workspace&view=rangkum)                   |
| Kenali Kebiasaan             | [Kebiasaan V2](http://127.0.0.1:5174/preview.html?role=siswa&scenario=workspace&view=kenali)               |
| Pencapaian Mingguan          | [Capaian](http://127.0.0.1:5174/preview.html?role=siswa&scenario=workspace&view=capaian)                   |
| Refleksi Mingguan            | [Refleksi V2](http://127.0.0.1:5174/preview.html?role=siswa&scenario=workspace&view=refleksi)              |
| Panduan Belajar              | [Sembilan panduan](http://127.0.0.1:5174/preview.html?role=siswa&scenario=workspace&view=panduan)          |
| Hubungi Guru BK              | [Konsultasi](http://127.0.0.1:5174/preview.html?role=siswa&scenario=workspace&view=hubungi)                |
| Jadwal BK                    | [Jadwal bersama](http://127.0.0.1:5174/preview.html?role=siswa&scenario=workspace&view=jadwal-bk)          |
| Pengaturan & Privasi         | [Privasi](http://127.0.0.1:5174/preview.html?role=siswa&scenario=workspace&view=privasi)                   |
| Kebiasaan legacy             | [Enam pertanyaan](http://127.0.0.1:5174/preview.html?role=siswa&scenario=workspace-legacy&view=kenali)     |
| Refleksi legacy              | [Tiga jawaban](http://127.0.0.1:5174/preview.html?role=siswa&scenario=workspace-legacy&view=refleksi)      |
| Empty state                  | [Capaian kosong](http://127.0.0.1:5174/preview.html?role=siswa&scenario=workspace-empty&view=capaian)      |

Skenario `workspace-empty` dapat digunakan untuk view siswa lainnya. V2 fixture mengikuti pertanyaan yang disediakan adapter; jumlah pertanyaan tidak dipaksakan menjadi enam jika capability V2 aktif.

Jika server belum aktif, jalankan dari `frontend/`:

```powershell
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5174 --strictPort
```

**Smoke preview lokal: 15/15 URL terverifikasi**, banner data contoh tersedia, 0 pageerror dan 0 request API jaringan. Bukti: [preview-smoke.json](redesign-phase-07/preview-smoke.json).

Hosted preview belum diprovisioning. Kebutuhan origin backend dan database uji terpisah tetap mengikuti [rencana preview](UI_REDESIGN_PREVIEW_DEPLOYMENT.md). Tidak mengubah origin atau deployment production untuk kebutuhan review.

## Pengujian

Semua tes frontend memakai fixture terisolasi. Suite `test:ui` tidak dijalankan karena menulis database. Tidak menghapus assertion baseline. Semua pengujian akhir selesai tanpa kegagalan dan tanpa browser pageerror. Satu locator checklist berubah dari `.item` ke `.sw-check-row` dengan jumlah tujuh checkbox tetap diperiksa; nama tombol tutup header dibedakan dari tombol Tutup footer agar unduhan sembilan topik tetap diuji tanpa locator ambigu.

| Pemeriksaan                                                   | Hasil                                                                                                     |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Baseline sebelum implementasi                                 | **88/88 browser lulus**, exit 0, 2,7 menit                                                                |
| Tambahan Phase 07                                             | **28/28 lulus** pada checkpoint khusus siswa, exit 0, 2,2 menit; seluruh kasus ikut suite gabungan akhir  |
| Suite browser gabungan akhir, `npm.cmd run test:frontend`     | **116/116 lulus**, exit 0, 5,3 menit: 88 baseline + 28 Phase 07                                           |
| Unit test, `npm.cmd test`                                     | **8/8 lulus**, exit 0                                                                                     |
| Exporter, `python -m unittest discover -s tests -p test_*.py` | **2/2 lulus**, exit 0; repo sintetis temporary                                                            |
| Production build, `npm.cmd run build`                         | **Lulus**, 77 modul; JS 191,33 kB / gzip 65,86 kB; CSS 79,18 kB / gzip 15,48 kB; font/aset Phase 06 tetap |
| Local release, `npm.cmd run check:release`                    | **Lulus lokal**, exit 0; build/proxy/dokumen/materi, bukan cloud smoke                                    |
| Integrasi backend/DB/hosting nyata                            | Belum diuji; tidak melakukan mutasi data nyata                                                            |

Sesudah inspeksi screenshot akhir, dua penyempurnaan presentasi diterapkan: label target mobile memakai lebar penuh dengan aksi pada baris berikutnya, serta quick action ?Tulis pesan? memfokuskan komposer konsultasi. **10/10 tes terkait diulang dan lulus**, exit 0, 1,4 menit, mencakup sebelas view pada enam viewport ID/EN serta alur target/blok/konsultasi/empty. Build dan release check diperbarui; screenshot halaman terdampak diambil ulang.

Cakupan tambahan: sebelas view × enam viewport × ID/EN, label dan touch target, max width, bottom navigation/footer, task CRUD/priority/revision, pemisahan model learning, tanggal/evaluasi/validasi waktu, konflik 409, draft lintas view/bahasa/render/dialog/reload/logout, notes plain text/XSS/share, instrumen legacy dan V2/previousResponse, consent terpisah, empat keadaan capaian, konsultasi/pengingat, reschedule/link/status per role, riwayat/scope/konfirmasi hapus, denied notification, timer rehat/ring aktual, keyboard/dialog/inert/scroll/return focus, short viewport dan teks diperbesar, empty/loading/error/retry. Baseline tetap mencakup guard 38 view/tiga role, timer fokus +25, pause/reset/navigate, retry konsultasi dan seluruh materi/unduhan.

## Screenshot

Edge headless, font lokal selesai dimuat, reduced motion, data sintetis terisolasi. **38 gambar**: 36 viewport normal dan dua full-page terpisah. Screenshot di entry aplikasi normal dengan intersepsi API agar banner preview tidak mengubah komposisi. Gambar desktop/mobile utama memakai **viewport normal**, bukan full-page yang diperkecil.

| Halaman utama    | Desktop 1440×900                                       | Mobile 390×844                                       |
| ---------------- | ------------------------------------------------------ | ---------------------------------------------------- |
| Perencana        | [Desktop](redesign-phase-07/rencana-desktop.png)       | [Mobile](redesign-phase-07/rencana-mobile.png)       |
| Target Harian    | [Desktop](redesign-phase-07/target-harian-desktop.png) | [Mobile](redesign-phase-07/target-harian-mobile.png) |
| Fokus            | [Desktop](redesign-phase-07/fokus-desktop.png)         | [Mobile](redesign-phase-07/fokus-mobile.png)         |
| Rangkum & Ulang  | [Desktop](redesign-phase-07/rangkum-desktop.png)       | [Mobile](redesign-phase-07/rangkum-mobile.png)       |
| Kenali Kebiasaan | [Desktop](redesign-phase-07/kenali-desktop.png)        | [Mobile](redesign-phase-07/kenali-mobile.png)        |
| Pencapaian       | [Desktop](redesign-phase-07/capaian-desktop.png)       | [Mobile](redesign-phase-07/capaian-mobile.png)       |
| Refleksi         | [Desktop](redesign-phase-07/refleksi-desktop.png)      | [Mobile](redesign-phase-07/refleksi-mobile.png)      |
| Panduan          | [Desktop](redesign-phase-07/panduan-desktop.png)       | [Mobile](redesign-phase-07/panduan-mobile.png)       |
| Konsultasi       | [Desktop](redesign-phase-07/hubungi-desktop.png)       | [Mobile](redesign-phase-07/hubungi-mobile.png)       |
| Jadwal BK        | [Desktop](redesign-phase-07/jadwal-bk-desktop.png)     | [Mobile](redesign-phase-07/jadwal-bk-mobile.png)     |
| Privasi          | [Desktop](redesign-phase-07/privasi-desktop.png)       | [Mobile](redesign-phase-07/privasi-mobile.png)       |

Bukti tambahan: [tablet 768×1024](redesign-phase-07/planner-tablet.png), [desktop 1920×1080](redesign-phase-07/focus-wide.png), [1280×800](redesign-phase-07/daily-compact.png), [360×800](redesign-phase-07/reflection-small.png), [capaian kosong](redesign-phase-07/progress-empty.png), [catatan kosong](redesign-phase-07/notes-empty.png), [validation error](redesign-phase-07/daily-validation.png), [draft](redesign-phase-07/notes-draft.png), [privacy controls](redesign-phase-07/reflection-privacy.png), [reader panduan](redesign-phase-07/guides-reader.png), [refleksi legacy](redesign-phase-07/reflection-legacy.png), [kebiasaan legacy](redesign-phase-07/habits-legacy.png), [loading](redesign-phase-07/learning-loading.png), dan [error](redesign-phase-07/appointments-error.png). Full-page terpisah: [perencana mobile](redesign-phase-07/rencana-mobile-full.png) dan [refleksi mobile](redesign-phase-07/refleksi-mobile-full.png).

Reproduksi: `node scripts/capture-student-workspace.mjs` dengan Vite aktif pada port 5174. [Manifest](redesign-phase-07/manifest.json) mencatat nama, viewport, skenario dan sumber fixture.

## File yang berubah

Seluruh path relatif terhadap `frontend/`.

| File                                                  | Perubahan                                                                                    |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `src/components/student-workspace.js`                 | Baru: komposisi/subnav, dialog dan draft UI dengan scope akun/form                           |
| `src/styles/student-workspace.css`                    | Baru: sebelas workspace, responsive lists/forms, timer, reading layout dan dialog scoped     |
| `src/app/router.js`                                   | Mount presentasi siswa sesudah render; map/guard tetap                                       |
| `src/main.js`                                         | Import stylesheet siswa                                                                      |
| `src/features/planner/planner.js`                     | Agenda, checklist, form, prioritas, blok legacy dan editor existing                          |
| `src/features/learning/learning.js`                   | Target/agenda tujuh hari/arsip evaluasi dengan endpoint asal                                 |
| `src/features/focus/focus.js`                         | Markup immersive dan checklist; fungsi timer tetap                                           |
| `src/features/notes/notes.js`                         | Editor plain text/list/privacy; cleanup draft saat commit existing                           |
| `src/features/habits/habits.js`                       | Instrumen legacy dan feedback memakai presentasi baru                                        |
| `src/features/progress/progress.js`                   | Empat state capaian, progress dan aktivitas actual                                           |
| `src/features/reflections/reflections.js`             | Jurnal/consent siswa; renderer shared guru tetap                                             |
| `src/features/questions/questions.js`                 | Form siswa V2/previousResponse/consent/error; fungsi guru tetap                              |
| `src/features/consultations/student-consultations.js` | Inbox/komposer/pengingat pribadi; handler pesan tetap                                        |
| `src/features/appointments/appointments.js`           | Cabang agenda siswa; cabang guru dan handler existing tetap                                  |
| `src/features/privacy/privacy.js`                     | Identitas/consent/scope/destructive UI; cleanup draft setelah hapus berhasil                 |
| `src/features/guides/guides.js`                       | Cabang library dan reader siswa; guru tetap existing                                         |
| `src/features/guides/public-guide.js`                 | Reuse reader konten existing untuk dialog siswa secara opt-in                                |
| `src/features/reminders/reminders.js`                 | Presentasi alarm siswa opt-in; pemeriksaan waktu/suara/izin tetap                            |
| `src/components/modal.js`                             | Opsi background inert serta pemulihan state sebelumnya; default existing tetap               |
| `src/components/editor.js`                            | Dialog siswa opt-in; validation/FormData/busy/error/save tetap                               |
| `dev/student-workspace-fixture.js`                    | Baru: skenario review sintetis, DEV/tes saja                                                 |
| `dev/preview-entry.js`                                | View siswa dan skenario workspace/empty/legacy pada development                              |
| `tests/frontend/student-workspace.spec.js`            | Baru: 28 kasus regresi siswa terisolasi                                                      |
| `tests/frontend/shell-dashboard.spec.js`              | Locator checklist mengikuti markup baru, jumlah dan tujuan tetap                             |
| `scripts/capture-student-workspace.mjs`               | Baru: pengambilan screenshot fixture                                                         |
| `docs/redesign-phase-07/`                             | Screenshot dan manifest review                                                               |
| `docs/UI_REDESIGN_RELEASE_POLICY.md`                  | Pembaruan observasi read-only bahwa backup lokal kini tersedia; aturan release tidak berubah |
| `docs/UI_REDESIGN_PHASE_07.md`                        | Laporan implementasi ini                                                                     |

## Risiko, keterbatasan dan pekerjaan berikutnya

- Bukti fixture memverifikasi frontend, bukan keamanan server, konflik nyata lintas browser, cookie HTTPS, atau isolasi sekolah di backend. Integrasi nyata memerlukan lingkungan uji terpisah yang diotorisasi.
- Timer tetap in-memory berbasis tab/deadline existing. Reload/menutup tab tidak menyimpan sisa sesi. Background throttling, audio/perizinan OS, notifikasi ketika browser tertutup dan perangkat fisik tidak dijamin.
- Draft baru hanya memori tab; tidak ada autosave/localStorage/offline queue baru. Editor yang dibatalkan tetap mengikuti kontrak existing. Riwayat mingguan refleksi legacy, edit catatan, spaced repetition dan statistik sesi terperinci belum tersedia dan tidak dibuat dalam redesign.
- Konsultasi bukan real-time chat. Status inbox ditampilkan hanya jika data menyediakan status; tanpa status, label menunggu balasan/balasan tersedia mengikuti isi actual. Meeting access tetap link existing, bukan video call internal.
- Siswa tidak mempunyai form edit profil/password existing. Bahasa, profil read-only, pengingat dan logout tetap melalui shell; tidak menciptakan pengaturan akun tanpa backend.
- Materi visual lama dan atribusi dipertahankan. Penyesuaian identitas aset akademik memerlukan konsolidasi terpisah tanpa mengubah isi atau hak atribusi.
- Automated bounds/keyboard/text enlargement dan viewport pendek bukan pengganti uji keyboard virtual perangkat fisik, pembaca layar, browser lain, high contrast, maupun evaluasi siswa/guru sebenarnya.
- Halaman guru/admin tidak didesain ulang pada Phase 07. Komponen bersama diperiksa melalui baseline tiga role. Phase 08 menunggu persetujuan visual Phase 07.

Backlog Phase 06 untuk konsolidasi Phase 09/10: header publik mobile lebih ringkas; konsistensi Login/Masuk per bahasa; close control reader publik panjang; efisiensi navigasi section landing mobile; konsistensi aset materi legacy tanpa perubahan akademik/atribusi. Close sticky yang ditambahkan pada fase ini berlaku untuk dialog siswa; tampilan publik tidak didesain ulang.

Tidak ada commit/push/merge ke main, force push, perubahan backup, konfigurasi production, backend/database/API/auth, atau production deployment yang dilakukan dalam Phase 07. Final release tetap mengikuti persetujuan eksplisit pemilik dan runbook rollback. Pemeriksaan ref lokal read-only pada akhir fase menemukan `main` dan `backup/ui-live-v1` sama-sama menunjuk `16264ffb4992637bf07178f15ebcfa13d020cf2e`; keduanya tidak diubah. Temuan backup ini memperbarui observasi historis pada dokumen release policy; bukan bukti deployment yang sedang melayani traffic production.

## Acceptance fase ini

- [x] Sebelas workspace siswa dan seluruh cabang legacy/V2 yang tersedia mendapat komposisi baru.
- [x] Dashboard, shell dan public/auth yang disetujui dipertahankan.
- [x] Inventaris 12 tujuan siswa, feature parity, URL preview, screenshot dan batas kemampuan dicatat.
- [x] Dua model perencanaan, timer, instrumen, revision dan consent dipertahankan.
- [x] Regression suite akhir 116 browser, 8 unit, 2 exporter, build dan release check lokal lulus.
- [ ] Persetujuan visual pemilik Phase 07.
- [ ] Integrasi backend nyata pada lingkungan uji terisolasi yang diotorisasi.
