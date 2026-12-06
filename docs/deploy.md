# Deploy repo frontend ke Vercel

> Pemeriksaan lokal kini juga tersedia melalui `check:release` dan `check:deployment`. Keduanya tidak membuat proyek Vercel atau menggantikan uji login HTTPS pada akun pemilik.

Frontend dideploy sebagai proyek sendiri, terpisah dari proyek backend. Framework Vite tetap menghasilkan aset statis; Vercel meneruskan request `/api` ke backend lewat external proxy. Kode browser tetap `fetch('/api/...')` dengan cookie same-origin.

## 1. Siapkan backend

Deploy repo backend terlebih dahulu dan catat alamatnya, misalnya `https://time-to-study-backend.vercel.app`. Coba buka `/api/health` pada alamat tersebut: respons yang diharapkan `{ "ok": true }`. Database Neon harus sudah dimigrasikan dan di-seed sebelum `/api/state` dapat digunakan.

Proyek backend harus dapat menerima request proxy tanpa halaman login Deployment Protection milik Vercel. Endpoint aplikasi yang dilindungi tetap memerlukan session/role Express. Gunakan URL produksi backend yang stabil, bukan URL preview yang berubah setiap deployment.

## 2. Upload repo frontend

Upload isi repo ini ke GitHub. package.json, package-lock.json, src, index.html, vite.config.js, vercel.json, docs dan tests berada langsung pada root repo. Jangan upload node_modules, dist, .env atau hasil tes. .gitignore sudah disiapkan.

## 3. Import di Vercel

Pilih Add New → Project → repo frontend. Pengaturan:

| Pengaturan       | Nilai                                                         |
| ---------------- | ------------------------------------------------------------- |
| Root Directory   | `./`                                                          |
| Framework Preset | Vite                                                          |
| Build Command    | `npm run build`                                               |
| Output Directory | `dist`                                                        |
| Install Command  | Otomatis berdasarkan package-lock.json; dapat diisi `npm ci`. |

Isi environment Production pada proyek **frontend**:

```text
BACKEND_URL=https://time-to-study-backend.vercel.app
```

Ganti contoh dengan URL backend milikmu. Jangan tambahkan `/api`, query string, atau slash terakhir. Jangan memakai URL frontend sebagai BACKEND_URL, karena proxy akan menunjuk ke dirinya sendiri. Nilai ini merupakan alamat publik backend; database URL dan password bootstrap admin tetap berada pada backend.

`vercel.json` memakai route `/api/(.*)` menuju `${BACKEND_URL}/api/$1` dan memasukkan BACKEND_URL pada daftar environment route. File aset dilayani lewat handler filesystem. Request API tidak di-cache. Mekanisme ini mengikuti [dokumentasi Vercel tentang environment pada route](https://vercel.com/docs/project-configuration/vercel-json#using-environment-variables-in-routes) dan [external rewrites](https://vercel.com/docs/routing/rewrites).

## 4. Samakan origin backend

Setelah alamat frontend diketahui, isi pada environment proyek **backend**:

```text
APP_ORIGIN=https://time-to-study-frontend.vercel.app
```

Gunakan alamat frontend final persis, tanpa slash terakhir. Redeploy backend setelah mengubah environment. Jika BACKEND_URL frontend berubah, redeploy frontend juga. [Perubahan environment berlaku pada deployment baru](https://vercel.com/docs/environment-variables/managing-environment-variables).

Frontend menjaga browser tetap memakai URL frontend. Cookie dari backend tidak memiliki atribut Domain, sehingga melalui proxy browser menyimpannya pada domain frontend. Cookie tetap HttpOnly/SameSite Strict dan Secure pada produksi. Backend memeriksa Origin asli terhadap APP_ORIGIN; tidak perlu mengaktifkan CORS atau mengganti SameSite menjadi None.

## 5. Uji setelah deploy

1. Buka `https://DOMAIN_FRONTEND/api/health`: harus JSON ok, bukan HTML/halaman login Vercel.
2. Buka halaman utama: status siap digunakan; daftar kelas tersedia pada form siswa.
3. Buat akun siswa, simpan tugas, tunggu status semua perubahan tersimpan, lalu reload.
4. Masuk admin melalui `/admin/login`, lalu buat akun guru pada menu Pengguna dan uji pesan/balasan dari dua browser/context berbeda.
5. Logout dan pastikan data akun tidak muncul sebagai pengunjung.

Jika UI muncul tetapi `/api` gagal: periksa BACKEND_URL, log backend, kelengkapan tabel/seed, serta Deployment Protection backend. Jika request tulis mendapat 403: periksa APP_ORIGIN terhadap domain frontend yang benar-benar sedang dibuka. Cookie/login yang diuji harus melalui domain frontend. Preview URL yang berbeda membutuhkan APP_ORIGIN yang cocok; versi ini memakai satu origin per deployment backend.

## Lokal dan preview build

`npm run dev` dan `npm run preview` memakai proxy Vite dari vite.config.js. Keduanya membaca BACKEND_URL dari environment atau .env, dengan default http://127.0.0.1:3001. Jalankan backend pada terminal terpisah. `.env` contoh hanya untuk lokal; variabel Vercel dimasukkan pada Project Settings.

Deployment online perlu diuji pada akun hostingmu. Build lokal dan tes browser lokal tidak memverifikasi jaringan, kuota, domain, maupun environment akun Vercel/Neon yang sebenarnya.

## Pemeriksaan sebelum dan sesudah deploy

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run check:release
# Sesudah tersedia domain frontend yang benar-benar terhubung backend:
npm.cmd run check:deployment -- --url https://DOMAIN_FRONTEND
```

`check:release` memeriksa hasil build, proxy, tujuh diagram dan 18 latihan PDF/SVG dua bahasa. Aset sudah disertakan dalam repo; `docs:build` hanya diperlukan jika sumber materi/diagram berubah, sehingga Vercel tidak perlu menjalankan browser untuk membangun dokumen.

Pemeriksa URL membaca health, state publik, sekolah publik, penolakan endpoint privat tanpa session dan PDF bawaan. Ia tidak membuat akun atau mengubah data. Jalankan uji browser tiga peran pada domain HTTPS yang sama untuk membuktikan cookie Secure, penyimpanan dan relasi data. Ikuti [38 skenario manual](pengujian/checklist-manual.csv); hasilnya tidak diisi otomatis.

Kebutuhan akun yang belum dapat ditentukan dari repo: proyek Vercel FE/BE, domain final, database cloud, environment privat dan akses pemiliknya. Tidak diperlukan pengiriman password melalui chat. Gunakan paket gratis yang tersedia sesuai batas pemakaian akun; [Vercel Hobby](https://vercel.com/docs/plans/hobby) menyediakan paket gratis, dengan kuota yang tetap perlu diperiksa pemilik.
