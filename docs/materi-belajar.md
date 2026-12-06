# Paket materi belajar

Sembilan topik mengikuti Tabel 7 proposal (PDF 27–28). Setiap topik mempunyai ringkasan, tiga langkah, contoh, ilustrasi dan lembar latihan dalam Bahasa Indonesia serta Inggris. Latihan adalah materi pendamping yang disusun untuk produk ini; bukan angket diagnosis dan belum merupakan hasil validasi ahli.

Materi dipakai langsung saat pengguna membuka **Panduan**. Unduhan PDF disediakan per topik; unduhan TXT tetap ada untuk akses sederhana. Seluruh aset berada di `public/materi/` sehingga tersedia juga setelah build/deploy, tanpa bergantung pada situs video eksternal.

| Topik                        | Latihan Indonesia                         | English worksheet                         |
| ---------------------------- | ----------------------------------------- | ----------------------------------------- |
| Mengenal Time to Study       | [PDF](../public/materi/01-latihan-id.pdf) | [PDF](../public/materi/01-latihan-en.pdf) |
| Kenali Kebiasaan Belajarmu   | [PDF](../public/materi/02-latihan-id.pdf) | [PDF](../public/materi/02-latihan-en.pdf) |
| Mulai Belajar dengan Terarah | [PDF](../public/materi/03-latihan-id.pdf) | [PDF](../public/materi/03-latihan-en.pdf) |
| Atur Waktu Belajarmu         | [PDF](../public/materi/04-latihan-id.pdf) | [PDF](../public/materi/04-latihan-en.pdf) |
| Tentukan Prioritas           | [PDF](../public/materi/05-latihan-id.pdf) | [PDF](../public/materi/05-latihan-en.pdf) |
| Hindari Distraksi            | [PDF](../public/materi/06-latihan-id.pdf) | [PDF](../public/materi/06-latihan-en.pdf) |
| Buat Jadwal dan Checklist    | [PDF](../public/materi/07-latihan-id.pdf) | [PDF](../public/materi/07-latihan-en.pdf) |
| Refleksi dan Evaluasi Diri   | [PDF](../public/materi/08-latihan-id.pdf) | [PDF](../public/materi/08-latihan-en.pdf) |
| Kapan Perlu Bantuan BK?      | [PDF](../public/materi/09-latihan-id.pdf) | [PDF](../public/materi/09-latihan-en.pdf) |

Buku lengkap sembilan halaman: [Indonesia](../public/materi/time-to-study-latihan-id.pdf), [English](../public/materi/time-to-study-latihan-en.pdf). Ilustrasi masing-masing tersedia sebagai `01-visual-id.svg` sampai `09-visual-en.svg`.

## Mengubah materi

- `src/features/guides/guide-content.js`: judul, pengantar dan ringkasan.
- `guide-materials.js`: langkah dan contoh, serta unduhan TXT.
- `guide-exercises.js`: pertanyaan latihan dan jalur aset.
- `scripts/build-docs.mjs`: layout ilustrasi, PDF dan formulir.

Setelah mengedit sumber, jalankan `npm.cmd run docs:build`, periksa hasil visual, lalu build frontend dan jalankan `check:release`. Sejak 6 Desember 2026, **admin** menambah/edit/hapus tautan video/dokumen dan catatan melalui **Kelola Materi → pilih sekolah → pilih topik**. Guru dan siswa hanya membaca lampiran. Ini pengelolaan tautan, belum upload file biner. Paket bawaan tidak mengarang tautan video atau penilaian kelayakan. Penilai BK/media perlu meninjau isi dan terjemahan menggunakan paket pada [pengujian](pengujian/README.md).
