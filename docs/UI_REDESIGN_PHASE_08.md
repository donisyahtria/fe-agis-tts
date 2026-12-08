# Phase 08 — Teacher & Admin Workspace

> Pembaruan approval: instruksi Phase 09 menyatakan **Phase 08 dan 08.1 final visual approved**. Checkpoint `570823b` sudah di-commit dan di-push oleh pemilik; diverifikasi sebelum implementasi berikutnya. Bukti lanjutan pada [Phase 09](UI_REDESIGN_PHASE_09.md). Catatan review/historis di bawah tetap dipertahankan.

8 Desember 2026 · branch `redesign/calm-productivity` · baseline `a812e508606c2e59fcdde7e22a5186191711fa42`.

Status masuk: technical dan final visual approval Phase 07.1 telah diberikan pemilik melalui instruksi Phase 08; checkpoint Phase 07.1 `92993f2`. Working tree frontend bersih saat pekerjaan dimulai. **Phase 08 diterima dengan minor revisions. Refinement Phase 08.1 dicatat pada bagian Final Visual Review & Refinement Phase 08.1 di bawah; menunggu final approval pemilik. Phase 09 belum dimulai.** Visual approval bukan persetujuan production release.

Acuan: [master brief](TIME_TO_STUDY_UI_REDESIGN.md), [audit existing](UI_REDESIGN_AUDIT.md), [roadmap](UI_REDESIGN_IMPLEMENTATION_PLAN.md), [checklist](UI_REDESIGN_CHECKLIST.md), [design system](UI_DESIGN_SYSTEM.md), [laporan Phase 07.1](UI_REDESIGN_PHASE_07_1.md), [release policy](UI_REDESIGN_RELEASE_POLICY.md), [preview terpisah](UI_REDESIGN_PREVIEW_DEPLOYMENT.md), dan [rollback runbook](UI_REDESIGN_ROLLBACK.md). Pemeriksaan dilakukan pada renderer, callback dan kontrak yang terkait; tidak mengulang audit menyeluruh.

## Ringkasan implementasi

Time to Study tetap prototipe media digital BK strategi belajar efektif bagi siswa SMA dalam lingkup tugas akademik. **Calm Productivity** tetap identitas final: Forest, Sage, Honey, Cream, Ink; Manrope dan Plus Jakarta Sans lokal; semantic tokens dan ikon outline existing. Shell, grouping navigasi, ID/EN, footer serta atribusi dipertahankan.

- Guru BK mendapat dashboard dengan prioritas tindakan, inbox master-detail, daftar pendampingan yang lebih mudah dibaca, dan formulir dengan draft terikat konteks.
- Admin mendapat header/toolbar/filter/tabel yang konsisten dan ringkas. Ringkasan statistik menggunakan satu kelompok metrik, akses cepat dan grafik existing dengan sumber data aktual.
- Tabel lebar memakai scroll lokal berlabel dan dapat difokuskan; nama/informasi panjang dapat membungkus. Layout responsif hanya disempurnakan pada workspace fase ini.
- Modal guru/admin memakai token dan lifecycle modal existing dengan scroll lock, latar inert, Escape, focus trap serta pengembalian fokus. Blur ungu dan animasi masuk legacy tidak digunakan pada modal fase ini.
- Shared Panduan memakai ulang komposisi dan reader yang telah disetujui, dengan wrapper guru. Isi, sembilan topik, lampiran baca, zoom, PDF/TXT dan atribusi tetap; tidak dibuat desain atau hak edit materi baru.

## Seluruh route dan feature parity

### Guru BK — 13 tujuan

| Route | Perubahan presentasi dan fungsi yang dipertahankan | Screenshot desktop |
| --- | --- | --- |
| `g-dasbor` | Prioritas konsultasi belum terbalas, akses inbox/jadwal/refleksi/follow-up/kelas; jumlah akun terdaftar, pesan, janji aktif dan entri bersama tetap dari data existing. Janji gagal dimuat tampil `—` disertai error/retry. Rekap berizin tetap tersedia. Tidak ada skor risiko atau diagnosis. | [Dasbor](redesign-phase-08/g-dasbor-desktop.png) |
| `g-kelas` | Header dan tabel kelas, jumlah siswa dan status pendaftaran; buat kelas serta buka/tutup pendaftaran tetap. Nama kosong/duplikat mengikuti validasi existing. Tidak menambah hapus kelas atau pencarian baru. | [Kelas](redesign-phase-08/g-kelas-desktop.png) |
| `g-masuk` | Daftar pesan berupa tombol keyboard-accessible; detail berisi pengirim, topik, isi, balasan dan status existing. Desktop master-detail; mobile daftar/detail/kembali dengan fokus. Draft per ID/revisi pesan; draft ikut revisi baru setelah aksi status sendiri berhasil bila balasan tersimpan tetap sama. PATCH balasan/status/revision tetap. Bukan live chat. | [Inbox](redesign-phase-08/g-masuk-desktop.png) |
| `g-jadwal` | Tanggal natural, jam dan zona dari layanan, status, peserta/topik, tautan HTTP(S), ajukan/setujui/ubah/batalkan/selesai tetap menggunakan editor dan handler existing. Zona yang tidak disertakan ditulis belum tersedia; tidak memaksakan WIB. | [Jadwal](redesign-phase-08/g-jadwal-desktop.png) |
| `g-pengingat` | Form dan daftar pengingat manual, draft, status fired dan label hapus jelas; tanggal/jam/day, notifikasi/suara dan penyimpanan sekolah tetap. Tidak membuat janji atau pengingat otomatis baru. | [Pengingat](redesign-phase-08/g-pengingat-desktop.png) |
| `g-refl` | Entri yang dikirim backend saja; teks terbaca, identitas mengikuti penyamaran layanan, label berbagi dan penjelasan consent independen. Tindak lanjut mempertahankan `sourceKey`; tidak mencoba mengenali siswa. | [Refleksi](redesign-phase-08/g-refl-desktop.png) |
| `g-tl` | Input berlabel, draft, daftar dengan status belum selesai/selesai, checkbox dan hapus existing. Teks kutipan serta `sourceKey` existing tetap. | [Tindak lanjut](redesign-phase-08/g-tl-desktop.png) |
| `g-konten` | Daftar tips, pilihan keyboard, isi/visibilitas terbit/draf dan editor existing. Draft per tips bertahan saat memilih tips lain/render ulang. Buat/edit/simpan draf/terbit/hapus tetap, tanpa hak materi admin. | [Tips](redesign-phase-08/g-konten-desktop.png) |
| `g-pertanyaan` | Filter jenis, teks ID/EN, urutan, versi, aktif/nonaktif dan editor existing. Scope sekolah serta validasi/revisi server tetap; tidak menghapus atau mengubah pertanyaan/scoring otomatis. | [Pertanyaan](redesign-phase-08/g-pertanyaan-desktop.png) |
| `g-kebutuhan` | Filter kelas/tanggal, draft filter, periode, jumlah respons berizin, suppression dan uraian metode dari server. Formula/denominator/agregasi tetap; tidak membuka jawaban pribadi. | [Rekap kelas](redesign-phase-08/g-kebutuhan-desktop.png) |
| `g-rekap` | Sumber angket awal n=15 diperjelas; enam persentase, profil SMA/SMK dan catatan perbedaan lampiran dipertahankan. Tidak dicampur dengan data pengguna. | [Angket proposal](redesign-phase-08/g-rekap-desktop.png) |
| `panduan` | Komposisi/reader shared existing dipakai ulang; semua topik, unduhan dan lampiran tetap hanya baca untuk guru. | [Panduan](redesign-phase-08/panduan-desktop.png) |
| `g-akun` | Form profil, sekolah read-only bila multiSchool, email disabled dan password baru opsional. Kontrak PATCH `/account`, flush, refresh dan logout tetap. Password tidak masuk draft presentasi. | [Akun](redesign-phase-08/g-akun-desktop.png) |

### Administrator — 8 halaman

| Route | Perubahan presentasi dan fungsi yang dipertahankan | Screenshot desktop |
| --- | --- | --- |
| `a-ringkasan` | Metrik operasional, filter sekolah/periode, grafik aktivitas, tabel status, quick access dan Excel existing. Nilai null tetap `—`; klasifikasi mendesak tidak diciptakan. | [Ringkasan](redesign-phase-08/a-ringkasan-desktop.png) |
| `a-siswa` | Direktori read-only dengan filter/pencarian/pagination existing; tidak membuka catatan belajar pribadi atau menambah aksi pengelolaan siswa baru. | [Siswa](redesign-phase-08/a-siswa-desktop.png) |
| `a-sekolah` | Tabel identitas/keanggotaan/status dan editor existing; tambah/edit/aktivasi/deaktivasi serta konfirmasi tetap. Tidak menambah hapus/bulk/import. | [Sekolah](redesign-phase-08/a-sekolah-desktop.png) |
| `a-pengguna` | Filter/pencarian/pagination, editor role/sekolah/NIP/kelas/password existing. Self-deactivation disabled, self-role hanya admin; validasi server dan konfirmasi tetap. | [Pengguna](redesign-phase-08/a-pengguna-desktop.png) |
| `a-materi` | Pilihan sekolah/topik, daftar jenis/link/catatan, tambah/edit/hapus lampiran existing. Snapshot dialog tetap sekolah/topik/revision saat dibuka; URL HTTP(S), metadata dan atribusi dipertahankan. | [Materi](redesign-phase-08/a-materi-desktop.png) |
| `a-laporan` | Filter sekolah/periode, tabel dan ekspor existing dengan query yang sama. Loading/error tidak dianggap data kosong; kegagalan unduhan tetap eksplisit. XLSX contract tetap. | [Laporan](redesign-phase-08/a-laporan-desktop.png) |
| `a-audit` | Filter, pagination, waktu/pelaku/tindakan/objek existing dan detail modal. Konten di-escape; tidak menampilkan raw payload, password atau isi konsultasi; tidak ada edit/hapus log. | [Audit](redesign-phase-08/a-audit-desktop.png) |
| `a-panduan` | Urutan penyiapan dan checklist manual tetap. Penjelasan memisahkan pengujian teknis, ahli materi, ahli media, uji pengguna terbatas dan evaluasi kelayakan akademik. Tidak mengisi penilaian atau klaim efektivitas. | [Panduan & uji](redesign-phase-08/a-panduan-desktop.png) |

## State, permission dan privasi

`staff-workspace.js` merupakan adapter presentasi untuk renderer existing, bukan state manager/domain layer baru. Draft hanya menyimpan kontrol yang diubah pada tab ini, tidak memakai localStorage/sessionStorage dan tidak memicu event simpan. Kunci form mencakup halaman/filter atau entitas/revisi yang relevan. Password, file, hidden, disabled dan read-only tidak disimpan. Simpan/tambah berhasil membuang draft terkait; pergantian akun, sekolah, role atau invalidasi akses membersihkannya.

Fokus/caret dipertahankan ketika respons async menggambar ulang form yang sedang diisi. Event dari kontrol yang telah dilepas dari DOM tidak boleh mengganti snapshot fokus. Filter admin tetap diterapkan melalui submit existing; mengetik tidak mengirim query baru. Pilihan sekolah/topik materi serta jenis/periode instrumen juga dibersihkan pada perubahan identitas/sesi.

| Kondisi | Perlakuan |
| --- | --- |
| Loading/error resource | Status dan retry existing; tabel hasil ditampilkan hanya ketika ready, sehingga gangguan tidak ditulis sebagai hasil kosong. Tidak ditambahkan cache snapshot baru untuk admin/guru. |
| Refresh `/state` guru gagal sementara | Whitelist Phase 07.1 dipakai ulang: 0, 408, 429, 500, 502, 503, 504. Data terakhir diberi penanda belum diperbarui dan form/tindakan dibatasi hanya baca sampai refresh berhasil. |
| `401` | Mekanisme Phase 07.1 menginvalidasi cache, menutup dialog, membersihkan draft dan menyembunyikan seluruh UI terlindungi; akses memerlukan verifikasi `/state` existing. |
| `403/404/410` resource | Cache resource terkait dibuang oleh layanan existing. Penolakan endpoint legacy pesan/sekolah/akun juga menutup tampilan data staff sampai `/state` berhasil, agar `db` lama tidak ditampilkan kembali melalui renderer. Draft yang dicabut tidak dipulihkan. |
| Penolakan perubahan item / ekspor staff | Cache daftar induk juga dibuang, termasuk data pada handle cache lama; UI membaca ulang koleksi melalui endpoint existing. Jika GET berikutnya ditolak atau gagal sementara, daftar lama tidak ditampilkan kembali. Tidak mengulangi mutasi yang ditolak secara otomatis. |
| Kegagalan lain di luar whitelist | Tidak mempertahankan tampilan data staff sebagai snapshot sementara yang dapat digunakan. Tidak ada fallback ke data sintetis. |
| Pergantian akun/role/sekolah dan respons terlambat | Guard akses/generasi Phase 07.1 tetap; state presentasi serta pilihan/filter sebelumnya dibersihkan. Tidak ada pemulihan draft lintas konteks. |
| Unduhan | Tetap `no-store`, same-origin credentials, scope guard, pemeriksaan MIME XLSX serta penolakan respons JSON. |

Callback `manualRefresh()` existing tetap melakukan konfirmasi, flush/refresh dan invalidasi resource. Nilai kembali sukses/error ditambahkan untuk adapter presentasi staff; shell menerima override callback opsional dengan default tetap callback existing. Jalur siswa/publik tetap memakai default. Ini tidak mengganti login/logout, cookie/session, endpoint, payload, permission server, antrean simpan atau kebijakan consent.

`invalidateResources()` mendapat opsi frontend untuk mengosongkan data handle yang dicabut sebelum cache dibuang; default pemanggilan existing tetap. Guard pengingat juga menghentikan penampilan ulang alarm/notifikasi dari data staff yang aksesnya terblokir atau sedang hanya baca, termasuk mutasi `fired` dari snapshot tersebut. Interval 15 detik, tanggal/jam, suara, izin browser dan penyimpanan pada konteks berizin tetap; timer siswa tidak diubah. Regresi memastikan alarm lama tidak dapat membuka dialog setelah penolakan akses.

Pemeriksaan AST terhadap baseline mencakup 15 fungsi terpilih. **14 identik secara struktural** setelah metadata parser diabaikan: editor/toggle pengguna, editor sekolah, editor/hapus lampiran, editor/status janji, editor pertanyaan, renderer questionnaire/jadwal/refleksi siswa, saveReflection, addFollow dan hapus pengingat. `setMessageStatus` menambahkan transfer draft presentasi setelah perubahan status dan refresh berhasil; panggilan API/payload tetap. Transfer hanya dilakukan jika balasan server tetap sama, memakai revision yang benar-benar diterima, tanpa menyalin kembali draft yang sudah dibuang karena perubahan akses. Handler legacy lain hanya mendapat pembersihan draft/label presentasi terkait. Ini bukti review diff, bukan bukti integrasi atau audit keamanan server.

## Kesesuaian akademik dan batas kontrak

Acuan asli tetap [proposal akademik](<references/New_Revisi_Proposal_ASYURA NUR AGISHA_UTS_PTBK.pdf>) dan [HTML original](references/time-to-study.html). Gunakan [register 54 kebutuhan](status-kebutuhan.md) serta [keputusan terbuka](pengujian/keputusan-terbuka.md); Phase 08 tidak membuat audit/register pengganti atau menambah kebutuhan domain.

- Angka Angket Proposal tetap 73,3; 86,7; 80; 73,3; 60; 86,7 persen. Selisih ketertarikan antara Tabel 1/lampiran dan profil 12 SMA + 3 SMK tetap dijelaskan; tidak diperbaiki sepihak.
- Klasifikasi mendesak tetap belum ditetapkan, dengan null dari backend. Fixture Phase 08 mengikuti kontrak ini; bukan KPI baru.
- Shared entries existing berisi `id/from/text`, tanpa periode/tanggal refleksi terpisah. UI menjelaskan keterbatasan periode; tidak menebak tanggal, menambah data atau menghubungkan identitas tersamarkan dengan daftar siswa.
- Model pesan tetap satu balasan/status/revisi, bukan live chat. Teks/entri berbagi yang tersedia tetap mengikuti `/state`; tidak dibuat field lampiran/file atau model percakapan baru.
- Pengingat manual dan janji bersama, serta izin berbagi dan agregasi, tetap terpisah. Tidak menambah integrasi kalender, video, email reset atau auto-reminder.
- Checklist teknis bukan validasi ahli materi/media atau uji siswa. Formulir dan prosedur [evaluasi akademik existing](pengujian/README.md) tetap memerlukan pelaksanaan nyata. Fase ini tidak melakukan atau mengarang hasil evaluasi akademik.

## Pengujian dan bukti

| Pemeriksaan | Hasil |
| --- | --- |
| Browser `npm.cmd run test:frontend` | **199/199 lulus**, exit 0, 10,5 menit: 165 baseline + 34 tambahan Phase 08. Tidak ada failed/skipped test. Log lokal: `test-results/phase-08-regression-final.log`. |
| 22 access-cache regression existing | **22/22 lulus** dalam suite penuh; file/assertion tidak diubah. |
| Unit `npm.cmd test` | **8/8 lulus**, exit 0. |
| Exporter `python -m unittest discover -s tests -p test_*.py` | **2/2 lulus**, exit 0; repo sintetis temp. |
| Production `npm.cmd run build` | **Lulus**, 83 modul. JS 221,86 kB / gzip 75,86 kB; CSS 94,24 kB / gzip 18,06 kB. |
| Local `npm.cmd run check:release` | **Lulus lokal**; tidak memverifikasi cloud/production. |
| Capture `node scripts/capture-phase-08.mjs` | **41 screenshot**, fixture sintetis terisolasi; tidak ada pageerror/overflow dokumen saat capture. |
| Review fungsi terpilih | **14/15 AST identik** terhadap HEAD baseline; satu menambah transfer draft presentasi, tanpa mengubah request status. Tidak menggantikan regresi perilaku. |
| Backend E2E/database/HTTPS cloud/perangkat fisik | **Tidak dijalankan**; tidak ada penulisan database atau deployment. |

34 kasus baru meliputi seluruh 21 tujuan pada 1440/768/360 px dalam ID/EN; dashboard dan unavailable, kelas, draft/peralihan/fokus inbox mobile, draft setelah aksi status sendiri serta send failure/retry dengan revision asli, pengingat manual, shared withdrawal/sourceKey, follow-up, tips, profil/password, pertanyaan/versi serta suppression, pemisahan angket proposal, filter tertunda/fokus/submit eksplisit, self-protection dan validasi, status sekolah, query ekspor/failure, audit escaping/read-only, denial 401/403/404/410, pergantian konteks, empty/retry, read-only refresh sementara versus kegagalan di luar whitelist, pembuangan handle daftar setelah item ditolak, serta larangan alarm dari data staff yang terblokir. Posisi label grafik juga diperiksa agar tidak terpotong, termasuk pada font mobile; angka dan normalisasi data tidak diubah.

Regresi baru menangkap fokus filter hilang saat DOM diganti; diperbaiki dengan mengabaikan event kontrol terlepas dan mempertahankan snapshot fokus. Kasus status konsultasi juga menangkap draft hilang ketika revision naik setelah aksi “Diproses”; draft dipindah ke revision baru hanya pada kondisi aman di atas.

Satu putaran suite menemukan kondisi balapan pada tes baseline konflik 409 target siswa: `.check()` mensyaratkan checked pada saat UI sudah mengembalikan checkbox karena request sengaja ditolak. Pemicu penolakan diganti menjadi klik native dan ditambah assertion awal unchecked; seluruh assertion existing tentang toast, rollback, payload `done: true`/revision, keberhasilan retry dan model tanggal terpisah tetap. Pemicu sukses masih memakai `.check()`. Source target siswa tidak diubah. Kedua kasus konflik/draft tersebut diuji ulang tiga kali masing-masing: **6/6 lulus**, sebelum suite penuh final. Tidak ada assertion yang dihapus/dilonggarkan, test yang dilewati, retry otomatis untuk menyembunyikan kegagalan, dependency/framework atau test config baru.

## Screenshot review

Semua artefak ada pada [manifest Phase 08](redesign-phase-08/manifest.json). Capture menggunakan entry aplikasi `/` dengan intersepsi API fixture agar banner preview tidak mengubah komposisi; font lokal benar-benar dimuat. Data bukan akun/sekolah produksi atau bukti penilaian manusia.

- **21 desktop 1440×900**: satu untuk setiap route pada tabel di atas, full-page beserta footer.
- **10 mobile 390×844**: [dasbor guru](redesign-phase-08/g-dasbor-mobile.png), [inbox/list](redesign-phase-08/g-masuk-mobile.png), [inbox/detail](redesign-phase-08/g-masuk-mobile-detail.png), [jadwal](redesign-phase-08/g-jadwal-mobile.png), [tips](redesign-phase-08/g-konten-mobile.png), [refleksi](redesign-phase-08/g-refl-mobile.png), [ringkasan admin](redesign-phase-08/a-ringkasan-mobile.png), [pengguna](redesign-phase-08/a-pengguna-mobile.png), [materi](redesign-phase-08/a-materi-mobile.png), [laporan](redesign-phase-08/a-laporan-mobile.png).
- **2 tablet 768×1024**: [kelas](redesign-phase-08/g-kelas-tablet.png), [audit](redesign-phase-08/a-audit-tablet.png).
- **2 mobile 360×800**: [pengingat](redesign-phase-08/g-pengingat-mobile-360.png), [pengguna](redesign-phase-08/a-pengguna-mobile-360.png).
- **2 menu mobile**: [guru](redesign-phase-08/g-dasbor-mobile-menu.png), [admin](redesign-phase-08/a-ringkasan-mobile-menu.png).
- **2 editor**: [pengguna desktop](redesign-phase-08/a-pengguna-editor.png), [jadwal mobile](redesign-phase-08/g-jadwal-mobile-editor.png).
- **2 empty state**: [inbox mobile](redesign-phase-08/g-masuk-empty.png), [direktori siswa desktop](redesign-phase-08/a-siswa-empty.png).

Full-page screenshot menunjukkan bottom navigation pada posisi fixed viewport saat capture; konten dan footer tetap dapat digulir melewatinya dengan safe-area/padding shell existing. Tabel lebar memakai scroll lokal agar seluruh kolom/tindakan tetap tersedia.

## URL preview lokal

Server lokal Vite berjalan pada port 5173; URL guru/admin diperiksa kembali dan keduanya mengembalikan HTTP 200. Seluruh API pada entry preview ditangani di memori; tidak ada fallback ke backend/database produksi. Banner menyebut **DATA CONTOH** secara eksplisit.

- Guru BK: [dashboard](http://localhost:5173/preview.html?role=guru&scenario=workspace&view=g-dasbor), [inbox](http://localhost:5173/preview.html?role=guru&scenario=workspace&view=g-masuk).
- Administrator: [ringkasan](http://localhost:5173/preview.html?role=admin&scenario=workspace&view=a-ringkasan), [pengguna](http://localhost:5173/preview.html?role=admin&scenario=workspace&view=a-pengguna).
- Empty state: [guru](http://localhost:5173/preview.html?role=guru&scenario=workspace-empty&view=g-masuk), [admin](http://localhost:5173/preview.html?role=admin&scenario=workspace-empty&view=a-siswa).

Jika server dihentikan, jalankan `npm.cmd run dev -- --host 127.0.0.1 --port 5173` dari `frontend/`. Gunakan URL preview di atas untuk data sintetis. `/` memakai entry layanan aktual; jangan melakukan mutasi produksi untuk review desain.

Preview JSON development tidak melayani workbook XLSX biner seperti backend. Kontrak unduhan diperiksa oleh regresi workbook fixture existing; kegagalan preview bukan file Excel palsu atau bukti unduhan backend nyata. Fixtures dan script capture tidak masuk bundle produksi. Belum ada cloud preview/deployment baru.

## Daftar file berubah

| File/kelompok | Peran |
| --- | --- |
| `src/components/staff-workspace.js` (baru) | Wrapper/heading/shared primitives, dialog staff, draft/fokus dan gate presentasi akses/refresh legacy. |
| `src/styles/staff-workspace.css` (baru) | Komposisi guru/admin, forms/status/tables/dialogs dan responsive rules scoped `.mw`/`.mw-modal`. |
| `src/main.js`, `src/app/router.js` | Import stylesheet dan mount/capture presentasi staff setelah lifecycle existing. |
| `src/components/app-shell.js`, `src/app/actions.js` | Override callback refresh opsional; hasil sukses/error untuk state presentasi staff, default siswa/publik tetap. |
| `src/services/resources.js`, `src/features/reminders/reminders.js` | Opsi invalidasi handle data daftar terkait dan guard presentasi/penggunaan pengingat dari data staff yang tidak tersedia; API, interval, aturan waktu dan kontrak unduhan tetap. |
| `src/components/editor.js` | Dialog staff memakai adapter yang mempertahankan form/validation/save callback existing. |
| `src/features/dashboard/teacher-dashboard.js`, `classes/classes.js`, `consultations/teacher-consultations.js` | Dashboard, kelas, inbox dan pengingat manual. |
| `src/features/follow-up/follow-up.js`, `tips/tips.js`, `account/account.js` | Daftar/editor/form, draft dan label presentasi. |
| `src/features/appointments/appointments.js`, `questions/questions.js`, `reflections/reflections.js`, `guides/guides.js` | Cabang guru/shared wrapper; callback dan komposisi siswa yang terkait dipertahankan. |
| `src/features/admin/admin-pages.js`, `admin-state.js`, `admin-materials.js` | Delapan halaman admin dan pembersihan pilihan/filter lintas konteks. |
| `dev/staff-workspace-fixture.js` (baru), `dev/preview-entry.js` | Skenario staff normal/kosong serta deep link view development-only; tidak diimpor produksi. |
| `tests/frontend/staff-workspace.spec.js` (baru) | 34 regresi frontend terisolasi sesuai risiko Phase 08; seluruhnya lulus dalam suite penuh final. |
| `tests/frontend/student-workspace.spec.js` | Stabilkan aksi pemicu penolakan 409; pertahankan seluruh assertion dan tambah precondition unchecked. Tidak mengubah source/aturan target siswa. |
| `scripts/capture-phase-08.mjs` (baru), `docs/redesign-phase-08/*` | Capture lokal yang dapat diulang, 41 PNG dan manifest sumber/viewport. |
| Dokumen redesign existing dan laporan ini | Status approval/roadmap, hasil, keterbatasan dan titik berhenti. |

## Keterbatasan dan titik berhenti

- Build, fixture browser dan screenshot tidak membuktikan otorisasi server nyata, cookie HTTPS, konflik lintas perangkat atau persistensi database. Integrasi memerlukan environment uji terisolasi yang mutasinya diotorisasi.
- Pengujian otomatis memakai Edge/Chromium dan emulasi viewport; perangkat fisik, pembaca layar dan audit aksesibilitas menyeluruh tetap memerlukan bukti tersendiri. Phase 09/10/11 tetap terpisah; tidak dinyatakan selesai oleh Phase 08.
- Presentasi alarm dan feedback global existing tidak dikonsolidasi pada fase ini; penyatuan visual/interaksi global tetap scope Phase 09. Guard privasi pengingat guru sudah diterapkan, sementara interval dan alur pengingat berizin dipertahankan.
- Tidak ada perubahan source backend, database, API contract, auth, permission, consent, scoring, domain revision atau exporter. Backend working tree bersih pada pemeriksaan akhir.
- HEAD tetap `a812e508606c2e59fcdde7e22a5186191711fa42`; ref lokal `main` dan `backup/ui-live-v1` tetap `16264ffb4992637bf07178f15ebcfa13d020cf2e`. Tidak ada checkout/ref rewrite, commit, push, merge, perubahan konfigurasi production atau deployment oleh agen.

## Acceptance dan penyerahan review

- [x] Seluruh 13 tujuan guru BK dan delapan halaman admin tersedia, dengan screenshot desktop per halaman dan bukti prioritas mobile/tablet.
- [x] UI mengikuti identitas Calm Productivity existing; fitur, route dan callback/kontrak existing dipertahankan sesuai uraian perubahan presentasi di atas.
- [x] Draft/filter/fokus, privasi, invalidasi akses dan respons terlambat diperiksa melalui fixture terisolasi; tidak ada data sintetis sebagai fallback produksi.
- [x] Suite final 199/199 browser, 8/8 unit, 2/2 exporter, production build dan local release check lulus.
- [x] Laporan, 41 screenshot, manifest, daftar file dan URL preview tersedia; keterbatasan integrasi/akademik dijelaskan.
- [x] Pekerjaan tetap frontend-only pada branch redesign; backend bersih, main/backup dipertahankan, tanpa commit/push/merge/deployment.
- [x] Review Phase 08: APPROVED WITH MINOR REVISIONS; final approval setelah refinement Phase 08.1 tetap terpisah.

Pekerjaan **berhenti pada Phase 08 untuk review pemilik**. Jangan mulai Phase 09 atau production release tanpa instruksi yang sesuai. Tidak ada hasil evaluasi akademik yang dibuat atau diklaim oleh pengujian teknis ini.


## Final Visual Review & Refinement Phase 08.1

8 Desember 2026. Dasar pekerjaan: review pemilik atas laporan dan 12 screenshot prioritas Phase 08, keputusan **APPROVED WITH MINOR REVISIONS**. Ini refinement terbatas dalam Phase 08, bukan phase utama baru. Catatan implementasi/199 tes di bagian sebelumnya merupakan bukti historis Phase 08; hasil terbaru dicatat di sini. Roadmap Phase 09, 10, 11 dan 12 tetap utuh dan belum dimulai.

### Temuan review dan keputusan implementasi

| Temuan | Refinement dan feature parity |
| --- | --- |
| Pengguna mobile memerlukan scroll horizontal untuk melihat status/tindakan | Satu tabel existing berubah menjadi daftar kartu pada lebar di bawah 768 px. Nama lengkap, email, peran, sekolah, kelas/NIP, status, Edit dan Aktivasi/Nonaktifkan tetap tersedia. Email panjang membungkus; tidak ada ellipsis atau pemotongan nama. Desktop tetap tabel. Menggunakan satu set DOM/callback, bukan dua representasi dengan kontrol tersembunyi. Header tabel tetap tersedia secara semantik; pagination dan self-protection tetap. Data Siswa memakai representasi yang sama dengan hak baca saja. |
| Filter mobile terlalu tinggi | Panel native `details/summary` pada Ringkasan Admin, Pengguna, Siswa, Laporan, Audit dan rekap kebutuhan guru, termasuk Pendampingan Belajar di dasbor. Default tertutup di mobile; pilihan buka/tutup pengguna dipertahankan selama konteks akses masih sama. Ringkasan memakai sekolah/peran/status/pencarian/periode **yang telah diterapkan**, bukan draft. Data Siswa menampilkan konteks peran Siswa karena query existing memaksakannya. Semua kontrol dan submit eksplisit tetap; mengetik, menutup atau membuka panel tidak melakukan pencarian. Draft, fokus/caret, delayed response dan query/pagination tetap mengikuti mekanisme existing. Filter satu pilihan seperti jenis pertanyaan serta pemilih materi yang memang immediate tidak diubah kontraknya menjadi submit. |
| Kelas tablet kehilangan kolom kanan | Hapus minimum lebar 760 px khusus tabel kelas; ukuran kolom proporsional dan padding lebih ringkas membuat empat kolom terlihat pada tablet 768 px. Pada layar di bawah 480 px tabel yang sama menjadi daftar dua kolom dengan label. Nama, jumlah siswa, status dan Buka/Tutup tetap; callback buat kelas, validasi kosong/duplikat dan penyimpanan `/school` tidak berubah. Tabel lebar lain tetap memiliki scroll lokal yang dapat difokuskan. |
| Label grafik aktivitas terlalu rapat | Mobile memakai maksimal empat tick dengan ukuran label lebih besar dan hari ringkas. Rentang tanggal lengkap ditampilkan di atas grafik. Semua batang tetap dirender menurut data/urutan asli; normalisasi `max` dan tinggi batang tidak berubah. `title` SVG dan panel tabel tanggal/nilai lengkap menyediakan seluruh data, termasuk nol dan null (`—` untuk tidak tersedia). Tidak memasang chart library. |
| Role Siswa bersamaan dengan pilihan sekolah Admin | Cocokkan dengan `backend/src/validations/extended.schema.js` dan `backend/src/services/admin.service.js` secara **read-only**. Siswa/Guru membutuhkan sekolah aktif, kelas untuk Siswa, NIP opsional untuk Guru; backend menetapkan schoolId Admin menjadi null dan mengosongkan cls/nip yang tidak relevan. Form tetap memakai role yang diizinkan, school scope, field names, POST/PATCH dan callback simpan existing. Default siswa menampilkan `Pilih sekolah`, tidak otomatis memilih sekolah. Admin hanya menampilkan pilihan tidak terkait sekolah; kelas/NIP tampil hanya dalam konteksnya. Pilihan sekolah yang dipilih sendiri dapat dipulihkan bila kembali ke role bersekolah dalam dialog yang sama. Field tidak relevan dikirim sebagai string kosong sesuai kontrak; password awal tetap wajib dan tidak masuk draft persistence. Self-edit hanya role Admin, self-deactivation tetap disabled. |
| Hierarki tombol kurang konsisten | Tindakan utama seperti Tambah pengguna/sekolah/lampiran/pertanyaan, Ajukan jadwal guru, Unduh Excel, Buat kelas, Simpan dan Kirim balasan memakai Forest. Buka inbox menjadi primary di area prioritas; tindakan pendukung tetap secondary, refresh shell tetap ghost, penghapusan/penonaktifan memakai destructive, disabled memakai semantic tokens existing. Batal, Tandai Diproses dan confirmation flow tetap. Konsolidasi global tetap Phase 09. |
| Dasbor guru mobile terlalu panjang | Susunan mobile: prioritas konsultasi dan inbox/jadwal, metrik layanan, akses pendampingan/disclaimer, kemudian rekap belajar dengan filter ringkas. Spacing dan ukuran heading dipadatkan melalui CSS mobile; komposisi desktop yang disetujui dipertahankan. Seluruh quick actions, statistik, privasi, metode agregasi, dan keterangan bukan diagnosis tetap. |
| Tombol balasan dekat bottom navigation | Verifikasi dengan scroll aktual di 390 px dan viewport tinggi 470 px sebagai simulasi ruang keyboard. Kedua tombol dapat dijangkau, hit-testing tidak tertutup nav, dan draft tetap ada setelah status/daftar/detail. Tambah scroll margin tombol dan rapikan jarak banner/detail. Kembali ke daftar serta fokus tetap. Tidak mengubah model pesan, revision, callback, respons terlambat atau akses; konsultasi tetap bukan live chat. |
| Refresh masih menggunakan check | Tambah glyph outline lokal `refresh-cw` pada koleksi ikon existing; gunakan pada refresh shell guru dan komponen refresh resource staff (Admin, Materi, Jadwal dan Rekap Kelas). Callback, loading/error feedback, draft, invalidasi dan access guard tetap. Ikon tidak menyatakan keberhasilan refresh. Tidak memakai layanan gambar eksternal. |
| Footer mobile besar | Padatkan padding/line-height/spacing footer aplikasi pada breakpoint shell mobile; tautan tetap minimal 44 px tinggi, body 13 px, metadata 12 px. Seluruh identitas institusi, pembuat, konsep/proposal/HTML awal, dua tautan, versi, dokumentasi atribusi dan hak kontribusi tetap utuh. Desktop dan CSS publik tidak diubah. Smoke siswa dan navigasi ke dua halaman informasi diperiksa. |

Tidak ada temuan yang memerlukan perubahan backend/API untuk diselesaikan. Daftar kelas di editor pengguna tetap berupa isian existing dan tetap divalidasi backend terhadap sekolah; tidak ditambahkan endpoint/pemilih kelas atau aturan domain baru. Pindah role/sekolah akun yang sudah mempunyai data tetap dapat ditolak backend; UI tidak melewati penolakan tersebut.

### Keamanan, fungsi dan batas scope

- Independent consent dan masking refleksi, role/school scope, cache invalidation dan draft per konteks tetap mengikuti Phase 07.1/08. Tidak ada perubahan pada modul auth, permission, consent, scoring, resource cache, revisi, sync atau timer di refinement ini.
- Snapshot hanya-baca hanya untuk kegagalan sementara yang diizinkan existing. Seluruh regresi 401/403/404/410, invalidasi handle lama, penggantian akun/sekolah/role dan respons terlambat tetap dijalankan. State buka/tutup filter ikut dibersihkan saat konteks akses berubah; field dalam panel tertutup tidak dipaksa menerima fokus pada rerender.
- Form role-dependent tetap berada di modal existing: scroll lock, inert background, Escape, focus trap dan pengembalian fokus tidak diganti. Tidak dibuat draft password, persistent form store, dependency atau state manager baru.
- Data sintetis hanya untuk fixture browser/preview development. Tidak mengganti data aktual pada aplikasi produksi, tidak menjalankan mutasi backend/DB, tidak menambahkan fitur akademik/komersial atau hasil evaluasi yang belum dilakukan.

### File yang berubah khusus refinement

| File | Perubahan |
| --- | --- |
| `src/components/staff-workspace.js` | Panel filter/applied summary wrapper, state buka/tutup per konteks, guard fokus field tersembunyi, pilihan variant quick link, refresh shared component staff. |
| `src/components/app-shell.js`, `src/components/ui/lucide-icons.json` | Ikon refresh lokal, callback shell tetap. |
| `src/features/admin/admin-pages.js` | Tabel/kartu pengguna, contextual role form, filter summary, grafik dan hierarki tombol. |
| `src/features/admin/admin-materials.js` | Refresh icon/component dan primary Tambah lampiran; callback editor/kontrak tetap. |
| `src/features/classes/classes.js` | Label sel dan class CSS khusus tabel kelas; satu callback per kontrol. |
| `src/features/dashboard/teacher-dashboard.js` | Wrapper susunan mobile dan primary inbox; statistik/komposisi desktop tetap. |
| `src/features/questions/questions.js` | Panel filter pada needsSummary, refresh dan hierarchy tombol guru; isian siswa tidak diubah. |
| `src/features/appointments/appointments.js` | Refresh dan primary Ajukan jadwal di cabang guru; cabang siswa tetap. |
| `src/styles/staff-workspace.css` | Responsive table/list, filter, chart labels, dashboard order, jarak inbox, modal dan hierarchy/disabled states scoped staff. |
| `src/styles/application-shell.css` | Footer aplikasi mobile saja. |
| `tests/frontend/staff-workspace.spec.js` | Tambah 11 regresi relevan Phase 08.1; 34 tes Phase 08 dan seluruh assertion baseline tetap. |
| `scripts/capture-phase-08-1.mjs`, `docs/redesign-phase-08-1/*` | Capture lokal, 10 PNG representatif dan manifest sumber/viewport. Tidak mengulang 41 screenshot lama. |
| `docs/UI_REDESIGN_PHASE_08.md` | Catatan refinement, bukti dan keterbatasan pada laporan existing ini. |

Working tree sudah memuat pekerjaan Phase 08 yang belum di-commit saat Phase 08.1 dimulai; daftar di atas membedakan refinement ini dari daftar lengkap Phase 08 sebelumnya.

### Hasil pengujian terbaru

| Pemeriksaan | Hasil |
| --- | --- |
| Targeted Phase 08.1 | **11/11 lulus**, exit 0; responsivitas ID/EN, kartu pengguna/nama/email panjang, single action callback, self-protection, tiga role POST payload, filter draft/applied/fokus/delayed response/keyboard, grafik 31 hari/nol/null, scroll inbox dan footer siswa/publik. |
| Seluruh browser regression | **210/210 lulus**, exit 0, 8,3 menit = 199 baseline + 11 tambahan. Termasuk 22 regresi access/cache dan seluruh 45 tes workspace staff. Tidak ada assertion dihapus/dilemahkan, skip atau retry tambahan. Log lokal: `test-results/phase-08-1-regression-final.log`. |
| Unit `npm.cmd test` | **8/8 lulus**, exit 0. |
| Exporter `python -m unittest discover -s tests -p test_*.py` | **2/2 lulus**, exit 0; file sementara sintetis. |
| Production build | **Lulus**, 83 modul, JS 225,24 kB (gzip 77,00), CSS 98,04 kB (gzip 18,65). |
| Local release check | **Lulus**, build/proxy/tujuh diagram/18 lembar dua bahasa; bukan verifikasi cloud atau izin release. |
| Screenshot capture | **10/10**, tidak ada document overflow atau pageerror pada capture. |
| Narrow modal smoke | **6/6 lulus** pada 320 px: Siswa/Guru/Admin dalam ID dan EN, tanpa overflow modal dan tombol Simpan dapat di-hit-test setelah scroll aktual; fixture terisolasi. |
| Whitespace/Git | `git diff --check` lulus. Branch `redesign/calm-productivity`, HEAD `a812e508606c2e59fcdde7e22a5186191711fa42`; main dan backup tetap `16264ffb4992637bf07178f15ebcfa13d020cf2e`. |

Responsive matrix tambahan memeriksa 1440, 1280, 768, 390, 360 dan 320 px, ID/EN, pada halaman representatif Admin dan Guru. Capture tablet 768 × 1024, mobile 390 × 844 dan 360 × 800. Satu pengujian awal yang semua assertion-nya selesai tertahan saat teardown server Vite yang diluncurkan otomatis dan dihentikan; hasil tersebut tidak digunakan sebagai bukti suite final. Targeted run ber-exit 0 dan full suite final menggunakan server lokal terpisah/reuse; config, timeout, retry dan assertion tidak dilemahkan.

### Screenshot hasil refinement

Semua memakai **fixture API sintetis terisolasi**, bukan data sekolah/siswa nyata; manifest mencatat viewport dan waktu. Screenshot full-page memperlihatkan bottom navigation pada posisi fixed saat capture; keterjangkauan aksi dibuktikan dengan scroll/hit-test browser, bukan posisi nav dalam gambar panjang.

| Screenshot | Bukti |
| --- | --- |
| [Manajemen Pengguna 360 px](redesign-phase-08-1/a-pengguna-mobile-360.png) | Seluruh metadata, tindakan, disabled self-protection dan pagination. |
| [Filter pengguna terbuka](redesign-phase-08-1/a-pengguna-filter-open.png) | Semua kontrol existing dan tombol Terapkan. |
| [Tambah Siswa](redesign-phase-08-1/a-pengguna-editor-siswa.png) | Pilih sekolah dan kelas, tidak memilih sekolah otomatis. |
| [Tambah Guru BK](redesign-phase-08-1/a-pengguna-editor-guru.png) | Pilih sekolah dan NIP opsional. |
| [Tambah Admin](redesign-phase-08-1/a-pengguna-editor-admin.png) | Tidak terkait sekolah, tanpa kelas/NIP. |
| [Ringkasan Admin mobile](redesign-phase-08-1/a-ringkasan-mobile.png) | Filter compact, rentang grafik dan tick lebih ringkas. |
| [Kelola Kelas tablet](redesign-phase-08-1/g-kelas-tablet.png) | Empat kolom termasuk tindakan terlihat bersama. |
| [Dasbor Guru mobile](redesign-phase-08-1/g-dasbor-mobile.png) | Prioritas tindakan, metrik dekat inbox, filter compact. |
| [Kotak Masuk detail](redesign-phase-08-1/g-masuk-mobile-detail.png) | Scroll aktual sampai tombol, draft balasan dan kembali ke daftar. |
| [Footer mobile](redesign-phase-08-1/footer-mobile.png) | Atribusi lengkap dan dua tautan tetap terlihat di atas nav. |

[Manifest Phase 08.1](redesign-phase-08-1/manifest.json). Ulangi capture bila diperlukan: server lokal 5173 aktif, lalu `node scripts/capture-phase-08-1.mjs`. Script membatasi hostname localhost/127.0.0.1 dan mencegat seluruh `/api/*` melalui fixture.

Preview lokal untuk review:

- [Manajemen Pengguna](http://localhost:5173/preview.html?role=admin&scenario=workspace&view=a-pengguna).
- [Ringkasan Admin](http://localhost:5173/preview.html?role=admin&scenario=workspace&view=a-ringkasan).
- [Dasbor Guru BK](http://localhost:5173/preview.html?role=guru&scenario=workspace&view=g-dasbor).
- [Kotak Masuk](http://localhost:5173/preview.html?role=guru&scenario=workspace&view=g-masuk).

### Keterbatasan dan final approval

Pengujian memakai Chromium/Edge lokal dan fixture; tidak mengklaim integrasi DB/backend, auth server nyata, uji perangkat fisik atau validasi ahli/uji pengguna akademik. Simulasi tinggi viewport 470 px memeriksa keterjangkauan form, **bukan** bukti keyboard virtual iOS/Android fisik. Audit aksesibilitas/responsivitas menyeluruh tetap Phase 10, QA keseluruhan Phase 11, dan release/academic handover Phase 12.

Seluruh revisi dikerjakan hanya di frontend. Tidak ada commit, push, merge, perubahan backup/main atau konfigurasi/deployment production. Visual approval tetap bukan persetujuan production release. **Refinement dan verifikasi teknis Phase 08.1 selesai; berhenti untuk final approval pemilik. Jangan memulai Phase 09.**


Acceptance Phase 08.1:

- [x] Sepuluh kelompok temuan visual ditangani, keputusan dan parity didokumentasikan.
- [x] Kartu pengguna, filter compact, form tiga role, grafik, kelas, dasbor, inbox, refresh dan footer diverifikasi pada scope representatif.
- [x] Seluruh 210 browser, 8 unit, 2 exporter, build dan local release check lulus.
- [x] Sepuluh screenshot dan manifest tersedia, preview lokal aktif dan telah merespons HTTP 200.
- [x] Backend bersih; frontend tetap di branch redesign, main/backup tetap, tidak ada commit/push/merge/deployment.
- [x] Final visual approval pemilik untuk Phase 08.1, melalui instruksi Phase 09.
