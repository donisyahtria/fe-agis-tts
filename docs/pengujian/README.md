# Paket pengujian dan penilaian

Disiapkan 4 Desember 2026. Paket ini menyediakan prosedur dan formulir, bukan hasil ahli atau hasil uji siswa yang dibuat-buat.

## Urutan penggunaan

1. Baca [status 54 kebutuhan](../status-kebutuhan.md) dan [keputusan terbuka](keputusan-terbuka.md).
2. Gunakan sekolah/akun uji terpisah. Jangan memakai data konsultasi siswa nyata untuk demonstrasi atau tangkapan layar.
3. Jalankan pemeriksaan otomatis menurut [hasil dan perintah verifikasi](hasil-verifikasi.md).
4. Buka [checklist manual CSV](checklist-manual.csv). Ada 38 skenario dengan ID kebutuhan, langkah dan hasil yang diharapkan. Semua hasil awal **Belum dijalankan**. Catat hasil aktual, penguji, tanggal dan bukti; gunakan Lulus / Lulus dengan catatan / Gagal sesuai kejadian sebenarnya.
5. Setelah kendala diperbaiki, ulangi skenario terkait dan catat pada [log revisi](log-revisi.csv). Jangan mengubah catatan gagal menjadi lulus tanpa bukti uji ulang.
6. Tinjau draf instrumen dengan dosen/pembimbing sebelum mengundang penilai atau siswa. Jalankan penelitian dengan tata cara dan persetujuan yang sesuai institusi, lalu simpan bukti terpisah dari repo publik.

## Formulir penelitian sesuai aspek Tabel 9 proposal

| Formulir kosong                        | Sasaran dalam proposal                                               | Template input                        |
| -------------------------------------- | -------------------------------------------------------------------- | ------------------------------------- |
| [Ahli materi BK](form-materi.pdf)      | 1–2 dosen/guru BK; isi, bahasa, etika                                | [CSV materi](template-materi.csv)     |
| [Ahli media](form-media.pdf)           | 1–2 ahli media/teknologi pendidikan; tampilan, navigasi, keterbacaan | [CSV media](template-media.csv)       |
| [Pengguna terbatas](form-pengguna.pdf) | Sekitar 15–20 siswa SMA X–XII; observasi dan keterterimaan           | [CSV pengguna](template-pengguna.csv) |

Butir dan label skala adalah **draf untuk ditinjau**, bukan instrumen yang sudah disahkan. Satu penilai/responden menggunakan satu kode pada seluruh butir formulirnya. Salin baris template untuk setiap kode, isi skor 1–4 dan komentar berdasarkan penilaian nyata. Skor kosong berarti belum dinilai, bukan nol. Catatan observasi menggunakan [template observasi](observasi-pengguna.csv).

## Mengolah skor nyata

Simpan isian nyata di folder `research-data/` pada repo frontend (diabaikan Git), misalnya `research-data/materi.csv`. File template kosong di docs aman untuk dibagikan; jangan menggantinya dengan identitas/hasil pribadi.

```powershell
node scripts/analyze-evaluation.mjs research-data/materi.csv --out research-data/ringkasan-materi.json
```

Script menghitung jumlah formulir lengkap/tidak lengkap, rata-rata tiap aspek, dan persentase **jumlah skor / skor maksimum × 100%** untuk formulir lengkap. Kolom yang wajib: participant_code, form, item_id, score; comment opsional secara analisis tetapi disediakan pada template. Jenis form: materi/media/pengguna. Duplikasi, ID yang tidak dikenal dan skor di luar 1–4 ditolak. Formulir tidak lengkap tidak masuk penyebut akhir. Ringkasan tidak menyertakan kode responden atau komentar.

Ini analisis deskriptif kelayakan/keterterimaan, bukan pengukuran efektivitas klinis. Jangan mencampurnya dengan frekuensi jawaban angket kebutuhan awal atau rekap habit pengguna. Kriteria kategori Tabel 10 dan kebijakan pembulatan perlu disepakati pembimbing; script sengaja tidak memberi kategori otomatis. Hasil tanpa respons berupa null, bukan 0% atau 100%.

## Pemeriksaan perangkat yang tetap diperlukan

Tes browser otomatis memakai Edge/Chromium desktop dan viewport ponsel. Ia tidak menggantikan perangkat Android/iOS nyata, pembaca layar, penilaian keterpahaman siswa, atau perilaku notifikasi di latar belakang. Periksa alarm pada tab aktif dengan izin diizinkan dan ditolak; jangan menjanjikan alarm ketika browser ditutup.

## Materi dan regenerasi

Sembilan topik mempunyai ilustrasi dan lembar PDF ID/EN di `public/materi/`, dipakai langsung modal panduan. Buku lengkap: [Indonesia](../../public/materi/time-to-study-latihan-id.pdf), [English](../../public/materi/time-to-study-latihan-en.pdf). Isi perlu dinilai ahli sebelum disebut layak. Tautan video tambahan dapat dikurasi guru; paket ini tidak memakai tautan video contoh palsu.

`npm.cmd run docs:build` menghasilkan ulang tujuh diagram, seluruh materi PDF/SVG dan formulir kosong dari sumber yang ada di scripts/ serta src/features/guides/. Regenerasi tidak menyentuh data siswa atau hasil penelitian pada research-data/.
