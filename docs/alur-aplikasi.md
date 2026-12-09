# Alur aplikasi Time to Study

Diperbarui 4 Desember 2026 berdasarkan implementasi frontend dan backend PostgreSQL. Ada tiga peran akun: **siswa, guru BK, dan admin pusat**, serta pengunjung tanpa akun. Diagram ini menggantikan diagram empat halaman sebelumnya.

Unduh [PDF tujuh halaman](diagram-alur/alur-aplikasi-time-to-study.pdf). Gambar PNG dapat dimasukkan ke laporan; SVG tetap tajam saat diperbesar; sumber Graphviz DOT dapat disunting.

| Alur                         | Gambar                                           | Vektor                                           | Sumber                                                  |
| ---------------------------- | ------------------------------------------------ | ------------------------------------------------ | ------------------------------------------------------- |
| 01 · Pengunjung              | [PNG](diagram-alur/01-pengunjung.png)            | [SVG](diagram-alur/01-pengunjung.svg)            | [DOT](diagram-alur/sumber/01-pengunjung.dot)            |
| 02 · Siswa                   | [PNG](diagram-alur/02-siswa.png)                 | [SVG](diagram-alur/02-siswa.svg)                 | [DOT](diagram-alur/sumber/02-siswa.dot)                 |
| 03 · Guru BK                 | [PNG](diagram-alur/03-guru-bk.png)               | [SVG](diagram-alur/03-guru-bk.svg)               | [DOT](diagram-alur/sumber/03-guru-bk.dot)               |
| 04 · Konsultasi siswa–guru   | [PNG](diagram-alur/04-konsultasi-siswa-guru.png) | [SVG](diagram-alur/04-konsultasi-siswa-guru.svg) | [DOT](diagram-alur/sumber/04-konsultasi-siswa-guru.dot) |
| 05 · Admin Pusat             | [PNG](diagram-alur/05-admin-pusat.png)           | [SVG](diagram-alur/05-admin-pusat.svg)           | [DOT](diagram-alur/sumber/05-admin-pusat.dot)           |
| 06 · Janji BK bersama        | [PNG](diagram-alur/06-jadwal-bk.png)             | [SVG](diagram-alur/06-jadwal-bk.svg)             | [DOT](diagram-alur/sumber/06-jadwal-bk.dot)             |
| 07 · Privasi dan rekap kelas | [PNG](diagram-alur/07-privasi-dan-rekap.png)     | [SVG](diagram-alur/07-privasi-dan-rekap.svg)     | [DOT](diagram-alur/sumber/07-privasi-dan-rekap.dot)     |

![Pratinjau tujuh alur](diagram-alur/00-pratinjau.png)

## Cara membaca

Ikuti panah; oval adalah awal/akhir, kotak adalah tindakan, dan belah ketupat adalah keputusan. Tabel fitur adalah pilihan menu, bukan rangkaian yang harus dikerjakan berurutan. Perubahan harus berhasil disimpan; konflik versi meminta pengguna memperbarui data sebelum melanjutkan.

## Pengunjung dan autentikasi

Panduan, ilustrasi, dan lembar latihan dapat dibaca tanpa akun. Sejak penyesuaian 6 Desember 2026, pengunjung menekan Login pada navbar lalu memilih Siswa atau Guru BK melalui popup. Admin membuka `/admin/login` langsung; diagram diperbarui pada 7 Desember 2026 dengan kredit pembuat dan jalur admin melalui URL; admin tidak ditampilkan di navbar/popup. Pendaftaran siswa memerlukan sekolah aktif, kelas terbuka, dan persetujuan. Sejak penyesuaian 6 Desember 2026, akun guru dibuat oleh admin melalui Pengguna → Tambah pengguna → Guru BK; guru hanya masuk dengan email/password yang diberikan admin. Pendaftaran guru lewat API publik juga ditutup meskipun membawa kode undangan lama. Admin tetap dapat membuat akun siswa bila diperlukan. Diagram PDF/SVG keluaran terbaru sudah memperlihatkan akun guru dibuat oleh admin. Admin hanya masuk dengan akun yang dibuat melalui bootstrap backend atau admin lain; tidak ada pendaftaran admin publik.

Session diperiksa setiap request. Akun/sekolah yang dinonaktifkan tidak memperoleh akses. Pilihan kelas saat pendaftaran mengikuti kelas terbuka dari sekolah yang tersedia; daftar kelas tidak di-hardcode pada frontend. Admin dapat mengelola metadata lintas sekolah; guru dan siswa terikat sekolahnya.

## Siswa

Siswa mengenali kebiasaan melalui pertanyaan versi aktif, menyusun tugas dan prioritas, membuat target harian serta blok waktu tujuh hari, memakai timer, mengevaluasi hasil, dan menulis rangkuman/refleksi. Izin guru membaca isi refleksi berbeda dari izin agregasi. Jika pertanyaan berubah, jawaban sebelumnya ditampilkan dengan teks aslinya, terpisah dari isian versi baru.

Konsultasi dan janji bersama mempunyai alur tersendiri. Halaman Privasi menampilkan riwayat izin dan cakupan penghapusan. Data pribadi tidak disalin ke daftar admin atau dikirim utuh kepada guru.

## Guru BK

Guru mengelola kelas, tips, pertanyaan berversi, dan tindak lanjut di sekolahnya. Panduan Belajar tidak tersedia di workspace Guru BK; Kelola Konten, materi admin, dan panduan siswa/publik tetap terpisah. Inbox berisi pesan yang ditujukan kepada guru aktif tersebut serta pesan legacy tanpa penerima khusus yang tetap mengikuti akses sekolah. Akses janji bersama dibatasi pada guru peserta. Pengingat manual tetap catatan bersama guru sekolah dan berbeda dari janji siswa–guru. Dasbor menghitung janji berstatus pending/confirmed sebagai janji aktif.

Rekap kelas memakai respons habit yang mengizinkan agregasi, sekolah/kelas/periode yang sesuai dan versi aktif yang sama. Minimum lima responden berlaku per kelompok dan pertanyaan. Metode ini eksploratif, bukan diagnosis atau instrumen yang sudah divalidasi ahli. Angket Proposal adalah data penelitian awal yang ditampilkan terpisah, bukan aktivitas pengguna aplikasi.

## Admin Pusat

Admin menambah sekolah dan akun, menelusuri siswa, memfilter ringkasan/laporan, mengunduh XLSX, memeriksa audit, dan mencatat pemeriksaan produk. Endpoint admin tidak memberikan isi konsultasi, catatan pribadi, atau jawaban individu. Admin terakhir dilindungi; pindah peran/sekolah akun yang mempunyai data ditolak agar tidak memindahkan data privat tanpa prosedur.

Menu **Kelola Materi** memungkinkan admin memilih sekolah dan topik, lalu menambah/edit/hapus tautan PDF/dokumen, video atau catatan pendamping. Guru/siswa membaca hasilnya melalui Panduan setelah memuat ulang data. API memeriksa peran admin dan revisi sekolah; materi lama tetap memakai penyimpanan yang sama. Diagram sebelumnya perlu dibaca dengan penyesuaian pemilik materi ini.

Kategori konsultasi mendesak belum memiliki definisi resmi pada proposal. Kartu tersebut tidak membuat angka dari isi pesan. Checklist produk menyimpan catatan pemeriksaan nyata, bukan menghasilkan hasil ahli otomatis.

## Konsultasi dan janji BK

Siswa memilih Guru BK aktif dari roster sekolah lalu mengirim pesan dengan lampiran refleksi opsional. Server memvalidasi penerima; retry dengan ID dan payload sama memakai hasil sebelumnya, sedangkan payload berbeda dengan ID sama ditolak. Riwayat menampilkan penerima dari server. Guru tujuan membaca, mengubah status, dan membalas; pesan legacy tanpa penerima khusus tetap mengikuti akses sekolah yang sudah berlaku. Siswa memilih **Perbarui data** untuk mengambil balasan terkini. Konsultasi bukan live chat; satu pesan memiliki satu balasan terkini.

Janji dimulai sebagai pending. Peserta aktif harus berasal dari sekolah sama; waktu mengikuti zona sekolah dan slot 30 menit diperiksa dari benturan, termasuk lintas tengah malam. Hanya guru peserta dapat mengonfirmasi/menyelesaikan; perubahan detail kembali pending. Completed/cancelled menutup janji. Tautan pertemuan hanya URL; aplikasi tidak menyediakan video call sendiri.

Janji bersama belum otomatis membuat alarm. Pengingat siswa/guru harus dicatat terpisah pada fitur pengingat manual. Blok waktu tujuh hari juga belum dibaca oleh pemeriksa alarm; alarm yang berjalan saat ini berasal dari tugas, timer dan pengingat manual, selama tab browser dapat menjalankan JavaScript.

## Privasi dan batas perilaku

- Menarik berbagi refleksi utama menarik kutipan otomatis yang tertaut pada sumber tersebut. Lampiran pada pesan mempunyai izin terpisah dan tetap ada sampai pesan/data dihapus.
- Hapus data belajar mengosongkan data belajar lama/baru, jawaban, pesan/lampiran, janji siswa dan kutipan otomatis yang dikenali. Akun, session, metadata audit, dan riwayat izin tetap ada.
- Salinan manual guru, salinan legacy yang tidak dikenali, dan salinan di luar aplikasi tidak dapat ditarik otomatis. Halaman Privasi tidak menjanjikan sebaliknya.
- Alarm memerlukan izin yang sesuai dan tab aktif. Ini bukan pengingat yang dijamin bekerja saat browser/ponsel ditutup.
- Penilaian ahli, penerimaan siswa dan koneksi deployment produksi memerlukan bukti tersendiri.

## Menghasilkan ulang gambar dan materi

Dari repo frontend: `npm.cmd run docs:build`. Script `scripts/flowcharts.mjs` menyimpan definisi alur; `scripts/build-docs.mjs` merender DOT/SVG/PNG/PDF serta materi. Pada Windows gunakan Microsoft Edge yang tersedia. Pada sistem lain instal browser Chromium Playwright terlebih dahulu. Generator tidak mengubah database.

Status tiap kebutuhan ada pada [matriks terbaru](status-kebutuhan.md), dan langkah pemeriksaan pada [panduan uji](pengujian/README.md).

## Atribusi dan lingkup penggunaan

Semua halaman menampilkan kredit Doni Syahtria dan Asyura Nur Agisha melalui footer bersama. `/tentang-karya` dan `/ketentuan-penggunaan` dapat dibuka langsung, direfresh dan dibaca dalam ID/EN, termasuk saat session masih aktif. Identitas dokumen bersumber dari `src/content/work-identity.js`; proposal referensi tidak dimodifikasi. Lihat [paket penyerahan](penyerahan/README.md).
