# Rencana Implementasi UI/UX — Calm Productivity

Tanggal: 7 Desember 2026. Status: **usulan untuk review; implementasi source belum dimulai**.

Acuan: [master brief](TIME_TO_STUDY_UI_REDESIGN.md), [audit dan inventaris 38 view](UI_REDESIGN_AUDIT.md), [checklist dan acceptance criteria](UI_REDESIGN_CHECKLIST.md).

## 1. Sasaran dan aturan kerja

Menghasilkan pengalaman yang modern, tenang, natural, dan profesional untuk siswa SMA, guru BK, dan admin pusat melalui pembaruan komposisi halaman, navigasi, hierarki, formulir, dan seluruh state UI. Semua fitur existing harus tetap dapat dipakai dengan data aktual.

Aturan yang berlaku pada setiap paket:

- Seluruh perubahan hanya di repository `frontend/`, tetap di branch `redesign/calm-productivity`. Jangan merge main, commit otomatis, deploy, mengganti framework, atau menjalankan formatter seluruh repo.
- Backend, database/schema, endpoint/payload, autentikasi/guard, storage key, validasi/domain, revision, hak sekolah/pemilik, dan algoritme fitur tetap.
- `dev/preview-api.js` dan intersepsi API hanya untuk tes/preview development existing. Entry produksi tetap menggunakan layanan aktual; tidak ada fallback data sintetis saat error.
- Perubahan label/tata letak/semantik markup boleh; callback aksi existing tetap digunakan. Perbaikan state UI draft/fokus dibatasi presentasi dan dicatat secara eksplisit. Masalah domain di luar UI dibuat catatan terpisah.
- Tidak menambah dependency secara default. Bila kemudian diperlukan, dokumentasikan kebutuhan, alternatif, dampak bundle/lisensi, dan scope sebelum implementasi dependency itu.
- Jangan menciptakan fitur yang tidak ada: chat realtime, upload biner, reset password email, custom timer, auto-reminder janji/blok, spaced repetition, tracking baca, ranking, atau role owner baru.

## 2. Arsitektur UI yang direkomendasikan

### 2.1 Batas presentasi dan data

```text
styles/tokens.css (baru) + base/layout/feature CSS existing yang dimigrasi
                         ↓
components: primitives + navigation + modal/editor + feedback/footer
                         ↓
features/* dan pages/*: komposisi visual baru, callback/data source existing
                         ↓
app router/navigation/state + services + lib domain tetap menjadi kontrak
```

Tidak perlu layer framework, global state manager, atau router baru. Komponen tetap fungsi penghasil HTML yang mendaftarkan callback melalui `bindAction`, kemudian dimount lifecycle existing. `escapeHtml/safe` tetap membedakan teks dinamis dari markup terpercaya.

| Area          | Lokasi sasaran frontend                                                                          | Bentuk perubahan                                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Tema          | Baru `src/styles/tokens.css`; migrasi `base.css`, import awal di `index.css`                     | Token semantik untuk warna, tipografi, spacing, radius, elevasi, fokus, motion                                                  |
| Ikon          | Baru `src/components/icons.js` bila diperlukan                                                   | Helper outline SVG lokal dengan daftar ikon terbatas; dekoratif `aria-hidden`, ikon aksi punya nama di tombol                   |
| Primitives    | Evolusi `src/components/resource-ui.js`; modul kecil tambahan hanya saat dipakai lintas fitur    | Button/Field/Status/EmptyState; jangan membuat library abstrak besar sebelum kebutuhan nyata                                    |
| Navigasi      | `src/components/navigation.js`; metadata dapat diekstrak ke `src/components/navigation-items.js` | Satu daftar tujuan/peran/group/label/ikon; desktop, mobile, Menu dan subnav membaca daftar yang sama                            |
| Dialog/editor | `modal.js`, `editor.js`, `styles/feedback.css`                                                   | Lifecycle existing, dialog styles, accessible title, focus fallback, scroll lock, background isolation                          |
| Feedback      | `feedback.js`, `styles/responsive.css`/`feedback.css`                                            | Pending/saved/error/retry dan toast inline tetap; koordinasikan selector `.main`, `.auth .card`, `.modal .card`                 |
| Halaman       | File renderer pada inventaris audit                                                              | Susun ulang markup/kelas/copy; handlers dan request tetap                                                                       |
| Konten/aset   | `public/`, `features/guides/*`, opsional `scripts/build-docs.mjs`                                | Utamakan reuse SVG/PDF existing; jika visual materi diubah, generator dan output terkait harus konsisten, isi/path/kredit tetap |
| Pengujian     | `tests/frontend/`, `tests/e2e/` jika locator perlu beradaptasi                                   | Uji perilaku bermakna, jangan sekadar menyamakan snapshot dengan implementasi                                                   |

`services/api.js`, `sync.js`, mekanisme cache resource, `app/access.js`, auth-actions, `lib/study.js`, `lib/planning.js`, serta timer/reminder logic adalah area kontrak yang tidak direfactor dalam pekerjaan visual. File renderer yang mencampur markup dan handler boleh berubah pada bagian presentasi; review diff harus memastikan blok perilaku tetap.

### 2.2 Rancangan token dan tipografi

| Kelompok   | Nilai/rancangan                                                                                                                                                                                                        |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Permukaan  | `--color-canvas: #F7F7F2`, `--color-surface: #FFFFFF`                                                                                                                                                                  |
| Aksi utama | `--color-primary: #284E40`, hover `#203F34`, foreground putih                                                                                                                                                          |
| Aksen      | Sage `#DCE7D5`, honey `#F4DB8B`; foreground gelap, dipakai terbatas                                                                                                                                                    |
| Teks       | `#202923`, muted `#68746B` tanpa opacity tambahan pada teks kecil                                                                                                                                                      |
| Status     | Danger `#B42318`, success `#38634A`; warning/info menggunakan pasangan teks/latar yang diukur dan label eksplisit                                                                                                      |
| Batas      | Dekoratif `#E1E5DC`; token input-border dan focus-ring tersendiri yang cukup kontras                                                                                                                                   |
| Font       | Manrope heading; Plus Jakarta Sans body/UI; system sans-serif fallback. Utamakan aset lokal berlisensi sesuai bila disediakan; saat ini belum ada font lokal. Sumber/loading font ditetapkan sebelum pilot dan dicatat |
| Ukuran     | Body 14–16 px, secondary 13–14; heading halaman 28–32 desktop/24–28 mobile; section 18–20; hero 40–56 responsif                                                                                                        |
| Spacing    | 4/8/12/16/24/32/48/64 px; padding mobile 16 px                                                                                                                                                                         |
| Geometri   | Card 12–16 px; kontrol 8–12 px; sidebar 240–256 px; konten ±1200 px sesuai jenis halaman; area baca lebih sempit                                                                                                       |
| Motion     | Transisi pendek dan halus, tanpa bounce/lift dominan; reduced-motion tetap                                                                                                                                             |
| Interaksi  | Target sentuh sekitar/minimum target proyek 44 × 44 px; focus-visible, pressed, disabled, loading dan selected eksplisit                                                                                               |

Strategi CSS bertahap:

1. Definisikan token baru, lalu petakan alias warna lama (`--p/--p2/--pl/--t/--tl/--o/--ol/--y/--yl/--pk/--pkl/--bg/--card/--tx/--mu/--bd/--r/--sh`) supaya halaman yang belum dimigrasi tetap terbaca. Alias bukan desain final semua status.
2. Hapus gradient/blur/shadow literal pada fondasi dan markup pilot, lalu per keluarga halaman. Warna status dipetakan berdasarkan arti, bukan sekadar mengganti semua varian dengan hijau.
3. Pindahkan style layout/warna inline berulang ke class semantik. Inline untuk nilai data seperti lebar progress atau sudut timer boleh tetap setelah range/value tervalidasi existing.
4. Jaga urutan cascade tetap jelas; hindari menambahkan stylesheet override raksasa di akhir. Jangan memperkenalkan `!important` menyeluruh atau menyembunyikan overflow untuk menutupi layout rusak.
5. Hapus alias/selector lama hanya setelah tidak lagi digunakan oleh semua renderer/dialog. SVG materi dan PDF tidak mengikuti CSS global, sehingga diperiksa tersendiri.

### 2.3 Kontrak primitives minimum

| Pola        | Kontrak yang harus tersedia                                                                                        | Reuse existing                                                           |
| ----------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| Button      | Primary, secondary, ghost, danger, icon; type eksplisit; busy/disabled; nama aksesibel                             | `button()` dan `.btn`                                                    |
| Field       | ID unik, label terhubung, help/error melalui describedby, required/invalid, nilai dan FormData tetap               | `input()`, `select()`, textarea + password markup                        |
| Selection   | Radio/checkbox native, fieldset/legend, segmented control dengan state terpilih                                    | `.opt`, `.ck`, `.seg`                                                    |
| Layout      | PageHeader, Section/Panel, responsive Grid/Stack; satu h1 per view                                                 | `pageHeader()`, `.card`, utilities existing                              |
| Status/data | Badge dengan teks, Metric null=`—`, ProgressBar dengan angka/periode, Notice                                       | `metric()`, `notice()`, `.chip`, `.bar2`                                 |
| Async state | Loading, empty dengan tindakan relevan, error/retry, unavailable, suppressed, saving/saved                         | `resourceStatus()`, feedback existing; jangan mengganti error dengan nol |
| Dialog      | Label/title, close/Escape/backdrop, trap/return focus, scroll/inert, field error menjaga draft                     | `openModal()`, `openEditor()`                                            |
| Table/list  | Header bermakna, semua kolom/aksi dapat dijangkau, scroll lokal berlabel atau stacked view; pagination/filter utuh | `table()`, filters/pagination existing                                   |

## 3. Struktur informasi dan navigasi

Semua grouping di bawah adalah presentasi, bukan penggantian key view/URL/hak akses. Halaman informasi karya tetap melalui footer dan URL existing.

### 3.1 Desktop

| Role  | Kelompok         | Tujuan existing                                            |
| ----- | ---------------- | ---------------------------------------------------------- |
| Siswa | Utama            | `beranda`, `panduan`                                       |
| Siswa | Rencana Belajar  | `rencana`, `target-harian`                                 |
| Siswa | Fokus & Catatan  | `fokus`, `rangkum`                                         |
| Siswa | Perkembangan     | `kenali`, `capaian`, `refleksi`                            |
| Siswa | Pendampingan     | `hubungi`, `jadwal-bk`                                     |
| Siswa | Akun             | `privasi`; ID/EN, role/profil ringkas, Keluar              |
| Guru  | Utama            | `g-dasbor`, `g-kelas`                                      |
| Guru  | Layanan BK       | `g-masuk`, `g-jadwal`, `g-pengingat`, `g-refl`, `g-tl`     |
| Guru  | Konten           | `panduan`, `g-konten`, `g-pertanyaan`                      |
| Guru  | Rekap            | `g-kebutuhan` (data pengguna), `g-rekap` (Angket Proposal) |
| Guru  | Akun             | `g-akun`; ID/EN, Keluar                                    |
| Admin | Ringkasan        | `a-ringkasan`                                              |
| Admin | Sekolah & Akun   | `a-sekolah`, `a-siswa`, `a-pengguna`                       |
| Admin | Konten           | `a-materi`                                                 |
| Admin | Laporan & Sistem | `a-laporan`, `a-audit`, `a-panduan`; ID/EN, Keluar         |

Shell: sidebar putih dengan group title tenang, active sage, contextual header dengan judul dan identitas role, konten scroll normal, dan footer atribusi yang tetap terbaca. Jangan menambah menu profil kosong untuk siswa/admin.

### 3.2 Mobile/tablet

| Role  | Maksimum 5 item tetap                                                                                  | Isi Menu                                                                                                                                      |
| ----- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Siswa | Beranda → `beranda`; Rencana → `rencana`; Fokus → `fokus`; Perkembangan → `capaian`; Menu              | Seluruh 12 tujuan dikelompokkan; termasuk Target Harian, Panduan, Rangkum, Kenali, Refleksi, Konsultasi, Jadwal BK, Privasi; ID/EN dan Keluar |
| Guru  | Dasbor → `g-dasbor`; Kotak Masuk → `g-masuk`; Jadwal → `g-jadwal`; Tindak Lanjut → `g-tl`; Menu        | Seluruh 13 tujuan, termasuk Pengingat Manual, Panduan, kelas/konten/rekap/akun; ID/EN dan Keluar                                              |
| Admin | Ringkasan → `a-ringkasan`; Sekolah → `a-sekolah`; Pengguna → `a-pengguna`; Laporan → `a-laporan`; Menu | Seluruh 8 tujuan, termasuk Data Siswa, Materi, Audit, Panduan & Uji; ID/EN dan Keluar                                                         |

Ketentuan interaksi:

- Header mobile menampilkan konteks dan akses bahasa/profil/Menu yang bisa dijangkau keyboard. Bottom nav tidak scroll horizontal dan tidak memotong label menjadi kata pertama secara otomatis.
- `rencana/target-harian` memiliki subnav yang jelas; `kenali/capaian/refleksi` memiliki subnav Perkembangan. Semua tetap melakukan `navigate(view)` ke key existing.
- Active group konsisten: Target Harian menandai Rencana; Kenali/Refleksi menandai Perkembangan. Subview tetap punya nama aktif spesifik. Halaman sekunder dapat menandai Menu sesuai metadata.
- Membuka/menutup **Menu tidak memanggil `navigate()`** agar timer tidak berhenti hanya karena membuka navigasi. Memilih tujuan berbeda mengikuti `navigate()` existing dan tetap menghentikan timer seperti baseline.
- Safe-area bawah dan padding konten/footer dihitung dari tinggi nav; kontrol terakhir tidak tertutup. Dialog Menu menggunakan lifecycle fokus yang sama dengan modal, tanpa modal bertumpuk.
- Gunakan breakpoint yang dibuktikan oleh konten pada 1440/768/390; angka 860 existing dapat dievaluasi tanpa menghilangkan akses pada ukuran transisi.

## 4. Paket implementasi berurutan

Setiap paket menghasilkan diff kecil yang bisa direview. Jangan menganggap dokumen ini sebagai izin mulai source pada Tahap 1.

| Paket                                          | Ketergantungan    | Deliverable konkret                                                                                                                          | File/area utama                                                                                      | Gate selesai                                                                                                                         |
| ---------------------------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| P0 — Discovery                                 | Tidak ada         | Audit, inventaris 38 view, baseline, risiko, rencana/checklist                                                                               | Tiga dokumen ini                                                                                     | Selesai pada tahap ini; tunggu review arah berikutnya                                                                                |
| P1 — Fondasi visual                            | Review P0         | Tokens, font/fallback, ikon outline lokal, Button/Field/Status/Panel, kontrak form/dialog                                                    | `styles/*`, `components/resource-ui.js`, opsional icons, `index.html` hanya font/metadata presentasi | Build/unit; contoh kontrol keyboard, contrast, disabled/loading/error; halaman legacy masih berfungsi                                |
| P2 — Shell + pilot siswa                       | P1                | Sidebar grouped, header, bottom nav/Menu tiga role, subnav Rencana/Perkembangan; dashboard siswa dengan next action dan agenda aktual        | `components/navigation*`, `layout.css`, `responsive.css`, dashboard siswa                            | Semua view tetap bisa dicapai per role, ID/EN mobile tersedia, timer/Menu benar; review visual pilot 1440/768/390 sebelum penyebaran |
| P3 — Landing & auth & informasi                | Pilot P2 diterima | Hero editorial, manfaat/alur/panduan/etika; auth layouts tiga role, daftar siswa, bantuan, halaman kontribusi/terms/footer                   | `pages/*`, auth renderer saja, `work-footer.js`, landing/auth/work-info CSS                          | Login picker/URL admin/history/daftar validasi dan atribusi lulus, semua konten tetap; no auth contract diff                         |
| P4 — Panduan & perencanaan siswa               | P3                | Library 9 topik/dialog baca; Rencana & Alarm, Target/Evaluasi Harian, jadwal mobile/desktop, add/edit dialogs                                | `features/guides/*`, `planner/*`, `learning/*`, CSS terkait                                          | Materi ID/EN/PDF/TXT/lampiran; dua model jadwal tidak tercampur; CRUD/revision/fallback diuji fixture                                |
| P5 — Fokus & catatan siswa                     | P4                | Focus layout tenang, angka tabular/kontras; checklist; notes list/form/share; alarm presentation                                             | `focus/*` bagian markup, `notes/*`, modal/feature CSS, reminder markup bila perlu                    | Start/pause/reset/mode/selesai dan ID DOM tetap; create/delete/share notes tetap; tidak menambah fitur edit palsu                    |
| P6 — Perkembangan, pendampingan, privasi siswa | P5                | Kenali/Capaian/Refleksi, questionnaire legacy/V2; komposer/riwayat, janji, pengingat pribadi, privasi                                        | habits/progress/reflections/questions/consultations/appointments/privacy renderer                    | Periode/cumulative/75% tetap; izin terpisah; error/draft/retry; janji/status/cakupan hapus tetap                                     |
| P7 — Guru BK                                   | P6                | Dashboard action-first, kelas, inbox master/detail, jadwal/manual reminders, shared/follow-up, tips/questions, kedua rekap, akun             | Semua renderer `g-*` pada inventaris audit; komponen yang sudah sama digunakan kembali               | Seluruh 13 tujuan guru dan aksi existing; proposal vs aktual jelas; sourceKey/read-only sekolah/izin tetap                           |
| P8 — Admin pusat                               | P7                | Delapan halaman admin, filter/table/list/pagination, editor akun/sekolah/materi, laporan/chart/audit/checklist                               | `features/admin/*`, management CSS                                                                   | Scope sekolah/topik dan revisi, self-protection, null KPI, XLSX valid, metadata privat tidak muncul; delayed filters terverifikasi   |
| P9 — Konsolidasi & validasi                    | P3–P8             | Dialog/notice/empty/error/loading global; hilangkan visual lama/alias tak dipakai; regresi semua route/state/bahasa/viewport; laporan parity | Semua presentasi yang belum konsisten, pengujian relevan, docs hasil                                 | Checklist lengkap dengan bukti; temuan fungsi/tampilan diselesaikan atau gap dinyatakan jujur; tanpa merge/deploy                    |

UI primitives/dialog diperiksa sejak P1 dan dipakai setiap paket; P9 memastikan tidak ada renderer legacy atau state tersembunyi tertinggal. Halaman bersama seperti Panduan, questionnaire dan jadwal otomatis berdampak ke dua role dan harus diperiksa pada keduanya saat paketnya berjalan.

## 5. Spesifikasi per keluarga halaman

| Keluarga          | Urutan informasi/tindakan                                                                                                | Batas fungsi penting                                                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard siswa   | Nama/tanggal → next action berdasarkan task/keadaan akun → agenda hari ini → ringkasan 7 hari/menit total/balasan → tips | Jangan mencampur target resource ke metrik tasks lama; priority tetap helper existing; akun kosong diberi CTA tanpa angka simulasi |
| Perencanaan       | Pilih Rencana atau Target Harian → hari/tanggal → list/status/priority → tambah/edit → jadwal                            | Agenda hanyalah representasi data; tindakan tiap item memakai handler asal; blok waktu tidak menjanjikan alarm otomatis            |
| Fokus             | Mode → angka → start/pause/reset → total → checklist pendukung                                                           | Perilaku navigate/durasi/akumulasi tetap; hindari aria-live yang membacakan setiap detik                                           |
| Perkembangan      | Subnav → periode + nilai nyata → feedback → tindakan → izin share/agregasi bila relevan                                  | Tidak menambah streak/chart historis yang tidak didukung; threshold dan instrument tetap                                           |
| Catatan           | Form topik/isi/share → simpan → list catatan dengan status/hapus                                                         | Tidak menambah editor update tanpa alur aktual; konten pengguna tidak diterjemahkan otomatis                                       |
| Konsultasi/janji  | Pesan/riwayat atau daftar janji → detail/status → aksi → konteks privasi/reminder                                        | Satu balasan per pesan; perubahan janji menunggu persetujuan ulang; manual reminders bukan janji                                   |
| Guru management   | PageHeader + aksi → filter bila ada → list/table → detail/editor → feedback                                              | Tidak menambah assignment kasus, delete pertanyaan/kelas, atau hak materi admin                                                    |
| Admin             | Konteks sekolah/periode → toolbar → data → pagination → editor                                                           | Filter export sama; a-siswa read-only; null urgent bukan nol; audit tanpa teks sensitif                                            |
| Privasi           | Siapa melihat apa → riwayat consent jika didukung → cakupan hapus → konfirmasi                                           | Tidak mengubah default izin, janji anonimitas atau penghapusan yang tidak didukung                                                 |
| Panduan/informasi | Judul/deskripsi → konten/ilustrasi → langkah/contoh → lampiran/unduhan → kembali                                         | Semua 9 topik, ID/EN, PDF/TXT/path dan atribusi tetap; tidak mengarang completion                                                  |

## 6. Strategi verifikasi dan bukti review

### 6.1 Di setiap checkpoint

1. Periksa diff sebelum menjalankan: hanya `frontend/`, perubahan UI yang relevan, tidak ada handler/payload/role/storage key berubah.
2. Jalankan `npm.cmd test` dan `npm.cmd run build` pada checkpoint yang mengubah komponen bersama atau keluarga fitur selesai. Jangan menjalankan ulang tanpa perubahan/alasan baru.
3. Jalankan suite browser frontend pada P2/pilot dan paket fitur yang bermakna. Untuk perubahan satu area, gunakan subset test relevan; suite penuh pada P9. Tambahkan pengujian perilaku hanya untuk gap penting: Menu/semua tujuan, draft jaringan lambat, fokus dialog, timer, dan izin.
4. Simpan screenshot desktop 1440, tablet 768, mobile 390 pada `test-results/redesign-<paket>/`; sertakan role, view, bahasa, data source, dan state. Screenshot review font final perlu memakai font berhasil dimuat serta satu pemeriksaan fallback.
5. Catat acceptance pass/fail/blocked, command/exit/count, screenshot/path, dan batas bukti; jangan menandai server integration lulus dari fixture.

### 6.2 Strategi backend nyata dalam batas pengguna

Suite `test:ui` yang ada membuat akun/sekolah/janji/data di PostgreSQL. **Jangan jalankan selama larangan perubahan database pada sesi ini berlaku**, termasuk menjalankan bootstrap atau `dev:e2e` yang menyiapkan schema baru. Tidak perlu mengubah backend untuk melakukan redesign.

Validasi tahap ini dan implementasi frontend dapat memakai fixture pengujian existing secara terisolasi; produksi tetap data nyata. Untuk membuktikan persistensi/otorisasi server setelah redesign, perlu eksekusi pada lingkungan uji terisolasi yang penggunaan mutasinya secara eksplisit diizinkan. Bila izin itu tidak ada, laporkan integrasi mutasi sebagai **belum diuji**, jangan mengklaim parity integrasi penuh. Pengujian read-only dengan akun yang tersedia dapat melengkapi, tetapi tidak menggantikan bukti CRUD lintas sesi.

### 6.3 Bukti yang diserahkan pada pilot dan akhir

- Daftar file berubah dan batas presentasi/kontrak yang diperiksa.
- Matriks 38 view dan surface shared per role, termasuk semua modal/empty/error/loading/unavailable/suppressed.
- Screenshot before/after representative dengan viewport/bahasa/sumber data yang sama.
- Hasil build/unit/browser/release, gap dan temuan existing terpisah dari regresi baru.
- Daftar fitur yang tetap tersedia, serta bukti nyata bila pengujian integrasi diizinkan.
- Temuan usability siswa/guru bila sudah dilakukan; tidak mengisi hasil manusia dengan asumsi.

## 7. Kendali risiko dan urutan rollback

- Risiko utama R01–R14 pada audit menjadi daftar review wajib; P1/P2 terutama melindungi auth selector, lifecycle render/dialog, timer, dan reachability.
- Sebelum memindahkan field ke dialog baru, pastikan query ID, FormData name, busy handling, dan focus/error tetap; jangan memisahkan visual dari callback secara serentak dalam satu rewrite besar.
- Untuk draft/filter hilang, reproduksi dengan transport tertunda terlebih dahulu. Solusi yang dapat diterima adalah menjaga nilai UI sementara pada akun/view yang tepat, membersihkannya saat logout/akun berganti, tanpa localStorage baru atau perubahan cache layanan.
- Hindari menggandakan render seluruh shell atau memasang ulang reminder/global listener. Buka Menu memakai state/overlay UI, bukan route baru.
- Jika paket memicu regresi, hentikan penyebaran ke halaman lain, koreksi diff paket tersebut, lalu ulangi cek relevan. Jangan reset repo/database atau menimpa perubahan pengguna. Revert hanya perubahan milik paket melalui patch terarah.
- Penghapusan palette/kelas legacy dilakukan setelah parity halaman; jangan menghapus konten/fitur karena dianggap tidak cocok visual.

## 8. Titik review yang diminta

1. **Sekarang:** review rekomendasi arsitektur ES modules + shared presentation, grouping seluruh role, prioritas masalah, dan urutan paket.
2. **Sesudah P2:** review satu pilot dashboard siswa beserta shell desktop/mobile dan contoh form/dialog sebelum penerapan luas.
3. **Sesudah P9:** review parity, hasil pengujian, gap integrasi/aksesibilitas/usability, serta konsistensi seluruh layar.

Usulan font/ikon tidak membutuhkan pergantian framework atau dependency runtime. Keputusan tentang metode penelitian, klasifikasi urgensi, auto-reminder, reset password email, atau fitur domain baru tidak masuk redesign ini.

Tahap 1 berakhir pada dokumentasi dan ringkasan review. Tidak ada source aplikasi yang diubah oleh rencana ini.
