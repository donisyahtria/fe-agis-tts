# Penyerahan akademik Time to Study Calm Productivity V2

## Catatan sinkronisasi fungsional pasca Phase 12 — 9 Desember 2026

Owner Change Request 01 menyelaraskan pilihan kelas dinamis, konsultasi bertarget Guru BK, dan akses Panduan Guru BK sebelum final release. Laporan perubahan, source frontend, kontrak aktual, bukti screenshot sintetis dan status regression dicatat pada [OWNER_CHANGE_REQUEST_01.md](OWNER_CHANGE_REQUEST_01.md). Perubahan ini belum menjadi penerimaan akademik atau final owner acceptance. Backend dan database tidak diubah; pengujian real integration serta sebagian QA kandidat masih pending karena runner lokal berhenti.

Kesesuaian implementasi dengan proposal/HTML original tetap perlu ditelaah penyusun/pembimbing. Validasi ahli materi, ahli media, uji pengguna akademik, dan evaluasi efektivitas belum dilakukan; tidak ada hasil evaluasi yang ditambahkan pada dokumen ini.

Disiapkan 8 Desember 2026. Dokumen ini merupakan paket persiapan penyerahan, **bukan tanda terima, izin production release, atau hasil penelitian**. Pengembangan web: **Doni Syahtria**. Konsep, proposal dan HTML awal: **Asyura Nur Agisha**; UIN Raden Intan Lampung. Ketentuan kontribusi tetap pada [AUTHORS](../AUTHORS.md), [LICENSE](../LICENSE.md) dan [hak pihak ketiga](../THIRD_PARTY_NOTICES.md).

## Identitas media dan paket

Time to Study adalah prototipe media digital BK untuk strategi belajar efektif peserta didik SMA dalam tugas akademik. Redesign Calm Productivity mempertahankan seluruh fitur existing dan batas akses tiga peran. Sebutan V1/V2 membedakan generasi antarmuka; metadata versi karya/package existing tetap `1.0.0`, tidak dinaikkan secara sepihak.

| Bagian | Rujukan yang diserahkan |
| --- | --- |
| Panduan siswa, Guru BK dan administrator | [USER_GUIDE_ID.md](USER_GUIDE_ID.md) |
| Status kandidat, pengujian dan keputusan release | [laporan Phase 12](UI_REDESIGN_PHASE_12.md) |
| Proposal asli dan HTML original | [PDF sumber](<references/New_Revisi_Proposal_ASYURA NUR AGISHA_UTS_PTBK.pdf>), [HTML sumber](references/time-to-study.html); tidak dimodifikasi |
| Kesesuaian 54 kebutuhan dan perbedaan implementasi | [register existing](status-kebutuhan.md), termasuk traceability Phase 11 dan pembaruan Phase 12 |
| Bukti QA yang telah diterima | [Phase 11](UI_REDESIGN_PHASE_11.md), [summary baseline/closure](redesign-phase-11/verification-summary.json) |
| Tampilan V1/V2 dan pemeriksaan build lokal | [manifest Phase 12](redesign-phase-12/manifest.json); seluruh data contoh sintetis |
| Flowchart, materi dan latihan | [alur aplikasi](alur-aplikasi.md), [materi belajar](materi-belajar.md) |
| Formulir dan prosedur evaluasi | [paket pengujian existing](pengujian/README.md), [keputusan pembimbing](pengujian/keputusan-terbuka.md) |
| Release, preview, rollback | [policy](UI_REDESIGN_RELEASE_POLICY.md), [preview plan](UI_REDESIGN_PREVIEW_DEPLOYMENT.md), [rollback runbook](UI_REDESIGN_ROLLBACK.md) |
| Arsip source dan ketentuan pengiriman | [panduan penyerahan existing](penyerahan/README.md); tidak ada pengiriman otomatis |

Kandidat source frontend: `dd0a7aeca8b91d3001c8ddd56603816ca0ad3bcd` pada `redesign/calm-productivity`, tersedia di remote saat entry Phase 12. Backend pembanding kompatibilitas: `dd34ec68a6d17572b3c530c6f9f33bac85b6441c`. Dokumentasi/tooling Phase 12 yang belum di-commit merupakan tambahan working tree, bukan commit kandidat baru. Final paket perlu dicocokkan kembali dengan SHA/manifest setelah pemilik menyimpan perubahan yang telah direview.

## Demonstrasi praktis

Alokasi berikut merupakan usulan alur, bukan rekaman video atau kegiatan yang telah dilaksanakan. Gunakan URL **preview terisolasi yang sudah diotorisasi**, akun sintetis siswa/guru pada sekolah yang sama, satu akun berbeda sekolah untuk penjelasan scope, dan admin khusus QA. Jangan menyertakan password dalam slide/dokumen publik. Preview fixture hanya mendemonstrasikan UI; demonstrasi persistence antar-role memerlukan backend/database uji nyata yang terisolasi.

1. **Pembukaan (1 menit):** jelaskan tujuan BK bidang belajar, sasaran SMA, siklus mengenali kebiasaan → target → rencana → fokus → refleksi, serta peran guru pendamping. Tidak menyatakan hasil belajar meningkat karena UI berubah.
2. **Siswa (4 menit):** masuk; buat tugas di Perencana & Alarm; buat target di Target Harian dan jelaskan perbedaannya; mulai/jeda Mode Fokus; tulis rangkuman; isi refleksi; baca pilihan berbagi; kirim pesan sintetis; lihat status jadwal dan menu privasi.
3. **Guru BK (3 menit):** buka kelas dan Kotak Masuk; balas pesan; periksa pengajuan jadwal, refleksi yang diizinkan dan tindak lanjut. Jelaskan Pengingat Manual terpisah dari janji. Tunjukkan perbedaan Rekap Kelas dan Angket Proposal.
4. **Kembali ke siswa (1 menit):** Perbarui data untuk membaca balasan. Keluar/masuk dan periksa data tersimpan pada backend uji; jangan mengharapkan sisa timer atau semua draft UI bertahan setelah reload.
5. **Admin (2 menit):** lihat ringkasan, sekolah/pengguna sintetis, role/school scope, laporan Excel dan audit metadata. Jelaskan admin tidak membaca seluruh isi catatan pribadi.
6. **Penutup (1 menit):** uraikan privasi/salinan manual, batas browser, bukti teknis dan pemeriksaan yang masih pending. Tunjukkan formulir evaluasi kosong serta saluran pencatatan masukan.

Video demonstrasi baru Phase 12 **belum dibuat**. Script demo existing menghasilkan demo fixture publik, bukan bukti uji manusia; tidak dijalankan untuk mengisi hasil evaluasi.

## Skenario penerimaan manual

Semua **hasil aktual belum diisi**. Catat tanggal, penguji, URL/SHA, perangkat/browser, status dan temuan pada [checklist final pemilik](UI_REDESIGN_CHECKLIST.md#penerimaan-pemilik-phase-12). Jangan memakai daftar ini pada production untuk automated mutation testing.

| Skenario | Langkah pada environment terisolasi | Expected result | Actual / status |
| --- | --- | --- | --- |
| A1 Siswa masuk dan belajar | Masuk; buat tugas bernama “Latihan QA”; tambah target harian; tandai salah satunya selesai | Data milik siswa; dua model tetap terpisah; indikator penyimpanan berhasil | Belum dijalankan / PENDING |
| A2 Siswa fokus dan catatan | Mulai/jeda timer; tulis dan simpan rangkuman; isi refleksi | Timer tidak mengunci perangkat; isi tersimpan sesuai kontrol; sisa timer bukan persistence server | Belum dijalankan / PENDING |
| A3 Pilihan privasi | Periksa berbagi refleksi dan izin rekap secara independen; simpan pilihan | Pilihan sukarela, tidak otomatis saling mengaktifkan; peringatan identifikasi tetap terlihat | Belum dijalankan / PENDING |
| A4 Pesan dan masuk ulang | Kirim pesan sintetis; setelah guru membalas tekan Perbarui data; keluar/masuk | Balasan tampil setelah pengambilan data; data server tetap sesuai akun; tidak ada data akun sebelumnya | Belum dijalankan / PENDING |
| B1 Guru kelas dan pesan | Masuk; buka kelas; baca pesan A4; kirim balasan | Hanya sekolah berizin; balasan dapat dibaca siswa setelah refresh | Belum dijalankan / PENDING |
| B2 Guru pendampingan | Kelola pengajuan jadwal; baca refleksi yang dibagikan; periksa rekap; keluar | Validasi waktu/status tetap; refleksi pribadi tidak tampil; rekap kecil ditekan, bukan nol; logout kembali publik | Belum dijalankan / PENDING |
| C1 Admin metadata | Masuk `/admin/login`; lihat ringkasan/sekolah; kelola akun sintetis dan role/school scope | Self-protection dan field yang dibatasi tetap; direktori siswa tidak membuka catatan pribadi | Belum dijalankan / PENDING |
| C2 Admin laporan | Filter laporan; unduh Excel; periksa audit; keluar | Rekap sesuai filter; Excel terbuka; audit metadata tersedia tanpa isi/password; logout kembali publik | Belum dijalankan / PENDING |

Daftar perangkat/alarm/SR/zoom/HTTPS yang harus dicatat manusia berada pada checklist final yang sama. Bukti emulasi dan baseline otomatis tidak diisikan sebagai hasil perangkat fisik.

## Lima jenis bukti yang harus dipisahkan

| Jenis | Status aktual / tindakan berikutnya |
| --- | --- |
| Pengujian teknis aplikasi | Baseline dan targeted QA Phase 11 diterima. Phase 12 menambahkan build/release check dan smoke hasil build lokal berlabel fixture; hosted HTTPS dan perangkat manual belum selesai. |
| Validasi ahli materi BK | Belum tersedia hasil pelaksanaan. Penyusun mengonfirmasi penilai dan instrumen dengan pembimbing; evaluasi isi/bahasa/etika dilakukan nyata. |
| Validasi ahli media | Belum tersedia hasil pelaksanaan. Visual approval pemilik bukan pengganti penilaian ahli media. |
| Uji pengguna terbatas | Belum dilakukan untuk V2. Rencana sekitar 15–20 siswa SMA mengikuti proposal dan persetujuan institusi; akun QA sintetis bukan peserta penelitian. |
| Evaluasi kelayakan/efektivitas | Belum tersedia kesimpulan sah. Gunakan metode/instrumen yang disetujui; tidak menurunkan efektivitas dari screenshot, build atau jumlah tes. |

Proposal menjadi acuan metode dan aspek, **bukan** bukti bahwa penelitian telah dilaksanakan. Formulir PDF/CSV existing adalah **draf** berdasarkan aspek Tabel 9; pembimbing perlu menelaah butir/skala/kategori/pembulatan sebelum digunakan. Jangan mengubah substansi atau menganggap skala draf telah disahkan. Rujukan instrumen dan ketidakjelasan yang perlu diputuskan sudah ada di [panduan penilaian](pengujian/README.md); tidak membuat instrumen baru dalam Phase 12.

Data evaluasi nyata hanya dikumpulkan setelah persetujuan, izin institusi dan prosedur kerahasiaan yang berlaku; **bukan melalui preview QA ini**. Simpan data operasional/identitas secara terbatas di luar repo publik. `research-data/` diabaikan Git; itu bukan pengganti pengaturan akses/retensi institusi. Alat `scripts/analyze-evaluation.mjs` hanya mengolah isian nyata sesuai format existing; tidak mengisi skor/respons fiktif atau menyatakan kategori otomatis.

Perbedaan yang tetap terbuka: guru dibuat admin; alarm browser/tab terbatas; janji/blok jadwal tidak otomatis menjadi pengingat; definisi “mendesak” belum ditetapkan; Rekap Kelas eksploratif berbeda dari Angket Proposal. Penyusun perlu mengklarifikasi jumlah butir tabel/lampiran, 13/15 (86,7%) versus 12/15 (80%), serta profil 12 SMA dan 3 SMK pada sumber yang sasaran produknya SMA. Angka dokumen sumber tidak diubah oleh redesign.

## Penyerahan teknis untuk pemelihara

Frontend dan backend merupakan **dua repository Git terpisah** di `agis/frontend` dan `agis/backend`, bukan monorepo npm workspace. Root `agis` bukan repository Git. Gunakan [README frontend](../README.md), [alur frontend](alur-frontend.md), [kontrak API](kontrak-api-frontend.md), serta README/backend docs pada `backend/` sebagai rujukan teknis lengkap. Tidak menyalin seluruh panduan deployment ke sini.

| Area | Kontrak aktual |
| --- | --- |
| UI | Vite, Vanilla JavaScript ES Modules; `src/main.js` → bootstrap/state/router; renderer/bindAction → components/features; tokens dan font lokal |
| Data | `services/api.js`, sync/resource/access-state; request same-origin `/api`, revision/owner/role/school/consent existing dipertahankan |
| API | Node.js/Express, Prisma ORM 6, PostgreSQL; `backend/src/routes`, validations/services/middleware; otorisasi server tetap wajib |
| Schema | `backend/prisma/schema.prisma`, migrations existing; tidak ada perubahan schema/migration untuk redesign |
| URL | Path publik `/`, `/admin/login`, `/tentang-karya`, `/ketentuan-penggunaan`; workspace lain memakai view internal. Reload session terverifikasi kembali ke home peran, bukan private deep link baru. |
| Hosting | Konfigurasi existing Vercel frontend/proxy dan backend existing; provider tidak diganti. Production artifact/revision masih perlu pembacaan dashboard pemilik. |

Prasyarat Node ≥22.12, npm, Git; PostgreSQL dan environment **lokal/QA yang terisolasi dan sudah diverifikasi** bila menjalankan backend. Python diperlukan untuk exporter/arsip existing. Perintah berikut adalah petunjuk untuk pemelihara; setup/migration backend **tidak dijalankan pada Phase 12**.

```powershell
# Dari frontend/: tidak perlu install ulang jika dependency sudah sesuai lockfile.
npm.cmd ci
npm.cmd run dev
# Dari backend/, terminal berbeda, hanya setelah target .env lokal diverifikasi.
npm.cmd ci
npm.cmd run generate
# Database baru lokal yang diotorisasi: db:setup menerapkan migration DAN seed.
npm.cmd run db:setup
npm.cmd run dev
```

Frontend default `http://localhost:5173`; backend default `http://127.0.0.1:3001`. Jangan menimpa `.env` existing. Contoh variabel tersedia di `.env.example` masing-masing repo; isi sendiri melalui kanal privat:

- Frontend `BACKEND_URL=<API_ORIGIN_TANPA_API_DAN_SLASH_AKHIR>` hanya pada proses Node/build/hosting, bukan kredensial browser. Request browser tetap `/api`. Vercel rewrite memakai environment proyek; Vite proxy untuk dev/preview lokal.
- Backend `DATABASE_URL=<URL_POSTGRESQL_ENVIRONMENT_TERISOLASI>`, `APP_ORIGIN=<ORIGIN_FRONTEND_PERSIS>`, `PORT`, `NODE_ENV`, `SEED_DEMO=false`. Bootstrap admin menggunakan `ADMIN_EMAIL`, `ADMIN_NAME`, `ADMIN_PASSWORD` melalui environment privat dan `npm.cmd run admin:create` hanya pada target yang disetujui. Jangan memakai kredensial QA untuk production.
- `TEST_DATABASE_URL` digunakan helper backend existing bila disediakan. Karena helper dapat fallback ke DATABASE_URL, jangan menjalankan tes hanya dengan `NODE_ENV=test`. Verifikasi seluruh pooled/direct URL efektif jika digunakan provider; schema Prisma saat ini membaca DATABASE_URL. Runner Phase 11 mengoverride DATABASE_URL, TEST_DATABASE_URL, DIRECT_DATABASE_URL dan DIRECT_URL untuk menghindari fallback.
- `npm.cmd run db:deploy` menerapkan migration existing; `db:migrate -- --name <NAMA>` dipakai pengembangan schema, bukan langkah release UI. Tidak ada alasan migration production untuk Phase 12 ini.

Perintah verifikasi dari `frontend/`:

```powershell
npm.cmd test
npm.cmd run test:frontend
python -m unittest discover -s tests -p test_archive_handover.py
npm.cmd run build
npm.cmd run check:release
node scripts/verify-phase-12.mjs
```

Script Phase 12 melayani `dist` pada loopback 5182 dan snapshot source V1 pada 5183, memakai intersepsi API sintetis sepenuhnya, menutup server setelah selesai dan tidak membutuhkan database. Microsoft Edge diperlukan. Port harus kosong; ia tidak menghentikan proses lain. Pemeriksaan statis/fixture ini tidak memverifikasi login/cookie hosted nyata.

Untuk mengulang integrasi nyata **hanya bila ada alasan teknis**, ikuti safety gate dan perintah [Phase 11](UI_REDESIGN_PHASE_11.md#file-berubah-dan-reproduksi): `node scripts/phase-11-environment.mjs backend-tests` atau `serve`, lalu frontend 5181 dan `playwright.phase11.config.js`. Runner memakai disposable database loopback khusus. Jangan menjalankan `npm test` backend atau `dev:e2e` dengan fallback environment yang belum diverifikasi. Bukti lama tetap terpisah dari run baru.

Preview hosted mengikuti [deployment plan](UI_REDESIGN_PREVIEW_DEPLOYMENT.md): kandidat → frontend preview terpisah/stabil → backend existing terisolasi → database QA → origin yang persis → approval pemilik → baru deployment dan verifikasi HTTPS tiga role. **Tidak ada deployment/resource cloud yang dibuat dalam penyerahan ini.** Production release memerlukan instruksi terpisah, target deployment/branch eksplisit dan rollback artifact tersedia.

| Gangguan | Pemeriksaan praktis |
| --- | --- |
| Login/penyimpanan ditolak origin | Cocokkan APP_ORIGIN dengan origin frontend persis, proxy `/api` dan BACKEND_URL; jangan melonggarkan pemeriksaan origin/cookie. |
| Data belum tersimpan atau 409 | Periksa indikator/revisi dan koneksi; gunakan refresh/retry existing sambil menjaga isian. Jangan memaksa versi lama menimpa data baru. |
| Sesi ditolak | Gunakan tautan pemeriksaan sesi existing, kemudian login bila diminta; jangan memulihkan shell dengan snapshot akun lama. |
| UI/alarm berbeda di ponsel | Periksa izin suara/notifikasi, tab, safe area dan keyboard nyata. Jangan menjanjikan push ketika browser ditutup. |
| Aset/direct URL gagal | Periksa build dist, rewrite path existing dan proxy; jangan memasukkan preview/dev entry ke produksi. |

Rollback mengembalikan **artefak frontend** yang telah diidentifikasi melalui hosting setelah otorisasi; backup Git hanya memulihkan sumber. Jangan melakukan database rollback/destructive restore. [Runbook](UI_REDESIGN_ROLLBACK.md) menyimpan trigger dan verifikasi pasca rollback; rehearsal hosted belum dilakukan.

## Arsip, tanda terima dan batas kesiapan

Gunakan `npm.cmd run handover:archive` pada frontend setelah dokumen direview. Tooling existing mengecualikan `.env*`, dependency, `.git`, build, hasil tes dan data penelitian operasional, lalu menghasilkan source ZIP, manifest SHA-256 dan checksum di `frontend/releases/`. Arsip working tree mencatat base commit serta perubahan lokal; ia bukan tag/release Git atau deployment. Periksa [ringkasan Phase 12](UI_REDESIGN_PHASE_12.md) untuk nama/hash artefak yang benar-benar dibuat.

Backend tidak ditulis atau diarsipkan ulang oleh pekerjaan frontend ini; pemilik dapat memakai workflow arsip backend existing setelah review terpisah. Arsip lama di root workspace tidak dianggap otomatis sesuai kandidat. Tidak ada pesan penyerahan, upload, transfer akun, perubahan visibilitas repository, tag, commit atau push yang dilakukan agen.

Penerima/pelaksana/URL preview/tanggal evaluasi dan tanda terima **belum diisi**. Pemilik perlu meninjau paket, menyimpan checkpoint dokumentasi bila disetujui, menyediakan target preview serta bukti isolasi, menyelesaikan pemeriksaan manusia yang tersedia, dan memberi keputusan deployment yang eksplisit. Kesiapan media/dokumentasi untuk **persiapan evaluasi** tidak sama dengan hasil kelayakan akademik atau izin production release.
