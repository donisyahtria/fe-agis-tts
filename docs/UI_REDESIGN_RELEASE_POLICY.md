# Kebijakan preservasi versi dan release redesign

Berlaku sejak 7 Desember 2026 untuk seluruh phase redesign Time to Study.
Sumber otorisasi: instruksi pemilik aplikasi, **IMPORTANT — VERSION PRESERVATION & RELEASE POLICY**.

## Aturan wajib

1. `main` adalah versi production yang sudah live dan harus dipertahankan.
2. Seluruh pekerjaan redesign dilakukan pada `redesign/calm-productivity`. Jangan checkout, commit, push, atau merge ke `main` sebagai bagian dari implementasi redesign.
3. Jangan menghapus, memindahkan ref, atau menimpa branch backup `backup/ui-live-v1`.
4. Jangan melakukan force push atau rewrite Git history.
5. Jangan mengubah konfigurasi production deployment, termasuk domain, branch sumber, environment, dan integrasi deploy otomatisnya.
6. Jangan melakukan deployment redesign ke production tanpa persetujuan eksplisit pemilik aplikasi.
7. Perubahan source code hanya di frontend. Pertahankan kontrak backend, database, API, autentikasi, permission, timer, draft, revisi data, dan kedua model perencanaan.
8. Preview harus terpisah dari production. Ikuti [rencana preview](UI_REDESIGN_PREVIEW_DEPLOYMENT.md).
9. Dokumentasikan dan verifikasi jalur pemulihan sebelum final release. Ikuti [runbook rollback](UI_REDESIGN_ROLLBACK.md).
10. Persetujuan visual suatu phase hanya mengizinkan kelanjutan desain sesuai lingkup yang disetujui. **Persetujuan visual bukan persetujuan production release.**
11. Final release hanya boleh dilakukan setelah pemilik menyetujui seluruh hasil redesign dan memberikan izin production release secara eksplisit. Kebijakan ini tidak mengizinkan merge atau deployment secara otomatis setelah review.

Instruksi ini menjadi acuan untuk membaca dokumentasi phase dan panduan deployment existing. Langkah production pada `docs/deploy.md` tidak boleh dijalankan untuk menyiapkan preview redesign.

## Snapshot pemeriksaan read-only

| Hal yang diperiksa | Hasil pada 7 Desember 2026 |
| --- | --- |
| Branch frontend aktif | `redesign/calm-productivity` |
| HEAD redesign | `1ea601448911eeca4881f06e871fcadf8cc42e41`; perubahan Phase 06 masih berada di working tree saat pemeriksaan |
| Ref lokal `main` | `16264ffb4992637bf07178f15ebcfa13d020cf2e` |
| Ref remote-tracking `origin/main` | `16264ffb4992637bf07178f15ebcfa13d020cf2e` |
| `backup/ui-live-v1` | Belum ditemukan pada ref lokal dan remote-tracking yang tersedia; keadaan remote sebenarnya belum diverifikasi |
| Deployment production aktual | ID deployment, commit yang sedang melayani traffic, domain, dan environment belum diperiksa pada akun hosting |
| Konfigurasi production | Tidak diubah dalam pekerjaan pencatatan kebijakan ini |

Ref remote-tracking adalah snapshot lokal, bukan pembacaan remote terbaru. SHA `main` di atas bukan bukti commit yang sedang live dan tidak boleh digunakan sebagai dasar membuat ulang backup. Jangan membuat, menghapus, atau menunjuk ulang backup berdasarkan asumsi. Keberadaan serta target backup harus diverifikasi sebelum release bersama bukti deployment live.

Pembaruan pemeriksaan lokal pada Phase 07 (7 Desember 2026): `refs/heads/backup/ui-live-v1` kini tersedia dan menunjuk `16264ffb4992637bf07178f15ebcfa13d020cf2e`, sama dengan ref lokal `main`. Agen tidak membuat atau mengubah ref tersebut. Snapshot sebelumnya di atas dipertahankan sebagai catatan historis. Keadaan remote terbaru dan deployment yang benar-benar live tetap belum diverifikasi. Lihat [laporan Phase 07](UI_REDESIGN_PHASE_07.md).

## Gerbang final release

Semua butir berikut harus terpenuhi sebelum meminta persetujuan final release:

- Seluruh phase dalam lingkup redesign selesai dan hasil akhirnya direview pemilik.
- Commit kandidat tercatat pada branch redesign; tidak ada perubahan yang belum masuk kandidat.
- Regression test, production build, local release check, dan uji integrasi HTTPS pada preview terpisah lulus untuk kandidat tersebut.
- Tidak ada perubahan backend/database/API/auth atau konfigurasi production yang tidak diotorisasi.
- Domain preview, lingkungan data uji, dan bukti isolasinya tercatat.
- Deployment production sebelumnya beserta artefak rollback teridentifikasi dan tersedia; backup Git telah diverifikasi.
- Rencana release dan rollback konkret tersedia untuk disetujui pemilik. Bila rencana memerlukan tindakan pada `main` atau konfigurasi production, tindakan itu memerlukan otorisasi baru yang eksplisit.

## Catatan persetujuan final — belum diberikan

| Bukti persetujuan | Nilai |
| --- | --- |
| Pemilik / pemberi persetujuan | Belum diisi |
| Tanggal dan referensi instruksi eksplisit | Belum diisi |
| Seluruh hasil redesign disetujui | Belum diisi |
| SHA kandidat release dan URL preview | Belum diisi |
| Hasil pengujian kandidat | Belum diisi |
| Deployment production lama / artefak rollback | Belum diisi |
| Tindakan release yang diizinkan dan pelaksananya | Belum diisi |
| Kewenangan dan pemicu rollback | Belum diisi |

Status saat dokumen dibuat: **belum ada otorisasi production release; belum ada deployment redesign ke production yang dilakukan oleh agen.** Tidak ada checkout, commit, push, merge, penghapusan branch, atau rewrite history yang dilakukan dalam pekerjaan pencatatan kebijakan ini.

## Snapshot Phase 12 — 8 Desember 2026

Pemeriksaan baca-saja saat menyiapkan serah-terima lokal (lihat [laporan Phase 12](UI_REDESIGN_PHASE_12.md) dan [environment status](redesign-phase-12/environment-status.json)) memperbarui snapshot historis di atas:

| Hal yang diperiksa | Hasil 8 Desember 2026 |
| --- | --- |
| Branch frontend aktif | `redesign/calm-productivity` |
| Checkpoint source kandidat | `dd0a7aeca8b91d3001c8ddd56603816ca0ad3bcd`; remote branch redesign diverifikasi pada entry Phase 12 |
| Main lokal/remote dan backup lokal/remote | `16264ffb4992637bf07178f15ebcfa13d020cf2e`; ref tidak diubah |
| Working tree frontend saat penyerahan | Berisi dokumentasi dan tooling/evidence Phase 12 lokal yang belum di-commit; tidak ada perubahan source aplikasi |
| Backend lokal | Branch `main`, `dd34ec68a6d17572b3c530c6f9f33bac85b6441c`, clean; tidak disentuh |
| Domain production yang diperiksa | `https://timetostudy-olive.vercel.app` menjawab HTTP 200 untuk GET anonim; ini tidak membuktikan commit/deployment yang melayani traffic |
| Project/deployment hosting, live SHA, environment dan rollback artifact | Belum terverifikasi lewat dashboard/CLI; tetap menjadi pending check pemilik |
| Preview hosting | Belum dibuat/dideploy; tidak ada perubahan cloud atau konfigurasi production |

SHA `main` tidak diasumsikan sebagai source yang live. Tidak ada checkout/commit/push/merge, perubahan ref, konfigurasi production atau deployment oleh agen. Gerbang final release tetap sama; persetujuan production harus eksplisit dan terpisah.
