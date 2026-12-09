# Checklist Pengujian & Acceptance Criteria — Calm Productivity

Tanggal baseline: 7 Desember 2026. Status 8 Desember 2026: **Phase 11/QA11-05 final technical/visual approved; checkpoint `dd0a7ae` dan remote terverifikasi, bersih saat entry Phase 12. Persiapan lokal/panduan/bukti tersedia pada [Phase 12](UI_REDESIGN_PHASE_12.md); technical release CONDITIONAL, final owner acceptance dan hosted/manual/academic checks masih pending.**

Acuan: [master brief](TIME_TO_STUDY_UI_REDESIGN.md), [audit](UI_REDESIGN_AUDIT.md), [rencana implementasi](UI_REDESIGN_IMPLEMENTATION_PLAN.md).

## 1. Cara menggunakan checklist

- `[x]` pada bagian baseline berarti pekerjaan audit benar-benar dilakukan, bukan acceptance redesign sudah lulus.
- Semua butir redesign dimulai `[ ]`. Saat dilaksanakan catat **Lulus / Gagal / Belum diuji / Terblokir**, tanggal, role, view, viewport, bahasa, sumber data, dan path bukti. Tidak tersedianya lingkungan tidak dihitung lulus.
- Browser fixture membuktikan perilaku frontend terisolasi; browser/API dengan server nyata diperlukan untuk klaim integrasi server. Jangan menyamakan keduanya.
- Semua aksi destruktif/persistensi nyata hanya diuji di sistem uji terisolasi yang mutasinya diizinkan. Selama larangan perubahan database berlaku, jangan menjalankan suite backend E2E, bootstrap, migrasi, reset, atau pengujian CRUD terhadap database.
- Bagian 2 menyimpan baseline historis Phase 01. Bukti phase berikutnya dirujuk melalui laporan masing-masing; checkbox kosong di matriks lintas aplikasi bukan pernyataan bahwa pengujian phase yang tercatat belum dijalankan. Jangan menandai penerimaan seluruh aplikasi dari hasil satu phase.
- [Laporan Phase 07.1](UI_REDESIGN_PHASE_07_1.md) menyimpan hasil teknis yang telah diterima: 165/165 browser tests (termasuk 22/22 kasus akses/cache), 8 unit tests, 2 exporter tests, production build dan local release check lulus. Ini rujukan hasil sebelumnya, **bukan pengujian baru pada pembaruan dokumen ini**. Jangan mengulang pengujian tanpa alasan teknis atau perubahan relevan.
- Gunakan [roadmap resmi](UI_REDESIGN_IMPLEMENTATION_PLAN.md#4-roadmap-phase-resmi), pertahankan Phase 00–12 beserta refinement existing. Instruksi Phase 12 mengizinkan persiapan lokal/penyerahan; checklist ini bukan izin commit/push, hosted deployment, resource baru atau production release.
- Phase 08: **199/199 browser, 8/8 unit, 2/2 exporter, build dan local release check lulus**. Bukti 41 screenshot dan batas integrasi/validasi akademik ada pada laporan fase. Phase 08 dan 08.1 sudah mendapat final visual approval melalui instruksi Phase 09; checkbox penerimaan lintas aplikasi tidak otomatis ditandai dari hasil fase ini.

Phase 09: lihat [inventaris komponen, bukti interaksi, hasil tes dan batasan](UI_REDESIGN_PHASE_09.md). **223/223 browser** (210 baseline + 13 tambahan), **8/8 unit**, **2/2 exporter**, build dan local release check lulus; 12 screenshot dan batas bukti pada laporan. Ini bukan penyelesaian audit perangkat/accessibility Phase 10 atau integrasi Phase 11.

Phase 10: lihat [cakupan seluruh route, temuan/perbaikan, hasil aktual dan 21 screenshot](UI_REDESIGN_PHASE_10.md). Matriks sembilan viewport, ID/EN, smoke Edge/Firefox/WebKit, axe serta keyboard/DOM/ARIA snapshot didokumentasikan terpisah dari Android/iPhone fisik, keyboard virtual, native browser zoom dan SR yang **belum dilakukan**. Checklist manual pemilik ada di laporan yang sama; tidak membuat daftar penerimaan paralel atau menandai seluruh aplikasi WCAG compliant dari otomasi. QA server/API/persistence, ID/EN menyeluruh dan filter Data Siswa tetap Phase 11.

Hasil teknis Phase 10: **277/277 browser** (223 baseline + 54 tambahan; 22 access/cache tetap), **60/60 smoke lintas browser**, **8/8 unit**, **2/2 exporter**, build dan local release check lulus. **164 scan axe tanpa violation terdeteksi**, dengan incomplete dan pengukuran tambahan tetap tercatat. Satu ekspektasi warna track timer pada baseline diperbarui secara ketat untuk Forest active; assertion state/domain lainnya tidak dilemahkan. Ini bukan validasi akademik atau persetujuan release.

Template catatan eksekusi:

| ID          | Hasil       | Tanggal / pelaksana | Role / view | Viewport / bahasa | Sumber data                            | Bukti / temuan |
| ----------- | ----------- | ------------------- | ----------- | ----------------- | -------------------------------------- | -------------- |
| Belum diisi | Belum diuji | —                   | —           | —                 | Fixture / nyata terisolasi / read-only | —              |

## 2. Baseline audit yang telah dilakukan

- [x] Baca master brief lengkap dan petakan arsitektur, routing, peran, komponen, CSS, data flow, dependency, serta risiko.
- [x] Verifikasi branch `redesign/calm-productivity`, HEAD `b113241`, working tree awal frontend bersih.
- [x] `npm.cmd test`: **8 lulus, 0 gagal**.
- [x] `npm.cmd run build`: **lulus**, Vite 7.3.8, 59 modul.
- [x] `npm.cmd run check:release`: **lulus lokal**, bukan verifikasi cloud.
- [x] `python -m unittest discover -s tests -p test_*.py`: **2 lulus** pada repo sintetis temp.
- [x] `npm.cmd run test:frontend`: **26 lulus**, exit 0; Windows teardown memerlukan penghentian proses Vite milik run setelah semua kasus selesai.
- [x] Discovery E2E: **2 test** terdaftar; **tidak dieksekusi** karena menulis database.
- [x] Smoke 117 kombinasi role/view/viewport: **0 pageerror dan 0 overflow dokumen**; nav overflow tetap pada siswa/guru 768/390 dan admin 390.
- [x] Ambil 17 screenshot baseline representatif dan pengukuran di `test-results/redesign-audit/`. Data fixture dan font fallback; bukan screenshot data nyata/font final.
- [x] Catat kekurangan form/keyboard/mobile/bahasa/visual serta batas fungsi existing pada audit.
- [x] Siapkan tiga dokumen Tahap 1 tanpa mengubah source aplikasi.

Tidak ada script lint/typecheck existing. `npm.cmd run format` menulis banyak file dan bukan pemeriksaan lint; tidak dijalankan pada audit.

## 3. Batas perubahan wajib

- [ ] S01 — Seluruh diff hanya di `frontend/`; backend dan database tidak berubah.
- [ ] S02 — Branch tetap `redesign/calm-productivity`; tidak merge main, auto-commit atau deploy.
- [ ] S03 — Framework/build tooling/lockfile/dependency tidak berubah tanpa scope terpisah yang jelas.
- [ ] S04 — Endpoint, metode, payload, revision, cookie/same-origin proxy, guard/peran, storage key `tts_lang` dan `tts_notif_on` tetap.
- [ ] S05 — Entry produksi tidak mengimpor `preview-entry`/`preview-api`; tidak ada angka/pesan/fallback data contoh sebagai pengganti data aktual.
- [ ] S06 — Semua 38 view, tujuan shared guru/siswa, modal, aksi dan unduhan existing tetap tersedia.
- [ ] S07 — Semua ID input/name/DOM hooks yang dibaca handler tetap kompatibel; data pengguna tetap di-escape, URL tetap divalidasi.
- [ ] S08 — Tidak ada tombol, tab, filter, statistik, badge completion, pengaturan atau menu yang tidak mempunyai perilaku nyata.
- [ ] S09 — Tidak ada perubahan instrumen, scoring, threshold, kepemilikan, default persetujuan, atau cakupan penghapusan.
- [ ] S10 — Tujuan tetap prototipe media digital BK strategi belajar efektif untuk peserta didik SMA dalam tugas akademik; Calm Productivity tetap identitas visual final dan seluruh halaman existing diselesaikan.
- [ ] S11 — Tidak ada fitur di luar kebutuhan proposal tanpa persetujuan, penghapusan sepihak, pembangunan ulang backend, pergantian framework atau refactoring besar tanpa kebutuhan teknis jelas. Usability, stabilitas, aksesibilitas, keamanan data dan kesesuaian akademik diprioritaskan; refinement berulang memerlukan temuan konkret.
- [ ] S12 — Proposal asli dan HTML original menjadi acuan kesesuaian; perbedaan dengan aplikasi aktual dicatat pada [register kebutuhan existing](status-kebutuhan.md), tanpa menjadikan gap sebagai izin fitur baru atau menghapus fitur yang sudah tersedia.
- [ ] S13 — `main` production dan `backup/ui-live-v1` dipertahankan; tidak checkout/commit/push/merge ke `main`, menghapus backup, force push, rewrite history atau mengubah konfigurasi deployment production. [Release policy](UI_REDESIGN_RELEASE_POLICY.md), [preview terpisah](UI_REDESIGN_PREVIEW_DEPLOYMENT.md) dan [rollback runbook](UI_REDESIGN_ROLLBACK.md) tetap berlaku; release memerlukan persetujuan eksplisit pemilik setelah seluruh hasil redesign disetujui.

## 4. Acceptance criteria yang dapat diperiksa

| ID   | Kriteria selesai                                                                                                                                     | Bukti minimum                                                                                                                                    |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC01 | Semua view dan overlay menggunakan Calm Productivity: canvas/surface/forest/sage/honey secara semantik, font/spacing/radius konsisten                | Matriks seluruh view + screenshot 1440/768/390; review visual manusia                                                                            |
| AC02 | Tidak ada gradient kuat, glass/blur dekoratif, shadow ungu, rainbow status, atau emoji sebagai navigasi utama yang tertinggal                        | Pemeriksaan CSS/inline/aset dan inspeksi runtime; emoji pada isi pengguna/konten yang bermakna tidak dihapus paksa                               |
| AC03 | Desktop memiliki sidebar grouped dan header konteks; mobile maksimum 5 item tetap + Menu dengan semua tujuan; main nav tidak scroll horizontal       | Ukur `scrollWidth <= clientWidth` bottom nav; traversal keyboard/touch semua role                                                                |
| AC04 | Tidak ada overflow horizontal dokumen pada 1440/768/390 dan smoke sempit 320 px; teks/aksi tidak terjepit; konten terakhir tidak tertutup bottom nav | DOM check + screenshot + interaksi, bukan hanya body `overflow-x:hidden`                                                                         |
| AC05 | Seluruh fungsi/role/view existing kompatibel dan persistensi tidak berubah                                                                           | Feature parity matrix + unit/browser; bukti integrasi aktual jika mutasi lingkungan uji diizinkan                                                |
| AC06 | Indonesia/Inggris dapat dipilih pada publik, desktop dan mobile login; label UI baru diterjemahkan; enum/konten pengguna tidak diubah                | Switch/reload setiap keluarga view, modal/error/status/empty kedua bahasa                                                                        |
| AC07 | Semua kontrol punya nama/label programatis, fokus terlihat, keyboard setara pointer, dialog fokus/escape/return berfungsi                            | Keyboard manual + inspeksi DOM/accessibility tree + pembaca layar; tiap view satu h1/main yang sesuai                                            |
| AC08 | Target proyek: teks normal ≥4,5:1, teks besar ≥3:1, batas kontrol/fokus yang diperlukan ≥3:1, target sentuh sekitar/minimum 44×44 px                 | Catatan pengukuran pasangan aktual/ukuran; teks pada hover/selected/error/disabled juga ditinjau. Ini target verifikasi, belum klaim sertifikasi |
| AC09 | Empty/loading/error/unavailable/suppressed berbeda; null bukan nol; sukses hanya saat dikonfirmasi sesuai mekanisme simpan                           | Intersepsi respons kosong/tertunda/4xx/5xx/JSON invalid/HTTP200 error; screenshot dan request assertions                                         |
| AC10 | Draft, pilihan izin dan fokus tidak hilang akibat async render yang diperkenalkan redesign; perilaku existing yang bermasalah ditangani/diungkap     | Uji delayed resource, retry, klik ganda, refresh/language/dialog; catatan batas yang masih ada                                                   |
| AC11 | Build dan semua suite frontend existing lulus setelah redesign, ditambah tes gap penting; tidak ada browser pageerror                                | Command + exit code/jumlah test; tidak menandai suite yang belum dijalankan                                                                      |
| AC12 | Atribusi, Terms, informasi karya, 9 topik × 2 bahasa, PDF/SVG/TXT/lampiran/XLSX tetap dapat dibuka/diunduh sesuai role                               | Release check dan tes file/link/body/Content-Type; konten dan hak tidak dihapus                                                                  |
| AC13 | Timer/reminder, izin berbagi/agregasi, jadwal, filter/pagination, error/retry dan logout tetap sesuai baseline                                       | Skenario F/N/D/P di bawah, termasuk layanan lama/capability tidak tersedia                                                                       |
| AC14 | Review akhir menyebut file berubah, parity, bukti, gap dan temuan existing; belum ada merge/deploy                                                   | Laporan akhir dan working-tree diff; integrasi/server/perangkat nyata yang belum diuji ditandai eksplisit                                        |

## 5. Matriks kelengkapan semua view

Setiap baris harus diperiksa untuk render, navigasi masuk/keluar, aksi existing, state relevan, ID/EN, desktop/tablet/mobile, dan keyboard. `panduan` diperiksa sebagai publik lewat dialog landing dan sebagai siswa; route tersebut tidak tersedia untuk Guru BK. Daftar perilaku lengkap per baris terdapat pada audit bagian 4.

| Status | View                   | Role / keluarga | Fokus regresi                                                  |
| ------ | ---------------------- | --------------- | -------------------------------------------------------------- |
| [ ]    | `home`                 | Publik          | CTA/picker, 6 manfaat, semua 9 topik, etika/footer             |
| [ ]    | `login-siswa`          | Publik/siswa    | Masuk/daftar, sekolah/kelas, consent, bantuan, show password   |
| [ ]    | `login-guru`           | Publik/guru     | Hanya masuk; akun dari admin, bantuan                          |
| [ ]    | `login-admin`          | Publik/admin    | `/admin/login` direct/reload/history                           |
| [ ]    | `tentang-karya`        | Semua           | URL, kontribusi, PDF identitas, kembali home role              |
| [ ]    | `ketentuan-penggunaan` | Semua           | URL, seluruh isi, link silang/footer                           |
| [ ]    | `beranda`              | Siswa           | Metrik actual/periode, CTA/agenda/empty, tips                  |
| [ ]    | `panduan`              | Publik + siswa  | 9 topik, modal/aset/download/read-only lampiran; guru ditolak  |
| [ ]    | `kenali`               | Siswa           | Legacy dan V2, validasi/versi/consent/agregasi                 |
| [ ]    | `rencana`              | Siswa           | Goal/tasks CRUD/prioritas/checklist/alarm/grid lama            |
| [ ]    | `target-harian`        | Siswa           | Tanggal/goals/check, 7 hari blocks, evaluasi/arsip/revisi      |
| [ ]    | `fokus`                | Siswa           | Timer 25/5, kontrol/selesai/menit, checklist, Menu             |
| [ ]    | `capaian`              | Siswa           | 7 hari task, fokus kumulatif, cabang 75%, CTA                  |
| [ ]    | `rangkum`              | Siswa           | Create/delete/share, pribadi/shared, teks panjang              |
| [ ]    | `refleksi`             | Siswa           | Legacy/V2, jawaban lama, share/agregasi terpisah               |
| [ ]    | `hubungi`              | Siswa           | Kirim/retry/history/reply, snapshot/refleksi, reminder pribadi |
| [ ]    | `jadwal-bk`            | Siswa           | Guru berizin, ajukan/reschedule/cancel/status/timezone         |
| [ ]    | `privasi`              | Siswa           | Cakupan/consent/capabilities/konfirmasi hapus                  |
| [ ]    | `g-dasbor`             | Guru            | Jumlah akun/pesan/janji/shared, fallback, aktual/suppressed    |
| [ ]    | `g-kelas`              | Guru            | Tambah/buka/tutup/jumlah; tidak menghapus siswa                |
| [ ]    | `g-masuk`              | Guru            | Pilih/baca/balas/Diproses/Selesai/revisi/refresh               |
| [ ]    | `g-jadwal`             | Guru            | Ajukan/approve/reschedule/cancel/complete/link                 |
| [ ]    | `g-pengingat`          | Guru            | Manual sekolah, add/delete/izin/audio, beda janji              |
| [ ]    | `g-refl`               | Guru            | Shared sukarela, disclaimer, tindak lanjut dari sumber         |
| [ ]    | `g-tl`                 | Guru            | Manual/sourceKey/check/delete                                  |
| [ ]    | `g-konten`             | Guru            | Pilih/new/edit/delete/draf/terbit                              |
| [ ]    | `g-pertanyaan`         | Guru            | Habit/reflection, ID/EN/order/version/aktif-nonaktif           |
| [ ]    | `g-kebutuhan`          | Guru            | Kelas/periode/izin/suppressed/metode/refresh                   |
| [ ]    | `g-rekap`              | Guru            | Angket Proposal n=15 tetap terpisah dari data pengguna         |
| [ ]    | `g-akun`               | Guru            | Nama/password opsional/email disabled/sekolah readonly         |
| [ ]    | `a-ringkasan`          | Admin           | KPI/null/chart/filter/refresh/XLSX                             |
| [ ]    | `a-siswa`              | Admin           | Directory/cari/filter/pagination/read-only                     |
| [ ]    | `a-sekolah`            | Admin           | Create/edit/status/jumlah/konfirmasi                           |
| [ ]    | `a-pengguna`           | Admin           | Create/edit/role/sekolah/kelas/NIP/password/status/self-guard  |
| [ ]    | `a-materi`             | Admin           | Sekolah/topik/tautan video-PDF-note/CRUD/revision              |
| [ ]    | `a-laporan`            | Admin           | Filter/tabel/status/XLSX tanpa data sensitif                   |
| [ ]    | `a-audit`              | Admin           | Filter/pagination/metadata/detail dialog                       |
| [ ]    | `a-panduan`            | Admin           | Setup + 9 pemeriksaan manual + catatan/status/waktu            |

## 6. Skenario navigasi, akses dan autentikasi

- [ ] N01 — Semua 38 key view tetap dikenali router; `panduan` tersedia bagi publik/siswa, bukan workspace Guru BK/admin. Route lama untuk guru kembali ke home role tanpa data pengelolaan bocor.
- [ ] N02 — Desktop sidebar, mobile Menu dan subnav mencapai seluruh tujuan role; tidak ada view hanya dapat dicapai lewat import console. Semua tujuan diuji melalui UI.
- [ ] N03 — Bottom nav maksimal 5 item, label utuh/bermakna, current state jelas; Target Harian aktif dalam Rencana, Kenali/Refleksi dalam Perkembangan.
- [ ] N04 — Header/Menu mobile menyediakan ID/EN, identitas role dan Keluar; tidak ada pengaturan kosong.
- [ ] N05 — Picker publik hanya Siswa/Guru BK; Escape/backdrop/tombol tutup mengembalikan fokus; admin hanya direct URL.
- [ ] N06 — `/admin/login`, `/admin/login/`, `/tentang-karya`, `/ketentuan-penggunaan`, trailing slash informasi, reload/Back/Forward tetap sesuai routing baseline.
- [ ] N07 — Login/daftar siswa, login guru/admin, akun salah, validasi kosong/password minimum/konfirmasi/consent, busy/double-click/error/retry tetap.
- [ ] N08 — Sekolah/kelas terbuka mengikuti backend secara dinamis; hanya sekolah dengan kelas terbuka ditawarkan; ganti sekolah reset kelas tanpa menghapus isian lain; keadaan kosong, loading, dan error/retry berbeda.
- [ ] N09 — Tidak ada daftar guru/admin atau reset password email baru; bantuan akun/show password tetap dapat digunakan dengan keyboard dan nama jelas.
- [ ] N10 — Logout menunggu flush, gagal simpan tidak mengaku logout sukses; cache/resource akun lama tidak muncul di akun berikutnya.
- [ ] N11 — Menu dibuka/ditutup tanpa navigate, sehingga timer tetap berjalan; memilih view lain tetap mengikuti perilaku penghentian timer baseline.
- [ ] N12 — Footer/link kontribusi/terms, modifier click/new tab, kembali ke home role, URL info pada sesi tiga role tetap.

## 7. Skenario siswa, timer dan pengingat

- [ ] F01 — Dashboard akun baru, data kosong, tasks hari ini/tanggal lampau/masa depan, done/undone, tips kosong/terbit; tidak ada grafik/angka contoh.
- [ ] F02 — Goal pekan tersimpan lewat event change; tasks add/edit/delete, date/time, penting/mendesak, reminder, done/checklist dan urutan prioritas/tenggat tetap.
- [ ] F03 — Task teks panjang memiliki ruang; action label/delete/nama input dapat dikenali keyboard. Grid legacy 5 hari/2 periode tetap bisa diedit pada mobile.
- [ ] F04 — Target harian create/edit/check/delete memakai tanggal dan revisi benar; pindah tanggal tidak mengubah target lain.
- [ ] F05 — Blok 7 hari termasuk Sabtu/Minggu create/edit/delete; `start < end`, aktivitas/teks/revision tetap. Bukan alur alarm otomatis.
- [ ] F06 — Evaluasi tanggal A dan B disimpan/ditampilkan terpisah; edit tanggal tujuan menggunakan revisi tanggal tersebut, arsip tidak tertimpa.
- [ ] F07 — Fokus mulai pada 25:00, rehat pada 05:00; start/pause/resume/reset/mode berjalan; deadline tidak berubah karena restyle.
- [ ] F08 — Selesaikan satu sesi fokus dengan clock browser terkontrol: +25 tepat sekali, alarm, mode rehat tanpa auto-start. Selesai rehat kembali fokus tanpa menambah menit.
- [ ] F09 — Buka Menu/dialog, switch bahasa, simpan checklist saat timer berjalan, navigate keluar/kembali: DOM hooks dan interval tidak rusak/berganda; perilaku tetap baseline.
- [ ] F10 — Pilihan gangguan/lingkungan tersimpan dengan value domain existing meskipun label ID/EN berubah.
- [ ] F11 — Pengingat enabled/disabled, Notification granted/denied/tidak tersedia, audio sebelum/sesudah interaksi, fired/done/past-due tepat; tab tertutup/background tidak dijanjikan sebagai push.
- [ ] F12 — Capaian memakai hari ini + 6 hari sebelumnya, bukan minggu kalender atau semua target resource. Fokus dilabel total kumulatif; percabangan 75% tetap dan bahasa suportif.
- [ ] F13 — Sembilan topik dapat dibaca publik/siswa; route workspace guru ditolak. Semua SVG/PDF ID/EN dimuat, PDF `%PDF-`, TXT latihan sesuai topik/bahasa, link lampiran valid dan read-only.
- [ ] F14 — Catatan create/delete/private/share bekerja; kosong/teks panjang/multiline tetap terbaca; tidak ada tombol edit/pengulangan tanpa fitur.
- [ ] F15 — Habit/refleksi legacy saat capability V2 tidak ada tetap dapat diisi/disimpan. V2 set kosong/loading/error/versi berubah dan jawaban sebelumnya tampil benar.
- [ ] F16 — Jawaban V2 dikirim dengan questionId/version/revision; label terjemahan tidak mengubah value, urutan jawaban atau skoring.
- [ ] F17 — Pesan konsultasi memilih Guru BK aktif dari roster sekolah, menampilkan penerima pada riwayat/inbox, menjaga pesan lama tanpa penerima sesuai kontrak, satu balasan terkini, snapshot opsional, pengingat BK pribadi add/delete; error mempertahankan teks.
- [ ] F18 — Retry payload identik mempertahankan ID; perubahan penerima/topik/isi/share mendapat ID baru; klik ganda tidak mengirim duplikat. Server tetap otoritas penerima/permission.

## 8. Skenario guru, admin dan jadwal

- [ ] G01 — Dashboard guru menghitung akun terdaftar, pesan baru, janji aktif dari resource aktual, shared; loading/error janji bukan nol palsu; fallback manual tetap berbeda label.
- [ ] G02 — Kelas baru/duplikat/empty, buka/tutup pendaftaran dan jumlah siswa tetap; perubahan tidak menghapus akun lama.
- [ ] G03 — Inbox list bisa dipilih dengan keyboard; detail/reply/state Baru/Diproses/Selesai benar, draft balasan bertahan saat gagal/refresh dibatalkan.
- [ ] G04 — Shared hanya konten berizin; create follow-up tetap menyertakan sumber; manual/add/check/delete tindak lanjut tetap.
- [ ] G05 — Tips create/edit/delete/draft/publish; list/editor keyboard; published terlihat siswa, draft tidak dibocorkan.
- [ ] G06 — Pertanyaan habit/reflection create/edit/order/ID/EN/aktif-nonaktif; versi/riwayat tidak diganti delete atau ditafsir ulang.
- [ ] G07 — Rekap kelas filter kelas/periode/metode actual dan suppressed; “Angket Proposal” n=15 tetap diberi sumber dan dipisahkan.
- [ ] G08 — Akun guru nama/password opsional, email disabled, sekolah readonly pada multiSchool; alur request/auth tidak berubah.
- [ ] G09 — Pengingat manual guru tetap daftar bersama sekolah, add/delete/tes alarm; janji bersama tidak diam-diam masuk daftar manual.
- [ ] A01 — Delapan view admin render, filter sekolah/search/role/status/tanggal/aksi, apply, paging dan refresh mempertahankan nilai/status relevan.
- [ ] A02 — Reproduksi respons `/admin/schools` lambat sambil mengetik draft filter siswa/pengguna; isian yang belum diterapkan tidak hilang karena render baru. Temuan historis F06 tidak boleh dianggap selesai hanya karena request fixture cepat.
- [ ] A03 — Sekolah create/edit/active-inactive berkonfirmasi; daftar jumlah tetap dari API, bukan hardcoded.
- [ ] A04 — Pengguna tiga role create/edit/status, sekolah/kelas/NIP, password minimum/opsional; self-deactivation dan penggantian role akun sendiri tetap dibatasi. a-siswa tetap read-only.
- [ ] A05 — Materi sekolah A/topik 0 dan sekolah B/topik 8 CRUD file/video/note; validasi URL, empty state, reload, read-only siswa/guru; dialog memakai snapshot sekolah/topik/revision saat dibuka.
- [ ] A06 — KPI null/layanan gagal menampilkan `—`, urgent belum diklasifikasi dijelaskan; SVG aktivitas hanya titik server dan punya alternatif teks.
- [ ] A07 — Laporan dan export memakai filter sama; XLSX valid diterima, JSON/format salah/error ditolak; tidak menyertakan konsultasi privat.
- [ ] A08 — Audit list/filter/pagination/detail memakai metadata aman; tidak ada password/isi sensitif atau penambahan akses baru.
- [ ] A09 — Sembilan product checks dapat dicatat sesuai server; label “Lulus” hanya jika benar disimpan; tidak mengisi hasil ahli/siswa otomatis.
- [ ] J01 — Siswa/guru mengajukan janji dengan daftar peserta berizin, tanggal/jam/topik/link/zona; validation/benturan existing ditampilkan tanpa mengubah aturan.
- [ ] J02 — Hanya guru peserta yang punya Setujui/Selesai; reschedule kembali pending, cancel berkonfirmasi; revisi usang ditangani sebagai konflik.
- [ ] J03 — Masuk kembali ke jadwal/refresh mengambil snapshot baru; tampilan dashboard dan daftar tidak berbeda akibat cache baru yang salah.

## 9. Privasi, kompatibilitas dan kegagalan data

- [ ] P01 — Share catatan/refleksi, lampiran refleksi pada pesan, dan izin agregasi tetap terpisah; default/saved state benar dan tidak otomatis dicentang.
- [ ] P02 — Teks privasi membedakan nama tersamarkan pada shared dan identitas pada konsultasi; tidak menjanjikan anonim total.
- [ ] P03 — Riwayat consent hanya bila capability mendukung; data/purpose/version/waktu dari server, tidak dikarang browser.
- [ ] P04 — Suppressed rekap tidak membocorkan angka kecil, identitas atau data individu; admin tidak menerima tampilan catatan pribadi siswa.
- [ ] P05 — Hapus data membutuhkan konfirmasi, flush dulu, scope description dari server, invalidasi resource dan refresh; akun tetap. Uji nyata hanya bila lingkungan mutasi diizinkan.
- [ ] P06 — `privacyCascade=false` dan penjelasan salinan manual/eksternal tetap jujur; tidak menambah janji penghapusan penuh.
- [ ] P07 — Role/sekolah/pemilik berbeda tidak mendapat tampilan/aksi/data tambahan. Bukti server access denial tetap perlu tes nyata terisolasi; fixture bukan bukti keamanan server.
- [ ] D01 — Loading/kosong/404/405/501/503/401/403/409, offline/network failure, invalid JSON dan HTTP200 `{error}` tidak berubah menjadi sukses/nol/angka contoh.
- [ ] D02 — Editor gagal simpan mempertahankan isian dan error dekat form, busy dilepas untuk retry; sukses menutup editor hanya sesudah promise berhasil.
- [ ] D03 — Autosave pending→saved/error, retry, revisi konflik tanpa overwrite; logout/refresh tidak membuang antrean. Tidak menambah localStorage antrean baru.
- [ ] D04 — Refresh dengan textarea terisi meminta konfirmasi existing; batal mempertahankan draft; resource lambat dan switch bahasa tidak menimbulkan kehilangan draft baru akibat redesign.
- [ ] D05 — Browser ditutup dengan save pending tetap memperingatkan; reconnect/retry mengikuti layanan existing, bukan janji offline sync baru.
- [ ] D06 — Logout/akun berganti saat resource lambat tidak menampilkan snapshot akun lama; event bindings tidak berlipat setelah render berulang.

## 10. Pemeriksaan visual, responsive dan aksesibilitas

- [ ] V01 — Screenshot seluruh view pada 1440×900, 768×900, 390×844 atau tinggi setara; smoke 320 px untuk navbar/auth/Menu/dialog. Record ukuran yang benar-benar digunakan.
- [ ] V02 — Periksa layar panjang, judul/email/URL/ID tanpa spasi, notes/refleksi multiline, tabel kosong dan data banyak, serta keyboard virtual/mobile orientation.
- [ ] V03 — Tidak ada clipping yang disembunyikan oleh `overflow-x:hidden`; scroll lokal tabel/dialog bernama dan punya indikator, semua aksi dapat dijangkau.
- [ ] V04 — Bottom nav/header/footer safe-area benar; scroll akhir halaman menampilkan aksi terakhir; sticky/fixed tidak menutup fokus atau dialog.
- [ ] V05 — Warna aktual primary/secondary/sage/honey/muted/status/links/hover/focus diukur; border dekoratif tidak menjadi satu-satunya batas input.
- [ ] V06 — Heading Manrope/body Jakarta dimuat bila tersedia dan fallback tetap layak; tidak ada perubahan layout besar saat font datang; timer angka tabular.
- [ ] V07 — Konsistensi ukuran/gap/radius/icon stroke/active state; honey terbatas, tidak semua konten dibungkus card.
- [ ] V08 — Tab/Shift+Tab/Enter/Space/Escape berfungsi untuk nav, Menu, inbox, tips, checklist, password toggle, semua editor/dialog. Tidak ada klik-only div yang menghalangi fungsi.
- [ ] V09 — Modal punya nama, fokus masuk/trap/return/fallback; background tidak dapat dioperasikan, body tidak scroll tak terkendali; tidak ada duplicate ID/modal bertumpuk.
- [ ] V10 — Label/input terhubung termasuk auth/planner/legacy reminders/akun/notes/follow-up; icon-only punya nama; required/error/help terbaca, state tidak hanya warna.
- [ ] V11 — Landmark main/nav/sidebar/footer, h1 dan heading bertingkat, `aria-current`, native fieldset/legend dan header tabel ada sesuai konteks.
- [ ] V12 — Live status untuk pending/error/konfirmasi tidak mendominasi; timer tidak membacakan setiap detik; toast penting punya alternatif/status yang cukup terbaca.
- [ ] V13 — Zoom 200%, keyboard-only, prefers-reduced-motion, screen reader desktop/mobile dan high contrast bila tersedia; catat jika belum diuji.
- [ ] V14 — Bahasa EN yang lebih panjang tidak memotong navigasi/tombol/form; label/status/toast/picker/dialog terjemahan lengkap, isi pengguna tidak diterjemahkan.
- [ ] V15 — Sesi review siswa SMA dan guru BK bila tersedia: temukan Rencana/Target, jalankan Fokus, kembali/refleksi/share, kirim bantuan/balas, kelola kelas; catat observasi nyata tanpa skor buatan.

## 11. Perintah validasi pada checkpoint

Perintah berikut digunakan pada checkpoint teknis yang relevan dari `frontend/`. Penyelarasan scope sebelumnya tidak menjalankan pengujian ulang; perubahan frontend pada Phase 08 menjadi alasan teknis untuk regresi yang dicatat dalam laporan fase. Tidak perlu memasang ulang dependency yang tersedia. Phase 11 tetap memiliki QA menyeluruh terhadap kandidat saat itu.

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run test:frontend
npm.cmd run check:release
```

Tes Python exporter relevan hanya jika packaging/exporter disentuh; baseline sudah diperiksa dan tidak perlu diulang pada setiap edit visual:

```powershell
python -m unittest discover -s tests -p test_*.py
```

Suite `npm.cmd run test:ui` **belum boleh dieksekusi dalam batas database saat ini**. Dua skenarionya terdaftar dalam konfigurasi `playwright.config.js`, tetapi membutuhkan backend E2E dan menulis data. Jangan mengganti hasilnya dengan lulus fixture atau mengubah config agar pemeriksaan nyata menjadi mock.

Jika struktur Menu/label berubah, locator boleh disesuaikan agar tetap memeriksa perilaku pengguna, tujuan route, dan hasil request. Jangan menghapus assertion, melewatkan kasus gagal, atau mengganti validasi payload/consent dengan screenshot saja.

## 12. Gate penerimaan akhir

- [ ] Seluruh AC01–AC14 dan matriks view mempunyai status serta rujukan bukti.
- [ ] Tidak ada regresi fungsi kritis, kebocoran akses/izin, kehilangan data/draft baru, atau tombol tanpa fungsi yang belum diselesaikan.
- [ ] Semua baseline suite yang relevan tetap lulus; hasil integrasi server/perangkat/pembaca layar yang belum diuji dicatat secara terpisah.
- [ ] Temuan existing dan gap di luar UI (auto-reminder blok/janji, metode penelitian, urgent classification, reset email) tidak disembunyikan atau diklaim telah dibuat.
- [ ] Pemeriksa manusia menerima pilot dan konsistensi desain akhir untuk siswa/guru/admin.
- [ ] Laporan akhir menyebut frontend-only diff, fitur tetap, hasil pengujian, keterbatasan, dan tidak ada merge main/deploy.
- [ ] Seluruh phase 07.1–12 tetap terpisah dan memiliki status, bukti serta keputusan review; tidak ada phase yang dianggap selesai hanya karena pemeriksaan parsial di phase lain.
- [ ] Paket penyerahan memuat register perbedaan proposal–implementasi, hasil/batas pengujian teknis dan status evaluasi akademik secara terpisah; hasil yang belum diperoleh tidak dikarang.
- [ ] Preview terpisah dan rollback runbook siap sebelum final release; visual approval tidak dianggap persetujuan production release. Release hanya dengan persetujuan eksplisit pemilik setelah seluruh redesign disetujui.

## 13. Bukti akademik dan batas klaim

Time to Study adalah prototipe akademik. Gunakan [proposal asli](<references/New_Revisi_Proposal_ASYURA NUR AGISHA_UTS_PTBK.pdf>), [HTML original](references/time-to-study.html), [status kebutuhan](status-kebutuhan.md), serta [paket penilaian existing](pengujian/README.md). Catat setiap jenis bukti secara terpisah pada dokumen/formulir yang sudah tersedia:

| Jenis                   | Yang dapat dibuktikan                                                                       | Yang tidak boleh diasumsikan                                                       |
| ----------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Pengujian teknis        | Fungsi/regresi/akses/build dan perilaku pada lingkungan yang benar-benar diuji              | Validasi materi, kelayakan media oleh ahli, respons siswa atau efektivitas belajar |
| Validasi ahli materi BK | Penilaian nyata atas isi, bahasa, etika dan kesesuaian strategi belajar                     | Lulus karena build/test teknis lulus                                               |
| Validasi ahli media     | Penilaian nyata atas tampilan, navigasi, keterbacaan dan kelayakan media                    | Lulus karena screenshot tersedia atau visual disetujui pemilik                     |
| Uji pengguna akademik   | Respons dan observasi nyata peserta sesuai rancangan/instrumen serta persetujuan penelitian | Hasil pengguna dari fixture, demo otomatis atau asumsi pengembang                  |

- [ ] Catatan akademik menyertakan instrumen, pelaksana, tanggal, hasil nyata, revisi dan keterbatasan sesuai ketentuan penelitian; jangan mengarang skor/respons/approval.
- [ ] Kegiatan yang belum dilaksanakan atau belum ada buktinya diberi status demikian, termasuk dalam penyerahan Phase 12. Formulir kosong dan alat analisis tidak dicatat sebagai hasil evaluasi.

## Handover QA Phase 11

- [x] Entry checkpoint Phase 10 di remote, branch aktif dan working tree awal terverifikasi.
- [x] Database QA PostgreSQL lokal khusus, seluruh effective database URLs/proxy/origin diperiksa, akun sintetis, backend source tetap.
- [x] Backend baseline 12 tes pada database disposable; seed/migrations hanya di database QA.
- [x] Reproduksi terarah dan regresi frontend filter Data Siswa, label ID/EN, aksesibilitas catatan Phase 10, serta respons resource bersama setelah perpindahan halaman.
- [x] Suite final: 283 frontend, 60 cross-browser, 12 backend, 3 E2E nyata, 8 unit, 2 exporter, build dan local release lulus; 164 axe scan tanpa violation. Incomplete tetap disimpan; seluruh 277 kasus baseline dan 22 access-cache dipertahankan. Readiness **CONDITIONAL**, bukan izin release; lihat ringkasan/laporan Phase 11. Attempt interrupted/timeout tidak dihitung pass.
- [ ] Perangkat fisik, native zoom, SR, audio/permission nyata dan HTTPS preview sesuai daftar pending di laporan.
- [ ] Validasi ahli materi/media dan uji pengguna akademik dengan data nyata serta persetujuan penelitian.

Otorisasi instruksi Phase 11 terbatas pada database **testing lokal disposable**; larangan mutasi database aplikasi/production tetap berlaku. Fixture, backend tests, E2E, manual dan academic evidence dicatat terpisah.

Phase 11/QA11-05 kini final technical/visual approved melalui instruksi Phase 12. Hasil baseline di atas tetap historis; closure 38/7/36 dan 40 scan axe terpisah pada laporan Phase 11, tidak dijumlahkan sebagai tes unik.

## Penutupan lokal Phase 12

- [x] Checkpoint Phase 11/QA11-05 sudah di-commit dan tersedia di remote; entry bersih, main/backup/backend terverifikasi.
- [x] Kandidat aplikasi `dd0a7ae`; tidak ada perubahan source aplikasi, dependency atau production config.
- [x] Build production, local release check, audit dist dan 32 pemeriksaan smoke/perbandingan lokal lulus; 22 PNG berlabel fixture/provenance. Baseline Phase 11 tidak dijalankan ulang.
- [x] Panduan seluruh role, skenario penerimaan/demo, rujukan teknis, perbedaan akademik, release/preview/rollback plan dan arsip frontend disiapkan untuk review.
- [ ] Hosted preview terisolasi, HTTPS/session/cookie/origin dan smoke tiga role nyata pada preview telah diverifikasi.
- [ ] Pemeriksaan manusia/perangkat di bawah selesai atau residual risk diputuskan pemilik secara eksplisit.
- [ ] Immutable production/rollback artifact, environment/revision dan rehearsal tersedia/ditinjau.
- [ ] Final owner acceptance dan keputusan deployment preview diterima.
- [ ] Production release/branch/target/tindakan secara eksplisit diotorisasi dan dilaksanakan; **belum dilakukan**.
- [ ] Validasi akademik nyata/izin/instrumen/klarifikasi sumber selesai; **belum dilakukan**.

AC01–AC06 dan AC08–AC13 memiliki bukti otomatis/visual/real-backend accepted Phase 10–11 sesuai scope; batas bahasa materi, perangkat fisik, alarm dan hosted tetap dicatat. AC07 (termasuk SR/keyboard nyata) dan bagian perangkat AC03/04/08 memerlukan pemeriksaan manusia. AC14 dilengkapi laporan Phase 12; ini tidak mengubah semua checkbox acceptance menjadi lulus atau klaim WCAG.

## Penerimaan pemilik Phase 12

Isi **hasil aktual, perangkat/browser/URL/SHA, tanggal/penguji, status dan temuan** setelah mencoba. Nilai status: Lulus / Lulus dengan catatan / Gagal / Terblokir / Belum diuji. Semua isian manusia di bawah tetap belum diisi; review Phase 11 tidak diisikan sebagai acceptance Phase 12. Gunakan akun sintetis pada preview terisolasi yang telah disetujui, bukan data siswa nyata.

| Pemeriksaan | Langkah / expected result | Actual result | Device/browser, URL/SHA, tanggal/penguji | Status / temuan |
| --- | --- | --- | --- | --- |
| Review V2 dan V1/V2 | Baca laporan dan pasangan screenshot; identitas, navigasi dan fungsi existing dapat ditinjau | Belum diisi | — | Belum diuji / — |
| Siswa | Jalankan A1–A4 pada [skenario handover](ACADEMIC_HANDOVER.md#skenario-penerimaan-manual); tugas/target/fokus/catatan/refleksi/pesan sesuai hasil yang diharapkan | Belum diisi | — | Belum diuji / — |
| Guru BK | Jalankan B1–B2; sekolah, pesan/balasan, jadwal, refleksi berizin dan rekap sesuai batas | Belum diisi | — | Belum diuji / — |
| Administrator | Jalankan C1–C2; sekolah/pengguna/role, Excel dan audit tanpa data privat yang tidak berizin | Belum diisi | — | Belum diuji / — |
| Android fisik | Buka seluruh area inti; scroll/touch dan kontrol terakhir dapat dijangkau | Belum diisi | — | Belum diuji / — |
| iPhone jika tersedia | Buka Menu/formulir; safe area/notch/bottom nav tidak menutup tindakan | Belum diisi | — | Belum diuji / — |
| Virtual keyboard | Isi tugas/catatan/balasan dan tutup keyboard; field/tindakan tetap dapat dijangkau | Belum diisi | — | Belum diuji / — |
| Native zoom 200%/400% | Gunakan zoom browser asli; baca/aktifkan aksi tanpa kehilangan konten | Belum diisi | — | Belum diuji / — |
| Keyboard desktop | Tab/Shift+Tab/Enter/Escape pada nav, form dan dialog; fokus terlihat/kembali, tidak terperangkap | Belum diisi | — | Belum diuji / — |
| Screen reader nyata | NVDA/VoiceOver/TalkBack yang tersedia: landmark/nama/error/status dapat dipahami; akun lama tidak terbaca setelah denial/switch | Belum diisi | — | Belum diuji / — |
| Audio/notifikasi | Uji izin diizinkan/ditolak dan alarm pada tab aktif; tugas tersimpan dan batas suara dijelaskan | Belum diisi | — | Belum diuji / — |
| Tab/background | Jeda/pindah halaman/latar belakang/reload; perilaku sesuai keterbatasan existing, tidak menjanjikan alarm browser tertutup | Belum diisi | — | Belum diuji / — |
| Hosted preview/HTTPS | Sesudah approval: tiga role login/logout/refresh/denial, Secure/HttpOnly/SameSite, exact origin, assets/direct URL/download; tanpa mixed content | Belum diisi | — | Terblokir: target QA/approval pending |
| Privasi | Tinjau consent independen, masking, salinan pesan/manual, cakupan penghapusan dan pergantian akun | Belum diisi | — | Belum diuji / — |
| Panduan/batas penggunaan | Baca USER_GUIDE_ID dan ACADEMIC_HANDOVER; fungsi/batas dapat dipahami siswa/guru/evaluator | Belum diisi | — | Belum diuji / — |
| Akademik | Pembimbing meninjau instrumen, sumber dan izin; evaluasi nyata tetap terpisah dari QA | Belum diisi | — | Belum diuji / — |
| Rollback | Cocokkan artifact live/commit/env/retensi dan pelaksana; rehearsal hanya terisolasi bila disetujui | Belum diisi | — | Terblokir: artifact hosting pending |
| Keputusan preview | Pemilik menyetujui/menolak plan, project, environment dan pelaksana secara eksplisit | Belum diisi | — | PENDING OWNER APPROVAL |
| Keputusan production | Pemilik menyetujui/menolak release, SHA/branch/target, residual risks serta rollback; bukan approval visual | Belum diisi | — | PENDING OWNER APPROVAL |

**Titik berhenti:** final owner review Phase 12 lokal. Deployment belum dilakukan; tidak ada commit/push/merge. Jangan menandai proyek 100% released atau memberi hasil akademik tanpa pelaksanaan nyata.
