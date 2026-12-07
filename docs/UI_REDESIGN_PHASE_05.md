# Phase 05 — Visual Refinement & Design Approval

7 Desember 2026 · branch `redesign/calm-productivity` · baseline Phase 01–04: `ac0d067`.

Hasil review sebelumnya: **APPROVED WITH MINOR REVISIONS**. Arah Calm Productivity, Manrope/Plus Jakarta Sans, Forest/Sage/Honey/Cream/Ink, outline iconography dan grouping sidebar dipertahankan. Revisi Phase 05 terbatas pada shell, kepadatan dashboard siswa, ilustrasi hero, menu mobile dan presentasi progress kosong. **Phase 06 belum dimulai dan menunggu persetujuan.** Tidak ada merge, commit otomatis, atau deployment.

## Review lokal

- **[Dashboard normal](http://127.0.0.1:5174/preview.html?role=siswa&scenario=calm)**.
- [Dashboard empty state](http://127.0.0.1:5174/preview.html?role=siswa&scenario=empty).
- [Shell guru BK](http://127.0.0.1:5174/preview.html?role=guru) dan [admin](http://127.0.0.1:5174/preview.html?role=admin).
- [Aplikasi dengan API existing](http://127.0.0.1:5174/): membutuhkan backend dan login existing; data aktual tidak digantikan.

URL preview memakai banner **DATA CONTOH**, adapter development dalam memori dan skenario fixture Phase 03/04 yang sama. Tidak ada fallback fixture pada produksi. Preview tidak membutuhkan akun/database pengguna dan datanya kembali ke kondisi awal saat reload. Smoke kedua URL siswa telah diverifikasi: greeting dan SVG tampil, progress hanya muncul pada skenario berisi tugas, tanpa pageerror atau request API jaringan.

Jika server berhenti, jalankan dari `frontend/`:

```powershell
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5174 --strictPort
```

## Perubahan dan hasil review implementasi

| Permintaan                     | Implementasi                                                                                                                                                |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hero dan progress lebih pendek | Padding/gap dan copy dipadatkan; baris utama desktop sekitar 278 px pada fixture normal. Tidak memakai fixed height/max-height untuk kartu                  |
| Header 64–72 px                | Header normal 68 px; mobile dashboard satu baris dengan konteks, ID/EN, pengingat dan profil. Halaman dengan aksi konteks panjang tetap boleh membungkus    |
| Lebar konten layar besar       | Dashboard maksimum 1440 px termasuk padding, dipusatkan di area kerja; komposisi asimetris tetap                                                            |
| Ilustrasi editorial            | SVG inline lokal orisinal: buku, jam dan daun; stroke Sage dan aksen Honey melalui semantic tokens; tidak menimpa teks                                      |
| Greeting mobile                | Margin heading dan jarak deskripsi/tanggal dipadatkan; informasi tetap tersedia                                                                             |
| Hero mobile                    | Judul singkat, copy fokus 25 menit/istirahat, CTA Honey ≥44 px, ilustrasi kecil di kolom terpisah; menit fokus kumulatif dan tujuan pekan tetap ditampilkan |
| Agenda awal viewport           | Dua tugas pertama utuh pada 360 × 800 dan 390 × 844 untuk fixture normal dalam ID dan EN; daftar tetap maksimal lima + akses perencana lengkap              |
| Menu mobile                    | Daftar navigasi memiliki scroll independen; heading/tutup serta area bahasa/profil/keluar tetap terlihat; tidak mewarisi padding footer landing 90 px       |
| Fixed bottom nav               | Tetap lima item, safe-area inset dan ruang footer existing dipertahankan; konten terakhir dapat digulir sampai di atas navigasi                             |
| Progress tanpa tugas           | Pesan suportif dan CTA perencana menggantikan angka 0%/0 dari 0 pada kartu; rumus existing tetap menghasilkan 0 dan tidak diubah                            |

Hero tidak kehilangan informasi fungsi. Judul dipersingkat menjadi “Satu hal dulu.”; deskripsi tetap menyebut fokus 25 menit dan istirahat. Total menit dan tujuan siswa tetap berasal dari snapshot existing. Copy progress tidak mengulang rentang waktu yang sudah dijelaskan oleh judul “Tujuh hari terakhir”. Bila ada tugas tetapi semuanya belum selesai, **0% tetap ditampilkan sebagai nilai aktual**; hanya periode tanpa tugas yang memakai empty state.

Ilustrasi berada di `src/components/ui/study-illustration.js`, berupa markup SVG lokal tanpa image service, font/icon dependency, file raster, script SVG, tautan, atau animasi. `aria-hidden="true"` dan `focusable="false"` membuatnya dekoratif bagi pembaca layar dan keyboard. Rendering inline memungkinkan penggunaan design tokens existing secara langsung.

Native dialog, penguncian overflow body, Escape, focus trap dan pengembalian fokus tetap memakai shared component Phase 02. Phase 05 hanya memindahkan tools akun ke slot `actions` dan mengatur layout/scroll menu. Mekanisme draft, bahasa, timer, izin dan lifecycle dialog tidak ditulis ulang.

## Ukuran terukur

Pengukuran Edge headless, local fonts selesai dimuat, fixture normal; ID dan EN memberikan hasil berikut. Ini target untuk konten normal, bukan batas paksa bagi konten panjang atau teks diperbesar.

| Viewport    | Header | Hero    | Weekly progress                   | Agenda yang terlihat pada viewport awal                     |
| ----------- | ------ | ------- | --------------------------------- | ----------------------------------------------------------- |
| 1280 × 900  | 68 px  | ≈278 px | ≈278 px                           | Tiga baris fixture utuh                                     |
| 1440 × 900  | 68 px  | ≈278 px | ≈278 px                           | Tiga baris fixture utuh                                     |
| 1920 × 1080 | 68 px  | ≈278 px | ≈278 px                           | Tiga baris fixture utuh; dashboard dibatasi 1440 px         |
| 390 × 844   | 68 px  | ≈260 px | Mengikuti konten, di bawah agenda | Dua baris pertama berakhir sekitar y=678, di atas nav y=771 |
| 360 × 800   | 68 px  | ≈303 px | Mengikuti konten, di bawah agenda | Dua baris pertama berakhir sekitar y=720, di atas nav y=727 |

Pada 360 px, judul/copy dan tujuan dapat membungkus lebih banyak; informasi dan ukuran kontrol dipertahankan. Konten yang lebih panjang atau teks diperbesar dapat membuat kartu melampaui 280 px. Tes memastikan kartu bertambah tinggi dan aksi tidak terpotong. Sidebar, route dan isi halaman selain dashboard tidak didesain ulang.

## Pengujian

Semua request browser diintersepsi adapter fixture. Tidak menjalankan tes yang menulis database aktual. Suite gabungan akhir selesai dengan exit code 0 dalam 4,2 menit.

| Pemeriksaan                                                   | Hasil                                                                                                                                                                                 |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Baseline browser                                              | 58 kasus tetap disertakan; satu assertion presentasi empty state disesuaikan terhadap spesifikasi baru                                                                                |
| Tambahan Phase 05                                             | 10 kasus: viewport 1280/360, density desktop tiga ukuran, dua agenda pada dua viewport mobile, scroll/lock/fokus menu, empty ID/EN dan data 0% aktual, konten panjang/teks diperbesar |
| Browser gabungan, `npm.cmd run test:frontend`                 | **68/68 lulus**, exit 0, 4,2 menit (58 regresi sebelumnya + 10 tambahan Phase 05)                                                                                                     |
| Unit, `npm.cmd test`                                          | **8/8 lulus**                                                                                                                                                                         |
| Exporter, `python -m unittest discover -s tests -p test_*.py` | **2/2 lulus**, repo sintetis di temporary directory                                                                                                                                   |
| Production, `npm.cmd run build`                               | **Lulus**, 70 modul; JS 169,56 kB / gzip 56,62 kB; CSS 52,25 kB / gzip 11,07 kB; font lokal tetap                                                                                     |
| Local release, `npm.cmd run check:release`                    | **Lulus lokal**; build, proxy, dokumen dan materi existing; bukan pemeriksaan cloud                                                                                                   |
| E2E database / `test:ui`                                      | Tidak dijalankan karena melakukan mutasi database                                                                                                                                     |

Assertion existing tidak dikurangi untuk meloloskan regresi. Pemeriksaan “0 dari 0 tugas” yang bertentangan dengan permintaan baru diganti dengan pemeriksaan yang lebih relevan: pesan suportif, tidak ada progress/statistik kosong, CTA perencana tersedia, dan `weeklyCompletion()` existing tetap menghasilkan 0. Tes tambahan membedakan kondisi tersebut dari periode dengan tugas dan 0% penyelesaian, lalu memeriksa CTA dalam kedua bahasa.

Regresi sebelumnya tetap mencakup 38 view, navigasi tiga role, guard, input/draft, sharing, revision queue, timer selesai/pause/reset/navigasi, publik/auth, materi, retry/error, exporter, stylesheet/showcase dan pengecualian fixture dari produksi. Tes Phase 05 memeriksa:

- Header 64–72 px dan panel normal 240–280 px di 1280/1440/1920, ID/EN.
- Max-width 1440 px dan seluruh baris agenda fixture terlihat pada desktop.
- Dua agenda utuh di atas fixed nav tanpa initial scroll pada 360/390, ID/EN.
- Touch target kontrol header/CTA/label tugas tetap ≥44 px.
- Menu scroll dengan wheel, background tetap pada posisi awal, footer actions tetap di viewport, rute privasi dapat dicapai, Escape mengembalikan fokus, dan scroll body aktif kembali setelah ditutup.
- SVG dekoratif tidak memiliki image eksternal, link atau animasi.
- Konten panjang dan ukuran teks 24 px pada elemen dashboard membuat panel tumbuh tanpa clipping atau kehilangan CTA.

## Screenshot revisi

Semua screenshot memakai fixture yang sama dengan preview, local fonts, Edge headless dan reduced motion. Screenshot viewport diambil tanpa banner preview melalui intersepsi API di `/`; tidak diperbesar/diperkecil agar seluruh halaman masuk. Full-page disediakan terpisah. Bukti Phase 03/04 tetap disimpan di folder sebelumnya.

| Screenshot                     | Tautan                                                                     |
| ------------------------------ | -------------------------------------------------------------------------- |
| Desktop 1440 × 900             | [dashboard-desktop-1440.png](redesign-phase-05/dashboard-desktop-1440.png) |
| Desktop 1920 × 1080            | [dashboard-desktop-1920.png](redesign-phase-05/dashboard-desktop-1920.png) |
| Tablet 768 × 1024              | [dashboard-tablet-768.png](redesign-phase-05/dashboard-tablet-768.png)     |
| Mobile 390 × 844               | [dashboard-mobile-390.png](redesign-phase-05/dashboard-mobile-390.png)     |
| Mobile 360 × 800               | [dashboard-mobile-360.png](redesign-phase-05/dashboard-mobile-360.png)     |
| Mobile menu terbuka, 390 × 844 | [mobile-menu-open.png](redesign-phase-05/mobile-menu-open.png)             |
| Empty state, 1440 × 900        | [dashboard-empty.png](redesign-phase-05/dashboard-empty.png)               |
| Mobile full-page, lebar 390 px | [dashboard-mobile-full.png](redesign-phase-05/dashboard-mobile-full.png)   |

Reproduksi dengan server aktif pada 5174:

```powershell
node scripts/capture-redesign.mjs --phase05
```

## Daftar file

Semua path relatif terhadap `frontend/`.

| File                                          | Perubahan                                                                                        |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `src/features/dashboard/student-dashboard.js` | Komposisi teks/ilustrasi hero dan presentasi progress kosong; sumber data/handler existing tetap |
| `src/components/ui/study-illustration.js`     | SVG editorial dekoratif lokal baru                                                               |
| `src/styles/student-dashboard.css`            | Density, max-width, komposisi ilustrasi dan responsive spacing; tanpa fixed card height          |
| `src/components/app-shell.js`                 | Tools akun menu dipindah ke slot actions native dialog                                           |
| `src/styles/application-shell.css`            | Header ringkas, scroll menu independen, footer actions tetap terlihat                            |
| `tests/frontend/shell-dashboard.spec.js`      | 10 kasus baru dan pembaruan assertion empty state sesuai spesifikasi                             |
| `scripts/capture-redesign.mjs`                | Opsi `--phase05` untuk folder screenshot baru dan viewport 360 × 800                             |
| `docs/redesign-phase-05/*.png`                | Delapan screenshot revisi                                                                        |
| `docs/UI_REDESIGN_PHASE_05.md`                | Hasil review, perubahan, pengukuran dan verifikasi ini                                           |

## Batasan dan acceptance

- [x] Identitas desain, palette, font, semantic tokens dan ikon Phase 02 dipertahankan.
- [x] Panel desktop normal mengikuti target; header dan mobile lebih ringkas tanpa menghapus informasi/fitur.
- [x] SVG lokal dekoratif ditambahkan tanpa external image service atau dependency.
- [x] Menu dapat digulir sendiri; akun/logout tetap terlihat; focus/scroll lock diuji.
- [x] Empty state bersifat suportif tanpa mengubah rumus atau data capaian.
- [x] Seluruh perubahan hanya frontend; backend, database, API, autentikasi, timer, draft, permission, revision dan dua model perencanaan tetap.
- [x] 68 browser, 8 unit, 2 exporter, build dan release check lokal lulus.
- [x] Delapan screenshot dan URL review tersedia.
- [ ] Persetujuan visual pengguna untuk hasil revisi Phase 05.
- [ ] Phase 06 — belum dimulai.

Jumlah agenda yang terlihat di awal bergantung panjang nama, teks tugas/tujuan, bahasa dan ukuran teks. Target dua agenda dibuktikan pada fixture normal, bukan dicapai melalui penyembunyian konten atau clipping. Safe area menggunakan CSS env existing; perangkat fisik dengan notch, pembaca layar, browser selain Edge dan integrasi backend/database nyata belum diuji dalam tahap ini. Klaim lulus dibatasi pada pengujian frontend terisolasi dan release check lokal.
