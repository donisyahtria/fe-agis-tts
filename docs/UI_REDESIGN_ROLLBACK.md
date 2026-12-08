# Runbook rollback frontend redesign

Mengikuti [kebijakan preservasi versi dan release](UI_REDESIGN_RELEASE_POLICY.md). Runbook harus dilengkapi serta diverifikasi sebelum final release. Dokumen ini tidak memberikan izin deployment, perubahan traffic, atau tindakan terhadap `main`.

## Bukti yang harus dicatat sebelum release

| Informasi | Status awal |
| --- | --- |
| Domain dan proyek production aktual | Belum diverifikasi pada akun hosting |
| ID/URL deployment frontend yang saat ini live | Belum diverifikasi |
| SHA sumber deployment live | Belum diverifikasi; ref lokal `main` bukan bukti deployment live |
| Artefak deployment live yang dapat dipulihkan | Belum diverifikasi ketersediaan dan retensinya |
| Ref serta target `backup/ui-live-v1` | Belum ditemukan pada ref lokal/remote-tracking yang tersedia; perlu verifikasi remote read-only |
| Kontrak environment dan backend yang kompatibel | Perlu dicatat tanpa nilai rahasia |
| ID/URL/SHA kandidat redesign | Belum ditetapkan |
| Pelaksana, pemilik keputusan, dan kanal koordinasi | Belum ditetapkan |
| Pemicu rollback dan kewenangan pelaksana | Memerlukan persetujuan eksplisit dalam rencana final release |

Jangan menganggap rollback siap sampai deployment lama benar-benar tersedia untuk dipulihkan. Verifikasi artefak pada lingkungan uji terpisah sebelum release bila akses dan otorisasi tersedia. Jangan membuat ulang atau memindahkan backup berdasarkan perkiraan commit.

## Pemicu yang diusulkan untuk disetujui pemilik

- Login/logout atau permission gagal pada role yang sebelumnya bekerja.
- Penyimpanan, sinkronisasi, draft, timer, revisi data, atau salah satu model perencanaan mengalami regresi kritis.
- Route utama, aset, atau `/api` gagal dan menghambat penggunaan normal.
- Ada kendala aksesibilitas atau layout yang menghalangi fungsi utama dan tidak dapat segera ditangani.

Temuan data atau permission harus dievaluasi bersama pemilik; rollback frontend tidak memperbaiki data yang sudah berubah. Catat bukti tanpa menyalin data pribadi siswa ke log review.

## Prosedur ketika rollback telah diotorisasi

1. Catat gejala, waktu, deployment aktif, dampak, serta bukti yang aman. Pastikan keputusan dan pelaksana sesuai kewenangan rollback yang disetujui pemilik. Jika belum ada kewenangan tersebut, minta persetujuan eksplisit sebelum mengubah production.
2. Hentikan promosi kandidat berikutnya dalam proses release. Jangan mengubah integrasi atau konfigurasi production di luar tindakan pemulihan yang diotorisasi.
3. Verifikasi kembali ID deployment frontend lama dari catatan sebelum release, ketersediaan artefak, dan kecocokan kontrak backend/environment yang tetap. Jangan memilih target hanya dari nama branch.
4. Pulihkan deployment frontend lama yang sudah disetujui melalui mekanisme pemulihan hosting, sesuai tindakan yang secara eksplisit diotorisasi. Jangan menjalankan checkout `main`, reset, rebase, force push, atau rewrite history untuk melakukan pemulihan.
5. Periksa HTTPS/domain, route publik, aset, dan health/API read-only. Uji login/logout serta alur utama dengan akun uji yang telah diotorisasi pada lingkungan tersebut. Jangan membuat akun/data production baru atau menjalankan tes yang menulis database tanpa otorisasi.
6. Pastikan versi live kembali sesuai ID deployment lama dan pemilik mengonfirmasi fungsi pulih. Catat waktu pemulihan, hasil pemeriksaan, dan masalah tersisa.
7. Lakukan diagnosis/perbaikan selanjutnya di branch redesign dan preview terpisah. Rilis ulang memerlukan pengujian serta persetujuan baru.

Jika artefak lama tidak tersedia, berhenti sebelum tindakan improvisasi terhadap production. Susun opsi pemulihan konkret dari sumber yang sudah diverifikasi dan minta persetujuan pemilik. Branch backup tidak boleh dihapus atau ditimpa untuk mengatasi keadaan ini.

## Batas rollback

Redesign frontend ini tidak membawa migrasi database atau perubahan kontrak backend. Rollback yang direncanakan mengembalikan artefak frontend saja; jangan melakukan restore database, migrasi balik, perubahan autentikasi, atau perubahan backend sebagai langkah otomatis. Pertahankan data dan konfigurasi live.

## Catatan pelaksanaan — belum ada rollback

| Catatan | Nilai |
| --- | --- |
| Referensi persetujuan dan pelaksana | Belum diisi |
| Insiden / pemicu dan waktu keputusan | Belum diisi |
| Deployment sebelum / sesudah pemulihan | Belum diisi |
| Waktu mulai / selesai dan dampak | Belum diisi |
| Hasil verifikasi dan konfirmasi pemilik | Belum diisi |
| Tindak lanjut di branch redesign | Belum diisi |

## Snapshot bukti Phase 12 — 8 Desember 2026

| Informasi | Hasil terbaru |
| --- | --- |
| Main dan `backup/ui-live-v1` lokal/remote | Keduanya diverifikasi menunjuk `16264ffb4992637bf07178f15ebcfa13d020cf2e`; tidak diubah |
| Checkpoint source redesign | `dd0a7aeca8b91d3001c8ddd56603816ca0ad3bcd` (`dd0a7ae`), remote diverifikasi saat entry |
| Production domain | GET anonim HTTP 200; live deployment ID/source SHA dan project belum dibuktikan |
| Artefak live/retensi hosting | Belum diverifikasi; ketersediaan rollback artifact belum dibuktikan |
| Rehearsal rollback hosted | Belum dilakukan |
| Database/API/backend compatibility | Tidak ada perubahan backend/database/API atau schema migration pada redesign; backend lokal clean di `dd34ec68a6d17572b3c530c6f9f33bac85b6441c` |

Karena deployment live dan artefaknya belum teridentifikasi, **rollback source terjaga, tetapi rollback hosting belum READY**. Snapshot ini tidak mengubah syarat runbook di atas dan bukan izin untuk menguji atau mengubah production.
