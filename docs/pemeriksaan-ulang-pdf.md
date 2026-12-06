# Pemeriksaan ulang proposal dan kesiapan tugas kuliah

Tanggal: **4 Desember 2026**. Penilaian: aplikasi sudah memiliki cakupan prototipe yang memadai untuk didemonstrasikan sebagai tugas kuliah, tetapi **belum memenuhi seluruh perilaku dalam PDF dan belum menyelesaikan penelitian yang direncanakan**. Ini penilaian teknis terhadap artefak yang tersedia; nilai tugas tetap mengikuti rubrik dosen yang belum diberikan.

## Sumber dan cara pemeriksaan

Sumber kebutuhan adalah [proposal asli](<references/New_Revisi_Proposal_ASYURA NUR AGISHA_UTS_PTBK.pdf>), 40 halaman. Salinan di root `docs/references/` identik dengan salinan repo frontend: SHA-256 `dae543b321e673eb9a3f7100bb450edb16c0ca37a8e3b297fc40f27377ef607b`. PDF lain dalam repo merupakan diagram, latihan atau formulir yang dihasilkan dari pekerjaan ini; bukan proposal tambahan yang menetapkan kebutuhan baru.

Teks seluruh halaman diekstrak ulang dari berkas saat ini. Hasilnya sama dengan ekstraksi sebelumnya setelah normalisasi whitespace. Tabel serta gambar PDF 29–32 dibaca kembali secara visual; gambar memuat kebutuhan yang tidak lengkap jika hanya membaca tabel fitur. Pembacaan kode mencakup router/navigasi tiga peran, resource frontend, service API, middleware session, Prisma, instrumen dan tes. Dokumen status lama tidak dipakai sebagai bukti tunggal.

Nomor **PDF** di bawah adalah urutan halaman berkas; nomor cetak isi utama lima halaman lebih kecil.

| Halaman PDF | Bagian yang diperiksa | Hasil pencocokan saat ini |
| --- | --- | --- |
| 1–5 | Identitas, daftar isi/tabel/gambar | Dokumen adalah proposal UTS; daftar gambar juga mencantumkan admin. Tidak menambah fitur baru di luar isi. |
| 6–10 | Kebutuhan awal dan masalah belajar | Materi, jadwal, prioritas, fokus dan refleksi menjawab masalah yang disebutkan. Statistik awal dipisahkan dari respons pengguna aplikasi. |
| 11–12 | Tujuan dan spesifikasi | Sasaran SMA X–XII, guru pendamping, batas strategi belajar dan prototipe tersedia. Kelayakan belum terbukti melalui penelitian. |
| 13–20 | Teori dan siklus self-management | Kenali kebiasaan, target harian, tugas bertenggat, checklist, timer dan evaluasi harian tersedia. Sambungan blok waktu ke alarm belum ada. |
| 20–23 | Etika | Izin, akses per peran/sekolah, agregasi dan hapus data tersedia dengan batas yang dijelaskan. Penilaian aksesibilitas serta prosedur retensi tetap memerlukan manusia/institusi. |
| 24–26 | ADDIE dan pengembangan | Artefak desain, prototipe dan instrumen tersedia. Wawancara, telaah dosen dan evaluasi berdasarkan pengguna nyata belum dibuktikan. |
| 26–28 | Tabel 6, 7 dan 8 | Kategori fitur inti dan seluruh sembilan topik tersedia. Bahasa Inggris belum menyeluruh; lihat temuan F03. |
| 29 | Alur lintas tiga peran | Siswa, guru, admin, sekolah mitra, kelola pertanyaan, rekap kelas, laporan dan audit ada. Pengingat masih terpisah dari janji. |
| 30–31 | Wireframe publik, siswa dan guru | Struktur fitur, menu, capaian dan pendampingan tersedia. Rekap kelas memakai metode eksploratif; angka contoh wireframe tidak disalin sebagai hasil aplikasi. |
| 32 | Wireframe admin | Sekolah/pengguna, filter, aktivitas, status, laporan Excel dan audit tersedia. KPI mendesak belum dihitung. Bentuk grafik/tata letak tidak disalin persis karena ini wireframe konsep. |
| 33–35 | Rencana uji, analisis dan jadwal | Formulir draf, CSV, analisis per aspek dan checklist tersedia. Uji ahli, sekitar 15–20 siswa dan laporan hasil nyata belum dilaksanakan; kategori kelayakan belum otomatis ditetapkan. |
| 36–37 | Daftar pustaka | Rujukan dalam proposal, bukan bukti materi baru telah divalidasi. Kebenaran seluruh publikasi yang dikutip tidak diaudit sebagai kajian pustaka eksternal. |
| 38–39 | Lampiran angket awal | Terdapat konflik dengan Tabel 1: 19 versus 20 butir, 80% versus 86,7% ketertarikan, serta sampel 12 SMA + 3 SMK. Harus diselesaikan penyusun pada dokumen penelitian. |
| 40 | Halaman penutup | Tidak menambah kebutuhan. |

## Temuan yang membuat klaim 100% belum tepat

### F01 — Klasifikasi permintaan mendesak belum ada (A02)

**Sumber:** kartu Mendesak pada wireframe admin, PDF 32. Pada `backend/src/services/admin.service.js`, `summary()` mengembalikan `urgentRequests: null`. Frontend `src/features/admin/admin-pages.js` menampilkan keterangan belum ada definisi klasifikasi. Ini pelaporan yang jujur, tetapi fungsi KPI tersebut belum selesai.

**Tindakan:** tetapkan definisi prioritas administratif dan siapa yang menandai, lalu implementasikan penandaan manual beserta hitungannya. Proposal tidak memberikan aturan untuk klasifikasi otomatis atau diagnosis. Jangan mengisi angka nol agar kartu terlihat selesai.

### F02 — Alarm belum tersambung ke blok jadwal dan janji bersama (S10, S15; terkait S06/G04)

**Sumber:** PDF 17 menyebut jadwal dengan pemberitahuan waktu belajar/istirahat; PDF 29–31 menyebut BK daring dan pengingat. `src/features/reminders/reminders.js:startReminders()` hanya membaca `tasks`, `bkReminders` dan `guruReminders`. Tidak ada pembacaan `scheduleBlocks` atau resource `/appointments` pada pemeriksa alarm.

`src/features/learning/learning.js` menyimpan blok tujuh hari melalui `/student/schedule-blocks`. `src/features/appointments/appointments.js` dan `backend/src/services/appointments.service.js` menyimpan janji, memeriksa peserta/revisi/benturan, tetapi tidak membuat atau menyinkronkan pengingat manual.

**Akibat:** menyimpan blok belajar pukul tertentu atau menyetujui janji BK belum otomatis menjadwalkan bunyi alarm. Pengguna perlu membuat pengingat terpisah. Alarm tugas dan timer yang sudah ada tetap berfungsi menurut implementasinya; tes booking yang lulus tidak membuktikan integrasi alarm.

**Tindakan:** hubungkan jadwal belajar serta janji yang disepakati ke alarm berbasis tab, termasuk saat waktu berubah atau janji dibatalkan. Batas alarm saat browser ditutup tetap harus dijelaskan. Push latar belakang, aplikasi Android dan integrasi video call tidak diwajibkan secara eksplisit oleh PDF.

### F03 — Terjemahan antarmuka belum menyeluruh (P04)

**Sumber:** Tabel 8 PDF 28 menetapkan pergantian bahasa antarmuka ID/EN. Kerangka, formulir utama, sembilan materi dan unduhan tersedia dua bahasa, tetapi masih ada teks aplikasi yang tidak mengikuti pilihan EN:

- `src/features/reminders/reminders.js`: tombol dialog `OK, Mengerti`.
- `src/features/planner/planner.js`: toast `Alarm berbunyi!` dan `Mantap!`.
- `src/features/admin/admin-pages.js`: `requestsByStatus` merender label `Baru`, `Diproses`, `Selesai` langsung dari API.
- Grid lama pada planner memetakan opsi Inggris dengan key `?`, sementara opsi kosong sebenarnya memakai karakter `—`; label kosong itu dapat menjadi `undefined` pada EN.

Ini contoh terkonfirmasi melalui jalur kode, bukan inventaris lengkap setiap kalimat. Teks bebas yang ditulis guru/siswa tidak harus diterjemahkan otomatis.

**Tindakan:** rapikan teks aplikasi yang tersisa dan periksa seluruh perjalanan tiga peran pada EN, termasuk dialog, keadaan kosong, status dan pesan gagal. Tes materi dua bahasa yang lulus tidak menjamin semua dialog aplikasi sudah diterjemahkan.

### F04 — Metode rekap kelas merupakan keputusan implementasi (G01, G08)

`backend/src/services/questions.service.js:classNeeds()` menghitung persentase jawaban habit 1–2 pada versi sama dengan izin agregasi dan minimum lima respons. Ini menghasilkan data nyata dan membatasi kelompok kecil. Namun, proposal hanya menggambarkan tema hambatan; tidak menetapkan instrumen/rubrik yang menyatakan metode ini sudah sah untuk mengukur kebutuhan kelas.

**Tindakan:** pembimbing menelaah istilah, pertanyaan, arah skor dan metode. Fitur dapat dijelaskan sebagai rekap eksploratif; jangan menyamakannya dengan hasil validasi ahli atau angket kebutuhan awal 20 butir.

### F05 — Bukti pelaksanaan penelitian dan uji manual belum ada (R01–R04, E06)

PDF 25–26 dan 33–35 merencanakan wawancara/telaah, uji fungsi, 1–2 ahli materi, 1–2 ahli media, serta sekitar 15–20 siswa SMA X–XII. Paket [pengujian](pengujian/README.md) berisi formulir draf dan checklist 38 skenario yang belum diisi. Script `scripts/analyze-evaluation.mjs` sudah menghitung skor/mean/persentase per aspek; kategori Tabel 10 tidak diberikan otomatis karena aturan pembulatan perlu ditetapkan. Tidak ada skor nyata yang boleh disimpulkan dari template kosong.

**Tindakan:** pelaksanaan mengikuti tahap dan rubrik tugas. Untuk demonstrasi prototipe, jelaskan validasi sebagai rencana yang belum dijalankan. Untuk laporan pengembangan lengkap, kumpulkan penilaian nyata, observasi dan log revisi. Pemeriksaan perangkat nyata/pembaca layar tidak digantikan viewport ponsel otomatis.

### F06 — Isian pencarian admin dapat terhapus ketika resource lain selesai dimuat (A04, A06)

**Bukti:** pengujian penuh `npm.cmd run test:frontend` gagal pada skenario admin menambah sekolah/pengguna lalu mencari `baru@preview.test`: tabel masih memuat admin setelah Terapkan. Percobaan terpisah memakai transport contoh menahan respons GET `/admin/schools`, menunggu daftar pengguna tampil, mengisi pencarian `siswa@preview.test`, lalu melepas respons sekolah. Nilai input berubah dari teks tersebut menjadi kosong. Percobaan tidak memakai akun/database nyata.

**Penyebab:** `src/services/resources.js` menggambar ulang halaman ketika setiap resource selesai. `src/features/admin/admin-pages.js:filterForm()` mengambil nilai dari `adminFilters`, yang baru diperbarui saat submit; ketikan yang belum diterapkan tidak dipertahankan saat render. Halaman Data Siswa memakai renderer/filter yang sama, sehingga jalur itu juga terdampak menurut pembacaan kode. Reproduksi langsung dilakukan pada halaman Manajemen Pengguna.

**Tindakan:** pertahankan draft filter saat respons resource lain datang, lalu ulangi tes dengan respons tertunda. Menambah waktu tunggu pada tes saja tidak menyelesaikan perilaku pengguna yang kehilangan ketikan.

## Kerapian yang perlu diperhatikan untuk presentasi

Ada grid jadwal lama lima hari di Perencana & Alarm dan blok tujuh hari di Target Harian. Keduanya memakai penyimpanan terpisah dan tidak otomatis saling mengisi. Ini tidak menghilangkan kemampuan membuat jadwal tujuh hari, tetapi berpotensi membingungkan saat demo. Penyederhanaan ke satu jalur jadwal layak diprioritaskan setelah integrasi alarm.

Keterangan lama bahwa tugas hanya bisa diubah dengan hapus/tambah ternyata sudah tidak tepat: `src/features/planner/planner.js:editTask()` tersedia. [Matriks status](status-kebutuhan.md) dikoreksi. README yang masih menyebut backend belum ada dan satu sekolah per instalasi juga diperbarui; dokumen tahap lama diberi konteks historis.

## Verifikasi pada pemeriksaan ulang ini

- Backend PostgreSQL: **11/11 tes lulus** melalui `npm.cmd test`; memakai schema sementara, tidak mereset tabel aplikasi pengguna.
- Unit frontend: **8/8 tes lulus** melalui `npm.cmd test`.
- Browser frontend: pengujian penuh **14 lulus, 1 gagal dari 15 skenario**. Skenario gagal adalah pencarian admin (F06), dikonfirmasi dengan reproduksi respons sekolah tertunda. Transport fixture tidak menjadi bukti koneksi database atau uji manusia.
- Dua alur browser dengan PostgreSQL nyata sudah lulus pada pelaksanaan sebelumnya, sesuai [hasil verifikasi](pengujian/hasil-verifikasi.md); tidak diklaim dijalankan ulang pada audit ini.

Tes yang ada belum memeriksa sambungan jadwal/booking ke alarm serta seluruh teks EN. Karena itu bagian tes yang lulus dan temuan F02/F03 dapat terjadi bersamaan. Audit ini mengubah dokumentasi status, bukan memperbaiki fitur atau mengisi hasil penelitian. Hasil browser sebelumnya pada dokumen verifikasi adalah riwayat eksekusi, bukan pengganti hasil gagal yang ditemukan ulang di sini.

Catatan eksekusi: kelima belas skenario browser sudah mengeluarkan hasil masing-masing, tetapi proses runner tertahan saat penutupan tanpa ringkasan akhir. Proses dihentikan setelah seluruh hasil tersebut tercatat; tidak ada klaim bahwa runner selesai normal atau bahwa tes gagal sudah diperbaiki.

Deployment cloud belum dilakukan. Ia diperlukan jika tugas harus diakses melalui tautan publik; PDF tidak menetapkan merek hosting tertentu. Konfigurasi siap diuji setelah tujuan hosting/database tersedia, bukan bukti bahwa login HTTPS/cloud sudah lulus.

## Urutan penyelesaian yang disarankan

1. Selesaikan F02, F03 dan F06, lalu uji alur terkait. Ini kekurangan perilaku yang dapat langsung dibuktikan.
2. Tetapkan aturan sederhana F01 dan telaah F04 bersama penyusun/pembimbing.
3. Jalankan checklist manual dan perbaiki temuan sebelum demonstrasi.
4. Siapkan akun uji tiga peran, satu skenario demo siswa → guru → admin dan tautan publik jika diminta tugas.
5. Laksanakan F05 sesuai tahap penelitian yang memang diminta dosen; simpan bukti dan hasil nyata.

Untuk tugas kuliah, fokus berikutnya adalah menutup selisih dan membuat alur mudah diterangkan. Penambahan fitur baru di luar proposal belum diperlukan untuk memperkuat hasil ini.
