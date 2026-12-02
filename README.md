# Time to Study — Frontend

Repo mandiri untuk antarmuka HTML/CSS/JavaScript dengan Vite. Dependency dan lockfile tersedia di repo ini; tidak membutuhkan npm workspaces atau source backend. Backend dihubungkan melalui HTTP.

## Jalankan lokal

Gunakan Node.js 22.12 atau lebih baru. Semua perintah dijalankan dari root repo ini:

```powershell
npm.cmd ci
npm.cmd run dev
```

Buka http://localhost:5173. Jalankan backend pada terminal terpisah. Target default proxy adalah http://127.0.0.1:3001. Jika alamat backend berbeda, salin `.env.example` ke `.env`, isi BACKEND_URL tanpa `/api` dan tanpa slash terakhir, lalu restart Vite. Nilai APP_ORIGIN pada backend harus sama dengan origin frontend, termasuk protokol dan port.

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

Pada terminal backend, jalankan `npm.cmd run generate` lalu `npm.cmd run dev:e2e`. Setelah backend tes siap di port 3001, jalankan di repo frontend:

```powershell
npm.cmd run test:ui
```

Playwright menyalakan Vite dan memakai Microsoft Edge yang terpasang. Port 5173 harus tersedia. Backend tes menggunakan SQLite sementara, kelas awal, dan kode undangan `e2e-test-only`; tidak memakai database pengguna. Hasil screenshot berada di `test-results/`. Hentikan backend tes dengan Ctrl+C sesudah selesai.

## Upload repo ini

Upload seluruh isi folder frontend sebagai root repository GitHub. `.gitignore` mengecualikan node_modules, dist, .env, cache dan hasil tes. Sertakan package-lock.json, .env.example, docs, source, serta konfigurasi Vite/Vercel. Repo tidak mengimpor file dari folder sibling backend.

Pengingat memerlukan tab terbuka dan tunduk pada pembatasan browser. Pesan/balasan baru dibaca melalui Perbarui data. Data belajar tersimpan jika indikator menyatakan semua perubahan tersimpan; antrean yang belum terkirim hanya berada di memori tab. Frontend dan backend digunakan untuk satu sekolah/kelompok tugas per instalasi.
