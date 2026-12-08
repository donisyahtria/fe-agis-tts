# Time to Study — Frontend

> Backend tiga peran dan integrasi PostgreSQL sudah tersedia. Lihat `docs/integrasi-backend.md` untuk kontrak revisi dan cara uji nyata.

Repo mandiri untuk antarmuka HTML/CSS/JavaScript dengan Vite. Dependency dan lockfile tersedia di repo ini; tidak membutuhkan npm workspaces atau source backend. Backend dihubungkan melalui HTTP.

## Calm Productivity V2 — persiapan penyerahan

Redesign prototipe BK akademik selesai pada kandidat aplikasi `dd0a7ae` di `redesign/calm-productivity`; production release masih **CONDITIONAL dan belum diotorisasi**. Main/V1 dan backup tetap dipertahankan. Baca [panduan pengguna ID](docs/USER_GUIDE_ID.md), [paket penyerahan akademik/teknis](docs/ACADEMIC_HANDOVER.md), [status Phase 12 dan perbandingan V1/V2](docs/UI_REDESIGN_PHASE_12.md), serta [checklist final pemilik](docs/UI_REDESIGN_CHECKLIST.md#penerimaan-pemilik-phase-12). Dokumen/formulir tersedia bukan hasil evaluasi akademik.

Build kandidat: `npm.cmd run build` lalu `npm.cmd run check:release`. `node scripts/verify-phase-12.mjs` memeriksa hasil build dan perbandingan source V1 pada port loopback 5182/5183 dengan fixture API terisolasi, tanpa backend/database. Hosted preview belum tersedia/terverifikasi; ikuti [preview plan](docs/UI_REDESIGN_PREVIEW_DEPLOYMENT.md), [release policy](docs/UI_REDESIGN_RELEASE_POLICY.md) dan [rollback runbook](docs/UI_REDESIGN_ROLLBACK.md). Perintah deploy dalam dokumentasi umum bukan izin mengubah production.

## Frontend tiga peran dan pratinjau

Antarmuka admin, sekolah/pengguna, laporan/audit, pertanyaan/rekap kelas, target/evaluasi harian, serta janji BK bersama sudah terhubung ke backend PostgreSQL. Lihat [status kebutuhan terkini](docs/status-kebutuhan.md), [pemeriksaan ulang PDF](docs/pemeriksaan-ulang-pdf.md), dan [kontrak integrasi backend](docs/kontrak-api-frontend.md). Dokumen tahap frontend disimpan sebagai catatan historis.

Setelah menjalankan `npm.cmd run dev`, buka `http://localhost:5173/preview.html?role=admin` untuk mencoba ketiga peran dengan data contoh dalam memori. Banner selalu menandai pratinjau. Halaman normal `/` tetap terhubung ke backend asli; data pratinjau tidak dikirim ke database dan entry pratinjau tidak masuk build produksi.

## Jalankan lokal

Gunakan Node.js 22.12 atau lebih baru. Semua perintah dijalankan dari root repo ini:

```powershell
npm.cmd ci
npm.cmd run dev
```

Buka http://localhost:5173. Jalankan backend pada terminal terpisah. Target default proxy adalah http://127.0.0.1:3001. Jika alamat backend berbeda, salin `.env.example` ke `.env`, isi BACKEND_URL tanpa `/api` dan tanpa slash terakhir, lalu restart Vite. Nilai APP_ORIGIN pada backend harus sama dengan origin frontend, termasuk protokol dan port.

Navbar publik menyediakan pilihan bahasa dan tombol **Masuk** (ID) / **Login** (EN). Tombol ini membuka popup **Siswa / Guru BK**; pendaftaran mandiri hanya untuk siswa. Guru memperoleh akun dari administrator. Admin membuka **http://localhost:5173/admin/login** secara langsung, atau `https://DOMAIN_FRONTEND/admin/login` setelah deploy. URL ini dapat di-bookmark dan di-refresh; konfigurasi Vercel meneruskannya ke aplikasi. Backend tetap memeriksa session/peran pada API admin.

**Lampiran materi dikelola admin:** buka **Kelola Materi**, pilih sekolah dan satu dari sembilan topik, lalu tambah/edit/hapus tautan PDF/dokumen, video atau catatan. Guru dan siswa hanya membaca lampiran pada Panduan. Fitur ini menyimpan tautan, belum mengunggah file dari komputer. Materi lama tetap tersimpan; guru tetap mengelola tips dan pertanyaan refleksi secara terpisah.

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run preview
npm.cmd run format
```

Build berada di `dist/`. Preview lokal juga memakai port 5173 dan proxy backend. Frontend tidak menyimpan password database dan tidak memerlukan DATABASE_URL.

## Deploy Vercel

Import repo ini sebagai proyek frontend tersendiri. Root Directory `./`, Framework Vite, Build Command `npm run build`, Output Directory `dist`. Isi environment BACKEND_URL dengan URL backend produksi, misalnya `https://time-to-study-backend.vercel.app`, tanpa `/api` dan slash terakhir. Konfigurasi `vercel.json` meneruskan `/api/*` ke backend tersebut melalui proxy; browser tetap menggunakan domain frontend untuk cookie.

Lihat [panduan deploy](docs/deploy.md) untuk urutan backend/frontend, environment, dan pengecekan login. Jangan mengganti request menjadi URL backend langsung: desain saat ini menggunakan proxy agar cookie tetap same-origin.

## Membaca kode

**Status terbaru:** halaman tiga peran telah terhubung ke backend PostgreSQL. Lihat [integrasi dan uji nyata](docs/integrasi-backend.md) serta [temuan pemeriksaan ulang](docs/pemeriksaan-ulang-pdf.md). Audit awal disimpan sebagai snapshot; materi sudah tersedia, sedangkan telaah ahli dan pelaksanaan penelitian tetap memerlukan bukti nyata.

Audit tersebut adalah snapshot sebelum penambahan frontend tiga peran. Perubahan tahap sekarang dan ketergantungan backend dicatat terpisah pada [status frontend](docs/frontend-tahap-pdf.md).

Untuk memahami pemakaian aplikasi per peran, buka [tujuh flowchart pengunjung, siswa, guru BK, admin, konsultasi, janji dan privasi](docs/alur-aplikasi.md). Tersedia gambar PNG, SVG, PDF gabungan, dan sumber diagram yang dapat diedit.

Mulai dari [alur frontend](docs/alur-frontend.md), lalu [struktur repo](docs/struktur-proyek.md). Setiap modul memuat komentar tujuan, pemanggil, dan hubungan file.

| Folder/file                            | Peran                                                   |
| -------------------------------------- | ------------------------------------------------------- |
| `index.html`, `src/main.js`            | Dokumen awal dan startup modul.                         |
| `src/app/`                             | State, startup, navigasi, dan pemilihan renderer.       |
| `src/features/`                        | Halaman dan aksi per fitur.                             |
| `src/components/`                      | Menu, kerangka halaman, modal, toast/status.            |
| `src/services/`                        | HTTP client dan antrean penyimpanan.                    |
| `src/lib/`, `src/i18n/`, `src/styles/` | Utility, terjemahan, dan CSS.                           |
| `tests/`                               | Unit test; tes browser pada tests/e2e.                  |
| `docs/`                                | Panduan alur, deploy, kajian proposal, dan sumber awal. |

## Tes browser lintas akun

Tes frontend terisolasi (tanpa backend/database) dijalankan dengan `npm.cmd run test:frontend`. Tes ini memeriksa interaksi halaman melalui transport tiruan dan berbeda dari uji integrasi berikut.

Pada terminal backend, jalankan `npm.cmd run generate` lalu `npm.cmd run dev:e2e`. Setelah backend tes siap di port 3001, jalankan di repo frontend:

```powershell
npm.cmd run test:ui
```

Playwright menyalakan Vite dan memakai Microsoft Edge yang terpasang. Port 5173 harus tersedia. Backend tes menggunakan schema PostgreSQL sementara yang dimigrasikan otomatis, kelas awal, dan akun admin tes yang membuat guru melalui API; tidak memakai tabel aplikasi pengguna. Hasil screenshot berada di `test-results/`. Ketik `stop` lalu Enter pada terminal backend tes sesudah selesai agar schema sementara dibersihkan. Lihat [panduan verifikasi](docs/pengujian/hasil-verifikasi.md) untuk memakai port tes yang berbeda dari server lokal.

## Upload repo ini

Upload seluruh isi folder frontend sebagai root repository GitHub. `.gitignore` mengecualikan node_modules, dist, .env, cache dan hasil tes. Sertakan package-lock.json, .env.example, docs, source, serta konfigurasi Vite/Vercel. Repo tidak mengimpor file dari folder sibling backend.

Pengingat memerlukan tab terbuka dan tunduk pada pembatasan browser. Janji BK bersama dan blok jadwal tujuh hari belum otomatis membuat alarm. Pesan/balasan baru dibaca melalui Perbarui data. Data belajar tersimpan jika indikator menyatakan semua perubahan tersimpan; antrean yang belum terkirim hanya berada di memori tab. Satu instalasi mendukung beberapa sekolah; akses guru dan siswa dibatasi ke sekolah masing-masing, sedangkan admin mengelola sekolah serta akun lintas sekolah.

## Paket pengujian dan kesiapan rilis

[Status per kebutuhan](docs/status-kebutuhan.md), [materi PDF](docs/materi-belajar.md), [flowchart terbaru](docs/alur-aplikasi.md), dan [panduan uji/penelitian](docs/pengujian/README.md) menyediakan artefak yang dapat ditinjau. Jalankan `npm.cmd run check:release` sesudah build; domain publik diperiksa dengan `check:deployment -- --url https://DOMAIN_FRONTEND`.

## Pembuatan akun

Siswa dapat mendaftar sendiri dengan memilih sekolah aktif dan kelas terbuka serta menyetujui penggunaan data. Admin juga dapat membuatkan akun siswa. Guru BK tidak mendaftar mandiri: buka `/admin/login` sebagai admin → **Pengguna** → **Tambah pengguna** → pilih **Guru BK**, isi nama, email, sekolah dan kata sandi (NIP opsional), lalu simpan. Sampaikan kredensial kepada guru melalui jalur pribadi; guru masuk melalui Login → Guru BK. Akun guru yang sudah terdaftar tetap dapat digunakan. Admin pertama dibuat dengan `npm.cmd run admin:create` di backend; admin berikutnya dapat ditambahkan oleh admin yang sudah masuk.

## Identitas dan penyerahan karya

Created by **Doni Syahtria** (pengembangan web). Konsep, proposal dan HTML awal: **Asyura Nur Agisha**. Lihat [kontribusi](AUTHORS.md), [ketentuan penggunaan](LICENSE.md), [hak pihak ketiga](THIRD_PARTY_NOTICES.md) dan [panduan penyerahan/arsip](docs/penyerahan/README.md).
