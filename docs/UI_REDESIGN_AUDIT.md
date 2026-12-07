# Audit UI/UX Time to Study — Calm Productivity

Tanggal: 7 Desember 2026 (Asia/Jakarta). Tahap: **1 — Audit & Discovery**.

Master brief: [TIME_TO_STUDY_UI_REDESIGN.md](TIME_TO_STUDY_UI_REDESIGN.md). Pendamping: [rencana implementasi](UI_REDESIGN_IMPLEMENTATION_PLAN.md) dan [checklist](UI_REDESIGN_CHECKLIST.md).

## 1. Ringkasan dan batas audit

Frontend layak diredesign secara bertahap tanpa mengganti framework atau kontrak layanan. Perubahan perlu mencakup struktur informasi, navigasi mobile, hierarki tindakan, formulir, keterbacaan, dan seluruh state interaksi; mengganti token warna saja tidak cukup.

- Branch terverifikasi: `redesign/calm-productivity`, HEAD `b113241` (`docs: add Calm Productivity redesign brief`). Working tree frontend bersih sebelum audit.
- Seluruh tujuh bagian master brief sudah dibaca. Tidak ditemukan `AGENTS.md` pada direktori workspace/ancestor yang diperiksa maupun di frontend di luar dependency.
- Inventaris: **38 view router unik**, terdiri dari 6 publik/auth, 12 siswa termasuk Panduan, 12 view khusus guru, dan 8 admin. Guru juga memakai `panduan`, sehingga mempunyai 13 tujuan menu.
- Tidak ditemukan role owner tersendiri. Hak mengelola lampiran/pemilik konten dijalankan oleh **admin**; nama/key legacy bukan role tambahan.
- Audit hanya menambahkan tiga dokumen yang diminta. Source aplikasi, API, autentikasi, backend, database, dependency, dan konfigurasi tidak diubah. Tidak ada commit, merge, atau deploy.
- Build dan pemeriksaan menghasilkan artefak lokal di `frontend/dist/` serta `frontend/test-results/`, yang sudah diabaikan Git. Tidak ada data produksi yang diganti dengan fixture.

## 2. Metode dan tingkat bukti

1. Membaca entry, router/guard, shell, state, event registry, layanan, semua modul fitur/halaman, stylesheet, konfigurasi, dependency, dan pengujian frontend.
2. Mencocokkan kode dengan `docs/alur-frontend.md`, `docs/kontrak-api-frontend.md`, `docs/integrasi-backend.md`, dan `docs/status-kebutuhan.md`. Kode aktif menjadi acuan; dokumen lama mengandung beberapa keterangan historis, misalnya pendaftaran guru/tombol admin publik yang sudah diganti.
3. Menjalankan unit test, build, release check lokal, tes Python exporter, dan suite Playwright frontend yang sudah ada.
4. Melakukan smoke pemeriksaan **117 kombinasi peran/view/viewport**: (6 publik + 12 siswa + 13 guru + 8 admin) × 3 lebar, yaitu 1440, 768, dan 390 px; tinggi viewport 900 px. View dibuka lewat fungsi `navigate()` existing. Ini pemeriksaan rendering, bukan 117 pengujian CRUD atau bukti semua menu dapat dicapai dengan keyboard.
5. Menyimpan 17 screenshot baseline representatif dan pengukuran DOM di `test-results/redesign-audit/measurements.json`. Meninjau visual landing desktop, dashboard siswa desktop/tablet, planner mobile, inbox guru desktop, serta pengguna admin mobile. Screenshot lain tersedia sebagai bukti lokal, belum semuanya ditelaah visual secara rinci.

**Batas bukti:** browser menggunakan transport fixture existing `dev/preview-api.js` melalui intersepsi request terisolasi, bukan mengganti source/transport produksi. Request font Google dibatalkan khusus pengambilan screenshot agar deterministik; screenshot memakai font fallback. Pengukuran ini tidak memverifikasi data aktual, keamanan server, cookie produksi, perangkat fisik, pembaca layar, atau semua variasi data/state. Suite backend nyata tidak dijalankan karena menulis akun/data/schema uji, bertentangan dengan batas tidak mengubah database pada tahap ini.

## 3. Arsitektur frontend existing

### 3.1 Stack dan pembagian modul

| Area                | Implementasi aktif                                                                                             | Implikasi redesign                                                                       |
| ------------------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Framework/rendering | HTML + CSS + JavaScript ES modules; renderer menghasilkan string HTML                                          | Pertahankan pola ini; tidak perlu React/Vue/router baru                                  |
| Tooling             | Vite; `package.json` meminta `^7.2.2`, build terpasang melaporkan 7.3.8                                        | Build entry tetap `index.html` → `src/main.js`                                           |
| Dependency          | Tidak ada dependency runtime; devDependencies: Vite, Playwright, Prettier, `@viz-js/viz`                       | Tidak ada UI kit, chart library, atau paket ikon yang bisa langsung diasumsikan tersedia |
| Entry               | `src/main.js` mengimpor CSS, menghubungkan navigation/router, menyalakan sync/reminders, menjalankan bootstrap | Listener global dipasang sekali; jangan dipindah ke renderer shell                       |
| Bootstrap           | `src/app/bootstrap.js` mengambil `/api/state`, menentukan home role atau halaman informasi publik              | Pertahankan startup/error/reconnect dan sesi aktif                                       |
| Routing             | `src/app/router.js`, `navigation.js`, `access.js`, `lib/entry-route.js`                                        | View internal bukan kumpulan URL baru                                                    |
| State               | `src/app/state.js`: `appState`, `focusTimer`, `authTabs`; state tampilan lokal di modul fitur                  | UI boleh memiliki state sementara, bukan sumber kebenaran data akun                      |
| Event               | `src/lib/events.js`: `bindAction` → `data-action` → `mountEvents`; registry direset sebelum render             | Komponen baru harus mengikuti lifecycle ini                                              |
| Persistensi lama    | `services/sync.js`: debounce 300 ms, antrean serial, revision siswa/sekolah                                    | Status “menyimpan” berbeda dari konfirmasi sukses server                                 |
| Resource terpisah   | `services/resources.js`: cache per akun/role, `freshOnEnter`, invalidasi setelah mutasi                        | Jangan membaca snapshot cache akun lain atau menambah fetch saat setiap render           |
| HTTP                | `services/api.js`: `/api` same-origin, JSON, cookie, pemeriksaan HTTP dan body error                           | Client, endpoint, payload, error, dan auth tetap                                         |
| Konten              | `features/guides/*`, `content/work-identity.js`, `public/materi/*`, `public/dokumen/*`                         | Konten akademik, lampiran, unduhan, dan atribusi harus ikut dipertahankan                |
| Bahasa              | `src/i18n/index.js`, `api-errors.js`, helper `label(id,en)` dan ternary lokal                                  | Indonesia/Inggris existing harus tetap tersedia                                          |
| Dev preview         | `preview.html` + `dev/preview-entry.js`/`preview-api.js`                                                       | Hanya development/test; jangan diimpor oleh entry produksi                               |

### 3.2 Alur render dan data yang tidak boleh terputus

```text
index.html → main.js → initializeNavigation + sync/reminder listeners → bootstrap
  → refreshData → GET /api/state → appState → navigate(view)
  → router guard → resetBindings → renderer + footer → #root.innerHTML
  → mountEvents(#root) → mountFeedback

Aksi lama siswa/guru → ubah state → saveChanges → antrean → PUT /student atau /school
Aksi resource → writeResource → endpoint existing → invalidate cache → render
Dialog → openModal di document.body → mountEvents(dialog), terpisah dari #root
```

`renderApp()` mengganti seluruh isi root. Draft yang hanya berada di DOM dan fokus pengguna bisa hilang saat resource/bahasa/tindakan lain memicu render. Komponen baru perlu mempertahankan identitas input dan callback; perbaikan penyimpanan draft, bila diperlukan, dibatasi state UI sementara dan tidak mengubah payload/domain.

Preferensi browser existing: **`tts_lang`** dan **`tts_notif_on`** di localStorage. Timer tidak dipersistenkan; data belajar bukan localStorage. `db.adminUnlocked` dan key terjemahan `adminLockLabel` masih ada, tetapi tidak ditemukan alur owner/unlock aktif dalam renderer/router sekarang.

### 3.3 Routing dan akses

URL publik yang benar-benar didukung: `/`, `/admin/login` (juga trailing slash), `/tentang-karya`, `/ketentuan-penggunaan` (informasi juga mendukung trailing slash). Konfigurasi Vercel meneruskan path khusus ke `index.html`. Login siswa/guru, tab daftar, dan fitur setelah login memakai `appState.view`, umumnya dengan URL `/`; tidak ada deep link per fitur. Reload sesi aktif kembali ke beranda role, kecuali halaman informasi publik. Back/Forward mengikuti entry path publik, bukan riwayat setiap view internal.

`canOpen()` mengizinkan halaman publik untuk semua, `a-*` hanya admin, `g-*` hanya guru, `panduan` siswa/guru, dan view siswa lainnya hanya siswa. Backend tetap pemegang pemeriksaan akses sebenarnya. Jangan mengubah guard atau mengenalkan role/URL baru hanya untuk grouping menu.

## 4. Inventaris lengkap halaman dan pemetaan Calm Productivity

Path modul pada tabel relatif terhadap `src/`. Semua key view tetap dipertahankan. Detail dialog dan state bukan route baru.

### 4.1 Publik dan autentikasi — 6 view

| View / URL                                       | Renderer / modul                                      | Fitur existing yang harus tetap                                                                                                              | Arah desain                                                                                                                 |
| ------------------------------------------------ | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `home` / `/`                                     | `renderHomePage`, `pages/home.js`                     | CTA siswa/guru, login picker, ID/EN, enam manfaat, alur, sembilan panduan publik, etika, footer                                              | Hero editorial, ilustrasi sederhana, CTA siswa dominan, preview panduan lebih ringkas dengan semua topik tetap dapat dibuka |
| `login-siswa` / internal                         | `renderStudentAuthPage`, `features/auth/auth-page.js` | Masuk/daftar, sekolah/kelas terbuka sesuai capability, nama/email/password/konfirmasi, persetujuan, show password, bantuan akun, pindah role | Auth layout bersama, label terhubung input, error dekat form, split desktop/satu kolom mobile                               |
| `login-guru` / internal                          | `renderTeacherAuthPage`, modul auth sama              | Hanya masuk, show password, bantuan akun, petunjuk akun dibuat admin, pindah siswa                                                           | Varian guru dari layout auth; jangan menambah form daftar guru                                                              |
| `login-admin` / `/admin/login`                   | `renderAdminAuthPage`, modul auth sama                | Login admin terdaftar, submit/validasi, direct entry/reload/history                                                                          | Layout auth konsisten dengan konteks admin; tetap tidak masuk picker publik                                                 |
| `tentang-karya` / `/tentang-karya`               | `renderAboutWork`, `pages/work-info.js`               | Kontribusi, identitas versi, link website/PDF, penggunaan, kembali ke home role                                                              | Layout artikel, heading/daftar definisi rapi, atribusi utuh                                                                 |
| `ketentuan-penggunaan` / `/ketentuan-penggunaan` | `renderWorkTerms`, modul informasi sama               | Semua klausul ID/EN, tautan kontribusi, kembali aplikasi                                                                                     | Layout baca yang sama, lebar baris nyaman dan footer konsisten                                                              |

Tidak ada pemulihan password lewat email: tombol “Lupa kata sandi?” membuka dialog bantuan. Tidak ada akses demo pada form produksi; demo yang ada adalah preview development berlabel.

### 4.2 Siswa — 12 view (Panduan juga untuk guru)

| View            | Renderer / modul fitur                                                 | Fitur/data existing yang harus tetap                                                                                                                         | Arah desain                                                                                                          |
| --------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `beranda`       | `renderStudentDashboard`, `dashboard/student-dashboard.js`             | Nama, tugas tujuh hari, persen selesai, total menit fokus, hitungan pengingat aktif/balasan, aktivasi notifikasi, tips terbit, shortcut                      | Sapaan/tanggal, satu tindakan berikutnya dominan, agenda dari tasks aktual, ringkasan mingguan tenang, empty state   |
| `panduan`       | `renderGuidesPage`, `guides/guides.js` dan tiga modul konten/latihan   | 9 topik, dialog baca, langkah/contoh, 18 SVG + 18 PDF ID/EN, TXT latihan, lampiran sekolah dari `/state`, read-only                                          | Library editorial dan dialog baca lega; jangan menambah progress baca palsu                                          |
| `kenali`        | `renderHabitsPage`, `habits/habits.js`; V2 `questions/questions.js`    | Legacy 6 butir skala 1–4/feedback; V2 pertanyaan aktif/versi/revisi/riwayat versi lama, izin agregasi                                                        | Form bertahap secara visual dengan fieldset/legend, feedback suportif; jangan mengubah instrumen atau skoring        |
| `rencana`       | `renderPlannerPage`, `planner/planner.js`                              | Tujuan pekan; tambah/edit/hapus tasks; penting/mendesak/tenggat; checklist tujuh hari; tanggal/jam/alarm; tes suara/aktivasi; grid legacy 5 hari × 2 periode | Agenda mobile dan daftar prioritas jelas, form add/edit konsisten; grid legacy tetap dapat digunakan                 |
| `target-harian` | `renderLearningPage`, `learning/learning.js`                           | Target bertanggal CRUD/check; filter tanggal; blok waktu 7 hari CRUD; evaluasi harian create/update/arsip; refresh, revision                                 | Dikelompokkan di Rencana, section target/jadwal/evaluasi yang jelas, dialog edit bersama; sumber data terpisah tetap |
| `fokus`         | `renderFocusPage`, `focus/focus.js`                                    | Fokus 25 menit/rehat 5 menit, mulai/jeda/reset, transisi tanpa auto-start, akumulasi +25 saat fokus selesai, checklist gangguan/lingkungan, alarm            | Timer sentral dengan angka tabular, kontrol terbaca, checklist pendukung lebih tenang; ID DOM timer tetap            |
| `capaian`       | `renderProgressPage`, `progress/progress.js`                           | Rasio tasks tujuh hari, selesai/total, menit fokus kumulatif, percabangan feedback 75%, CTA rencana/panduan/refleksi                                         | Kelompok Perkembangan, angka/periode jujur, bahasa suportif, bukan ranking                                           |
| `rangkum`       | `renderNotesPage`, `notes/notes.js`                                    | Tambah/hapus rangkuman topik/isi, izin share opsional, daftar pribadi/dibagikan                                                                              | List dan form menulis yang lapang; belum ada edit catatan atau spaced repetition otomatis                            |
| `refleksi`      | `renderReflectionPage`, `reflections/reflections.js`; V2 questionnaire | Legacy 3 jawaban + share; V2 pertanyaan berversi, jawaban sebelumnya, share isi dan agregasi terpisah                                                        | Tab/section Perkembangan dengan izin eksplisit, form refleksi nyaman; bukan janji arsip mingguan yang belum tersedia |
| `hubungi`       | `renderStudentConsultations`, `consultations/student-consultations.js` | Topik/pesan, snapshot refleksi opsional, retry/double-click guard, riwayat satu balasan terkini, pengingat BK pribadi add/delete                             | Komposer dan riwayat bergaya inbox; pisahkan pesan/pengingat pribadi; identitas/privasi jelas                        |
| `jadwal-bk`     | `renderAppointmentsPage`, `appointments/appointments.js`               | Janji bersama: pilih guru, topik/tanggal/jam/link, pengajuan/reschedule/batal, status/refresh/zona                                                           | Daftar agenda/status ringkas, konfirmasi ulang terlihat, tidak menyiratkan video call atau alarm otomatis            |
| `privasi`       | `renderPrivacyPage`, `privacy/privacy.js`                              | Penjelasan akses, riwayat consent sesuai capability, cakupan hapus dari server, konfirmasi hapus data/pesan, akun tetap                                      | Section Data/Izin/Hapus dengan aksi destruktif terpisah, deskripsi konkret                                           |

### 4.3 Guru BK — 12 view khusus + `panduan`

| View           | Renderer / modul fitur                                               | Fitur/data existing yang harus tetap                                                                                               | Arah desain                                                                                                                                                    |
| -------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `g-dasbor`     | `renderTeacherDashboard`, `dashboard/teacher-dashboard.js`           | Jumlah akun kelas, pesan baru, janji aktif dari resource atau fallback pengingat manual, shared, rekap berizin, refresh/notifikasi | Prioritas tindakan: pesan/janji/tindak lanjut/refleksi memakai data yang tersedia; label jumlah akun tidak menyiratkan online                                  |
| `g-kelas`      | `renderClassesPage`, `classes/classes.js`                            | Tambah kelas, jumlah siswa, buka/tutup pendaftaran; bukan hapus kelas                                                              | Tabel/list konsisten, status pendaftaran dan tindakan jelas                                                                                                    |
| `g-masuk`      | `renderTeacherInbox`, `consultations/teacher-consultations.js`       | Pilih pesan, baca identitas/topik/detail, satu balasan, tandai Diproses, balas → Selesai, revision/refresh                         | Master/detail desktop, list/detail mobile, item keyboard-accessible; tanpa mengarang chat realtime                                                             |
| `g-jadwal`     | `renderAppointmentsPage`, `appointments/appointments.js`             | Pilih siswa, ajukan, setujui, reschedule/batal/selesai, link, status, timezone, revision                                           | Agenda/table bersama, label status terjemahan dan tindakan per role tetap                                                                                      |
| `g-pengingat`  | `renderCounselingSchedule`, `consultations/teacher-consultations.js` | Tambah/hapus pengingat manual sekolah: siswa/topik/tanggal/jam, aktivasi/tes alarm                                                 | Section terpisah dari janji; label daftar bersama guru satu sekolah; hapus field Hari kosong dari presentasi hanya setelah memastikan data hari tetap dihitung |
| `g-refl`       | `renderSharedReflections`, `reflections/reflections.js`              | Shared sukarela, sumber tersamarkan, disclaimer, buat tindak lanjut dari entri, refresh                                            | Reading list dengan CTA tindak lanjut, konteks kerahasiaan tetap                                                                                               |
| `g-tl`         | `renderFollowUpPage`, `follow-up/follow-up.js`                       | Tambah manual, checklist selesai/hapus, kutipan otomatis beserta `sourceKey`                                                       | Action list sederhana, status dan sumber jelas tanpa membuka identitas tambahan                                                                                |
| `g-konten`     | `renderTipsPage`, `tips/tips.js`                                     | Pilih/tambah/edit/hapus tips, simpan draf/terbit, konten terbit tampil siswa                                                       | List/editor konsisten, badge Draf/Terbit, tindakan simpan terpisah                                                                                             |
| `g-pertanyaan` | `renderQuestionsPage`, `questions/questions.js`                      | Filter habit/reflection, add/edit ID/EN/urutan, versi, aktif/nonaktif                                                              | Tabel/editor bersama; jangan mengganti nonaktif menjadi delete                                                                                                 |
| `g-kebutuhan`  | `renderClassNeedsPage`, `questions/questions.js`                     | Agregat server berizin, filter kelas/periode, suppressed threshold, metode/sumber, refresh                                         | Rekap kebutuhan aktual; teks + grafik tenang tanpa angka kelompok kecil                                                                                        |
| `g-rekap`      | `renderNeedsSummary`, `dashboard/teacher-dashboard.js`               | Angket awal proposal n=15, enam persen tetap, sumber dan ketidakkonsistenan lampiran                                               | Label eksplisit “Angket Proposal”; terpisah dari analytics pengguna; angka penelitian existing tidak dihapus/disamarkan sebagai data live                      |
| `g-akun`       | `renderAccountPage`, `account/account.js`                            | Nama, sekolah readonly saat multiSchool, email disabled, password baru opsional, simpan                                            | Form pengaturan, label/help text jelas; auth handler/payload tidak berubah                                                                                     |

Guru dapat membaca `panduan`, tetapi **tidak mengelola lampiran materi admin**. Daftar reminder guru digunakan bersama satu sekolah, sedangkan janji bersama mengikuti peserta berizin.

### 4.4 Admin pusat — 8 view

| View          | Renderer / modul fitur                             | Fitur/data existing yang harus tetap                                                                                    | Arah desain                                                                    |
| ------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `a-ringkasan` | `renderAdminDashboard`, `admin/admin-pages.js`     | 6 KPI, filter sekolah/tanggal, SVG aktivitas dari server, status permintaan, refresh, XLSX                              | Dashboard profesional, KPI null tetap `—`, grafik tanpa seri contoh            |
| `a-siswa`     | `renderAdminStudents`, modul sama                  | Directory siswa, cari/filter/status/sekolah, paginasi; aksi edit tidak ditampilkan di view ini                          | Tabel responsif dan filter konsisten, read-only tetap                          |
| `a-sekolah`   | `renderAdminSchools`, modul sama                   | Tambah/edit sekolah, kode/alamat, hitungan siswa/guru, aktif/nonaktif berkonfirmasi                                     | Table/list dan editor bersama; nonaktif tidak menghapus data                   |
| `a-pengguna`  | `renderAdminUsers`, modul sama                     | Cari/filter/paginasi, tambah/edit tiga role, sekolah/kelas/NIP, password awal/opsional, aktif/nonaktif, self-protection | Form terstruktur, konteks role/sekolah jelas, status akun tidak hanya warna    |
| `a-materi`    | `renderAdminMaterials`, `admin/admin-materials.js` | Pilih sekolah/topik 0–8, CRUD tautan dokumen/video/catatan, validasi HTTP(S), revision sekolah, refresh                 | Workspace konten dua tingkat sekolah/topik; bukan upload file biner            |
| `a-laporan`   | `renderAdminReports`, `admin/admin-pages.js`       | Rekap layanan sekolah/periode/status, filter, XLSX asli, refresh                                                        | Tabel laporan dengan filter/export mudah dicapai; tanpa isi konsultasi pribadi |
| `a-audit`     | `renderAdminAudit`, modul sama                     | Filter sekolah/periode/aksi/pelaku, metadata, paginasi, dialog detail                                                   | Timeline/table audit terbaca, wrapping ID, tanpa payload sensitif              |
| `a-panduan`   | `renderAdminProduct`, modul sama                   | Langkah penyiapan, 9 pemeriksaan manual, status/note/waktu, dialog pencatatan                                           | Checklist administratif jelas; jangan mengklaim validasi ahli otomatis         |

## 5. Inventaris komponen dan kemampuan reuse

### 5.1 Seluruh modul komponen bersama

| Modul `src/components/` | Antarmuka existing                                                                                    | Keputusan                                                                                                                                  |
| ----------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `navigation.js`         | `topbar`, `appShell`, `pageHeader`, `countClassStudents`; helper language/login picker/menu tiga role | Reuse kontrak wrapper; redesign struktur shell dan menu, pisahkan metadata menu agar grouping desktop/mobile satu sumber                   |
| `modal.js`              | `openModal`, `closeModal`; dialog role/name, Escape, Tab trap, klik backdrop, return focus            | Reuse lifecycle; perkuat scroll lock/background inert dan return focus bila trigger hilang saat render; jangan menghapus perilaku keyboard |
| `editor.js`             | `openEditor(title,fields,save)`; `#resource-form`, FormData, HTML validation, busy/error/retry        | Reuse sebagai editor standar; pertahankan isian ketika simpan gagal                                                                        |
| `resource-ui.js`        | `label`, `safe`, `button`, `input`, `select`, `table`, `notice`, `metric`                             | Fondasi primitives yang ditingkatkan bertahap; handler/escaping dan markup form tetap kompatibel                                           |
| `feedback.js`           | `toast`, `syncStatus`, `mountFeedback`; status persisten di luar root, retry, toast inline 2,5 detik  | Reuse state/lifecycle; sajikan pending/saved/error secara konsisten dan jangan mengubah target selector tanpa adaptasi                     |
| `work-footer.js`        | `renderWorkFooter`, `workLink`; tautan router, modifier click, atribusi/version                       | Reuse seluruh konten/routing; cukup perbaiki tata letak dan keterbacaan                                                                    |

### 5.2 Pola UI yang saat ini masih tersebar

| Kelompok        | Bentuk existing / lokasi                                                                               | Peluang reuse                                                                                     |
| --------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| Tombol/aksi     | `.btn` beserta varian `g/t/o/d/sm`, tombol ikon/hapus/refresh, banyak inline template                  | Button primary/secondary/ghost/danger/icon dengan disabled/loading/focus/nama aksesibel           |
| Form            | Label/input/select/textarea, `.pwf`, `.ck`, `.opt`, `.seg`, field error; auth/planner/notes/konsultasi | Field + help/error, password visibility, checkbox/radio, segmented control; hubungkan label-input |
| Layout          | `.wrap`, `.grid.g2/g3/g4`, `.row`, `.card`, `.ph`, `.hello`                                            | PageHeader, Section, Panel, Stack/Grid; tidak semua teks perlu Card                               |
| Status          | `.chip` varian warna, badges inbox/role, `.notice`, `.err`, `.field-error`, `.toast`                   | Badge status semantik, InlineNotice, Loading/Empty/Error; teks tetap membawa makna                |
| Daftar          | `.item`, `.check-row`, `.msg`, shared list, notes/tips/follow-up                                       | TaskRow, CheckRow, MessageListItem, reading list; action target tidak menekan teks di mobile      |
| Data            | `table`, `.table-scroll`, filters, pagination, `.metric`, SVG activity, `.bar2`, `.hb`                 | DataTable responsif dengan header, FilterBar, Pagination, Metric, ProgressBar + nilai teks        |
| Panduan         | `.fcard`, `.guide-visual`, `.att-card`, dialog materi/unduhan                                          | GuideCard, AttachmentList, ReadingPanel; gunakan aset existing                                    |
| Fokus/alarm     | `.ring`, `#tm/#tg/#ring`, `--deg`, dialog alarm, checklist lingkungan                                  | Restyle timer dan alarm; jangan mengubah clock/durasi/ID callback                                 |
| Informasi karya | `.work-info`, contributors, `.work-footer`, link PDF/ketentuan                                         | ReadingLayout + footer bersama tanpa menghapus atribusi                                           |

Tidak ada komponen empty/error/loading yang lengkap untuk semua fitur legacy. `.plus-circle` dan beberapa string owner masih ada, tetapi bukan bukti fitur pengelolaan lampiran untuk guru. Pembersihan CSS/key legacy hanya setelah seluruh pemakaian diperiksa pada tahap implementasi.

## 6. Styling dan design system existing

- CSS global melalui `styles/index.css`, mengimpor 10 stylesheet dalam urutan: base → landing → auth → layout → features → feedback → guides → management → work-info → responsive. Total 11 file termasuk entry.
- `base.css` sudah memiliki token, tetapi singkatan warna: ungu `--p #5B3CE6`, `--p2 #7C61F2`, toska `--t`, oranye `--o`, kuning `--y`, pink `--pk`; latar `--bg #F6F4FF`, teks `--tx #1E1642`, radius `--r 22px`, shadow ungu.
- Font body Plus Jakarta Sans dimuat Google Fonts dari `index.html`, fallback system. **Manrope belum dimuat**, tidak ditemukan file font lokal di `public/`. Heading belum mempunyai keluarga font terpisah.
- Banyak warna/shadow/gradient literal pada CSS maupun inline renderer. Hero, active sidebar, tombol, progress, dan timer masing-masing mengandung gradient; topbar/modal menggunakan blur. Mengganti `:root` saja menyisakan identitas lama.
- Sidebar 260 px, main max-width 1040 px, wrapper publik 1180 px. Breakpoint dominan 860 dan 520 px, tambahan 420 px pada auth.
- Semua menu desktop disalin ke tabbar mobile: **13 tombol siswa, 14 guru, 9 admin termasuk Keluar**, dengan label dipotong ke kata pertama. Tidak ada Menu sekunder.
- Icon set berupa emoji dan karakter teks; belum ada Lucide/paket outline. SVG chart/ilustrasi materi sudah ada dan bisa diedit sebagai vector; tidak perlu bitmap baru untuk fondasi.
- Fondasi aksesibilitas sudah ada: global `:focus-visible`, reduced motion, modal focus trap/Escape, native fieldset V2, notice/status live, table helper dengan `scope="col"`. Ini harus dipertahankan dan dilengkapi.

Token target mengikuti brief: canvas `#F7F7F2`, surface putih, primary `#284E40`, hover `#203F34`, sage `#DCE7D5`, honey `#F4DB8B`, text `#202923`, muted `#68746B`, border `#E1E5DC`, danger `#B42318`, success `#38634A`. Gunakan token semantik tambahan untuk batas input/focus/status, bukan memakai border dekoratif untuk semua kontrol.

Perhitungan sRGB pasangan solid dari kode/brief: putih/primary baru **9,32:1**; muted/putih **4,88:1**; muted/canvas **4,55:1**; teks/honey **10,94:1**. Muted pada canvas hanya mempunyai margin kecil terhadap target teks normal 4,5:1, sehingga jangan diberi opacity tambahan. Border/putih **1,28:1**, tidak memadai sebagai satu-satunya batas kontrol bila target kontrol 3:1. Putih/oranye existing `#F97316` hanya **2,80:1**; gradient/tombol perlu diverifikasi per area aktual. Angka ini pemeriksaan pasangan warna, bukan sertifikasi aksesibilitas seluruh halaman.

## 7. Kekurangan UI/UX dan prioritas

Prioritas **P0** berarti kontrak/fungsi yang harus dilindungi; **P1** penghambat pengalaman utama; **P2** konsistensi/polish. “Terukur” merujuk baseline browser; “kode” adalah hasil inspeksi; “historis” belum direproduksi khusus pada audit ini.

| ID  | Prioritas / bukti       | Temuan dan dampak                                                                                                                                | Tindakan yang disarankan                                                                              |
| --- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| U01 | P1, terukur + visual    | Tabbar overflow siswa/guru pada 768/390 px; admin pada 390 px. Tidak ada overflow dokumen, tetapi tujuan menu tersembunyi                        | Maksimum 5 item, Menu berisi seluruh tujuan lain; label tidak dipotong sembarang                      |
| U02 | P1, kode                | Language switch setelah login hanya di sidebar yang disembunyikan ≤860 px; mobile kehilangan akses ID/EN                                         | Header mobile/Menu menyediakan ID/EN, profil/role dan Keluar                                          |
| U03 | P1, terukur + kode      | Field tanpa label programatis pada 9 view: login siswa/guru, rencana, rangkum, hubungi, inbox guru, pengingat guru, tindak lanjut, akun guru     | Field helper/`for` atau wrapping label; audit ulang semua modal, tab daftar, legacy dan V2            |
| U04 | P1, kode                | Logo, pilihan pesan guru, dan item tips menggunakan div klik; beberapa aksi hanya simbol ✕/🔔/👁                                                  | Gunakan button/link semantik dan accessible name; keyboard setara mouse                               |
| U05 | P1, kode + historis F06 | Render penuh dari resource/bahasa dapat menghapus draft/filter/fokus; dokumen kebutuhan mencatat bug filter admin saat respons sekolah terlambat | Verifikasi jaringan lambat; state draft sementara bila diperlukan; jangan merombak data layer         |
| U06 | P1, visual              | Planner mobile: judul task dan badge terjepit aksi sehingga pecah menjadi potongan kata; jadwal lebar mengharuskan scroll lokal                  | Row bertingkat; metadata/status dan aksi di baris tersendiri; agenda mobile                           |
| U07 | P1, kode + visual       | Tidak ada contextual header/profile pada shell login; desktop daftar menu panjang datar; mobile hanya tabbar                                     | Kelompok navigasi, header konteks, active state/landmark dan jalur kembali                            |
| U08 | P1, visual + kode       | Banyak gradient, shadow berwarna, pill, emoji, radius besar dan panel bersaing                                                                   | Fondasi tokens + primitives + komposisi ulang halaman, bukan reskin                                   |
| U09 | P1, kode                | Rencana legacy/target baru, jadwal 5 hari/7 hari, janji/pengingat manual mudah dianggap satu data/otomatis tersinkron                            | Label dan section terpisah dalam grouping yang sama; jelaskan alarm hanya pada alur yang mendukung    |
| U10 | P2, kode + visual       | Beranda siswa menekankan angka/shortcut; belum menampilkan agenda hari ini, tanggal, atau tindakan awal bagi akun kosong                         | Satu next action dari data aktual; tampilkan empty state yang mengarahkan pengguna                    |
| U11 | P1, kode                | ID/EN belum lengkap: status/hapus catatan, pilihan topik konsultasi, toast dan dialog alarm masih Indonesia                                      | Audit copy UI dalam kedua bahasa tanpa mengubah nilai enum/payload/konten pengguna                    |
| U12 | P2, kode                | Beranda siswa dan auth memakai h2 tanpa h1; landing/auth belum memakai main landmark konsisten; nav belum menandai `aria-current`                | Struktur heading/landmark dan current state eksplisit                                                 |
| U13 | P1, kode                | Modal belum mengatur body scroll lock/background inert; render dapat menghilangkan trigger return-focus                                          | Pertahankan trap/Escape lalu lengkapi isolasi dialog dan fallback fokus                               |
| U14 | P1, kode                | Feedback legacy dapat berkata “tersimpan” ketika baru antre; status sync lebih akurat. KPI “Siswa aktif” sebenarnya jumlah akun                  | Copy pending vs saved dan label periode/definisi, tanpa mengubah algoritme                            |
| U15 | P2, visual + kode       | Tabel admin memakai min-width 580 px; status/aksi berada di luar area awal mobile dan filter select memotong label                               | Table scroll bernama/indikator atau list mobile yang mempertahankan setiap kolom/aksi                 |
| U16 | P2, kode                | Footers/credits berada setelah app setinggi viewport; ilustrasi/PDF punya palette independen dari CSS                                            | Footer lebih ringkas namun utuh; selaraskan SVG lewat generator bila perlu dan tetap menjaga isi/aset |

Ukuran target sentuh, pembaca layar, kontras seluruh variasi, zoom 200%, safe-area fisik, dan usability siswa/guru belum tervalidasi menyeluruh. Tidak ada klaim lulus untuk bagian tersebut.

## 8. Perbedaan brief dengan kemampuan aktual

- **Weekly calendar:** data weekly legacy lima hari dan resource tujuh hari dapat ditampilkan lebih baik, tetapi tidak boleh dilebur atau dibuat otomatis saling menulis.
- **Priority/status filters:** prioritas dan `done` sudah tersedia pada tasks. Filter tampilan lokal dapat ditambahkan; jangan menjanjikan filter server atau kolom prioritas pada target yang tidak memilikinya.
- **Notes edit/review:** existing hanya tambah/hapus/share; “Rangkum & Ulang” tidak memiliki mesin pengulangan otomatis. Edit baru bukan syarat parity; jangan membuat tombol kosong.
- **Focus settings:** tersedia aktivasi notifikasi/tes suara di halaman tertentu; belum ada pengaturan volume, custom durasi, atau background service. Durasi 25/5 dan timer berhenti saat navigate tetap.
- **Conversation UI:** satu balasan terkini per pesan, update manual, bukan realtime chat/thread multi-balasan.
- **Reminders:** task/legacy reminders diperiksa tiap 15 detik saat tab berjalan. Blok tujuh hari dan janji terkonfirmasi tidak otomatis menjadi alarm. Teks tidak boleh menjanjikan push saat tab tertutup.
- **Privacy/settings:** siswa punya halaman privasi; profil/password self-service yang dirender hanya untuk guru. Jangan mengarang halaman pengaturan siswa/admin yang mempunyai tombol tanpa alur nyata.
- **Analytics:** capaian adalah tasks tujuh hari terakhir (hari ini + enam sebelumnya), total fokus kumulatif. `g-rekap` adalah angka penelitian tetap yang berlabel sumber, `g-kebutuhan` agregat aktual server. Urgensi admin dapat null dan harus `—`.
- **Owner content:** hanya admin CRUD link materi; guru mengelola tips dan pertanyaan. Tidak ada upload biner, daftar guru publik, atau role owner baru.

## 9. Risiko regresi dan mitigasi

| ID / tingkat | Area / pemicu redesign          | Kontrak yang dilindungi                                                                 | Mitigasi dan bukti yang diperlukan                                                                                 |
| ------------ | ------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| R01 / tinggi | Pemindahan field auth           | ID `em/pw/nm/kl/pw2/ag/schoolId/er`, selector `.auth`, validasi, consent, role          | Handler auth tetap; login/daftar/retry tiga role + ID/EN dan sekolah/kelas terbuka                                 |
| R02 / tinggi | Shell/grouping/route baru       | 38 view, guard, URL publik/history/reload, tujuan Menu                                  | Satu metadata menu, semua tujuan tetap; tidak mengubah access/router contract                                      |
| R03 / tinggi | Mode Fokus/overlay menu         | `navigate()` menghentikan interval dan `run`; timer menulis `#tm/#tg/#ring` dan `--deg` | Menu dibuka sebagai UI shell tanpa navigate; tujuan view tetap navigate; uji start/pause/reset/selesai/perpindahan |
| R04 / tinggi | Render/resource/bahasa          | Binding event, draft DOM, fokus, cache per akun                                         | Jangan memanggil render tambahan tanpa alasan; uji respons terlambat, draft, dialog, akun berganti                 |
| R05 / tinggi | Menyatukan kalender/agenda      | Dua model persistensi, fields/revision dan enum existing                                | Group presentasi saja; setiap aksi tetap memakai handler/sumber asal                                               |
| R06 / tinggi | Autosave/optimistic UI/feedback | Serial flush, error 409, retry, beforeunload, logout menunggu flush                     | Data client/sync tidak direfactor; uji slow/error/double-click dan jangan menampilkan sukses palsu                 |
| R07 / tinggi | Consent/rekap/refleksi          | `share`, `allowAggregate`, snapshot pesan, suppressed, sumber/kelas                     | Semua checkbox terpisah, default/makna tetap; jangan menambah identitas atau analitik lokal dari data privat       |
| R08 / tinggi | Jadwal/reminder                 | Status per role, revision, timezone, konfirmasi ulang, fired, syarat browser            | Pertahankan fungsi handler; uji reschedule/status/izin ditolak, jangan mengotomatisasi alarm baru                  |
| R09 / tinggi | Admin materials dan editor      | Sekolah/topik/revision dialog, school revision bersama, read-only guru/siswa            | Tetap snapshot sekolah/topik; uji ganti filter, konflik, lampiran lama dan akses silang                            |
| R10 / tinggi | Privasi/destructive UI          | Flush sebelum DELETE, cakupan server, akun tetap, cache invalidation                    | Konfirmasi jelas, tidak hapus saat audit; verifikasi mutasi hanya di lingkungan uji terisolasi terotorisasi        |
| R11 / sedang | CSS global dan inline           | Cascade, footer, dialog, `.main/.auth .card` target feedback, reduced motion            | Tokens dengan alias transisi, migrasi per keluarga halaman; screenshot semua role/viewport                         |
| R12 / sedang | Ikon/font/aset                  | Accessible name, CSP/network/fallback, SVG/PDF/TXT/path dan atribusi                    | Outline SVG lokal; Manrope/fallback terencana; generator dan aset konsisten bila disentuh                          |
| R13 / sedang | Selector tes                    | `data-route`, input ID, kelas modal/form/table, teks label                              | Pertahankan hooks bermakna; adaptasi locator saat struktur Menu berubah tanpa melemahkan assertion                 |
| R14 / sedang | Export/laporan                  | Filter aktual, content-type XLSX, metadata tanpa isi sensitif                           | Export handler tetap, uji file valid dan JSON/error ditolak                                                        |

## 10. Baseline build dan testing

Lingkungan: Windows/PowerShell, Node **22.20.0**, npm **10.9.3**, Python **3.12.5**, dependency/node_modules sudah tersedia. Perintah npm memakai `npm.cmd` karena execution policy memblokir shim `npm.ps1`; tidak ada perubahan policy atau instalasi dependency.

| Pemeriksaan dari `frontend/`                            | Hasil audit                                                 | Cakupan / batas                                                                                                                                                                                                                         |
| ------------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm.cmd test`                                          | **Lulus 8/8**                                               | Guard role, prioritas/tenggat, pengingat aktif, tanggal lokal, capaian 7 hari, analisis evaluasi                                                                                                                                        |
| `npm.cmd run build`                                     | **Lulus**, 59 modul; Vite 7.3.8                             | HTML 1,44 kB; CSS 16,97 kB (gzip 4,62); JS 145,69 kB (gzip 47,90). Ukuran artefak build baseline                                                                                                                                        |
| `npm.cmd run check:release`                             | **Lulus lokal**                                             | Build/proxy/route publik, 7 diagram, 18 paket topik-bahasa PDF/SVG, identitas; bukan cloud smoke                                                                                                                                        |
| `python -m unittest discover -s tests -p test_*.py`     | **Lulus 2/2**                                               | Exporter pada repo sintetis di temp, pengecualian rahasia/checksum; tidak mengarsipkan repo pengguna                                                                                                                                    |
| `npm.cmd run test:frontend`                             | **Lulus 26/26**, exit 0; laporan 5,0 menit                  | Edge headless, fixture existing; role/auth, materi, CRUD penting, izin, fallback, errors/retry, export, mobile subset dan atribusi. Proses Vite milik run perlu dihentikan setelah seluruh kasus selesai agar teardown Windows berakhir |
| Smoke browser audit tambahan                            | **117/117 view render tanpa pageerror**, overflow dokumen 0 | Lebar 1440/768/390, fixture; nav overflow tetap ditemukan sebagaimana U01; bukan acceptance redesign                                                                                                                                    |
| `node node_modules/@playwright/test/cli.js test --list` | **2 E2E terdaftar**                                         | `tests/e2e/study.spec.js`, `pdf-integration.spec.js`; hanya discovery                                                                                                                                                                   |
| `npm.cmd run test:ui`                                   | **Tidak dijalankan**                                        | Perlu backend E2E dan schema/data uji; menjalankannya melakukan mutasi database                                                                                                                                                         |
| Lint / typecheck                                        | **Tidak tersedia sebagai script**                           | Jangan mengklaim lulus lint; `format` adalah formatter yang menulis file dan tidak dijalankan                                                                                                                                           |
| Deploy / browser dengan data nyata                      | **Belum diuji**                                             | Tidak melakukan login, reset, migrasi, provisioning, atau mutasi database                                                                                                                                                               |

Semua hasil di atas milik baseline existing, **bukan bukti hasil redesign**. Gap cakupan tes: semua dialog/state pada seluruh viewport, timer selesai/izin perangkat, konflik dua tab, delayed resource/draft, semua role-cross-school/ownership secara server, aksesibilitas pembaca layar dan validasi pengguna.

## 11. Rekomendasi dan hal untuk review

1. Pertahankan Vite + ES modules + renderer existing; bangun lapisan presentasi bersama di `src/styles/` dan `src/components/`.
2. Mulai dari token semantik, primitives, shell desktop/mobile, lalu pilot dashboard siswa dengan data existing. Review pilot sebelum menyebarkan ke seluruh halaman.
3. Kelompokkan Rencana (legacy + target harian) serta Perkembangan (kenali/capaian/refleksi) tanpa mengganti key view atau sumber data. Jadwal bersama dan pengingat manual tetap dijelaskan berbeda.
4. Gunakan outline SVG lokal yang konsisten; belum perlu dependency ikon/runtime baru. Tambahkan Manrope melalui strategi aset font yang mempertimbangkan fallback; jangan mengganti framework.
5. Prioritaskan mobile Menu, form accessible, draft/fokus, dan status penyimpanan. Risiko fungsi existing dicatat terpisah dari perubahan visual; tidak diperbaiki diam-diam pada audit.
6. E2E nyata tetap menjadi gate validasi integrasi berikutnya. Pelaksanaannya membutuhkan lingkungan uji terisolasi yang diizinkan; belum dinyatakan lulus di tahap tanpa perubahan database ini.

Dokumen ini siap direview bersama rencana implementasi dan checklist. Tahap 2 belum dimulai.
