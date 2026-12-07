# Phase 03 & 04 — Application Shell dan Dashboard Siswa

7 Desember 2026 · `redesign/calm-productivity` · Vite + JavaScript ES Modules.

Application shell tiga role dan dashboard siswa telah diimplementasikan dengan design system Phase 02. **Berhenti pada pilot ini; Phase 05 menunggu persetujuan visual.** Backend, database, API, autentikasi, guard, dependency dan lockfile tidak diubah. Tidak ada commit, merge ke main, atau deployment.

## Review lokal

Server review: **[Dashboard berisi data contoh](http://127.0.0.1:5174/preview.html?role=siswa&scenario=calm)**. Halaman menampilkan banner pratinjau; seluruh API ditangani adapter development dalam memori, tanpa koneksi database. Angka 75 menit dan 50% pada skenario tersebut adalah **fixture review**, bukan data pengguna atau fallback produksi. Data hilang saat reload.

- [Dashboard kosong](http://127.0.0.1:5174/preview.html?role=siswa&scenario=empty).
- [Shell guru BK](http://127.0.0.1:5174/preview.html?role=guru).
- [Shell admin](http://127.0.0.1:5174/preview.html?role=admin).
- [Aplikasi dengan API aktual](http://127.0.0.1:5174/): membutuhkan backend existing dan login siswa; dashboard menjadi halaman awal setelah login. Jalur ini tidak diisi fixture.

Jika server belum berjalan, dari `frontend/`:

```powershell
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5174 --strictPort
```

Untuk review, periksa keseimbangan komposisi desktop, keterbacaan ponsel, kepadatan sidebar, area Forest/Honey, dan urutan aktivitas. Coba checkbox tugas, link perencana, ID/EN, collapse sidebar, profil, serta Menu mobile. Link review di atas khusus Vite development; entry preview dan transport fixture tidak termasuk build produksi.

## Implementasi visual

| Area               | Hasil                                                                                                                                  |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| Identitas          | Forest, Cream, White, Sage, Honey; Manrope dan Plus Jakarta Sans lokal; 24 outline icons Phase 02 tetap                                |
| Desktop ≥1024 px   | Sidebar 248 px, brand, kelompok fungsi, indikator aktif, profil/role, pengaturan sesuai kemampuan role, logout; collapse menjadi 80 px |
| Header             | Konteks halaman, ID/EN, profil, pengingat siswa; refresh pada empat view yang sebelumnya memiliki aksi tersebut                        |
| Tablet 768–1023 px | Header + bottom nav, dua kolom dashboard; konten memenuhi ruang tersedia                                                               |
| Mobile <768 px     | Greeting → primary action → agenda → perkembangan → jadwal → dukungan; padding 16 px pada ponsel                                       |
| Bottom nav         | Empat tujuan prioritas + Menu; target ≥44 px, tanpa horizontal scroll, padding safe area                                               |
| Halaman lama       | `.cp-legacy` mempertahankan renderer, forms, handler, ID/name, tabel dan scroll lokal; bridge warna, container dan font dari shell     |

Navigasi bawah siswa: Beranda, Rencana, Fokus, Progres, Menu. Label pendek **Progres** mempertahankan accessible name **Perkembangan**. `target-harian` mengaktifkan kelompok Rencana; `kenali` dan `refleksi` mengaktifkan kelompok Perkembangan. Pemilihan ini hanya indikator presentasi, bukan penggabungan route atau model data.

Guru BK: Dasbor, Pesan, Jadwal, Tindak lanjut, Menu. Admin: Ringkasan, Sekolah, Pengguna, Laporan, Menu. Semua tujuan sekunder tersedia melalui menu lengkap. Label ID/EN diterapkan pada UI baru; konten pengguna tidak diterjemahkan atau ditulis ulang.

Dashboard memakai komposisi asimetris: area fokus Forest dan perkembangan Sage di baris pertama, agenda dan jadwal di baris berikutnya, dukungan editorial di bawahnya. Mobile mengikuti urutan DOM berdasarkan prioritas kegiatan. Tidak ada gradient, emoji navigasi, grafik buatan, atau grid kartu yang semuanya memiliki bobot sama pada pilot.

## Arsitektur dan kontrak fungsi

```text
main.js → legacy styles + Phase 02 UI + application-shell.css + student-dashboard.css
router.js → renderer existing → appShell(body) → mountEvents + mountAppShell + mountFeedback
                              ├── navigation-items.js: label, ikon, kelompok dan prioritas mobile
                              ├── app-shell.js: sidebar/header/menu/profil/bahasa/fokus
                              └── components/ui/: button, avatar, badge, checkbox, headings,
                                                  progress, empty state, native dialog
student-dashboard.js → snapshot siswa + helper domain existing + handler toggleTask existing
```

`navigation.js` tetap menyediakan kontrak `appShell`, `pageHeader`, `topbar`, dan `countClassStudents` untuk renderer lama. Daftar 38 view dan guard router tidak berubah. Hook baru di router hanya mengatur class body untuk shell, termasuk saat pengguna membuka informasi publik setelah login. `navigateFromShell()` memanggil `navigate()` existing lalu memindahkan fokus ke heading/main tujuan; tidak mengganti lifecycle routing.

| Informasi/aksi dashboard | Sumber aktual dan perilaku                                                                                                                      |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Nama/tanggal             | `appState.user.name`, kalender lokal dan locale ID/EN                                                                                           |
| Primary action           | Menuju `fokus`; tidak otomatis menjalankan atau mengganti durasi timer                                                                          |
| Agenda hari ini          | `getCurrentStudent().tasks`, tanggal lokal hari ini, `sortTasks()` existing; maksimal lima baris + jumlah sisanya + akses seluruh daftar        |
| Selesaikan tugas         | Mengekspor dan memanggil `toggleTask(id)` dari perencana tanpa mengubah algoritme; antrean simpan, payload `/student`, revision dan toast tetap |
| Capaian tujuh hari       | `weeklyTasks()` dan `weeklyCompletion()` existing: hari ini + enam hari sebelumnya; bukan kalender pekan dan tidak memasukkan masa depan        |
| Total fokus              | `student.focus`, **kumulatif**; tidak diklaim sebagai menit mingguan                                                                            |
| Ringkasan jadwal         | `student.plan`: Senin–Jumat, Sore/Malam; maksimal empat blok berisi + jumlah lainnya + akses perencana                                          |
| Target Harian            | Tautan route terpisah untuk target bertanggal/jadwal tujuh hari; dashboard tidak membaca/menulis `/student/learning`                            |
| Pengingat                | `activeReminderCount()` existing; akses aktivasi memanggil `enableNotifications()` existing hanya setelah aksi pengguna                         |
| Dukungan                 | Seluruh `db.content` dengan `pub=true`, teks di-escape; panduan dan konsultasi existing, jumlah balasan aktual dari outbox                      |
| Empty state              | Tidak ada tugas/blok/tips ditampilkan jujur; capaian kosong tetap 0 dari 0 sesuai mekanisme existing                                            |

Menu, profil, pengingat, dan collapse sidebar tidak melakukan `navigate()` atau mengganti DOM fitur. Collapse hanya disimpan dalam memori tab, tanpa key storage baru. Native dialog menyediakan inert background, Tab/Shift+Tab, Escape dan fokus kembali. Jika alarm/editor legacy dibuka, dialog native ditutup terlebih dahulu melalui `closeActiveDialog()`, sehingga alarm tetap terlihat dan dapat ditangani, termasuk ketika timer selesai di balik menu.

Penggantian bahasa memakai `setLanguage()` existing. Shell menyimpan sementara nilai kontrol native, checkbox/radio, select dan selection range, lalu memulihkannya setelah render bahasa yang sinkron pada view dan akun sama. Pemulihan ini **tidak** men-dispatch event perubahan, menyimpan data belajar, mengganti consent, atau memutar ulang draft saat submit/refresh/navigasi. Key `tts_lang` dan `tts_notif_on` tetap.

Profil siswa mengarah ke privasi; guru ke pengaturan akun. Profil admin menampilkan identitas dan logout karena aplikasi belum memiliki self-service pengaturan admin. Tidak dibuat halaman pengaturan, pusat notifikasi, avatar upload, atau tombol palsu.

## Inventaris route dan parity

| Role        | Seluruh tujuan shell                                                                                                                                     |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Siswa, 12   | `beranda`, `panduan`, `kenali`, `rencana`, `target-harian`, `fokus`, `capaian`, `rangkum`, `refleksi`, `hubungi`, `privasi`, `jadwal-bk`                 |
| Guru BK, 13 | `g-dasbor`, `panduan`, `g-kelas`, `g-masuk`, `g-jadwal`, `g-pengingat`, `g-refl`, `g-tl`, `g-konten`, `g-pertanyaan`, `g-kebutuhan`, `g-rekap`, `g-akun` |
| Admin, 8    | `a-ringkasan`, `a-siswa`, `a-sekolah`, `a-pengguna`, `a-laporan`, `a-audit`, `a-panduan`, `a-materi`                                                     |
| Publik, 6   | `home`, `tentang-karya`, `ketentuan-penggunaan`, `login-siswa`, `login-guru`, `login-admin`                                                              |

`panduan` dipakai dua role: union berjumlah **38 view unik**. Tes membandingkan inventaris independen dengan deklarasi router, menelusuri setiap tujuan shell pada desktop dan mobile, memeriksa halaman publik serta penolakan tujuan lintas role. Footer kredit dan tautan informasi tetap tersedia.

## Verifikasi

Semua tes browser mengintersepsi API menggunakan fixture terisolasi. Tidak menjalankan CRUD terhadap database pengguna. Suite gabungan akhir selesai dengan exit code 0 dalam 3,9 menit.

| Pemeriksaan                                                   | Hasil                                                                                                                                                                                       |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit, `npm.cmd test`                                          | 8/8 lulus                                                                                                                                                                                   |
| Existing browser regression                                   | **26/26 lulus**; CRUD, izin, unavailable/error/retry, materi, mobile dan kredit                                                                                                             |
| Phase 02 UI                                                   | **12/12 lulus**; kontras semantic tokens, keyboard, dialog, form, font dan isolasi showcase                                                                                                 |
| Phase 03/04                                                   | **20/20 lulus**: lima viewport, setiap tujuan tiga role desktop/mobile, 38-view inventory, quick completion/revision, empty/XSS/pub, agenda panjang/EN, draft, collapse, keyboard dan timer |
| Browser gabungan                                              | **58/58 lulus**, exit 0 (26 existing + 12 Phase 02 + 20 Phase 03/04), 3,9 menit                                                                                                             |
| Smoke URL review DEV                                          | Greeting siswa dan progress fixture 50% tampil, banner contoh tersedia, 0 request API jaringan dan 0 pageerror                                                                              |
| Exporter, `python -m unittest discover -s tests -p test_*.py` | 2/2 lulus; repo sintetis temporary                                                                                                                                                          |
| `npm.cmd run build`                                           | Lulus, 69 modul, JS 168,64 kB / gzip 56,12 kB; CSS 49,65 kB / gzip 10,67 kB; dua font lokal total 340,99 kB                                                                                 |
| `npm.cmd run check:release`                                   | Lulus lokal: build, proxy, route informasi/admin, dokumen dan materi; bukan cloud smoke                                                                                                     |
| E2E backend, `npm.cmd run test:ui`                            | Tidak dijalankan karena menulis database                                                                                                                                                    |
| Lint/typecheck                                                | Tidak tersedia sebagai script; formatter hanya dijalankan pada file yang dikerjakan                                                                                                         |

Tes tambahan memeriksa overflow elemen selain `scrollWidth` dokumen, lima tombol bottom nav dan ukuran sentuh, konten footer di atas navigasi, font lokal, urutan mobile, logout dan bahasa mobile ketiga role. Completion memeriksa payload `/student`, revision, persistensi fixture setelah reload, perhitungan 50% → 67%, dan tidak adanya request learning. Draft menu/profil/collapse dibuktikan dengan identitas node DOM; bahasa mempertahankan isi catatan, checkbox sharing dan pilihan topik konsultasi tanpa request tulis. Timer diuji untuk berjalan di balik overlay, bahasa, pause/reset, berhenti saat navigasi, dan penambahan tepat 25 menit saat selesai; alarm dapat menutup menu dan tetap ditangani.

Tidak ada assertion fungsi existing yang dihapus. Helper navigasi browser kini membuka Menu bila tujuan tidak berada di bottom nav. Assertion greeting E2E disesuaikan dari `h2` pertama menjadi `h1` karena markup pilot berubah; suite E2E tersebut belum dieksekusi. Assertion isolasi stylesheet tetap membandingkan state/style sebelum dan sesudah import ulang.

Satu ekspektasi historis Phase 02 diperbarui sesuai scope Phase 03: font baru kini **harus ada** di produksi karena shell menggunakannya. Tes masih menolak showcase, aset showcase terpisah dan transport fixture dalam bundle. Build input tetap hanya `index.html`; tidak ditambahkan dependency/runtime library.

## Screenshot review

Semua gambar memakai fixture development yang dilabeli pada dokumen ini, font lokal selesai dimuat, browser Edge headless, motion dinonaktifkan. Screenshot aplikasi diambil pada `/` dengan request API diintersepsi agar banner preview tidak mengubah ukuran komposisi. Gambar viewport tidak diperkecil menjadi full-page; full-page disediakan terpisah.

| Bukti                   | Ukuran / tautan                                                                   |
| ----------------------- | --------------------------------------------------------------------------------- |
| Desktop                 | [1440 × 900](redesign-phase-03-04/dashboard-desktop-1440.png)                     |
| Desktop lebar           | [1920 × 1080](redesign-phase-03-04/dashboard-desktop-1920.png)                    |
| Tablet                  | [768 × 1024](redesign-phase-03-04/dashboard-tablet-768.png)                       |
| Mobile                  | [390 × 844](redesign-phase-03-04/dashboard-mobile-390.png)                        |
| Mobile seluruh halaman  | [Lebar 390 px, full-page](redesign-phase-03-04/dashboard-mobile-full.png)         |
| Navigasi mobile terbuka | [390 × 844](redesign-phase-03-04/mobile-menu-open.png)                            |
| Sidebar desktop         | [Crop sidebar pada viewport 1440 × 900](redesign-phase-03-04/sidebar-desktop.png) |
| Empty dashboard         | [1440 × 900](redesign-phase-03-04/dashboard-empty.png)                            |

Reproduksi: jalankan server pada port 5174, lalu `node scripts/capture-redesign.mjs`. Script hanya memakai adapter fixture. Tidak menggunakan akun, kredensial, backend atau data nyata.

## Daftar file Phase 03/04

Seluruh path berikut relatif terhadap `frontend/`. File Phase 01/02 yang sudah ada di working tree tidak dihapus atau di-commit.

| File                                          | Perubahan                                                             |
| --------------------------------------------- | --------------------------------------------------------------------- |
| `src/components/app-shell.js`                 | Baru: layout role, overlay, collapse, draft bahasa dan fokus navigasi |
| `src/components/navigation-items.js`          | Baru: metadata navigasi bersama                                       |
| `src/styles/application-shell.css`            | Baru: responsive shell dan compatibility layer                        |
| `src/styles/student-dashboard.css`            | Baru: komposisi pilot dashboard                                       |
| `src/features/dashboard/student-dashboard.js` | Mengganti komposisi dashboard dengan sumber data existing             |
| `src/components/navigation.js`                | Delegasi shell; topbar publik/pageHeader tetap                        |
| `src/app/router.js`                           | Mount presentasi shell setelah binding; map/guard tetap               |
| `src/main.js`                                 | Import UI/fonts dan stylesheet shell/pilot                            |
| `src/features/planner/planner.js`             | Mengekspor handler `toggleTask` existing saja                         |
| `src/components/modal.js`                     | Prioritas dialog legacy terhadap overlay shell                        |
| `src/components/ui/interactions.js`           | Ekspor penutup dialog aktif untuk koordinasi UI                       |
| `src/components/ui/components.js`             | Varian tombol Honey memakai token existing                            |
| `src/styles/ui.css`                           | Styling varian Honey                                                  |
| `dev/redesign-fixture.js`                     | Baru: skenario review sintetis di adapter dalam memori                |
| `dev/preview-entry.js`                        | Pemilihan skenario calm/empty pada preview DEV siswa                  |
| `tests/frontend/shell-dashboard.spec.js`      | Baru: 20 tes regresi scope ini                                        |
| `tests/frontend/workflows.spec.js`            | Helper navigasi mengikuti Menu mobile                                 |
| `tests/frontend/design-system.spec.js`        | Ekspektasi font produksi sesuai fase integrasi                        |
| `tests/e2e/study.spec.js`                     | Locator heading greeting sesuai semantik baru; tidak dijalankan       |
| `scripts/capture-redesign.mjs`                | Baru: delapan artefak screenshot terisolasi                           |
| `docs/redesign-phase-03-04/*.png`             | Delapan screenshot yang ditautkan di atas                             |
| `docs/UI_REDESIGN_PHASE_03_04.md`             | Laporan implementasi ini                                              |
| `docs/UI_DESIGN_SYSTEM.md`                    | Catatan integrasi setelah dokumen historis Phase 02                   |

## Risiko dan batas tahap ini

1. **Isi halaman lain masih legacy.** Public landing/auth, perencana, fokus, guru/admin, dialog dan formulir lainnya belum menerima full layout redesign. Bridge tidak mengklaim acceptance visual seluruh aplikasi. Tabel/jadwal lama masih memakai scroll lokal bila diperlukan.
2. **Draft belum memiliki persistence lintas route.** Navigasi aktual tetap mengikuti perilaku lama. Pemulihan bahasa hanya untuk render sinkron dari kontrol shell; race respons resource terlambat, manual refresh, submit fitur lain dan pergantian akun tidak diubah menjadi sistem autosave baru. Temuan audit terkait respons async/draft tetap backlog.
3. **Timer tetap berbasis tab.** Navigasi berhenti, mode 25/5, tidak ada background service/custom duration. Permission OS, suara perangkat fisik, tab throttling dan alarm saat tab tertutup tidak dijamin oleh tes fixture.
4. **Dua model jadwal tetap terpisah.** Penggabungan legacy plan dengan resource learning, alarm otomatis untuk blok/janji, dan agregasi baru memerlukan keputusan serta perubahan business logic di luar tahap ini; belum diimplementasikan.
5. **Validasi integrasi nyata belum dilakukan.** Fixture membuktikan frontend, bukan otorisasi server, cookie produksi, konflik nyata dua browser, atau cross-school isolation backend. Suite yang mengubah database tidak dijalankan.
6. **Aksesibilitas masih perlu pemeriksaan pengguna.** Keyboard/fokus, struktur kontrol, kontras tokens, target navigasi dan viewport diuji; pembaca layar, browser selain Edge, safe area perangkat fisik, zoom ekstrem dan seluruh variasi konten halaman lama belum tervalidasi penuh.
7. **Font kini menjadi aset produksi.** Tambahan transfer font sekitar 341 kB tanpa kompresi font. Lisensi dan sumber pin Phase 02 tetap; tidak ada CDN/font dependency baru. Optimasi subset/WOFF2 dapat dipertimbangkan terpisah setelah kebutuhan karakter dikonfirmasi.

Tidak ada kebutuhan perubahan business logic yang diimplementasikan diam-diam. Review visual Phase 03/04 menjadi gate sebelum melanjutkan Phase 05.

## Acceptance Phase 03/04

- [x] Shell desktop/mobile dan navigasi role diterapkan; seluruh 38 view tetap terjangkau.
- [x] Pilot dashboard memakai data existing, CTA nyata, agenda, weekly progress, jadwal dan dukungan.
- [x] Dua model perencanaan, revision, sharing, timer dan akses existing dipertahankan.
- [x] Regresi 26 + 12 + 20 browser, 8 unit, 2 exporter, build dan release check lokal lulus.
- [x] Delapan screenshot, URL review, daftar file dan batasan terdokumentasi.
- [x] Perubahan hanya frontend; branch redesign tetap, tanpa merge/deploy.
- [ ] Persetujuan visual pengguna Phase 03/04.
- [ ] Pengujian integrasi backend/database nyata di lingkungan uji terisolasi.
- [ ] Redesign halaman Phase 05 dan seterusnya ? belum dimulai.
