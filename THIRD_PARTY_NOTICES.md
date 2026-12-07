# Rujukan dan komponen pihak ketiga

Kredit Doni Syahtria dan Asyura Nur Agisha berlaku sesuai kontribusi yang dijelaskan dalam AUTHORS.md. Hak atas karya lain tetap pada pemegangnya.

- Proposal sumber disusun oleh **Asyura Nur Agisha**. Kutipan, teori, data angket dan daftar pustaka di dalamnya mengikuti sumber yang tercantum pada proposal. Proposal asli disimpan sebagai referensi dan tidak diberi watermark atau diubah oleh generator dokumen.
- Frontend memakai Vite, Playwright, Prettier dan @viz-js/viz; backend memakai Express, Prisma, Zod, dotenv dan express-rate-limit. Dependency transitif serta pemberitahuan lisensi disediakan oleh paket masing-masing pada instalasi. Periksa `package.json`, `package-lock.json`, dan LICENSE/NOTICE paket sebelum redistribusi atau pengajuan resmi. Dokumen ini bukan pengganti seluruh pemberitahuan lisensi paket.
- Font **Plus Jakarta Sans** dimuat dari Google Fonts. Hak font mengikuti lisensi font tersebut; source font tidak diklaim sebagai karya kontributor aplikasi.
- Design system Calm Productivity menyediakan font lokal **Manrope** dan **Plus Jakarta Sans**, masing-masing mengikuti SIL Open Font License 1.1. Lisensi lengkap ada di `src/assets/licenses/manrope-OFL.txt` dan `plus-jakarta-sans-OFL.txt`. Font lokal belum mengganti pemuatan font halaman aplikasi existing pada Phase 02.
- Subset 24 ikon **Lucide 0.468.0** disertakan sebagai data SVG lokal untuk komponen baru, tanpa dependency runtime tambahan. Pemberitahuan ISC/MIT lengkap disimpan pada `src/assets/licenses/lucide-LICENSE.txt`. Commit sumber, URL dan SHA-256 aset font/ikon/lisensi tercatat dalam `src/assets/licenses/SOURCES.json`; `scripts/vendor-ui-assets.py` dapat mengambil ulang aset dari commit yang dicatat.
- Tautan dokumen/video yang ditambahkan admin dapat menunjuk karya pihak lain. Penambahan tautan tidak mengalihkan hak atas kontennya. Admin perlu memastikan izin dan atribusi yang sesuai.
- Materi latihan, ilustrasi dan instrumen pendamping yang dihasilkan proyek merupakan bahan pengembangan untuk ditinjau. Jangan mengklaimnya telah divalidasi oleh ahli atau diisi responden jika belum dilakukan. Gunakan pengungkapan bantuan alat/AI sesuai ketentuan akademik dan kontribusi yang sebenarnya.

Sebelum pengajuan resmi atau penggunaan di luar evaluasi, lakukan pemeriksaan kepemilikan, lisensi dan rujukan terhadap bagian karya yang benar-benar diajukan.
