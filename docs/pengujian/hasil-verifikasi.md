# Hasil dan cara verifikasi

## Pendaftaran siswa dan akun guru dari admin — 6 Desember 2026

Pendaftaran publik kini hanya menerima siswa. Guru/admin dibuat melalui pengelolaan pengguna oleh admin; guru tidak lagi memiliki tab daftar atau isian kode undangan. Akun yang sudah ada tetap memakai login biasa. Ini merupakan penyesuaian yang disetujui terhadap wireframe daftar guru pada proposal.

- Backend **12/12 lulus**, termasuk penolakan register guru dengan kode undangan lama meski environment masih terisi, tanpa pembuatan User/Session/ConsentRecord/AuditLog, penolakan pengelolaan pengguna oleh tamu/siswa, serta pembuatan guru oleh admin dan login guru tersebut.
- Frontend unit **8/8 lulus**; build Vite dan `check:release` lulus.
- Browser fixture **4/4 skenario terpilih lulus**: popup peran, guru hanya login/siswa tetap daftar dalam ID/EN, layar 320px/Escape, serta URL admin/login/logout.
- Browser dengan API dan PostgreSQL nyata **1/1 alur lulus (52,5 detik)**: admin membuat guru, siswa mendaftar lewat UI, menyimpan planner, berbagi refleksi, mengirim konsultasi dan menerima balasan guru dari sesi berbeda. Tes memakai schema terisolasi pada port backend 3002/frontend 5175.

Pemeriksaan ini tidak menjalankan ulang seluruh suite browser. Checklist manual M05 diperbarui untuk aturan akun baru; hasil manual dan cloud tetap belum diisi. Runner browser Windows tertahan saat menutup Vite setelah semua hasil tes keluar; server Vite milik tes dihentikan agar runner menyelesaikan laporan.

## Pengelolaan materi oleh admin — 6 Desember 2026

Admin kini menambah/edit/hapus tautan dokumen/PDF, video dan catatan melalui Kelola Materi per sekolah/topik. Guru/siswa hanya membaca; API guru menolak perubahan lampiran (403), termasuk percobaan melalui payload frontend lama. Revisi sekolah mencegah perubahan admin tertimpa penyimpanan guru. Tidak ada migrasi atau upload biner baru.

- Backend: **12/12 tes lulus**, termasuk materi lama, isolasi sekolah, validasi URL/topik/ID, konflik revisi, audit tanpa isi lampiran, serta pembatasan guru/siswa/pengunjung.
- Unit frontend: **8/8 lulus**; build Vite dan `check:release` lulus.
- Browser fixture: **empat skenario terpilih melaporkan lulus** (CRUD materi sekolah/topik oleh admin; guru baca; siswa baca; sembilan panduan ID/EN). Runner sempat tertahan pada penutupan setelah hasil skenario tercatat dan dihentikan; bukan klaim seluruh suite lulus.
- Browser dengan PostgreSQL nyata: **satu alur integrasi diperluas lulus, 1,5 menit**, termasuk admin membuat materi, guru/siswa memuat ulang dan membaca lampiran tanpa kontrol pengelolaan, serta alur belajar/janji/soal/laporan. Ini memakai schema tes sementara dan port 5175/3041.
- Tampilan diperiksa pada desktop 1280px dan ponsel 390px; tidak ada overflow halaman. Pilihan sekolah/topik disusun vertikal pada layar kecil.

Uji integrasi awal timeout setelah ada perubahan source saat Vite masih melayani browser tes. Setelah source dibekukan, uji ulang dengan trace dan server tes yang sama selesai normal (**1 passed**). Tidak ada hasil ahli, manual atau cloud yang diisi dari tes ini. Temuan pencarian admin F06 pada audit sebelumnya tetap terpisah dan belum diperbaiki oleh perubahan hak materi.

## Penyesuaian navbar 6 Desember 2026

Navbar publik kini berisi bahasa dan Login; popup hanya menawarkan Siswa/Guru BK. Admin memakai `/admin/login`, dengan route Vercel ke entry aplikasi. Delapan tes unit, build dan `check:release` lulus. Tiga skenario browser baru melaporkan lulus: pilihan peran, Escape/bahasa Inggris/ponsel 320px, serta URL admin langsung/refresh/Back/login/logout. Tata letak popup diperiksa pada desktop dan 320px. Pengujian ini memakai API fixture; bukan bukti deploy cloud atau pengujian ulang seluruh suite. Temuan pencarian admin F06 dari audit sebelumnya belum diperbaiki oleh perubahan navbar ini.

Pemeriksaan ponsel diulang dan melaporkan lulus setelah merapikan agar bahasa/Login sejajar. Runner browser kembali tertahan saat penutupan setelah semua skenario terpilih mengeluarkan hasil; proses dihentikan pada fase tersebut. Build dan unit selesai normal.

Pemeriksaan terakhir dilanjutkan 4 Desember 2026. Dokumen ini membedakan tes teknis, penilaian manusia, dan pengujian cloud; semuanya tidak saling menggantikan.

**Audit ulang pada hari yang sama:** backend 11/11 dan unit frontend 8/8 kembali lulus. Pengujian browser fixture penuh menghasilkan **14 lulus dan 1 gagal dari 15 skenario**. Isian pencarian admin dapat terhapus saat respons resource sekolah memicu render; percobaan dengan respons tertunda mengonfirmasi input berubah menjadi kosong. Lihat F06 pada [pemeriksaan ulang PDF](../pemeriksaan-ulang-pdf.md). Temuan belum diperbaiki pada audit ini; ringkasan rilis di bawah adalah riwayat eksekusi sebelumnya, bukan klaim bahwa seluruh browser test saat ini lulus.

## Audit ulang 9 Desember 2026

Temuan F06 diperbaiki: draft filter admin tidak lagi hilang saat respons daftar sekolah memicu render ulang. Dua skenario browser yang sebelumnya memberi sinyal gagal juga dikoreksi pada fixture: akses Panduan hanya diuji untuk siswa (guru memang tidak memiliki menu itu), dan skenario retry memilih guru BK sebelum mengirim.

- Backend: **12/12 tes lulus** pada schema PostgreSQL sementara.
- Frontend unit: **8/8 tes lulus**.
- Browser fixture: **26/26 tes lulus**, termasuk tambah sekolah/pengguna dan pencarian, filter dengan respons tertunda, hak akses tiga peran, serta retry pesan.
- Build Vite dan pemeriksaan rilis lokal: lulus. Pemeriksaan URL publik tidak dapat dibuktikan dari lingkungan audit ini.

Tes browser memakai data sintetis, bukan database/akun cloud. Checklist 38 skenario manual, uji perangkat nyata, telaah ahli/pembimbing dan koneksi deployment tetap belum dijalankan.

## Bukti teknis

| Pemeriksaan       | Sumber / perintah                                                    | Cakupan                                                                                                                                                                          |
| ----------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API PostgreSQL    | Backend `npm.cmd test`, `tests/api.test.js`, `tests/pdf-api.test.js` | Session, peran, dua sekolah, versi/izin, kepemilikan, revisi, janji termasuk tengah malam, XLSX, penghapusan dan admin terakhir. Schema tes acak; tabel aplikasi tidak di-reset. |
| Guard produksi    | Backend `tests/production-config.test.js`                            | Menolak DB lokal, origin/template salah, demo aktif dan direct URL pooler; tidak menghubungi cloud.                                                                              |
| Unit frontend     | Frontend `npm.cmd test`                                              | Akses halaman, prioritas/tanggal/pengingat, CSV dan analisis penelitian tanpa hasil simulasi.                                                                                    |
| Browser antarmuka | Frontend `npm.cmd run test:frontend`                                 | Transport fixture terpisah, 18 PDF/ilustrasi ID/EN, navigasi ponsel tiga peran, formulir, izin, kegagalan layanan dan unduhan. Tidak menjadi bukti akses database.               |
| Browser nyata     | Backend `dev:e2e` + frontend `test:ui`                               | HTTP dan PostgreSQL sungguhan pada schema tes: siswa–guru serta admin–sekolah–akun–belajar–janji–soal–laporan/audit.                                                             |
| Build             | Frontend `npm.cmd run build` lalu `npm.cmd run check:release`        | Aset produksi, proxy, tujuh diagram, 18 PDF latihan dan pasangan SVG. Tidak berarti Vercel sudah dideploy.                                                                       |
| Dokumen           | Pemeriksaan PDF dan visual                                           | PDF diagram tujuh halaman; buku ID/EN masing-masing sembilan halaman; 18 latihan dan tiga formulir masing-masing satu halaman.                                                   |

Jumlah dan hasil akhir eksekusi dicatat pada ringkasan rilis di bawah setelah tes selesai. Error selector dalam pengembangan tes bukan hasil penilaian ahli; kegagalan yang mengubah perilaku aplikasi harus dicatat sebagai temuan produk.

## Perintah lokal

```powershell
# Repo backend
npm.cmd test
# Terminal backend khusus E2E; memakai port berbeda dari aplikasi lokal
$env:E2E_FRONTEND_PORT='5175'
$env:E2E_BACKEND_PORT='3041'
npm.cmd run dev:e2e
```

```powershell
# Repo frontend, terminal lain
$env:E2E_FRONTEND_PORT='5175'
$env:BACKEND_URL='http://127.0.0.1:3041'
npm.cmd run test:ui
# Jika Vite tes sudah dijalankan sendiri pada port 5175:
# $env:E2E_REUSE_FRONTEND='1'
```

Ketik `stop` lalu Enter di terminal backend E2E setelah selesai agar schema tes dibersihkan. Hapus override environment terminal sebelum kembali ke aplikasi lokal. Frontend unit, build dan tes fixture dapat dijalankan terpisah:

```powershell
npm.cmd test
npm.cmd run test:frontend
npm.cmd run build
npm.cmd run check:release
```

Generator dokumen: `npm.cmd run docs:build`. Analisis template kosong: `node scripts/analyze-evaluation.mjs docs/pengujian/template-materi.csv`; hasil harus `no_responses` dan nilai null, bukan angka kelayakan.

## Hal yang belum boleh diberi status lulus

- [Checklist manual](checklist-manual.csv): isian hasil/penguji/bukti tetap kosong sampai manusia menjalankannya.
- Validasi ahli materi/media, uji siswa, persetujuan instrumen/metode, dan pemeriksaan aksesibilitas manusia belum dibuktikan dengan data nyata.
- Login/cookie Secure melalui domain produksi, koneksi cloud, migrasi/admin produksi dan pembatasan akun hosting belum diuji sampai ada proyek/domain tujuan.

Setelah deploy, jalankan `npm.cmd run check:deployment -- --url https://DOMAIN_FRONTEND`, lalu ulangi perjalanan tiga peran melalui browser di domain yang sama. Smoke test publik hanya membaca endpoint dan aset, tidak membuat akun atau mengubah data.

## Ringkasan rilis lokal 4 Desember 2026

- Backend: **11 tes lulus**, mencakup 10 skenario integrasi dan guard konfigurasi produksi.
- Frontend: **8 tes unit lulus**.
- Browser fixture: **14 skenario pada pengujian penuh lulus**, ditambah regresi pengambilan ulang janji dan tombol refresh yang lulus saat diuji terpisah (total 15 skenario tersedia).
- Browser dengan PostgreSQL nyata: **2 alur lulus** setelah perbaikan cache daftar janji.
- Build Vite dan `check:release`: **lulus**. Smoke test URL terhadap proxy lokal localhost:5175 juga lulus; ini **bukan** bukti deployment Vercel.
- Artefak PDF dan tata letak contoh diperiksa: tujuh halaman alur, buku sembilan halaman/bahasa, 18 lembar dan tiga formulir satu halaman.

Temuan teknis yang diperbaiki: kartu guru semula menghitung pengingat manual sebagai jadwal BK; kartu kini membaca status janji nyata. Daftar janji yang terbaca di dasbor semula dapat tetap memakai cache lama saat membuka halaman jadwal; kini diambil ulang ketika masuk halaman. Tombol refresh global juga membuang cache resource baru. Kesalahan selector judul pada tes ponsel siswa diperbaiki agar mengikuti heading beranda yang sebenarnya.

Hasil manual, ahli, siswa, dan cloud tetap menunggu pelaksanaan sesuai checklist. Tidak ada skor atau keputusan penelitian yang diisi atas nama penilai.
