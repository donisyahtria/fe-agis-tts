# Integrasi backend PostgreSQL

Backend telah mengimplementasikan endpoint pada `kontrak-api-frontend.md`. Ini menggantikan status "backend belum dibuat" pada snapshot tahap frontend. Repo frontend tetap hanya memerlukan Vite; Prisma, migrasi, kredensial database, dan bootstrap admin berada di repo backend.

## Menjalankan lokal

1. Pada repo backend: `npm.cmd run db:setup`, kemudian `npm.cmd run dev`.
2. Pada repo frontend: `npm.cmd run dev`. Buka `http://localhost:5173`.
3. Untuk admin, gunakan tombol **Admin Pusat** dan kredensial `ADMIN_EMAIL` / `ADMIN_PASSWORD` yang disiapkan di environment backend melalui `npm.cmd run admin:create`. Jangan menyalin password atau DATABASE_URL ke frontend.
4. Buat sekolah → buat akun guru → guru menambah kelas → siswa mendaftar ke kelas terbuka atau admin membuatkan akun siswa. Nama sekolah lama menjadi **Sekolah Awal** dan dapat diubah admin.

## Perubahan kontrak saat integrasi

- Jawaban memakai `{version, revision, answers, share, allowAggregate}`. GET questionnaire mengirim revisi respons; respons awal memakai 0. Versi instrumen yang berubah atau revisi lama ditolak 409. Jawaban versi lama ditampilkan terpisah memakai teks asli, tanpa mengisi otomatis soal yang berubah.
- Target dan blok memiliki `revision`, awal 0. PATCH menyertakan revisi; DELETE memakai query `?revision=N`.
- Evaluasi menggunakan revisi respons pada tanggal tujuan, awal 0. Memilih tanggal berbeda tidak memakai revisi evaluasi tanggal lama.
- Tindak lanjut otomatis menyertakan `sourceKey` entri berbagi. Backend memverifikasi sumber di sekolah guru dan menyimpan pemilik sumber secara internal.
- Halaman Privasi menggunakan penjelasan cakupan dari backend. Penghapusan mencakup resource belajar baru, jawaban, pesan/lampiran, janji dan kutipan otomatis yang dikenali. Salinan manual/di luar aplikasi tidak dapat ditarik otomatis; capability `privacyCascade` tetap false.
- Rekap habit memakai versi aktif, izin agregasi, filter kelas/periode dan minimum lima responden. Kelompok kecil tidak mengirim angka persis. Metode eksploratif dijelaskan layanan; bukan diagnosis.
- Laporan dan audit memakai hari WIB. Janji memakai zona sekolah. Slot janji berdurasi 30 menit dan perubahan memerlukan persetujuan ulang.
- Kartu permintaan mendesak menampilkan tanda kosong karena belum ada klasifikasi urgensi resmi. Laporan tidak menganalisis isi pesan.

Alur server terperinci tersedia pada `backend/docs/backend-tahap-pdf.md` di repo backend.

## Uji

`npm.cmd test` menjalankan tes unit. `npm.cmd run test:frontend` menjalankan pengujian antarmuka dengan layanan tiruan. Untuk pengujian nyata, jalankan `npm.cmd run dev:e2e` dari repo backend, kemudian `npm.cmd run test:ui` dari frontend. Pengujian nyata mencakup pendaftaran/konsultasi siswa–guru dan perjalanan admin → sekolah/akun → target/evaluasi/blok → janji disetujui → pertanyaan → unduh XLSX/audit. Backend tes memakai schema PostgreSQL acak; tabel aplikasi tidak di-reset.

Port alternatif: tetapkan `$env:E2E_FRONTEND_PORT='5175'` pada kedua terminal. Jika menjalankan Vite tes sendiri pada port tersebut, tetapkan `$env:E2E_REUSE_FRONTEND='1'` pada terminal Playwright.

Build produksi: `npm.cmd run build`. Halaman `/preview.html` tetap hanya untuk pengembangan. Uji teknis tidak menggantikan validasi ahli atau uji siswa yang diminta proposal.

Guru dapat mengganti nama/password akunnya; keanggotaan sekolah dibaca dari relasi admin dan ditampilkan hanya-baca pada pengaturan guru.
