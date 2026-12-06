# Kajian proposal dan implementasi Time to Study

**Catatan historis:** kajian ini dan [audit awal 3 Desember 2026](audit-kesesuaian-pdf.md) mencatat keadaan sebelum pelengkapan tiga peran. Untuk keadaan kode sekarang, baca [status 54 kebutuhan](status-kebutuhan.md) dan [pemeriksaan ulang 4 Desember 2026](pemeriksaan-ulang-pdf.md). Permintaan versi sederhana tidak dianggap sebagai persetujuan untuk menghapus fitur yang tergambar dalam proposal.

Sumber: [PDF proposal](<references/New_Revisi_Proposal_ASYURA NUR AGISHA_UTS_PTBK.pdf>), 40 halaman PDF. Nomor “hlm.” di bawah mengikuti nomor cetak dokumen, sedangkan “PDF” mengikuti urutan halaman berkas. Teks proposal serta diagram dan wireframe PDF 29–32 diperiksa.

## Tujuan produk

Proposal mengembangkan media pendukung layanan BK bidang belajar untuk siswa SMA kelas X–XII. Masalah yang dituju adalah belajar mendekati ujian, kebingungan memulai, kesulitan membagi waktu, dan distraksi HP. Produk mendukung latihan mandiri dan pendampingan guru BK, bukan pembelajaran mata pelajaran tertentu atau diagnosis kondisi siswa (hlm. 1–7, 15–18).

Landasan self-management membentuk siklus sederhana: mengenali kebiasaan → menentukan target → merencanakan tindakan → melaksanakan dan memantau → merefleksikan perbaikan (hlm. 8–15). Karena itu website tidak cukup hanya berisi artikel; jadwal, checklist, dan refleksi harus benar-benar menyimpan perubahan pengguna.

## Pemetaan kebutuhan

| Kebutuhan proposal                  | Rujukan                       | Implementasi                                                                                                                          |
| ----------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Beranda dan pilihan peran           | Tabel 6 dan 8, hlm. 21–24     | Landing page, daftar/masuk siswa dan guru.                                                                                            |
| Sembilan topik strategi belajar     | Tabel 7, hlm. 22–23           | Panduan berbentuk modal: mengenal media, kebiasaan, memulai, waktu, prioritas, distraksi, jadwal/checklist, refleksi, dan bantuan BK. |
| Mengenali kebiasaan                 | Hlm. 11–12                    | Enam pertanyaan refleksi dan saran umum, tanpa memberi diagnosis.                                                                     |
| Target dan jadwal fleksibel         | Hlm. 11–12; Tabel 6           | Tujuan, blok waktu sore/malam, dan tugas berdasarkan tanggal.                                                                         |
| Prioritas dan checklist             | Tabel 6                       | Penting/mendesak, daftar tugas yang diurutkan, dan checklist selesai.                                                                 |
| Mengelola distraksi                 | Hlm. 9–12                     | Timer 25/5, checklist gangguan dan lingkungan belajar.                                                                                |
| Evaluasi mandiri                    | Tabel 6                       | Progres tugas tujuh hari dan tiga pertanyaan refleksi.                                                                                |
| Bantuan guru BK                     | Tabel 6; gambar alur hlm. 24  | Pesan konsultasi dan balasan guru lintas akun.                                                                                        |
| Pengelolaan guru                    | Wireframe hlm. 26             | Kelas, pesan, pengingat, refleksi sukarela, tindak lanjut, tips, dan profil.                                                          |
| Privasi dan persetujuan             | Hlm. 15–18                    | Pembatasan data per akun, berbagi sukarela, akun guru dari admin, dan hapus data sendiri.                                               |
| Bahasa ID/EN dan navigasi responsif | Tabel 8; wireframe hlm. 25–26 | Struktur dan pilihan bahasa HTML awal dipertahankan. Beberapa pesan pengelolaan tetap berbahasa Indonesia.                            |

## Temuan pada PDF

1. **Angket tidak sepenuhnya konsisten.** Tabel 1 pada hlm. 1–3 memuat 20 butir. Butir 19 adalah evaluasi hasil belajar, butir 20 ketertarikan pada media digital (9 setuju + 4 sangat setuju = 13/15 atau 86,7%). Lampiran hlm. 34 hanya sampai butir 19 dan memberi label ketertarikan pada angka 9 + 3 = 12/15 atau 80%. Penyusun perlu menentukan rekap yang benar. Website menampilkan 86,7% berdasarkan Tabel 1 dengan keterangan sumber dan perbedaan lampiran.
2. **Sampel bukan seluruhnya siswa SMA.** Profil lampiran hlm. 33 menyebut 12 siswa SMA dan 3 siswa SMK dari tujuh sekolah, total 15. Sasaran produk tetap SMA sesuai spesifikasi, tetapi deskripsi sampel tidak boleh diubah menjadi “15 siswa SMA”.
3. **Angka di wireframe adalah contoh.** Dasbor guru memuat bar 70%, 80%, 73%, dan 50% serta jumlah siswa contoh. Angka tersebut tidak boleh diperlakukan sebagai statistik pengguna sungguhan. Website menggantinya dengan jumlah akun/pesan/refleksi aktual. Rekap angket awal ditampilkan terpisah sebagai data proposal.
4. **Admin pusat muncul dalam gambar.** Diagram hlm. 24 dan wireframe hlm. 27 mencantumkan admin, sekolah, manajemen pengguna, dan audit. Bahkan wireframe admin menggunakan merek “Teman Bicara”. Kebutuhan ini lebih luas daripada tabel fitur inti dan HTML awal. Implementasi sebelumnya tidak membuat admin pusat lintas sekolah dan memakai satu instalasi sekolah. Ini merupakan kekurangan terhadap rancangan PDF, bukan perubahan cakupan yang sudah disepakati. Pengelolaan pengguna, sekolah, laporan, dan audit tidak dapat dianggap sudah terpenuhi oleh fitur guru.
5. **ADDIE bukan bukti efektivitas.** Hlm. 19 dan 28–30 membedakan pengembangan prototipe, validasi ahli, dan uji terbatas. Keberhasilan build atau uji fungsi bukan bukti bahwa produk meningkatkan hasil belajar. Website tidak membuat klaim tersebut.

## Perbaikan terhadap HTML awal

HTML asli telah mengikuti sebagian besar tampilan dalam wireframe, sehingga tidak diganti dengan desain atau framework komponen baru. Masalah utamanya bersifat fungsional: seluruh akun, kata sandi, pesan, dan konten berada dalam satu localStorage browser.

- Akun dipindahkan ke Prisma; kata sandi di-hash dan session ditentukan server.
- Sejak penyesuaian yang disetujui 6 Desember 2026, guru dibuat oleh admin dan hanya memiliki formulir masuk; pendaftaran mandiri hanya siswa. Kode undangan lama tidak digunakan. PIN pengelola `123456` di browser dihilangkan.
- Siswa tidak menerima database siswa lain. Catatan dan refleksi pribadi tidak dikirim ke browser guru.
- Pesan konsultasi disimpan sebagai model terpisah sehingga balasan tidak menimpa rencana belajar siswa.
- Refleksi yang ditarik dari berbagi tidak lagi muncul di tampilan guru; salinan refleksi dalam pesan mengikuti penghapusan pesan/data.
- Tautan video contoh yang tidak relevan, dokumen placeholder, dan fungsi upload yang hanya membaca nama file dihapus. Materi tambahan memakai URL http/https yang divalidasi.
- Tombol pemulihan email yang berpura-pura berhasil diganti penjelasan bantuan akun.
- Perhitungan mingguan memakai tanggal tujuh hari terakhir, bukan seluruh tugas dan override skor simulasi.
- Tanggal mengikuti perangkat, sehingga tidak bergeser akibat penggunaan UTC di pagi hari WIB.
- Indikator penyimpanan dan pemeriksaan revisi mencegah kehilangan data diam-diam akibat jaringan atau tab lain.

## Batas implementasi

Versi ini merupakan prototipe tugas untuk satu sekolah. Guru BK yang diundang berbagi akses pendampingan di instalasi tersebut. Bukan sistem multi-sekolah, tidak memiliki audit log, unggah file, pengiriman email, push saat browser tertutup, atau video call terintegrasi. Pengingat jadwal siswa dan guru dicatat secara mandiri dan tidak membuat janji bersama secara otomatis. Sembilan panduan tersedia sebagai materi teks; video/dokumen tambahan perlu diisi guru dengan sumber yang sesuai.

Model `User.data` menyimpan rencana/catatan sebagai JSON tervalidasi untuk menjaga implementasi sederhana. Akun, session, kelas, dan pesan tetap memiliki tabel sendiri. Database lokal, tes, dan deploy memakai PostgreSQL dengan satu schema Prisma. Neon dapat digunakan saat deploy; tes memakai schema sementara yang terisolasi dari tabel aplikasi.

## Uji sesuai proposal

Uji fungsi otomatis memeriksa isolasi data antar siswa, pembatasan peran guru, kirim/balas pesan, penarikan berbagi, hapus data, konflik revisi, dan batas tanggal pencapaian. Uji browser memeriksa alur nyata dari dua sesi serta tampilan layar kecil.

Untuk tahap penelitian berikutnya, ikuti matriks hlm. 28: 1–2 ahli materi, 1–2 ahli media, dan sekitar 15–20 siswa untuk uji terbatas. Catat keterbacaan, navigasi, kesesuaian isi, etika, serta kendala penggunaan. Rumus pengolahan angket dan kategori kelayakan perlu digunakan sesuai instrumen yang disetujui dosen. Hasil uji fungsi teknis tidak digabungkan menjadi persentase efektivitas belajar.
