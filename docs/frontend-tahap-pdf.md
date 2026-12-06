# Frontend tahap kelengkapan PDF
> Integrasi backend telah dilaksanakan setelah tahap ini. Lihat [status integrasi terbaru](integrasi-backend.md).

Pekerjaan ini menambahkan antarmuka berdasarkan [audit 54 butir](audit-kesesuaian-pdf.md). **Backend, migrasi, dan data asli tidak diubah.** Halaman baru siap diperiksa melalui pratinjau dan telah memiliki pemanggilan layanan, tetapi layanan barunya masih perlu dibuat sesuai [kontrak API](kontrak-api-frontend.md).

## Mencoba tanpa database

Jalankan dari root repo frontend:

```powershell
npm.cmd run dev
```

Buka `http://localhost:5173/preview.html?role=admin`. Pilih **Admin**, **Guru BK**, atau **Siswa** melalui banner pratinjau. Semua data berlabel contoh, berada di memori, dan kembali ke awal ketika halaman dimuat ulang. Akun pratinjau: `admin@preview.test`, `guru@preview.test`, `siswa@preview.test`; kata sandi `preview123`. Akun tersebut tidak dibuat pada database dan tidak berlaku pada halaman aplikasi normal.

Entry `preview.html`/folder `dev/` dipakai saat development dan tidak masuk output build produksi. Halaman normal `/` tetap memakai backend sebenarnya. Pratinjau tidak memiliki fallback request ke backend asli. Ekspor Excel di pratinjau sengaja mengembalikan pesan belum tersedia; berkas nyata harus berasal dari layanan laporan.

## Yang berubah

| Kelompok audit                  | Frontend yang tersedia                                                                                                                                                                | Ketergantungan berikutnya                                                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| P01–P03, S01                    | Beranda/navigasi lama dipertahankan; hitungan pengingat tidak memasukkan jadwal berlalu/berbunyi.                                                                                     | Angka layanan tetap harus berasal dari backend.                                                                                      |
| P04, P08, E06                   | Halaman baru bilingual dan responsif; dialog mendukung fokus, Tab, dan Escape. Pesan umum fitur lama diterjemahkan.                                                                   | Audit seluruh teks/error layanan dan pengujian pembaca layar/perangkat tetap diperlukan; jangan mengklaim sertifikasi aksesibilitas. |
| P05–P07, A01                    | Login admin tanpa daftar publik; pilihan sekolah/kelas bersyarat untuk pendaftaran; NIP guru dan versi persetujuan. Guard navigasi tiga peran.                                        | Login/seed admin, pencatatan persetujuan, relasi sekolah, validasi dan otorisasi backend.                                            |
| S02–S04                         | Sembilan panduan dengan langkah, contoh, dan worksheet `.txt`; isian kebiasaan berversi saat capability aktif, saran refleksi.                                                        | Kelayakan materi perlu ahli. Video khusus belum disediakan dan bukan syarat setiap topik dalam PDF.                                  |
| S05–S08, S13                    | Target harian bertanggal, tujuh hari blok jam bebas, arsip evaluasi harian, edit tugas lama, urutan prioritas dengan tenggat sebagai pembanding, checklist sesuai rentang tujuh hari. | Penyimpanan target/evaluasi/blok baru memerlukan endpoint baru; data lama tetap memakai API lama.                                    |
| S09–S11                         | Timer dan capaian lama tetap ada; preferensi aktivasi alarm menjadi syarat loop. Definisi tujuh hari/menit kumulatif diperjelas.                                                      | Alarm tetap berbasis tab; tidak dapat dijanjikan berjalan seperti alarm bawaan saat browser tertutup.                                |
| S12, S14, G02–G03, G05–G06, G09 | Catatan, konsultasi, kelas, tindak lanjut, dan profil lama dipertahankan; retry konsultasi memperbarui pilihan lampiran.                                                              | Idempotensi dan penghapusan salinan memerlukan perbaikan backend.                                                                    |
| S15, G04                        | Halaman janji bersama: ajukan, setujui, jadwal ulang, batalkan, selesaikan; pengingat manual dipisah.                                                                                 | Relasi peserta, revision, isolasi, benturan waktu, dan sinkronisasi jadwal pada backend.                                             |
| G01, G07–G08                    | Kelola pertanyaan ID/EN, status/versi, rekap kelas/periode dengan keadaan kelompok terlalu kecil; angket proposal dipisah.                                                            | Pertanyaan/jawaban berversi, metode agregasi, izin dan batas kelompok server.                                                        |
| A02–A09, G10                    | Dasbor admin, siswa, CRUD pengguna/sekolah, filter/paginasi, laporan, aksi unduh XLSX, audit/detail, panduan dan catatan pemeriksaan.                                                 | Seluruh resource admin membutuhkan layanan/data nyata. Checklist tidak menghasilkan hasil penelitian otomatis.                       |
| A10, E01–E04                    | Filter sekolah dan antarmuka izin/privasi; cakupan penghapusan dinyatakan sesuai kemampuan layanan.                                                                                   | Isolasi sekolah dan penarikan salinan harus diwujudkan pada model/query backend, bukan pada filter frontend saja.                    |
| E05, R01–R04                    | Penjelasan batas alat bantu dan halaman catatan pemeriksaan.                                                                                                                          | Validasi ahli, uji siswa, instrumen/rumus final, dan bukti penelitian tetap pekerjaan penyusun.                                      |

## Struktur modul tambahan

```text
src/app/access.js                  # Peta halaman dan akses tiga peran
src/components/editor.js           # Dialog simpan: validasi, loading, error, pertahankan isian
src/components/resource-ui.js      # Form, tabel, notice, metric, label dua bahasa
src/services/resources.js          # Cache per akun, mutasi, retry, unduh file
src/features/admin/                # Ringkasan, pengguna, sekolah, laporan, audit, uji
src/features/learning/             # Target, jadwal fleksibel, evaluasi harian
src/features/questions/            # Pertanyaan, jawaban berversi, agregat kelas
src/features/appointments/         # Janji BK bersama
src/features/guides/guide-materials.js # Materi/worksheet sembilan topik
src/lib/planning.js                # Aturan urut tugas dan pengingat aktif
src/styles/management.css          # Tabel, filter, formulir, grafik, responsif
dev/                              # Transport sintetis dan entry pratinjau lokal
tests/frontend/                   # Tes perilaku browser tanpa database
```

Alur resource: router → renderer → `resource(path)` → loading → request → siap/gagal → render ulang. Mutasi form menggunakan `openEditor()` → validasi → `writeResource()` → sukses: tutup dialog dan buang cache; gagal: pertahankan isian dan tampilkan pesan. Endpoint baru tidak dicampur ke antrean `User.data` lama agar field tidak dibuang validasi backend lama.

## Pemeriksaan

```powershell
npm.cmd test
npm.cmd run test:frontend
npm.cmd run build
```

Skenario browser mencakup pengelolaan sekolah/pengguna, pencatatan uji dan audit, target/evaluasi/jadwal akhir pekan, pertanyaan dan izin agregasi, janji BK, kegagalan layanan, retry lampiran refleksi, unduh worksheet/Excel, serta kompatibilitas backend lama. Respons error yang keliru memakai HTTP 200 juga tidak dianggap simpan berhasil.

Tes frontend menggunakan Microsoft Edge dan port 5174, transport tiruan per tes, serta tidak memerlukan backend/PostgreSQL. Tes integrasi lama `npm.cmd run test:ui` tetap menggunakan backend khusus E2E seperti README. Keduanya menguji hal berbeda.

Gambar pemeriksaan memakai **data contoh berlabel**, bukan statistik pengguna: [ringkasan admin](pratinjau-frontend/01-admin-ringkasan.png), [pengguna](pratinjau-frontend/02-admin-pengguna.png), [rekap guru](pratinjau-frontend/03-guru-rekap.png), [target siswa](pratinjau-frontend/04-siswa-target.png), [admin di ponsel](pratinjau-frontend/05-admin-ponsel.png), dan [siswa di ponsel](pratinjau-frontend/06-siswa-ponsel.png).

Flowchart kini sudah diperbarui menjadi [tujuh alur](alur-aplikasi.md), termasuk admin, janji bersama dan privasi. Dokumen ini tetap mencatat tahap frontend awal; lihat [status terbaru](status-kebutuhan.md).

## Hasil pemeriksaan tahap ini

Pada 3 Desember 2026: 5 tes unit lulus, 9 skenario browser frontend lulus, dan build produksi lulus. Enam tangkapan layar desktop/ponsel diperiksa tanpa overflow halaman. Entry dan akun pratinjau tidak ditemukan dalam output produksi. Pengujian ini tidak menjalankan integrasi backend/PostgreSQL untuk endpoint baru; bagian tersebut tetap wajib pada tahap backend.
