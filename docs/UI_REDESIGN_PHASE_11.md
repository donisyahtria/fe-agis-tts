# Phase 11 — Quality Assurance & Backend Integration

Tanggal: 8 Desember 2026. **Final review closure: QA11-05 CLOSED; phase progression READY FOR PHASE 12; production release readiness CONDITIONAL.** Hasil QA dan integrasi nyata sebelumnya telah diterima pemilik. Hasil targeted regression terbaru dicatat terpisah di bawah. Calm Productivity dan seluruh batas scope tetap berlaku. Tidak memulai Phase 12.

## Entry checkpoint dan preservasi

| Pemeriksaan aktual           | Hasil                                                                                                 |
| ---------------------------- | ----------------------------------------------------------------------------------------------------- |
| Branch frontend              | `redesign/calm-productivity`                                                                          |
| Checkpoint Phase 10          | `e8618a55ef9d4fe67c6da8803e7d2ec70ab4972f`                                                            |
| Working tree saat masuk      | Bersih                                                                                                |
| Remote redesign              | `git ls-remote` read-only mengonfirmasi SHA yang sama                                                 |
| Main dan backup lokal/remote | Keduanya `16264ffb4992637bf07178f15ebcfa13d020cf2e`                                                   |
| Backend                      | Bersih, `main`, `dd34ec68a6d17572b3c530c6f9f33bac85b6441c`; tidak checkout atau menulis repo tersebut |
| Deployment live              | Tidak digunakan untuk mutation testing; identitas artefak hosting belum diverifikasi                  |

[Release policy](UI_REDESIGN_RELEASE_POLICY.md), [preview policy](UI_REDESIGN_PREVIEW_DEPLOYMENT.md), dan [rollback runbook](UI_REDESIGN_ROLLBACK.md) tetap berlaku. Tidak ada commit, push, merge, perubahan ref, konfigurasi production, atau deployment. Working tree pada akhir QA berisi perubahan frontend untuk direview; bukan kandidat release yang sudah di-commit.

## Environment dan bukti isolasi

- Windows, Node 22.20.0, Vite 7.3.8, Playwright 1.65.2; Edge 158, Firefox 159, WebKit 27.2 memakai environment tooling existing Phase 10. Detail versi aktual disimpan pada ringkasan bukti.
- PostgreSQL 17 existing berjalan lokal port 5432. Inspeksi awal menemukan koneksi development lokal, belum ada database testing khusus. Konfigurasi production hanya diperiksa secara tersanitasi; nilainya tidak disalin ke runner atau laporan.
- `scripts/phase-11-environment.mjs` hanya menerima host loopback port 5432, memastikan alamat server aktual loopback melalui PostgreSQL, lalu membuat database disposable `tts_qa11_<pid>_<random>`. Database development/production tidak dimigrasi, di-seed, direset, dibersihkan, atau disalin.
- `DATABASE_URL`, `TEST_DATABASE_URL`, `DIRECT_DATABASE_URL`, dan `DIRECT_URL` efektif **semuanya dioverride** ke database QA milik runner. `NODE_ENV=test`, `VERCEL` kosong, `SEED_DEMO=false`, origin/port eksplisit. Isolasi tidak disimpulkan dari `NODE_ENV` saja. Prisma schema existing hanya membaca `DATABASE_URL`; helper test existing menerima `TEST_DATABASE_URL` sebelum fallback.
- Runner memanggil **tooling backend existing**: `node --test` untuk tiga file tes; `scripts/prepare-e2e.mjs` untuk schema acak, migration deploy existing, seed kelas/tips, bootstrap admin sintetis, dan startup API. Tidak mengubah schema/migrations/backend source atau `.env`. Seluruh akun dan isi pengujian sintetis.
- Frontend `http://localhost:5181` memproxy `/api` ke `http://127.0.0.1:3011`; `APP_ORIGIN` backend QA sama persis. `playwright.phase11.config.js` menambahkan global gate sebelum seluruh E2E: bukti database milik runner masih aktif, effective proxy hasil resolve Vite, dan health kedua endpoint lokal. Fixture terpisah di 5174 dan mengintersepsi seluruh API.
- Cleanup hanya database yang benar-benar dibuat oleh proses tersebut dengan nama tervalidasi; helper backend terlebih dahulu membersihkan schema acaknya. Evidence menyimpan exit/cleanup tanpa connection string, password, cookie atau token. Tidak ada resource cloud baru atau perubahan layanan live.
- `GET /health` membuktikan HTTP hidup, **bukan** konektivitas database. Konektivitas/persistence dibuktikan oleh migrations, seed, backend tests dan operasi API/UI yang membaca ulang record.

Otorisasi mutasi **database QA lokal disposable** berasal dari mandatory safe-integration gate instruksi Phase 11. Ini tidak melonggarkan larangan terhadap database aplikasi/production atau provisioning hosting dalam preview policy.

## Pemisahan hasil pengujian

**Baseline Phase 11 yang telah diterima (sebelum closure): 283/283 fixture frontend (277 baseline + 6 tambahan, termasuk seluruh 22 access-cache), 60/60 cross-browser, 12/12 backend, 3/3 E2E backend nyata, 8/8 unit dan 2/2 exporter archive lulus.** Tidak ada skip/flaky/global error pada tiga suite browser final baseline. Build production dan local release check baseline lulus. Sebanyak 164 scan axe mendeteksi 0 violation; incomplete tetap disimpan. Fixture final 10,2 menit, cross-browser 5,1 menit, E2E nyata 3,3 menit pada lingkungan ini; bukan benchmark performa produk. Angka baseline ini **bukan pengujian ulang closure**.

Backend baseline dan API QA telah dihentikan; cleanup read-only saat baseline memastikan **0 database `tts_qa11_*` tersisa**. Baseline mencakup empat perbaikan QA11-01–04, tanpa critical/high terbuka yang ditemukan dalam cakupan tersebut. QA11-05 Low kemudian ditutup pada final review closure di bawah; pemeriksaan manual/HTTPS/akademik masih pending. Seluruh hasil berlaku untuk working tree frontend di atas `e8618a5`, bukan commit release baru.

Hasil final tersanitasi: [verification-summary.json](redesign-phase-11/verification-summary.json). [Manifest bukti](redesign-phase-11/manifest.json) mencatat sumber setiap artefak. Hasil attempt yang gagal/timeout tidak dihitung lulus.

| Kelompok             | Bukti dan cakupan                                                                                                                                                                                                                                                                                                |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A — Fixture frontend | Baseline 277 dipertahankan, ditambah 6 kasus: filter direktori siswa, toast ID/EN, tombol fokus 320 px, select computed text 200%, sidebar enlarged keyboard, respons sekolah bersama setelah perpindahan halaman. Termasuk seluruh **22 access-cache** existing. Jumlah final dan exit tercatat pada ringkasan. |
| B — Backend baseline | **12/12 lulus**, 0 skip/cancel/fail: `api.test.js`, `pdf-api.test.js`, `production-config.test.js`. Express/fetch, PostgreSQL dan migrations nyata; satu kasus konfigurasi produksi memakai konfigurasi sintetis tanpa koneksi production.                                                                       |
| C — Integrasi nyata  | Suite baru memakai frontend transport/API dan UI aktual, tanpa intersepsi. [Ringkasan integrasi](redesign-phase-11/real-integration-summary.json) menyimpan assertion terverifikasi dan 66 kunjungan private role-route ID/EN.                                                                                   |
| D — E2E lintas role  | Dua workflow existing dipertahankan ditambah satu workflow QA terarah. Status pass final mengikuti ringkasan; tidak disamakan dengan fixture.                                                                                                                                                                    |
| Cross-browser        | 60 smoke existing Edge/Firefox/WebKit; label/status/assertion perilaku tetap kuat.                                                                                                                                                                                                                               |
| Accessibility        | 78 axe ID + 78 EN + 8 overlay = 164 scan; violations dan **incomplete tetap disimpan**. Pemeriksaan otomatis bukan sertifikasi WCAG.                                                                                                                                                                             |
| Unit/exporter/build  | 8 unit, 2 exporter Python, production build, local release check. Exporter archive berbeda dari XLSX laporan backend.                                                                                                                                                                                            |
| Dependency           | `npm audit` frontend dan backend: **0 advisory** saat pemeriksaan; lockfile/dependency tidak diubah. Bukan satu-satunya bukti keamanan.                                                                                                                                                                          |
| E — Manual/perangkat | Interaksi keyboard/scroll otomatis dilakukan; perangkat fisik dan screen reader nyata tidak tersedia, tetap pending.                                                                                                                                                                                             |
| F — Akademik         | Targeted traceability pada register existing, bukan audit seluruh produk atau hasil evaluasi ahli/pengguna.                                                                                                                                                                                                      |

Satu putaran awal fixture menemukan dua masalah orchestration: build menghapus `dist` saat tes artefak membacanya, dan footer terlepas ketika completion resource menggambar ulang root. Build final dijalankan **sebelum** suite; helper inspeksi menunggu network idle sebelum mengukur view. Assertion geometri, jumlah route, axe dan keamanan tidak dikurangi. Tidak memakai automatic test retries untuk menyembunyikan kegagalan.

E2E existing awal menemukan selector V1 `.item input`/`.sched` yang tidak lagi menunjuk checklist/grid aktual. Selector menjadi checkbox berdasarkan nama dan `.sw-week`, dengan assertion checked, payload/persistence, pencapaian dan balasan tetap dipertahankan. Penyusunan tes baru juga dikoreksi agar refresh dipicu dari halaman yang memang menyediakan kontrol tersebut; penolakan sesi tidak boleh membuat tes menunggu tombol pada view yang telah dibersihkan. Percobaan ini bukan bug permission backend dan tidak dihitung lulus.

Cross-browser juga menangkap assertion payload yang berjalan sebelum save async selesai di Firefox: sekarang editor wajib sudah tertutup sebelum memeriksa payload, termasuk setiap evaluasi tanggal. Seluruh field dan validasi tetap diuji. Selector konsultasi dipersempit ke paragraf pesan **exact**, karena substring sebelumnya ikut cocok dengan pesan contoh lama; jumlah pesan baru tetap harus satu dan ditambah assertion tepat satu POST. Fixture tidak diubah. Kedua kasus terarah lulus; suite final penuh diperiksa kembali. Warning NO_COLOR/FORCE_COLOR dari stderr Windows dibedakan dari assertion/global errors pada reporter JSON; command final mencatat exit Node secara eksplisit bila tersedia.

## Permission matrix dari aturan server

| Resource / tindakan                                      | Siswa                                         | Guru BK                                                    | Admin Pusat                                    | Bukti                                                                                         |
| -------------------------------------------------------- | --------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Data belajar JSON, target/evaluasi/blok                  | Milik session sendiri                         | Ditolak                                                    | Ditolak                                        | Backend tests + UI/API target; IDOR siswa satu sekolah/sekolah lain 404                       |
| Catatan/refleksi pribadi                                 | Pemilik                                       | Hanya yang dibagikan, sesuai school scope                  | Tidak menerima isi pribadi                     | Backend baseline + empat kombinasi consent dan withdrawal UI/API                              |
| Konsultasi                                               | Kirim/baca milik sendiri                      | Baca/balas/status dalam sekolah                            | Jumlah layanan tanpa isi pesan                 | E2E existing/baru; cross-school update mengikuti **409 existing**, bukan dipaksa menjadi 403  |
| Janji BK                                                 | Peserta siswa; tidak boleh konfirmasi sendiri | Hanya guru peserta; tindakan sesuai status/revisi          | Endpoint janji ditolak                         | Backend baseline + UI pengajuan/persetujuan existing; salah peserta 404, siswa konfirmasi 403 |
| Kelas, tips, pertanyaan, tindak lanjut, pengingat manual | Baca yang diizinkan                           | Kelola dalam sekolah sesuai kontrak existing               | Tidak memperoleh endpoint guru secara implisit | Middleware/service dan backend tests; 13 tujuan guru melalui server nyata                     |
| Rekap kelas                                              | Tidak mengakses endpoint guru                 | Respons berizin, versi sama; kelompok/pertanyaan minimum 5 | Tidak menerima refleksi pribadi                | Backend baseline threshold/suppression; tidak membuat diagnosis/ranking                       |
| Materi/lampiran                                          | Baca sesuai sekolah                           | Baca; tidak menulis lampiran admin                         | Kelola per sekolah                             | Backend tests + UI publikasi admin dan pembacaan siswa/guru existing                          |
| Sekolah/pengguna/laporan/audit                           | Ditolak                                       | Ditolak                                                    | Sesuai kontrak admin; self-protection berlaku  | Backend tests + delapan halaman admin + direct API/export denial                              |

Tidak menganggap tombol tersembunyi sebagai authorization. Penolakan diverifikasi melalui direct API dengan cookie session server sebenarnya. API admin tidak menerima catatan pribadi hanya karena admin dapat mengelola akun. Nama tersamarkan dan threshold existing tidak diubah/dihubungkan kembali.

## Workflow, persistence dan revisi

- **A — Konsultasi:** admin membuat sekolah/guru, guru membuat kelas, siswa mendaftar pada kelas terbuka di E2E existing; siswa merencanakan/checklist/fokus/refleksi/mengirim pesan, guru membalas, siswa refresh menerima balasan. Tambahan QA memakai dua sekolah dan siswa lain dalam sekolah sama, memastikan pesan tidak muncul pada sekolah lain dan update lintas sekolah ditolak. Admin hanya membaca agregat.
- **B — Jadwal:** E2E existing membuat sekolah, guru, kelas, siswa, target/evaluasi/blok Minggu, pengajuan janji, persetujuan guru dan refresh siswa. Backend baseline memeriksa peserta, benturan 30 menit/lintas tengah malam, revisi lama 409, reschedule kembali pending, konfirmasi dan selesai. Fixture mempertahankan pembatalan/revisi/URL aman; tidak mengklaim alarm janji otomatis atau video conference internal.
- **C — Belajar/consent:** target dibuat dari UI, revisi dinaikkan melalui API lain lalu checkbox UI benar-benar menerima 409; native click tidak mensyaratkan hasil checked saat server menolak. Assertion tetap: awal unchecked, respons 409, rollback unchecked, feedback, refresh/retry berhasil, reload checked. Direct API IDOR diuji terhadap siswa lain satu sekolah dan sekolah lain.
- Keempat kombinasi `share`/`allowAggregate` refleksi diuji independen; dibaca ulang dari backend dan UI guru diperbarui, kemudian keduanya dicabut. Private note dan target dibaca ulang setelah logout/login. Agregasi minimum lima dan snapshot pertanyaan versi lama diuji backend existing.
- API `/student` tetap menyimpan planner lima hari/tasks/notes/fokus lewat revision JSON; resource target/evaluasi/blok tujuh hari tetap memakai endpoint masing-masing. Tidak menyatukan kedua model. Timer run/left/interval merupakan state sementara tab; total fokus disimpan melalui mekanisme existing. Draft/fokus/filter UI bukan jaminan persistence server.
- Revision sekolah, materi, pertanyaan/jawaban, janji dan JSON siswa mengikuti validators/service existing. Tidak ada perubahan formula skor, waktu, frekuensi alarm, fired state, retention atau domain urgency.

## Authentication, cache dan targeted security QA

Login berhasil/gagal, siswa register, role routing, session setelah refresh, logout/login, akun nonaktif, self-protection dan perubahan password guru/pencabutan sesi perangkat lain tercakup pada backend/E2E/fixture yang dinyatakan terpisah. Tidak menambah auth method.

Cookie lokal diperiksa: HttpOnly, SameSite Strict, expiry tujuh hari, Secure false karena HTTP test. Source existing mengaktifkan Secure pada production; token server di-hash. Origin write harus sama dengan APP_ORIGIN, API no-store dan nosniff; lintas origin ditolak di backend test. **Cookie Secure, HTTPS, hosting/proxy cloud dan expiry aktual setelah menunggu tujuh hari belum diuji langsung.** Invalid token/nonaktif menghasilkan 401 pada protected endpoint nyata; expiry dicek melalui aturan source dan fixture sesi, bukan memalsukan masa tunggu tujuh hari.

Baseline fixture membedakan 401/403/404/410, non-JSON, delayed response, 409, owner/role/school change, download, live-region/ARIA, modal/draft/alarm cleanup, transient whitelist dan retry. HTTP 410 tidak dibuat-buat sebagai respons backend nyata yang belum mendukungnya. Network/5xx/delay fault injection dinyatakan fixture, bukan bukti kegagalan riil server. Snapshot lama hanya untuk transient whitelist read-only existing; penolakan definitive membersihkan data terkait.

Integrasi nyata memeriksa penonaktifan akun oleh admin → protected API 401 → UI melakukan refresh → data terlindungi hilang; login akun sekolah lain memastikan draft lama kosong. Sekolah/role change dan invalidasi parent/collection handles tetap diuji fixture dan baseline backend. Output escaping, unsafe link, password tidak diserialisasi ke draft/storage, duplicate submit, dan permission download tetap memiliki assertion existing.

Tidak ditemukan bypass/kebocoran baru dalam cakupan pengujian ini; ini bukan klaim keamanan universal atau penetration test production. Tidak ada hasil dependency audit yang dipakai untuk menyatakan seluruh keamanan selesai.

## Bug register dan perbaikan frontend

| ID       | Severity | Reproduksi sintetis / akar masalah                                                                                                                                                                        | Tindakan / status                                                                                                                                                                                                                                                                                                                                 |
| -------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| QA11-01  | Medium   | Admin buka Data Siswa: query selalu `role=siswa` tetapi dropdown mengikuti filter Manajemen Pengguna/semua peran                                                                                          | Dropdown direktori hanya Siswa dan disabled; tidak ikut FormData sehingga filter role Manajemen Pengguna tidak ditimpa. Query/server policy tidak berubah. Fixture + backend UI/query/reload terarah.                                                                                                                                             |
| QA11-02  | Low      | Public header ID masih Login, EN Log in                                                                                                                                                                   | Label ID **Masuk**, EN **Login**, handler/pilihan role tetap. Assertion teks exact existing diperbarui, bukan dihapus.                                                                                                                                                                                                                            |
| QA11-03  | Low      | Checklist tugas pada EN masih memunculkan toast ID beremoji                                                                                                                                               | Label **Tugas selesai. / Task completed.** melalui helper bahasa existing; toggle/save/capaian tidak berubah. Tes kedua bahasa tetap memastikan checkbox checked.                                                                                                                                                                                 |
| QA11-04  | High     | Ringkasan memulai GET sekolah; pindah ke Sekolah Mitra sebelum respons selesai. Resource sudah ready tetapi DOM tetap loading dan Tambah sekolah disabled karena callback masih memakai view peminta awal | `resources.js` mencatat view consumer terbaru pada read dan memberi notifikasi completion ke consumer tersebut. Guard owner, access context dan cache identity tetap. Reproduksi fixture menahan respons sampai view berpindah, lalu menuntut tombol enabled/tabel tampil/editor dapat dibuka tanpa refresh manual; E2E admin diverifikasi ulang. |
| QA11-T01 | Tooling  | Build bersamaan dengan tes artefak, dan inspeksi sebelum root selesai render async                                                                                                                        | Urutan build → server fresh → suite; wait network idle pada helper inspeksi. Tidak ada perubahan source untuk mengakali assertion.                                                                                                                                                                                                                |
| QA11-T02 | Tooling  | Selector UI lama dan pemicu refresh tes baru tidak sesuai view existing                                                                                                                                   | Selector/pemicu diperbaiki; kondisi penolakan, persistence dan access assertions dipertahankan. Attempt gagal tersimpan lokal, tidak dihitung pass.                                                                                                                                                                                               |

**QA11-05 — Low, CLOSED:** fallback di luar shell kini memakai Cream, Forest, Sage dan typography/spacing semantic tokens existing. Tindakan recovery dan seluruh mekanisme akses tetap. Detail perubahan, targeted regression dan screenshot terbaru ada pada bagian final review closure. Screenshot real-session-denied baseline dipertahankan sebagai bukti integrasi historis sebelum refinement, bukan tampilan terbaru.

Tidak mengubah backend, schema, migrations, API, auth, consent, permission atau business logic. Tidak ada refactor besar/dependency baru. Perbedaan fitur akademik yang memang existing tetap dicatat pada register, bukan diselesaikan dengan fitur baru.

## Academic alignment

Gunakan [register 54 kebutuhan](status-kebutuhan.md#verifikasi-terarah-phase-11) sebagai traceability utama: kebutuhan → implementasi → bukti → status → batas. Referensi proposal SHA-256 tetap `dae543b321e673eb9a3f7100bb450edb16c0ca37a8e3b297fc40f27377ef607b`. Pembacaan terarah PDF 25–26 dan 33–35 mengonfirmasi sasaran SMA, ADDIE dan rencana evaluasi; HTML original serta kode V1 pada `main` dibaca read-only sebagai pembanding. Tidak mengulang audit 40 halaman.

Perbedaan yang dipertahankan: guru dibuat admin; alarm hanya ketika aplikasi/tab berjalan dan tidak otomatis membaca ScheduleBlock; janji BK belum otomatis menjadi pengingat; urgensi admin belum punya definisi sehingga nilainya null; Rekap Kelas eksploratif berbeda dari Angket Proposal. Ketidaksesuaian angka tabel/lampiran dan SMA/SMK tetap membutuhkan klarifikasi penyusun, tanpa mengubah data sumber. Atribusi karya, sourceKey dan materi/instrumen tidak ditulis ulang.

Pengujian teknis ini terpisah dari validasi ahli materi BK, ahli media, uji terbatas sekitar 15–20 siswa SMA, dan evaluasi kelayakan akademik. Formulir/alat analisis existing bukan hasil pelaksanaan; tidak ada skor/efektivitas/approval akademik yang dibuat.

## Responsivitas, stabilitas dan pending

Tiga catatan visual Phase 10 memiliki targeted fixture assertions: tombol Mulai 320×568 digulir dan diklik utuh di atas bottom navigation; seluruh option select computed text 200% tetap ada dan dipilih lewat keyboard; route terakhir sidebar enlarged dapat difokus/diaktifkan serta Keluar tetap terlihat. Pengujian menu mobile/scroll/focus/keyboard/safe-area CSS existing tetap dipertahankan. Ini otomasi viewport/DOM, bukan perangkat fisik/native zoom.

Route sweep fixture mencakup 38 route unik (39 role-route pairs karena Panduan siswa/guru), sembilan viewport, ID/EN; integrasi nyata mencakup 33 private destinations (66 ID/EN). Public/auth/register diuji suite fixture dan E2E existing. Console pageerror dicek, request/payload/persistence serta duplicate-submit/event/timer/alarm lifecycle memiliki regression existing. Tidak ada target Lighthouse arbitrer atau optimasi arsitektur baru. Bundle dibandingkan dengan Phase 10 pada ringkasan; aset fixture/axe/showcase tetap tidak masuk entry production.

Pending sebelum keputusan final release:

- [ ] Android fisik, iPhone bila tersedia, keyboard virtual, safe area/notch nyata.
- [ ] Native browser zoom 200%/400%, keyboard fisik dan NVDA/VoiceOver/TalkBack nyata.
- [ ] Audio dan Notification permission nyata; tidak menjanjikan alarm ketika browser ditutup.
- [ ] HTTPS preview terpisah: cookie Secure/session/origin/proxy, aset, direct URL dan workflow tiga role.
- [ ] Identitas/retensi artefak deployment live untuk rollback dan persetujuan pemilik. Ref Git terverifikasi bukan bukti artefak hosting tersedia.
- [ ] Penilaian materi/media, metodologi rekap/instrumen, klarifikasi angka sumber dan uji pengguna akademik nyata.

## File berubah dan reproduksi

Source: `public-shell.js`, `admin-pages.js`, `planner.js` (label/presentasi filter), serta `services/resources.js` (notifikasi completion resource kepada view consumer saat ini; tidak mengubah kebijakan cache/akses). Test existing: `workflows.spec.js`, `student-workspace.spec.js`, `staff-workspace.spec.js`, `tests/e2e/study.spec.js`; helper `scripts/phase-10-support.mjs`. Tambahan: `tests/frontend/phase-11-refinement.spec.js`, `tests/e2e/phase-11.spec.js`, `playwright.phase11.config.js`, `scripts/phase-11-environment.mjs`, `scripts/phase-11-integration-gate.mjs`, `scripts/audit-phase-11-overlays.mjs`, laporan/bukti Phase 11. Dokumentasi master/roadmap/checklist/register diperbarui, tanpa dokumen scope paralel.

`scripts/verify-phase-11-export.py` memeriksa workbook nyata dengan ZIP CRC/XML/header/row scope/total/numeric zero dan menyalin artefak sintetis yang aman. `scripts/summarize-phase-11.mjs` hanya menghasilkan ringkasan setelah final suite counts, 277 judul baseline yang masih ada, 22 access-cache cases, 164 axe scans, cleanup dan log checks benar-benar terpenuhi; tidak menggabungkan attempt gagal menjadi angka pass. Tidak ada penambahan dependency.

Dari `frontend/`, environment lokal harus memenuhi guard; jangan menjalankan `npm test` backend langsung dengan fallback URL:

```powershell
node scripts/phase-11-environment.mjs backend-tests
# Terminal QA API terpisah; ketik stop untuk cleanup.
node scripts/phase-11-environment.mjs serve
# Terminal frontend integrasi terpisah.
$env:BACKEND_URL='http://127.0.0.1:3011'
node node_modules/vite/bin/vite.js --port 5181 --strictPort
# Terminal test, setelah startup dan bukti environment terverifikasi.
$env:E2E_FRONTEND_PORT='5181'
$env:E2E_REUSE_FRONTEND='1'
npx playwright test --config playwright.phase11.config.js
```

Build sebelum suite artefak; jangan membangun ulang `dist` ketika tes sedang membacanya. Fixture memakai server fresh 5174 dan `npx playwright test --config playwright.frontend.config.js --workers=2`; cross-browser `--config playwright.phase10.config.js` dengan browser cache existing. `npm test`, `python -m unittest discover -s tests -p test_archive_handover.py`, `npm run build`, `npm run check:release`. Axe ID: `PHASE10_SAMPLE=1`, `PHASE10_AXE=1`, `node scripts/audit-phase-10.mjs`; overlay `node scripts/audit-phase-11-overlays.mjs`. Perintah tersebut tidak melakukan release/deployment.

Setelah real E2E baseline: `python scripts/verify-phase-11-export.py`. Generator baseline `node scripts/summarize-phase-11.mjs` hanya untuk rangkaian baseline di atas; **tidak dijalankan ulang untuk closure**, agar tidak menimpa bukti targeted terbaru. JSON reporter lengkap/log lokal berada di `test-results/phase-11/` yang diabaikan Git; bukti tersanitasi yang dapat direview berada di `docs/redesign-phase-11/`. Ringkasan tidak memuat body data pribadi/credential. Enam screenshot baseline dibaca bersama manifest; screenshot guard baseline adalah bukti historis sebelum QA11-05 ditutup.

| Bukti representatif                                                                                            | Role / viewport saat capture | Sumber                                                             |
| -------------------------------------------------------------------------------------------------------------- | ---------------------------- | ------------------------------------------------------------------ |
| [Target setelah reload](redesign-phase-11/real-goal-persistence.png)                                           | Siswa, 1280×720, full-page   | Backend/PostgreSQL QA nyata                                        |
| [Balasan konsultasi](redesign-phase-11/real-consultation-reply.png)                                            | Siswa, 1280×720, full-page   | Balasan guru tersimpan, kemudian siswa refresh                     |
| [Consent dicabut](redesign-phase-11/real-consent-withdrawn.png)                                                | Guru, 1280×720, full-page    | Refleksi sintetis tidak lagi tampil setelah pencabutan dan refresh |
| [Sesi tidak valid](redesign-phase-11/real-session-denied.png)                                                  | Siswa, 1280×720, full-page   | Akun dinonaktifkan server; protected UI dibersihkan                |
| [Planner mobile](redesign-phase-11/real-mobile-planner.png)                                                    | Siswa, 390×844, full-page    | E2E existing dengan persistence server                             |
| [Refleksi berizin](redesign-phase-11/real-teacher-reflections.png)                                             | Guru, 1280×720, full-page    | E2E existing, berbagi oleh siswa secara eksplisit                  |
| [Workbook nyata](redesign-phase-11/real-export.xlsx), [verifikasi](redesign-phase-11/export-verification.json) | Admin, API export terfilter  | Hanya agregat sekolah sintetis, bukan isi konsultasi               |

## Final review closure — QA11-05

Perubahan terbatas pada presentasi access-guard fallback. Background Cream menggantikan gradient legacy; tindakan utama Forest; penjelasan perlindungan data memakai surface Sage. Card memakai lebar baca maksimum, padding responsif, teks yang membungkus dan tinggi alami. Footer/tautan mengikuti styling publik Calm Productivity dengan seluruh atribusi karya existing. Tidak menambah ilustrasi, tindakan, halaman atau recovery mechanism.

Fallback tetap menggantikan protected DOM **di luar application shell**. Judul, penjelasan server yang di-escape, `role="alert"`, teks perlindungan data ID/EN dan tautan recovery `href="/"` dipertahankan. Tambahan `aria-labelledby` memberi nama section. Class `calm-access` pada body hanya mengaktifkan CSS saat `sessionAccessError()` existing tersedia, dan dilepas ketika view normal dirender. Class ini tidak dipakai untuk memutuskan akses atau memulihkan shell.

Access-state guard, session/cache invalidation, protected DOM/ARIA/live-region cleanup, context-bound draft cleanup, modal/alarm cleanup, late-response protection dan reverification tetap melalui implementasi existing. Tidak menampilkan identitas, navigasi atau snapshot akun sebelumnya selama sesi belum terverifikasi. Tidak mengubah authentication, authorization, permission, API contract, backend, database, consent atau business logic.

File closure (terpisah dari daftar perubahan baseline di atas):

- `src/app/router.js`: class/nama section/markup presentasi fallback serta toggle class CSS body; kondisi guard dan recovery link tetap.
- `src/styles/access-recovery.css` (baru): styling terisolasi untuk body `calm-access`, card fallback dan footer pada view itu saja; tidak mengubah shared tokens/rules.
- `src/main.js`: import stylesheet tersebut.
- `tests/frontend/access-guard.spec.js` (baru): 10 kombinasi viewport/bahasa dan dua jalur recovery menggunakan fixture API terisolasi.
- `playwright.access-guard.config.js` (baru): menjalankan 12 kasus tersebut pada Edge, Firefox dan WebKit menggunakan konfigurasi browser existing.
- Laporan ini, `verification-summary.json`, `manifest.json`, `access-guard-verification.json` dan tiga PNG terbaru di `docs/redesign-phase-11/`.

### Targeted regression terbaru

Semua hasil berikut dijalankan **setelah source refinement final**, dengan fixture yang mengintersepsi API. Tidak memakai production database atau menghidupkan kembali backend QA. Assertion existing tidak dilemahkan; file suite existing tidak diubah untuk closure.

| Eksekusi closure                                                              | Hasil                    | Cakupan                                                                                                                                      |
| ----------------------------------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `access-cache.spec.js` + `access-guard.spec.js` + `work-credits.spec.js`      | **38/38 PASS**           | Seluruh **22 access-cache**, 12 guard baru, 4 smoke atribusi public/siswa/guru/admin                                                         |
| Seleksi `responsive-accessibility.spec.js` + `component-interactions.spec.js` | **7/7 PASS**             | 401/403/404/410: DOM/input/AX tree; pergantian role/owner dan live-region; completion editor lama; feedback usang                            |
| `playwright.access-guard.config.js`                                           | **36/36 PASS**           | 12 kasus × Edge/Firefox/WebKit; ID/EN, recovery keyboard, footer, tanpa protected shell/data lama                                            |
| Axe guard seluruh dokumen                                                     | **40 scan, 0 violation** | 10 pada suite targeted dan 30 lintas browser; semua memakai tag WCAG 2 A/AA, 2.1 AA, 2.2 AA dan best-practice yang sama; incomplete disimpan |
| Production build                                                              | **PASS**                 | 85 modules; JS 230,16 kB (gzip 78,62), CSS 104,58 kB (gzip 19,72)                                                                            |
| Local release check                                                           | **PASS**                 | Artefak lokal/proxy/dokumen; bukan verifikasi hosting atau izin deployment                                                                   |

Viewport guard: **1440×900, 768×1024, 390×844, 360×800, 320×568**, masing-masing ID/EN. Assertion mencakup Cream/Forest, tombol minimal 44 px, focus ring, tanpa overflow horizontal, footer terakhir dapat dijangkau, nama institusi/penyusun, tidak ada shell/modal/toast atau marker data/draft/live-region lama pada DOM dan accessibility tree. Recovery menekan Enter pada tautan existing, menunggu GET state baru, lalu hanya memperlihatkan shell jika server fixture memverifikasi sesi; sesi guest menuju entry publik tanpa data lama.

Percobaan awal lintas browser menemukan crash renderer Firefox ketika snapshot accessibility tree dan axe berjalan pada proses browser yang sama. Dokumen statis dan fallback aktual tanpa snapshot lulus; menambahkan snapshot sebelum axe mereproduksi crash, dan membalik urutannya tetap gagal ketika snapshot dibaca. Dugaan awal terhadap selector CSS tidak terkonfirmasi oleh pemeriksaan lanjutan. Tes final tetap memeriksa DOM/AX pada halaman utama, kemudian menjalankan axe di **proses Firefox terpisah**, dengan setup fallback, bahasa dan viewport yang sama. Edge/WebKit memakai halaman yang sama untuk kedua pemeriksaan. Seluruh aturan axe tetap aktif, tanpa legacy mode, exclusion atau automatic retry. Attempt gagal tidak dihitung sebagai PASS dan log tersimpan terpisah. Harness diagnostik sementara dihapus setelah verifikasi. Scope presentasi final memakai `body.calm-access` yang hanya mengikuti status guard existing.

**Tidak dijalankan ulang:** baseline penuh 283 fixture, baseline 60 cross-browser, 12 backend tests, 3 real E2E, 8 unit, 2 exporter, dependency audit dan 164 scan axe seluruh produk sebelumnya. Scope CSS hanya fallback; empat smoke atribusi normal ditambahkan untuk memeriksa view di luar fallback. Hasil lama tetap bukti baseline yang telah diterima, bukan digabung sebagai run baru. Build/release check diulang karena artefak production berubah. Real session-denial integration tidak diulang karena guard/recovery behavior tidak berubah; bukti real denial sebelumnya tetap utuh, sedangkan screenshot terbaru secara eksplisit berasal dari **fixture terisolasi**.

Ringkasan closure portabel: [access-guard-verification.json](redesign-phase-11/access-guard-verification.json). Statistik suite, incomplete axe dan status lama/baru dipisahkan pada ringkasan serta manifest. Log/reporter lokal: `test-results/phase-11/closure-{targeted,security,cross-browser}.{json,log}`, `closure-build.log`, `closure-release.log`.

Reproduksi dari `frontend/` dengan server fixture fresh port 5174, build sebelum tes artefak:

```powershell
npm.cmd run build
npm.cmd run check:release
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5174 --strictPort
# Terminal tes terpisah; seluruh request API diintersepsi fixture.
npx.cmd playwright test --config playwright.frontend.config.js access-cache.spec.js access-guard.spec.js work-credits.spec.js
npx.cmd playwright test --config playwright.frontend.config.js responsive-accessibility.spec.js component-interactions.spec.js --grep "protected content|role/owner change|late editor completion|feedback clears"
$env:PLAYWRIGHT_BROWSERS_PATH=(Join-Path (Get-Location) 'node_modules/.cache/ms-playwright')
npx.cmd playwright test --config playwright.access-guard.config.js
```

### Screenshot fallback terbaru

Ketiga screenshot full-page berikut memakai **WebKit, fixture 401 terisolasi**, bukan capture backend nyata baru. Focus ring pada tindakan recovery tampak karena pemeriksaan keyboard. Manifest mencatat viewport, ukuran PNG, waktu dan SHA-256. Screenshot `real-session-denied.png` lama tetap disimpan tanpa perubahan sebagai bukti integrasi sebelum refinement.

| Bukti terbaru                                                   | Viewport | Bahasa |
| --------------------------------------------------------------- | -------- | ------ |
| [Desktop fallback](redesign-phase-11/access-guard-1440-id.png)  | 1440×900 | ID     |
| [Mobile fallback](redesign-phase-11/access-guard-390-id.png)    | 390×844  | ID     |
| [Mobile fallback EN](redesign-phase-11/access-guard-360-en.png) | 360×800  | EN     |

## Keputusan readiness

- **Phase progression: READY FOR PHASE 12.** QA11-05 ditutup, targeted regression lulus dan tidak ditemukan blocker baru dalam cakupan tersebut. Keputusan ini hanya menyatakan kelayakan progression untuk persetujuan pemilik.
- **Production release readiness: CONDITIONAL.** Pemeriksaan perangkat fisik/keyboard virtual, native browser zoom, screen reader nyata, audio/notification permission, HTTPS/Secure cookie/session/origin, hosting rollback artifact, owner approval serta evaluasi akademik nyata dan klarifikasi sumber tetap pending sesuai daftar di atas. Tidak mengklaim full WCAG compliance, keamanan universal atau efektivitas akademik.

Phase 11 berhenti untuk final approval. Phase 12 tetap terpisah dan **belum dimulai**. Tetap di `redesign/calm-productivity`; tidak melakukan commit, push, merge, deployment, perubahan main/backup/production atau backend. Persetujuan visual maupun readiness teknis bukan izin production release.
