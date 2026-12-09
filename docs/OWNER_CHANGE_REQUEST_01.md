# Owner Change Request 01 — V2 Functional Synchronization

Status: **QA lokal Owner Change Request 01 selesai; READY FOR OWNER FINAL REVIEW. Technical release readiness tetap CONDITIONAL.** Tidak ada perubahan backend/database, commit, push, merge, atau deployment.

## Checkpoint dan batas pekerjaan

| Repository | Branch | Checkpoint saat masuk | Hasil |
|---|---|---|---|
| Frontend V2 | `redesign/calm-productivity` | `994ff819ec718db3280067441712a5db10bdf764` | Target perubahan |
| Frontend V1 | `main` | `27db3b5345c89c6a66d9a46ea33b285951700822` | Dibaca read-only |
| Frontend backup | `backup/ui-live-v1` | `16264ffb4992637bf07178f15ebcfa13d020cf2e` | Tidak diubah |
| Backend | `main` | `0a47cb3d91af81a5ef5b0156d4a1b1228a31d097` | Target integrasi, tidak diubah |

Working tree frontend bersih saat audit mulai. Perubahan source hanya dibuat di frontend. Backend dan database production tidak disentuh. Dokumentasi handover, patch V1/backend, source aktual, dan kontrak diperiksa; seluruh klaim hasil uji di bawah membedakan fixture, backend test, dan integrasi real.

## Hasil per change request

### CR-01 — Kelas pendaftaran siswa

**Klasifikasi: REQUIRED; perubahan frontend dibuat.** V2 sebelumnya membaca `/public/schools` secara dinamis, tetapi dapat memilih sekolah pertama tanpa kelas terbuka dan tidak memaksa pemilihan kelas. V2 kini hanya menawarkan sekolah yang mempunyai kelas terbuka, menggunakan kelas yang dikirim server, menampilkan placeholder dan mereset kelas saat sekolah berubah. Loading, error/retry, serta roster sekolah kosong dibedakan. Submit ditolak bila kelas tidak dipilih atau kontrol kelas tidak tersedia. Fallback single-school yang membaca kelas dari `/state` dipertahankan.

Backend checkpoint `0a47cb3` mengisi X, XI, XII pada sekolah baru dan migration existing menambahkan tingkat yang belum ada tanpa menimpa row kelas existing. Frontend tidak meng-hardcode daftar tersebut. `GET /public/schools` mengirim kelas aktual; server `registerUser` tetap memeriksa sekolah aktif dan kelas terbuka. Hasil tidak membuktikan migration production telah dijalankan.

**Risiko data siswa lama:** `User.cls` adalah string dan tidak memiliki foreign key ke `Classroom`. Mengganti nama row kelas pada database tidak otomatis mengubah `User.cls`; data akun tetap ada, tetapi agregasi jumlah per kelas yang membandingkan label tepat dapat tidak cocok. Perlu inventaris/keputusan pemilik sebelum perubahan data kelas lanjutan; tidak ada mutasi database yang dilakukan.

### CR-02 — Penerima Guru BK konsultasi

**Klasifikasi: REQUIRED; frontend V2 diadaptasi ke backend terbaru.** `/state` siswa mengirim `db.gurus` aktif dari sekolah sesi; form V2 menampilkan pilihan wajib, validasi ulang terhadap roster, empty state jika array valid kosong, dan status belum terverifikasi untuk bentuk kontrak yang tidak valid. Tidak ada nama guru hardcoded atau fallback diam-diam ke inbox sekolah. Pilihan ikut context-bound draft V2; roster baru diterapkan saat `/state` berhasil diperbarui. Nama roster dan penerima di-escape oleh shared select/HTML helper.

`POST /messages` V2 mengirim `recipientId`, `id`, `topic`, `text`, dan `shareReflection`. `recipientId` opsional pada validasi backend agar V1 live tetap kompatibel; payload V2 selalu memerlukannya. Backend memeriksa role guru, status aktif dan `schoolId`; pesan baru 201, retry identik 200, ID/payload berbeda 409, penerima tidak tersedia 400. Inbox guru hanya memuat pesan tujuan sendiri dan pesan legacy `recipientId=null` dari sekolahnya. PATCH memakai `revision`; akses gagal atau revision basi mengikuti 409 existing.

History siswa dan inbox guru menampilkan `recipientName` dari server. Pesan legacy diberi penjelasan bahwa ia tidak memiliki penerima khusus dan mengikuti akses sekolah. Respons outbox aktual backend saat ini tidak mengirim `status` atau timestamp; UI lama hanya menampilkan status bila tersedia dan tidak membuat status/waktu baru. Ini merupakan batas kontrak existing, bukan perubahan backend yang dilakukan di sini.

**Kompatibilitas V1/privacy:** klien V1 lama tetap dapat mengirim payload tanpa penerima dan pesan tersebut menjadi pesan legacy dengan akses sesuai sekolah. Jangan sambungkan kandidat V2 ke backend lama yang dapat mengabaikan `recipientId`; respons HTTP sukses saja tidak membuktikan routing penerima. SHA Railway dan status migration Neon belum diverifikasi. Tidak ada endpoint DELETE pengguna pada route admin aktual; akun dinonaktifkan melalui PATCH dan session dicabut. Namun FK `Message.recipientId ON DELETE SET NULL` berarti penghapusan permanen akun guru melalui operasi database dapat mengubah pesan bertarget menjadi legacy yang terlihat oleh guru sekolah lain. Ini memerlukan keputusan privasi sebelum operasi penghapusan permanen/production release.

### CR-03 — Panduan Belajar pada workspace Guru BK

**Klasifikasi: REQUIRED; perubahan frontend dibuat.** Item Panduan dihilangkan dari navigasi Guru BK dan `canOpen('panduan','guru')` kini menolak route internal lama; router kembali ke dasbor guru. Siswa tetap dapat membuka route Panduan. Public guides, shared reader/materials/assets/PDF, `g-konten` Kelola Konten, `a-materi` Kelola Materi, dan `a-panduan` tidak dihapus atau diubah.

Route unik tetap berjumlah 38 karena `panduan` masih menjadi view siswa; tujuan workspace Guru BK turun satu menjadi 12. Route inventory dinamis QA diperbarui untuk menguji Panduan hanya untuk siswa.

### FE-04 — Filter admin saat respons async

**Klasifikasi: ALREADY IMPLEMENTED; tidak ada perubahan logic admin.** V2 `staffDraft` mempertahankan nilai draft, fokus dan caret saat resource async menggambar ulang halaman; query memakai filter yang sudah diterapkan. Regression tertarget diperluas pada Data Siswa dan Manajemen Pengguna, termasuk respons sekolah/user yang ditunda dan memastikan mengetik tidak mengirim filter sebelum Apply.

## Perubahan frontend

- Pendaftaran: `src/features/auth/auth-page.js`, `src/features/auth/auth-actions.js`, `src/components/public-shell.js` (disabled field tidak disimpan sebagai draft; ini menjaga default sekolah valid setelah katalog async dimuat).
- Konsultasi: `src/features/consultations/student-consultations.js`, `src/features/consultations/teacher-consultations.js`.
- Akses/navigasi: `src/app/access.js`, `src/components/navigation-items.js`, `scripts/phase-10-support.mjs`.
- Fixture dan test: `dev/preview-api.js`, `tests/frontend/owner-change-request.spec.js`, `tests/frontend/student-workspace.spec.js`, `tests/frontend/workflows.spec.js`, `tests/frontend/staff-workspace.spec.js`, `tests/e2e/owner-change-request.spec.js`, dan pembaruan route count pada `tests/e2e/phase-11.spec.js`.
- Dokumen existing diperbarui: `docs/USER_GUIDE_ID.md`, `docs/ACADEMIC_HANDOVER.md`, `docs/status-kebutuhan.md`, `docs/UI_REDESIGN_CHECKLIST.md`, `docs/kontrak-api-frontend.md`, `docs/alur-frontend.md`, `docs/alur-aplikasi.md`, dan addendum status pada `docs/UI_REDESIGN_PHASE_12.md`. Bukti QA historis tidak diubah.

Calm Productivity, shared UI, auth, API, permission backend, timer, agenda, consent, materi, dan kedua model perencanaan tidak diubah.

## Hasil dan kondisi saat recovery dimulai (riwayat entry)

Bagian ini mempertahankan status yang ditemukan sebelum recovery. Hasilnya tidak digabungkan dengan run final di bawah.

| Pemeriksaan | Hasil aktual | Batas |
|---|---|---|
| Regression UI tertarget perubahan baru | **9/9 PASS** | Playwright fixture sintetis; bukan bukti authorization backend |
| Admin delayed filter | **PASS** | Meliputi Manajemen Pengguna dan Data Siswa, response sekolah/user tertunda, draft/focus dan explicit apply |
| Backend suite existing | **12/12 PASS** pada PostgreSQL disposable loopback; runner menghapus DB uji | Bukan integrasi V2 UI dan bukan bukti deployment production |
| Frontend unit | **8/8 PASS** | Unit suite saja |
| Frontend full regression | **BELUM SELESAI**; mulai 302 test, runner dihentikan setelah output 24 test | Test 1–19, 22–24 ditandai gagal; test 20–21 lulus. Tidak ada final reporter stack trace. 22 kasus access-cache belum dapat dinyatakan lulus pada kandidat ini |
| Real frontend/backend integration | **BELUM DIJALANKAN** | Runner Windows kemudian menolak pembuatan proses baru: `CreateProcessWithLogonW`, error 1909. Belum ada bukti V2 routing/permission pada API yang berjalan |
| Build dan local release check | **BELUM DIJALANKAN** setelah perubahan | Tidak boleh disimpulkan dari build historis Phase 12 |
| Cross-browser/axe pada kandidat | **BELUM DIJALANKAN ulang** | Hasil historis tidak dicampur dengan kandidat ini |

Backend baseline lulus dengan `node scripts/phase-11-environment.mjs backend-tests`: environment mengonfirmasi database lokal loopback bernama acak, semua variabel koneksi dioverride, seed demo nonaktif, dan database QA milik runner dihapus. Ringkasan tersanitasi: `test-results/phase-11/environment-backend-tests.json`; log: `test-results/phase-11/backend-backend-tests.log`.

Screenshot dengan fixture/data sintetis tersedia pada [owner-change-request-01](owner-change-request-01/): registrasi sekolah/kelas, tidak ada kelas terbuka, konsultasi desktop/mobile, roster kosong, history dengan penerima, inbox guru, sidebar/menu mobile guru tanpa Panduan, Panduan siswa, dan filter admin sesudah delayed response. Screenshot bukan bukti integrasi real.

Catatan entry: `teacher-inbox-recipient.png` adalah tangkapan desktop penuh dan `teacher-sidebar-without-guides.png` belum menjadi crop sidebar mandiri. Pada recovery, tes capture dijalankan ulang dan screenshot sidebar desktop terpisah dibuat; bukti akhir dicatat di manifest.

## QA recovery dan hasil final — 9 Desember 2026

### Diagnosis attempt sebelumnya

Laporan lama tidak memiliki final reporter summary untuk attempt yang berhenti setelah 24 hasil. Error-context lama menunjukkan access-cache gagal sebelum workspace siap dan QA11-05 berhenti sebelum `#rt` tersedia. Reproduksi awal dengan webServer otomatis juga tidak selesai; setelah Vite diuji dan dijalankan lebih dahulu, test kasus yang sama lulus dan seluruh 22 access-cache regression lulus. Karena itu kegagalan access-cache/guard lama diklasifikasikan **TEST INFRASTRUCTURE (bootstrap server belum tervalidasi)**; tidak ada error Windows 1909 pada run recovery.

Full rerun pertama menghasilkan lima kegagalan yang teridentifikasi, bukan dianggap seluruhnya akibat runner:

- `design-system.spec.js`: test membaca font dari `dist` sebelum build kandidat tersedia (**TEST INFRASTRUCTURE / prasyarat build**). Setelah `npm.cmd run build`, test lulus.
- Dua test registrasi mengharapkan kelas otomatis terpilih dan memvalidasi kata sandi sebelum kelas dipilih (**OUTDATED TEST EXPECTATION**). Test sekarang memilih kelas aktual untuk memeriksa validasi lainnya dan secara eksplisit memastikan fallback single-school tetap meminta pilihan kelas.
- Dua test navigasi Guru masih memasukkan route Panduan (**OUTDATED TEST EXPECTATION**, bertentangan dengan CR-03). Daftar tujuan Guru diperbarui; test siswa, route inventory dan direct-route guard tetap dipertahankan.
- Test integrasi awal mengasumsikan roster tidak memiliki placeholder/urutan tetap, `GET /state` guest harus `401`, dan outbox siswa mengembalikan `recipientId` (**FIXTURE/API CONTRACT MISMATCH**). Assertion diperbaiki mengikuti kontrak aktual: roster dibandingkan sebagai himpunan, session denial diuji pada endpoint Guru terlindungi, dan history memeriksa `recipientName`. Tidak ada permission atau API yang diubah.
- Test integrasi yang telah disesuaikan sempat timeout pada attempt diagnostic pertama; instrumentasi bertag mengisolasi assertion kontrak di atas. Instrumentasi kemudian dihapus. Attempt dan alasan yang diketahui dicatat pada `test-results/owner-change-request-01/attempt-history.md`.

Tidak ditemukan bug aplikasi yang memerlukan perbaikan source pada recovery. Perubahan implementasi recovery terbatas pada assertion/test setup yang memang sudah usang atau tidak sesuai kontrak, cakupan integrasi, serta screenshot capture.

### Verifikasi final

| Pemeriksaan final | Hasil | Cakupan dan batas |
|---|---:|---|
| Full frontend regression, `playwright.frontend.config.js` | **302/302 PASS; 0 failed, 0 skipped, 0 flaky; exit 0** | Satu worker seperti konfigurasi existing; Edge. Termasuk seluruh 22 access-cache cases, CR-01, filter admin, route/role guard, session fallback, responsive dan accessibility cases. Durasi reporter 11.9 menit. Run summary: `test-results/owner-change-request-01/frontend-final/.last-run.json`. |
| Akses/cache tertarget | **22/22 PASS** | Run terpisah untuk diagnosis; overlap dengan 302, tidak ditambahkan sebagai test unik. |
| Test targeted setelah koreksi assertion/build | **5/5 PASS** | Build asset, validasi registrasi, fallback single-school, navigasi Guru desktop/mobile; overlap dengan full suite. |
| UI Owner Change Request dan filter admin | **9/9 PASS sebelumnya; test final termasuk dalam 302** | Fixture sintetis. Edge targeted tambahan 13/13 mencakup CR-01, registrasi, route Guru dan admin filter. Tidak membuktikan authorization backend. |
| Unit frontend | **8/8 PASS** | `npm.cmd test`. |
| Backend baseline | **12/12 PASS sebelumnya** | PostgreSQL disposable lokal, sebagaimana bukti awal; tidak dijalankan ulang dan tidak dihitung sebagai integrasi UI baru. |
| Real frontend/backend integration | **1/1 PASS** | Microsoft Edge, backend checkpoint `0a47cb3`, API nyata tanpa route interception dan PostgreSQL disposable lokal. Mencakup kelas tersedia/tidak tersedia, roster aktif/sekolah, `recipientId`, riwayat `recipientName` setelah reload, inbox/reply, akses sesama sekolah/lintas sekolah, PATCH tanpa hak, retry/idempotensi, payload berubah, revision conflict, legacy message, recipient nonaktif, tidak ada reroute, logout dan identity switching. |
| Axe pada state terdampak | **7 state; 0 violation; 0 incomplete** | Registrasi ID/EN, konsultasi ID/EN, inbox Guru ID/EN, filter pengguna Admin ID. Scan memakai Edge dan tag WCAG 2 A/AA, 2.1 AA, 2.2 AA, best-practice; bukan sertifikasi WCAG. |
| Cross-browser subset | **13/13 PASS pada Edge** | Firefox, Chromium dan WebKit executable tidak tersedia. Tidak mengunduh browser; engine selain Edge tetap pending. Full 302 juga berjalan pada Edge. |
| Production build | **PASS** | Vite 7.3.8, 85 module; aset font Manrope dan Plus Jakarta Sans tersedia lokal. |
| Local release check | **PASS** | Proxy/routes, PDF identitas, tujuh diagram dan 18 lembar latihan ID/EN. Tidak menguji cloud. |
| Bundle scan | **47 file; pola fixture/dev/credential yang diperiksa tidak ditemukan** | Pemeriksaan pola terbatas, bukan klaim universal tidak ada rahasia. Test build juga memastikan fixture transport/showcase tidak masuk bundle. |
| Database QA cleanup | **PASS; database final runner dihapus dan diverifikasi tidak ada** | Connection target lokal loopback; semua URL efektif dioverride untuk DB acak runner; `SEED_DEMO=false`. Satu DB dari attempt awal yang terhenti dibersihkan dengan guard prefix runner dan diverifikasi hilang. Backend/Vite QA listeners sudah ditutup; PostgreSQL lokal runner tetap hidup di port 5432. Tidak ada production DB disentuh. |

Full run awal 302 test dengan lima kegagalan disimpan di `test-results/owner-change-request-01/frontend-full/`; reporter hasil final tersimpan di `frontend-final/`. Test result yang overlap tidak dijumlahkan. Log server/database attempt pertama disalin ke `prior-phase11/` dan attempt timeout ke folder terpisah. Final integration environment melaporkan `databaseRemoved: true`; pemeriksaan tambahan memastikan DB tersebut tidak lagi ada.

### Screenshot dan file pada recovery

Screenshot existing diperiksa dan tetap cocok dengan source kandidat. Sidebar Guru BK mandiri desktop kini tersedia sebagai [teacher-sidebar-desktop.png](owner-change-request-01/teacher-sidebar-desktop.png); menu mobile, inbox, registrasi, konsultasi, panduan siswa dan delayed admin filters tetap tersedia. [Manifest bukti Owner Change Request](owner-change-request-01/manifest.json) mencantumkan seluruh 13 screenshot sintetis. Full regression juga menghasilkan ulang tiga screenshot QA11-05 dan memperbarui [manifest Phase 11](redesign-phase-11/manifest.json); tangkapan access-guard menggunakan fixture penolakan terisolasi, bukan backend live. Screenshot bukan bukti integrasi nyata.

Checksum tiga screenshot Phase 11 yang diperbarui cocok dengan berkasnya. Pemeriksaan juga menemukan tujuh checksum JSON evidence lain pada manifest Phase 11 sudah tidak cocok; nilai manifest tersebut identik dengan checkpoint Git sebelum recovery, sehingga tidak diubah sebagai bagian dari pekerjaan ini.

Pada tahap QA recovery sebelum final review ini, tidak ada source aplikasi atau backend yang diubah. Closure ini menambahkan perubahan presentasi minimum pada `src/features/auth/auth-page.js`, `src/features/auth/auth-actions.js`, `src/components/public-shell.js`, `src/features/consultations/student-consultations.js`, dan `src/styles/student-workspace.css`; cakupannya dijelaskan di bawah. Test, QA log dan bukti recovery sebelumnya tetap dipertahankan. Debug marker diagnostic sudah dibersihkan.

## Kesiapan dan hal yang masih menunggu

**QA Owner Change Request 01: READY FOR OWNER FINAL REVIEW. Technical release readiness: CONDITIONAL. Owner acceptance dan production release tetap PENDING.** Cross-browser engine selain Edge belum dapat diverifikasi karena instalasinya tidak tersedia. Masih perlu verifikasi pemilik/staging atas hosted backend SHA dan migration production, implikasi perubahan label kelas pada `User.cls` siswa lama, perilaku pesan legacy dengan akses sekolah, serta keputusan privasi untuk penghapusan permanen Guru yang dapat mengubah `recipientId` menjadi null. Tidak ada klaim keamanan universal atau evaluasi akademik.

Tidak ada Phase 13/12.1, perubahan backend/database production, commit, push, merge, preview promotion, atau deployment. Branch redesign dan working tree implementasi tetap dipertahankan untuk review pemilik.

Tidak ada Phase 13/12.1, commit, push, merge, preview promotion, atau deployment.

## Final Review Closure

Final review findings OCR01-UI-01 sampai OCR01-UI-04 telah diperiksa pada kandidat frontend `994ff81` dengan working tree Owner Change Request yang sudah dirty saat pemeriksaan dimulai. Perubahan di bawah tetap berada di frontend dan tidak mengubah API, backend, database atau data.

| Temuan | Hasil | Resolusi dan verifikasi |
|---|---|---|
| OCR01-UI-01 — layout pengingat BK mobile | **Reproduced; fixed** | Empty state dan form kini tersusun vertikal ketika lebar container berada di bawah 900px; tanggal dan jam bertumpuk di bawah 480px. Desktop tetap dua kolom. Input dan tombol Tambah Pengingat BK memakai lebar ruang yang tersedia. Uji pada 320, 360, 390, 430, 768 dan 1440px memastikan tidak ada horizontal overflow dan tombol pengingat/pesan dapat di-scroll ke posisi di atas bottom navigation. Mekanisme reminder, alarm, izin notifikasi dan penyimpanan tidak diubah. |
| OCR01-UI-02 — tombol registrasi saat katalog tidak tersedia | **Reproduced; fixed** | Tombol Daftar disabled ketika katalog masih loading, error, atau tidak menyediakan sekolah/kelas terbuka; tersedia kembali setelah katalog valid. State disabled diperiksa dalam ID dan EN. Perbaikan juga memisahkan state busy request dari disabled prasyarat agar rerender bahasa/draft tidak salah menampilkan “Memproses…” atau membuka submit prematur. Validasi dan payload existing dipertahankan. |
| OCR01-UI-03 — skip link pada screenshot riwayat | **Screenshot artifact; keyboard behavior correct** | Kondisi direproduksi: `test-results/owner-change-request-01/skip-link-fullpage-repro.png` menunjukkan browser full-page menempatkan skip link fixed di tengah hasil stitching. Pada saat itu `document.activeElement` bukan skip link dan computed transform tetap menyembunyikannya; tidak ada bug focus setelah kirim pesan. Screenshot final mengambil kartu riwayat saja. Regression keyboard memastikan skip link tetap dapat dicapai keyboard dan memindahkan fokus ke konten utama. Fitur aksesibilitas tidak disembunyikan atau dihapus. |
| OCR01-UI-04 — navigasi mobile Guru BK | **Already correct; verified** | Menu dapat di-scroll independen hingga Angket Proposal; Profil & pengaturan dan Keluar tetap tersedia, dan Panduan Belajar tidak muncul. Regression memeriksa keyboard trap, Escape, focus return, background lock, dan menu account actions. Uji reminder serta tombol kirim memastikan bottom navigation tidak menghalangi kontrol setelah scroll dan tidak ada horizontal overflow. CSS safe-area existing dipertahankan; perangkat fisik belum diuji. |

### Targeted verification setelah refinement

| Pengujian | Hasil terbaru | Bukti |
|---|---:|---|
| Owner Change Request UI suite | **9/9 PASS**; kemudian **2/2 PASS** untuk assertion screenshot, skip-link dan reminder terakhir | `test-results/owner-change-request-01/final-review-targeted-r3/.last-run.json`, `final-review-ui-r2/.last-run.json` |
| Registration dan auth busy/error/retry regression | **2/2 PASS** untuk kasus registrasi; cakupan auth yang terkait masuk juga ke 7 test berikut | `test-results/owner-change-request-01/final-review-registration-r2/.last-run.json` |
| Regression auth, mobile menu/keyboard, konsultasi/pengingat existing | **7/7 PASS** | `test-results/owner-change-request-01/final-review-regression/.last-run.json` |
| Axe pada 7 state terdampak/terkait, Edge | **0 violation; 0 incomplete** | `test-results/owner-change-request-01/axe-output-final-review/.last-run.json`; skenario tercantum di `test-results/owner-change-request-01/axe-regression.spec.js` |
| Production build | **PASS** | `npm.cmd run build` |
| Local release check | **PASS** | `npm.cmd run check:release`; cloud tidak diuji |

Full regression **302/302** dan unit **8/8** adalah baseline QA sebelumnya, bukan run baru untuk closure ini. Real integration **1/1** juga dipertahankan sebagai bukti kandidat sebelumnya dan tidak dijalankan ulang: ringkasan terkonsolidasi ada di [real-integration-summary.json](owner-change-request-01/real-integration-summary.json), result marker di `test-results/owner-change-request-01/real-integration-final-clean/.last-run.json`. Ringkasan seluruh baseline, targeted checks, dan batasannya ada di [verification-summary.json](owner-change-request-01/verification-summary.json). Tidak ada hasil historis Phase 11 yang diubah agar tampak sebagai pengujian baru.

Screenshot yang terdampak telah diambil ulang: [registrasi tanpa kelas terbuka](owner-change-request-01/registration-no-open-class.png), [konsultasi mobile](owner-change-request-01/student-consultation-mobile.png), [empty state dan form pengingat mobile](owner-change-request-01/student-consultation-reminder-mobile.png), [riwayat konsultasi](owner-change-request-01/student-consultation-history-recipient.png), dan [menu mobile Guru BK di item terakhir](owner-change-request-01/teacher-mobile-menu-last-items.png). [Manifest screenshot](owner-change-request-01/manifest.json) berisi daftar terbaru. Versi screenshot lain yang masih valid tetap dipertahankan.

Tujuh checksum JSON Phase 11 yang tidak cocok dengan file aktual adalah `access-guard-verification.json`, `axe-en-results.json`, `axe-id-results.json`, `environment-verification.json`, `overlay-axe-results.json`, `real-integration-summary.json`, dan `verification-summary.json` di `docs/redesign-phase-11/`. File JSON tersebut tracked dan bersih pada checkpoint Git awal, sementara nilai checksum yang tidak cocok sudah tercatat di manifest pada checkpoint tersebut. Jadi ketidakcocokan diwarisi, bukan dibuat oleh closure ini. Timestamp manifest lebih lama daripada timestamp lokal file JSON; ini konsisten dengan kemungkinan manifest belum diregenerasi setelah bukti JSON diperbarui, tetapi urutan penyebab spesifik tidak dapat dibuktikan dari Git. Isi bukti historis dan checksum JSON tidak diubah.

Phase progression tidak menjadi release approval: owner acceptance dan production release tetap **PENDING**. Hosted backend SHA/migration production, keputusan privasi legacy dan penghapusan permanen Guru, browser non-Edge, perangkat fisik/native safe-area, serta pertimbangan release lain di atas tetap pending. Tidak ada commit, push, merge, atau deployment.

## Penutupan temuan credential pre-commit — 9 Desember 2026

Dua password tetap pada `tests/e2e/owner-change-request.spec.js` telah diganti dengan nilai yang diterima melalui environment khusus test. Runner membuat password admin dan password akun QA dengan `node:crypto` `randomBytes(32).toString('base64url')` pada setiap run. Masing-masing sepanjang 43 karakter, dalam batas validasi autentikasi backend 6–128 karakter. Password akun QA yang sama dipakai untuk pembuatan akun, login dan alur assertions pada satu run. Nilainya tidak ditulis ke file, dokumentasi, screenshot atau reporter; output runner juga menyaring nilai tersebut bila muncul.

Akun admin, siswa dan Guru BK dibuat lewat API/bootstrap lokal pada database PostgreSQL disposable yang dimiliki runner. Sebelum test, runner memverifikasi endpoint loopback port 5432, membuat database bernama acak, mengarahkan seluruh variabel koneksi ke database itu, menerapkan migration backend yang ada, dan menonaktifkan seed demo. Backend tetap pada `main` checkpoint `0a47cb3`, bersih dan tidak diubah; kontrak autentikasi tetap sama.

Real integration Owner Change Request 01 lulus **1/1** pada Microsoft Edge dengan backend `0a47cb3`; test berdurasi 6,3 detik. Reporter menyimpan status `passed` pada `test-results/e2e/.last-run.json`, dan log runner tidak memuat password lama maupun nilai password runtime. Cakupan integrasi tetap mencakup kelas registrasi, roster penerima, persistence/riwayat, inbox/reply, scope akses, retry/idempotensi, revision conflict, legacy consultation, konselor nonaktif dan pergantian identitas.

Playwright melaporkan test lulus, tetapi proses runner tidak menyelesaikan finalisasi otomatis. Karena itu cleanup diverifikasi terpisah: guard memeriksa catatan runner, pola nama database milik run tersebut dan koneksi PostgreSQL loopback; database QA yang masih ada dihapus dengan `DROP DATABASE ... WITH (FORCE)`, lalu query ulang memastikan database tidak ditemukan. Tidak ada database production yang digunakan atau disentuh. File `test-results/phase-11/environment-serve.json` mencatat keberhasilan cleanup; ini adalah bukti integrasi lokal, bukan perubahan source aplikasi.

Perubahan untuk penutupan ini terbatas pada test E2E, runner integrasi lokal dan laporan/ringkasan integrasi. Tidak ada perubahan source aplikasi production, backend, schema, migration, autentikasi, main atau backup. Full regression 302 test tidak diulang karena perubahan hanya pada credential E2E dan runner disposable.
