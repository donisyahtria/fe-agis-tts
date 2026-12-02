# Struktur repo frontend

Repo ini dapat di-clone ke lokasi mana pun dan memasang dependency sendiri lewat npm ci. Tidak ada import atau script wajib yang membaca source repo backend. Hubungannya melalui HTTP `/api` dan konfigurasi BACKEND_URL.

```text
frontend/
├── index.html
├── src/
│   ├── main.js                # Startup
│   ├── app/                   # State, bootstrap, navigasi, pemilihan halaman
│   ├── components/            # Kerangka, menu, modal, feedback
│   ├── features/              # Auth, dashboard, planner, fokus, dan fitur lain
│   ├── pages/                 # Halaman publik
│   ├── services/              # HTTP client dan antrean simpan
│   ├── lib/, i18n/, styles/   # Utility, bahasa, CSS
├── tests/
│   ├── study.test.js          # Tanggal lokal/rentang tujuh hari
│   └── e2e/study.spec.js      # Interaksi siswa/guru melalui browser
├── docs/                      # Alur, deploy, kajian dan sumber proposal
├── .env.example, .gitignore
├── .prettierrc.json, .prettierignore
├── package.json, package-lock.json
├── vite.config.js, playwright.config.js
└── vercel.json
```

`main.js` merangkai startup; router memilih renderer; fitur menghasilkan HTML serta callback. `bindAction` menyimpan callback sementara, `mountEvents` memasangnya setelah DOM tersedia. Fitur membaca/mengubah appState, lalu saveChanges menjadwalkan penyimpanan melalui sync. Render tidak otomatis menyimpan data.

Saat dev/preview, proxy ada di vite.config.js; saat produksi proxy ada di vercel.json. Keduanya menjaga request browser pada origin frontend dan meneruskan `/api` ke backend. Repo frontend tidak memiliki Prisma atau rahasia database.

Untuk menambah fitur, buat renderer/aksi di features, daftarkan view di app/router.js dan menu di components/navigation.js. Bila butuh endpoint baru, sesuaikan kontrak HTTP bersama repo backend. Rincian alur dan seluruh fitur ada pada [panduan frontend](alur-frontend.md).
