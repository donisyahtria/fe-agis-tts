# Rencana preview deployment redesign

Mengikuti [kebijakan release](UI_REDESIGN_RELEASE_POLICY.md). Dokumen ini menyiapkan alur pengujian terpisah; proyek, domain, dan environment hosting preview belum dikonfigurasi atau diverifikasi dari sesi ini.

## Kontrak aplikasi existing

Aplikasi memakai Vite dan request browser same-origin `/api`. `vercel.json` meneruskan `/api` ke `BACKEND_URL`. Backend memeriksa `APP_ORIGIN` dan saat ini mendukung satu origin per deployment backend, sesuai [panduan integrasi deployment existing](deploy.md). Cookie dan mekanisme autentikasi tetap dipertahankan.

Karena itu, jangan menunjuk preview interaktif ke backend/database production atau mengganti `APP_ORIGIN` backend live agar menerima domain preview. Jangan menambahkan CORS, melonggarkan cookie, atau membuat fallback data untuk mengatasi kegagalan integrasi.

## Target isolasi

| Bagian | Rencana |
| --- | --- |
| Sumber frontend | Commit yang disepakati pada `redesign/calm-productivity` |
| Hosting frontend | Proyek preview khusus yang terpisah dari proyek production; tidak memakai domain live dan tidak dipromosikan ke production aplikasi |
| Build | Kontrak existing `npm ci`, `npm run build`, output `dist`; tidak mengubah `vercel.json` production |
| Origin review | Satu URL HTTPS preview yang stabil untuk satu lingkungan uji |
| `BACKEND_URL` preview | URL deployment backend uji terpisah, tanpa `/api` dan tanpa slash terakhir |
| `APP_ORIGIN` backend uji | Origin HTTPS frontend preview persis |
| Backend uji | Versi yang kompatibel dengan production, tanpa perubahan kode atau kontrak untuk kebutuhan desain |
| Data | Database dan akun uji terisolasi; tidak memakai kredensial, session, atau data pribadi production |
| Integrasi deploy otomatis | Hanya proyek preview dan branch redesign; integrasi proyek production tetap tidak disentuh |

Penyediaan backend/database uji merupakan dependensi infrastruktur, **belum dilakukan** dan bukan izin untuk mengubah repo backend, database, atau konfigurasi live. Gunakan lingkungan uji terpisah yang telah diotorisasi pemilik; bila belum tersedia, minta pemilik menyiapkannya atau memberikan otorisasi infrastruktur dengan lingkup yang jelas. Simpan rahasia di pengelola environment hosting, bukan di Git atau dokumen.

## Urutan persiapan dan verifikasi

1. Pastikan branch aktif `redesign/calm-productivity`; catat SHA kandidat. Jangan menjalankan checkout atau operasi tulis terhadap `main`.
2. Periksa konfigurasi integrasi hosting secara read-only sebelum push atau membuat deployment: pastikan push branch redesign tidak dapat memicu deployment production. Bila belum terbukti, gunakan build lokal dan tunda push/deployment.
3. Pilih proyek preview terpisah dan URL review stabil. Catat identitas proyek, pemilik, serta URL; jangan menghubungkan domain production.
4. Pastikan backend uji dan database uji telah diotorisasi serta terisolasi. Catat versi backend dan bukti origin sesuai, tanpa merekam rahasia. Jangan menjalankan migrasi, seed, atau provisioning backend/database sebagai bagian pekerjaan frontend.
5. Isi environment hanya pada proyek preview dan lingkungan backend uji yang diotorisasi. Jangan menyalin environment production secara massal.
6. Jalankan regression suite yang tersedia, exporter tests, build, dan `check:release` terhadap kandidat frontend. Acuan hasil Phase 06 ada di [laporan Phase 06](UI_REDESIGN_PHASE_06.md); hasil lokal tersebut belum membuktikan integrasi hosting.
7. Setelah konfigurasi dan isolasi terbukti, build/deploy kandidat ke proyek preview saja. Catat URL deployment dan SHA yang benar-benar dibangun.
8. Jalankan pemeriksaan read-only dari repo frontend: `npm.cmd run check:deployment -- --url https://DOMAIN_PREVIEW`. Ganti placeholder dengan URL preview yang telah diverifikasi.
9. Pada HTTPS preview, uji login/logout setiap role, permission, penyimpanan dan reload, draft, timer, revisi data, kedua model perencanaan, routing langsung, serta unduhan. Gunakan akun/data uji terisolasi. Ikuti juga [checklist redesign](UI_REDESIGN_CHECKLIST.md) dan checklist manual existing.
10. Bagikan URL, commit, hasil pengujian, screenshot, serta batasan untuk review pemilik. Persetujuan preview tidak mempromosikan deployment ke production.

Detail tindakan pada akun hosting disesuaikan dengan konfigurasi akun yang benar-benar ditemukan. Tidak ada perubahan cloud atau deployment yang dilakukan hanya dengan membuat dokumen ini.

## Preview visual lokal yang sudah tersedia

Preview fixture development untuk Phase 06: [landing lokal](http://127.0.0.1:5174/preview.html?role=login&view=home). Perintah menjalankan server serta seluruh URL review tercatat di [laporan Phase 06](UI_REDESIGN_PHASE_06.md).

`/preview.html` memakai adapter dalam memori, diberi label data contoh, dan tidak disertakan dalam output produksi. Ia berguna untuk review visual lokal, tetapi tidak membuktikan login atau sinkronisasi backend nyata. Hosted preview harus memakai entry aplikasi biasa dan integrasi backend uji existing; jangan memasukkan fixture ke build produksi untuk menggantikannya. `npm run preview` melayani hasil build aplikasi dan tetap membutuhkan backend yang sesuai.

## Catatan lingkungan — masih perlu dilengkapi

| Bukti | Status |
| --- | --- |
| Proyek hosting preview dan URL HTTPS stabil | Belum disiapkan/diverifikasi |
| Isolasi deploy otomatis dari proyek production | Belum diverifikasi pada akun hosting |
| Backend/database uji terpisah yang diotorisasi | Belum diverifikasi |
| SHA kandidat dan URL deployment preview | Belum ditetapkan |
| Smoke check deployment dan uji integrasi HTTPS | Belum dijalankan |
| Persetujuan visual preview | Dicatat per phase; bukan izin production release |

## Snapshot Phase 12 — persiapan lokal, belum deploy

Pada 8 Desember 2026, checkpoint source kandidat `dd0a7aeca8b91d3001c8ddd56603816ca0ad3bcd` dicatat di [laporan Phase 12](UI_REDESIGN_PHASE_12.md). Build lokal, pemeriksaan release dan smoke build dengan fixture sintetis lulus. Ini bukan preview hosted atau real-backend integration. GET anonim domain production merespons HTTP 200; deployment ID, source SHA, project hosting dan rollback artifact yang melayani domain tidak dapat dibuktikan dari workspace. Rincian terdapat di [environment-status.json](redesign-phase-12/environment-status.json).

Tidak ditemukan project/URL preview, konfigurasi project hosting lokal atau CLI hosting yang terverifikasi. URL `127.0.0.1:5174` pada bagian historis di atas berasal dari preview visual Phase 06 dan tidak sedang dijalankan; ia tidak menjadi URL preview Phase 12.

**Status:** paket persiapan lokal siap untuk final owner review; hosted preview plan belum dieksekusi. Sebelum hosted preview, pemilik harus menyetujui target/project/environment/isolasi auto-deploy dan pelaksananya secara eksplisit. Deployment preview serta provisioning resource tetap menunggu otorisasi terpisah. Setelah tersedia, isi tabel environment dan hasil HTTPS/session dengan bukti baru; jangan mengubah konfigurasi production.
