# Phase 06 — Public Pages & Authentication Redesign

7 Desember 2026 · branch `redesign/calm-productivity`.

Phase 05 telah disetujui. Implementasi Phase 06 memakai identitas Calm Productivity, semantic tokens dan shared UI Phase 02, serta standar visual shell/dashboard Phase 03–05. **Phase 07 Student Workspace belum dimulai; menunggu persetujuan visual.** Tidak ada merge ke main, commit otomatis, deployment, perubahan backend atau mutasi database nyata.

Acuan: [master brief](TIME_TO_STUDY_UI_REDESIGN.md), [audit 38 view](UI_REDESIGN_AUDIT.md), [implementation plan](UI_REDESIGN_IMPLEMENTATION_PLAN.md), [checklist](UI_REDESIGN_CHECKLIST.md), [design system](UI_DESIGN_SYSTEM.md), [Phase 03/04](UI_REDESIGN_PHASE_03_04.md), dan [Phase 05](UI_REDESIGN_PHASE_05.md).

## Inventaris dan hasil implementasi

| Halaman/state aktual                             | Hasil Phase 06                                                                                                                         |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `home` / landing                                 | Full layout editorial: hero dua kolom, manfaat, preview produk, perjalanan belajar, dukungan BK, sembilan panduan, informasi privasi   |
| `login-siswa`                                    | Shell auth bersama, login email/password, akses pendaftaran, password visibility, bantuan akun                                         |
| Pendaftaran siswa                                | Mode existing `authTabs.s=daftar`, bukan route baru; nickname, sekolah/kelas, email, konfirmasi password dan consent tetap             |
| `login-guru`                                     | Login dengan akun yang dibuat admin; penjelasan akses dipertahankan                                                                    |
| `login-admin` / `/admin/login`                   | Login admin dengan native validation existing; direct URL, refresh dan history tetap                                                   |
| Bantuan akun / “Lupa kata sandi?”                | Dialog existing diberi visual baru; tetap menjelaskan bahwa pemulihan email belum tersedia                                             |
| Panduan publik                                   | Learning library di landing; sembilan topik existing, detail pembaca, ilustrasi, PDF, TXT dan lampiran/video/link dari snapshot actual |
| `tentang-karya` / `/tentang-karya`               | Layout editorial untuk atribusi, versi, identitas, dokumen dan kontribusi; copy/kredit tetap                                           |
| `ketentuan-penggunaan` / `/ketentuan-penggunaan` | Reading layout untuk enam bagian ketentuan existing, tanpa mengubah isi                                                                |
| Informasi privasi publik                         | Bagian landing dengan akses dari menu dan form siswa; pengelolaan privasi tetap di view siswa existing setelah login                   |
| Register guru/admin                              | **Tidak tersedia**, tidak ditambahkan. Guru/admin tetap menerima akun dari admin/pengelola                                             |
| Reset password dan verification page             | **Tidak tersedia**, tidak dibuat route, token, form atau endpoint baru                                                                 |

Tetap **38 view router**; tidak menambahkan atau mengganti kontrak URL produksi. Library publik adalah bagian `home`, pendaftaran adalah mode `login-siswa`, dan bantuan/detail panduan berupa dialog. Library `panduan` setelah login serta workspace siswa/guru/admin lainnya tidak didesain ulang. Pembaca baru dipakai hanya ketika membuka panduan dari konteks publik.

## URL preview lokal

Preview development memakai fixture terisolasi dan banner **DATA CONTOH**. Seluruh API ditangani adapter dalam memori, tanpa fallback ke backend. URL berikut diverifikasi menampilkan judul yang benar, tanpa pageerror dan **0 request API jaringan**:

| Tujuan                | Preview                                                                                                  |
| --------------------- | -------------------------------------------------------------------------------------------------------- |
| Landing               | [Buka landing](http://127.0.0.1:5174/preview.html?role=login&view=home)                                  |
| Login siswa           | [Buka login siswa](http://127.0.0.1:5174/preview.html?role=login&view=login-siswa)                       |
| Login guru BK         | [Buka login guru](http://127.0.0.1:5174/preview.html?role=login&view=login-guru)                         |
| Login admin           | [Buka login admin](http://127.0.0.1:5174/preview.html?role=login&view=login-admin)                       |
| Register siswa        | [Buka pendaftaran siswa](http://127.0.0.1:5174/preview.html?role=login&view=login-siswa&mode=register)   |
| Public guide library  | [Buka library](http://127.0.0.1:5174/preview.html?role=login&view=home&section=panduan-publik)           |
| Contoh detail panduan | [Buka panduan pertama](http://127.0.0.1:5174/preview.html?role=login&view=home&guide=0)                  |
| Tentang karya         | [Buka atribusi](http://127.0.0.1:5174/preview.html?role=login&view=tentang-karya)                        |
| Ketentuan             | [Buka ketentuan](http://127.0.0.1:5174/preview.html?role=login&view=ketentuan-penggunaan)                |
| Informasi privasi     | [Buka informasi privasi](http://127.0.0.1:5174/preview.html?role=login&view=home&section=privasi-publik) |

Bantuan akun dapat dibuka melalui “Lupa kata sandi?” pada login siswa/guru. Kredensial preview existing untuk mencoba login: `siswa@preview.test`, `guru@preview.test`, atau `admin@preview.test`, sandi `preview123`. Adapter preview existing tidak membuat akun baru; formulir register dapat direview, sedangkan keberhasilan pendaftaran diuji melalui adapter tes terisolasi yang memeriksa payload. Ini bukan bukti pendaftaran backend nyata.

Jalankan server dari `frontend/` bila belum aktif:

```powershell
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5174 --strictPort
```

`http://127.0.0.1:5174/`, `/admin/login`, `/tentang-karya`, dan `/ketentuan-penggunaan` tetap menggunakan API existing pada entry aplikasi biasa. Login siswa/guru tetap memakai navigasi internal existing. Parameter `view/mode/section/guide` di atas diproses hanya oleh `dev/preview-entry.js`; tidak memperluas router produksi.

## Desain dan arsitektur

- Landing memakai headline “Belajar dengan ritmemu sendiri.”, Forest CTA siswa, secondary CTA guru, ilustrasi ruang belajar SVG lokal, dan daftar manfaat bernomor dengan garis editorial. Bagian perjalanan belajar, dukungan BK, preview dan library mempunyai komposisi berbeda.
- Navbar publik menyediakan brand, tautan bagian, ID/EN, pemilih login dua role dan menu responsif. Akses admin tetap melalui mekanisme direct URL existing; tidak dimasukkan ke pemilih login siswa/guru.
- Auth desktop memakai brand/ilustrasi di kiri dan form berukuran nyaman di kanan. Mobile memprioritaskan form dan menyembunyikan panel ilustrasi. Header/language tetap dapat diakses; semua konten mengikuti tinggi dokumen, bukan form dengan fixed height.
- Sumber palette, fonts, button, field, checkbox, badge dan heading tetap Phase 02. Batas input menggunakan token `--ds-input-border`, focus mengikuti token Forest. Font dipakai dari aset lokal; link Google Fonts yang menduplikasi font existing di `index.html` dihapus.
- Ilustrasi landing dan password-eye berupa SVG inline lokal orisinal, tanpa service eksternal atau animasi. Ilustrasi auth memakai SVG Phase 05. Semuanya mengikuti outline styling; ilustrasi dekoratif memiliki `aria-hidden` dan `focusable=false`.
- Screenshot dashboard Phase 05 disalin menjadi aset produk statis di `src/assets/illustrations/dashboard-preview.png`, dimuat lazy, dengan alt/caption **data sintetis/fixture**. Ini bukan state dashboard aktif atau fallback ketika API gagal. Transport fixture tetap tidak masuk produksi.
- CSS baru di `public.css` dibatasi pada `.cp-public`, header/modal publik, serta `body.calm-public`. CSS dan renderer dashboard/shell yang disetujui tidak diubah.
- `public-shell.js` menyatukan navbar, dialog publik dan lifecycle presentasi auth. `navigation.js` mempertahankan kontrak `topbar/appShell/pageHeader/countClassStudents` untuk renderer existing.

Footer tetap memanggil `renderWorkFooter()` existing tanpa perubahan teks atau metadata: institusi, identitas Time to Study, Created by, konsep/proposal/HTML awal, Doni Syahtria, Asyura Nur Agisha, versi, tanggal dokumentasi, atribusi/hak pihak ketiga, copyright, About dan Terms. Isi atribusi/ketentuan serta dokumen PDF tidak diedit. Perubahan `work-info.js` hanya pada class/id frame.

## Kontrak fungsi yang dilindungi

`auth-actions.js`, `api.js`, `sync.js`, route guard, `navigation.js` aplikasi, timer, handler perencana dan kedua model data tetap. Pemeriksaan diff file terlindungi menunjukkan tidak ada perubahan.

| Kontrak           | Perlindungan                                                                                                                                                                                                     |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Autentikasi       | Renderer tetap memanggil `authenticate(role, register)`; cookie, endpoint, payload, validasi dan `authBusy` tidak dipindahkan atau ditulis ulang                                                                 |
| IDs               | `em`, `pw`, `pw2`, `nm`, `kl`, `schoolId`, `ag`, `er`, `.auth` tetap tersedia pada mode yang sesuai                                                                                                              |
| Validasi          | Siswa/guru memakai handler existing melalui form `novalidate`; Enter kini memakai submit form yang sama. Admin mempertahankan native email/required/minlength existing                                           |
| Sekolah/kelas     | `registrationContext`, kelas terbuka, perubahan sekolah dan fallback single-school tetap mengikuti snapshot/capabilities existing                                                                                |
| Consent           | Pernyataan existing, kondisi checkbox dan `consentVersion=2026-12-03` tetap; tidak pernah dicentang otomatis oleh redesign                                                                                       |
| Busy/error        | Tombol tetap dinonaktifkan oleh handler existing. Observer UI hanya memperlihatkan busy/label, fokus error dan state password; tidak mengirim request atau menambah gate domain                                  |
| Draft auth        | Nilai kontrol ditangkap sebelum render dan dipulihkan sesudahnya pada role/mode yang sama; berlaku untuk bahasa, tab siswa dan respons sekolah terlambat. Hanya dalam memori, tanpa storage atau dispatch change |
| Pembersihan draft | Snapshot dibuang ketika meninggalkan view autentikasi/role, termasuk login berhasil. Tidak dipulihkan ke workspace atau akun lain                                                                                |
| Password          | Toggle berlabel/pressed/controls hanya mengganti type input; nilai dan autocomplete username/current-password/new-password tetap sesuai konteks                                                                  |
| Recovery          | Dialog bantuan tetap menyatakan pemulihan email belum tersedia; tidak membuat email reset, token atau klaim keberhasilan palsu                                                                                   |
| Panduan/lampiran  | Konten `studyGuides`, langkah, contoh dan worksheet tetap; attachment membaca `db.guideAttachments`. Escaping teks dan aturan link HTTP(S)/noopener existing dipertahankan                                       |
| Dialog            | `openModal()` mendapat opsi UI opt-in untuk styling, scroll lock dan fokus container. Default legacy tetap; timer/alarm/editor existing tidak memakai opsi publik                                                |

Pembaca panduan memulai scroll di heading, bukan langsung melompat ke tombol unduh yang jauh di bawah. Fokus keyboard dibatasi dialog existing, Escape/backdrop/Close mengembalikan fokus, dan background scroll dikembalikan saat dialog ditutup. Pergantian bahasa memfokuskan kembali tombol bahasa yang baru dirender.

## Pengujian dan bukti

| Pemeriksaan                                         | Hasil                                                                                                                        |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Baseline Phase 05                                   | **68/68 lulus** pada pemeriksaan awal; seluruh assertion baseline tetap disertakan dalam suite akhir                         |
| Tambahan Phase 06                                   | 20 kasus baru pada `public-auth.spec.js`; tidak mengurangi assertion existing                                                |
| Browser gabungan akhir                              | **88/88 lulus**, exit 0, 3,4 menit (68 baseline + 20 Phase 06)                                                               |
| `npm.cmd test`                                      | **8/8 lulus**                                                                                                                |
| `python -m unittest discover -s tests -p test_*.py` | **2/2 lulus**, repo sintetis temporary                                                                                       |
| `npm.cmd run build`                                 | **Lulus**, 75 modul; JS 180,85 kB / gzip 61,43 kB; CSS 66,30 kB / gzip 13,28 kB; preview PNG 138,08 kB; dua font lokal tetap |
| `npm.cmd run check:release`                         | **Lulus lokal**, bukan cloud smoke                                                                                           |
| Preview development                                 | Delapan kombinasi view/guide diverifikasi, banner tersedia, 0 pageerror, 0 request API jaringan                              |
| E2E backend/database / `test:ui`                    | Tidak dijalankan karena menulis database nyata                                                                               |

Setelah penyelarasan margin reading layout legal pada pemeriksaan visual akhir, **10/10 tes responsif publik dan atribusi diulang dan lulus** (32,4 detik); build/release check lokal diperbarui kembali.

Enam ukuran diuji untuk enam view publik dan pendaftaran siswa dalam ID/EN: **1920×1080, 1440×900, 1280×800, 768×1024, 390×844, 360×800**. Tes memeriksa bounds elemen, overflow dokumen, label, bahasa/fokus, dan footer. Regresi sempit 320 px yang sudah ada tetap dijalankan.

Tes tambahan juga membuktikan login tiga role dan payload asli, pendaftaran/konfirmasi/consent/sekolah/kelas, native admin login, submit Enter, error/retry, busy gate saat render bahasa, draft ketika resource sekolah terlambat, tab dan checkbox consent, password visibility, menu mobile/focus trap/scroll lock, recovery jujur, public guide/HTTP(S)/XSS/PDF/TXT, fallback single-school, viewport pendek 390×430 untuk form saat ruang keyboard berkurang, font/aset lokal dan atribusi.

Tidak ada tes yang mengirim CRUD ke database. Adapter pendaftaran hanya berada pada file tes dan tidak dipakai entry produksi. Native validasi admin, batas password 6 karakter, role dan consent tidak dilonggarkan. Tes isolasi produksi tetap menolak transport preview/showcase; aset gambar demonstrasi yang diberi label memang diminta sebagai bagian produk publik.

## Screenshot

Semua screenshot berada di `docs/redesign-phase-06/`, menggunakan Edge headless, local fonts selesai dimuat, reduced motion dan fixture terisolasi. Viewport normal disediakan terpisah dari full-page. Banner preview tidak dimasukkan ke screenshot komposisi, karena API diintersepsi pada entry aplikasi biasa.

| Bukti                              | File                                                                   |
| ---------------------------------- | ---------------------------------------------------------------------- |
| Landing desktop 1440×900           | [landing-desktop.png](redesign-phase-06/landing-desktop.png)           |
| Landing desktop full-page          | [landing-desktop-full.png](redesign-phase-06/landing-desktop-full.png) |
| Landing mobile 390×844             | [landing-mobile.png](redesign-phase-06/landing-mobile.png)             |
| Landing mobile full-page           | [landing-mobile-full.png](redesign-phase-06/landing-mobile-full.png)   |
| Login siswa desktop                | [login-siswa-desktop.png](redesign-phase-06/login-siswa-desktop.png)   |
| Login siswa mobile                 | [login-siswa-mobile.png](redesign-phase-06/login-siswa-mobile.png)     |
| Login guru BK                      | [login-guru.png](redesign-phase-06/login-guru.png)                     |
| Login admin                        | [login-admin.png](redesign-phase-06/login-admin.png)                   |
| Register siswa, viewport 1440×1080 | [register-siswa.png](redesign-phase-06/register-siswa.png)             |
| Register siswa, seluruh form       | [register-siswa-full.png](redesign-phase-06/register-siswa-full.png)   |
| Validation error mobile            | [validation-error.png](redesign-phase-06/validation-error.png)         |
| Public guide library               | [public-guide-library.png](redesign-phase-06/public-guide-library.png) |
| Public guide detail                | [public-guide-detail.png](redesign-phase-06/public-guide-detail.png)   |
| Tentang karya                      | [tentang-karya.png](redesign-phase-06/tentang-karya.png)               |
| Ketentuan penggunaan               | [ketentuan-penggunaan.png](redesign-phase-06/ketentuan-penggunaan.png) |
| Bantuan akun existing              | [account-help.png](redesign-phase-06/account-help.png)                 |
| Menu publik mobile                 | [public-mobile-menu.png](redesign-phase-06/public-mobile-menu.png)     |

Screenshot “Register guru BK” tidak dibuat karena halaman/alurnya tidak tersedia; login guru menampilkan penjelasan mendapatkan akun dari admin. Tidak membuat mock halaman register guru demi melengkapi daftar gambar.

Reproduksi:

```powershell
node scripts/capture-public-redesign.mjs
```

## Daftar file Phase 06

Semua path relatif terhadap `frontend/`.

| File                                             | Perubahan                                                                   |
| ------------------------------------------------ | --------------------------------------------------------------------------- |
| `src/components/public-shell.js`                 | Baru: navbar/dialog publik, draft presentasi auth dan mount/cleanup         |
| `src/styles/public.css`                          | Baru: landing, auth, public reader, legal/footer, responsive styles         |
| `src/components/ui/public-illustration.js`       | Baru: SVG editorial dan ikon password lokal                                 |
| `src/assets/illustrations/dashboard-preview.png` | Baru: screenshot fixture produk yang dilabeli, dari Phase 05                |
| `src/features/guides/public-guide.js`            | Baru: pembaca panduan publik memakai sumber materi existing                 |
| `src/pages/home.js`                              | Full komposisi editorial landing dan library publik                         |
| `src/features/auth/auth-page.js`                 | Shared visual auth shell dan field UI; handler auth tetap                   |
| `src/components/navigation.js`                   | Delegasi topbar ke public shell; kontrak ekspor tetap                       |
| `src/components/modal.js`                        | Opsi UI opt-in untuk class, scroll lock dan initial container focus         |
| `src/features/guides/guides.js`                  | Delegasi public reader hanya pada konteks halaman publik                    |
| `src/pages/work-info.js`                         | Class/id reading frame; copy/atribusi tetap                                 |
| `src/app/router.js`                              | Capture/mount presentasi publik di sekitar render existing; map/guard tetap |
| `src/main.js`                                    | Import stylesheet publik                                                    |
| `index.html`                                     | Menghapus duplikasi font CDN; memakai aset lokal existing                   |
| `dev/preview-entry.js`                           | Pilihan view/mode/section/guide development untuk review seluruh halaman    |
| `tests/frontend/public-auth.spec.js`             | Baru: 20 tes frontend terisolasi                                            |
| `scripts/capture-public-redesign.mjs`            | Baru: capture 17 screenshot tanpa database                                  |
| `docs/UI_REDESIGN_PHASE_06.md`                   | Laporan ini                                                                 |
| `docs/redesign-phase-06/*.png`                   | 17 screenshot review                                                        |

## Risiko dan batas tahap ini

1. Validasi frontend fixture bukan bukti cookie, rate limiting, pengiriman email atau otorisasi server nyata. Smoke deployment dan E2E backend memerlukan lingkungan uji terisolasi yang diizinkan.
2. Draft auth hanya hidup dalam memori pada role/mode yang sama. Reload, meninggalkan auth atau login berhasil memang membersihkannya. Tidak menyimpan password ke localStorage/sessionStorage dan tidak menambah autosave akun.
3. Input dapat tetap diedit sesuai perilaku handler existing ketika request berlangsung; redesain tidak mengubah kebijakan autentikasi atau mengantrekan request baru.
4. Halaman workspace, panduan setelah login, pengelolaan materi dan privasi siswa existing menunggu fase selanjutnya. View/aksi tersebut tetap tersedia melalui shell yang disetujui.
5. Ilustrasi/PDF materi latihan existing mempertahankan isi, atribusi dan styling internalnya. Phase 06 merapikan reader di sekitarnya, bukan menulis ulang instrumen atau dokumen akademik.
6. Pembaca layar/perangkat keyboard fisik, browser selain Edge, autofill dari password manager nyata dan keyboard OS belum divalidasi langsung. Autocomplete, fokus/label, contrast tokens, scroll pada viewport pendek dan bounds diuji di browser terisolasi.
7. Static product screenshot menambah 138 kB aset dan dimuat lazy di landing. Angka pada gambar adalah contoh berlabel, bukan statistik pengguna. Tidak ada dependency/runtime framework baru.

## Acceptance Phase 06

- [x] Seluruh enam view publik, mode register siswa, bantuan akun dan pembaca panduan publik dimigrasikan.
- [x] Tidak menciptakan register guru/admin, reset password email atau verification flow.
- [x] ID/EN, mobile menu, label/autocomplete, password visibility, loading/error, draft dan consent dipertahankan/diperjelas pada presentasi.
- [x] Seluruh atribusi/institusi/versi/footer/ketentuan tetap.
- [x] Framework, API, auth handler, role, timer, revisi, permission dan kedua model perencanaan tidak diubah.
- [x] 88 browser, 8 unit, 2 exporter, build dan release check lokal lulus; 10 kasus terkait layout legal lulus pada pengujian ulang.
- [x] Preview lokal dan screenshot tersedia; perubahan hanya frontend, tanpa merge main.
- [ ] Persetujuan visual Phase 06 oleh pengguna.
- [ ] Phase 07 Student Workspace — belum dimulai.
