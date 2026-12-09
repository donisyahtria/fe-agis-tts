# Panduan membaca alur frontend

**Perkembangan frontend:** halaman tiga peran dan fitur pelengkap kini tersedia pada tahap frontend. Lihat [status frontend terbaru](frontend-tahap-pdf.md) untuk modul, pratinjau, dan ketergantungan backend. Dokumen ini tetap menjadi rujukan/snapshot tahap sebelumnya.

Mulai dari [index.html](../index.html), lalu [main.js](../src/main.js). Frontend memakai HTML, CSS, dan JavaScript ES modules dengan Vite. Fungsi renderer menghasilkan string HTML; event handler mengubah state atau memanggil API. Pola ini sama di berbagai fitur.

Panduan ini melanjutkan panduan `docs/alur-backend.md` pada repo backend. Komentar **TUJUAN**, **DIPANGGIL DARI**, dan **TERHUBUNG KE** tersedia pada setiap modul JavaScript frontend. Komentar fungsi menjelaskan pekerjaan dan keterkaitannya. HTML dan setiap stylesheet juga memiliki penjelasan peran.

## 1. Bedakan empat hal saat membaca kode

| Bagian | Contoh                                | Makna                                        |
| ------ | ------------------------------------- | -------------------------------------------- |
| Markup | `return appShell(...)`                | Menghasilkan string HTML untuk ditampilkan.  |
| State  | `getCurrentStudent().tasks.push(...)` | Mengubah data di memori tab browser.         |
| Render | `renderApp()`                         | Membaca state lalu menggambar ulang halaman. |
| Simpan | `saveChanges()` lalu `flushChanges()` | Menjadwalkan lalu mengirim data ke backend.  |

Mengubah state tidak otomatis memperbarui semua elemen layar. Menggambar ulang halaman tidak otomatis menyimpan data. `saveChanges()` menunggu 300 ms sebelum mencoba mengirim; status **Semua perubahan tersimpan** menandakan antrean berhasil diselesaikan. Toast seperti “Tersimpan” pada fitur dapat muncul lebih awal saat request masih mengantre.

## 2. Urutan baca yang disarankan

| Urutan | File                                                                                                                        | Pertanyaan saat membaca                                                |
| ------ | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 1      | [package.json](../package.json) dan [vite.config.js](../vite.config.js)                                                     | Perintah apa yang menjalankan frontend, dan ke mana `/api` diteruskan? |
| 2      | [index.html](../index.html)                                                                                                 | Di mana hasil halaman dan status sinkronisasi ditampilkan?             |
| 3      | [src/main.js](../src/main.js)                                                                                               | Modul apa yang dinyalakan sekali saat aplikasi dibuka?                 |
| 4      | [app/state.js](../src/app/state.js)                                                                                         | Data bersama disimpan di mana?                                         |
| 5      | [app/bootstrap.js](../src/app/bootstrap.js)                                                                                 | Bagaimana session dan halaman pertama diketahui?                       |
| 6      | [app/navigation.js](../src/app/navigation.js) dan [router.js](../src/app/router.js)                                         | Bagaimana `view` berubah menjadi halaman yang terlihat?                |
| 7      | [lib/events.js](../src/lib/events.js)                                                                                       | Bagaimana string HTML mendapat callback tombol/input?                  |
| 8      | [components/navigation.js](../src/components/navigation.js)                                                                 | Di mana menu/sidebar dan kerangka halaman disusun?                     |
| 9      | [features/auth/auth-page.js](../src/features/auth/auth-page.js) dan [auth-actions.js](../src/features/auth/auth-actions.js) | Ikuti satu fitur lengkap: form → request → dasbor.                     |
| 10     | [services/api.js](../src/services/api.js) dan [sync.js](../src/services/sync.js)                                            | Apa beda request langsung dan antrean penyimpanan?                     |
| 11     | [features/planner/planner.js](../src/features/planner/planner.js)                                                           | Ikuti contoh perubahan data: tambah tugas sampai masuk database.       |
| 12     | Peta fitur pada bagian 10                                                                                                   | Terapkan pola yang sama pada fitur lain.                               |
| 13     | [styles/index.css](../src/styles/index.css)                                                                                 | Bagaimana CSS dibagi dan dimuat?                                       |
| 14     | [tests/study.test.js](../tests/study.test.js) dan [tests/e2e/study.spec.js](../tests/e2e/study.spec.js)                     | Bagaimana perhitungan dan interaksi browser diperiksa?                 |

Semua path kode dalam panduan ini relatif terhadap root repo frontend. Vite memulai dari `index.html`, lalu mengikuti `src/main.js` dan import berikutnya. Folder `dist/` adalah hasil build otomatis dan tidak diedit untuk mengubah fitur.

## 3. Dari browser dibuka sampai halaman pertama terlihat

```text
Browser membuka http://localhost:5173
  → Vite menyajikan index.html
    → #root menampung halaman dinamis
    → #sync-status menampung status koneksi/penyimpanan
    → script module memuat src/main.js
      → import styles/index.css dan semua dependency JS
      → initializeNavigation(renderCurrentPage)
      → startSyncListeners()
      → startReminders()
      → bootstrap()
        → refreshData()
          → requestApi('/state')
          → GET /api/state ke backend
          → isi appState.user, appState.db, revision, schoolRevision
        → pilih home, beranda siswa, atau g-dasbor guru
        → renderApp() → renderCurrentPage()
```

Import ES modules memuat dependency sebelum badan modul pemanggil dijalankan. Definisi fungsi belum menjalankan isi fungsi; `bootstrap()` di bagian akhir main yang memulai pembacaan data awal.

`bootstrap()` memakai cookie session yang dikirim browser melalui request. Jika backend mengenali session, respons `/state` berisi profil pengguna. Frontend tidak perlu membaca token cookie HttpOnly.

Jika startup gagal, `bootstrap()` tetap menggambar halaman dan menampilkan error pada status, lalu memasang tombol **Hubungkan ulang**. Tombol itu memanggil `bootstrap()` lagi. Form belum tentu mempunyai daftar kelas jika `/state` belum berhasil dimuat.

### Vite dan API

[vite.config.js](../vite.config.js) menjalankan server lokal pada `localhost:5173` dengan `strictPort: true`. Jika port dipakai, Vite gagal memulai sehingga alamat frontend tidak berpindah tanpa diketahui konfigurasi Origin backend.

Browser selalu mengirim `/api` pada origin frontend. Saat dev/preview, Vite meneruskannya ke `BACKEND_URL` dari environment atau `.env` (default `http://127.0.0.1:3001`). Saat deploy, [vercel.json](../vercel.json) meneruskan request ke `${BACKEND_URL}/api/...` melalui external proxy Vercel. Backend berjalan di repo/proyek hosting tersendiri.

`BACKEND_URL` diisi tanpa `/api` dan tanpa slash terakhir. Di produksi gunakan HTTPS. Nilainya digunakan konfigurasi proxy; tidak perlu menambahkan `VITE_API_URL` atau mengganti fetch di setiap fitur. Cookie HttpOnly backend tidak memakai atribut Domain, sehingga melalui proxy disimpan browser pada domain frontend. Header Origin browser dipertahankan; backend memeriksanya terhadap `APP_ORIGIN`.

`npm.cmd run preview` menyajikan hasil build lokal pada port 5173 dengan proxy yang sama seperti dev. Jalankan backend pada terminal terpisah. Lihat [panduan deploy frontend](deploy.md).

## 4. Isi state dan masa hidup datanya

[app/state.js](../src/app/state.js) mengekspor objek yang diimpor bersama oleh fitur. Semua pengimpor menunjuk objek `appState` yang sama dalam satu tab.

| Properti           | Isi                                                               | Masa hidup/sumber                                                            |
| ------------------ | ----------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `user`             | Profil akun aktif atau `null`                                     | Diisi dari `/state`; bukan password/token.                                   |
| `db`               | Kelas, konten sekolah, inbox, shared, dan data siswa sesuai akses | Snapshot respons backend dalam memori, bukan Prisma Client/database browser. |
| `view`             | Nama halaman seperti `rencana` atau `g-masuk`                     | Hanya memori; router membaca nilai ini.                                      |
| `language`         | `id` atau `en`                                                    | Dibaca/disimpan melalui key localStorage `tts_lang`.                         |
| `remindersEnabled` | Preferensi label notifikasi                                       | localStorage `tts_notif_on`; bukan bukti izin Notification browser.          |
| `selectedMessage`  | ID pesan yang dibuka guru                                         | Hanya pilihan UI sementara.                                                  |
| `editingTip`       | ID tips yang sedang diedit                                        | Hanya pilihan UI sementara.                                                  |
| `focusTimer`       | Mode, sisa detik, run, interval, dan deadline saat mulai          | Objek terpisah dalam memori; tidak dipersistenkan sebagai timer.             |
| `authTabs`         | Pilihan masuk/daftar siswa (`s`) dan guru (`g`)                   | Objek terpisah untuk mode form.                                              |

`getCurrentStudent()` mengembalikan `appState.db.students[appState.user.email]` jika perannya siswa. Hasilnya referensi objek asli di state. Karena itu `m.tasks.push(...)` setelah `const m = getCurrentStudent()` langsung mengubah state siswa. Guru/pengunjung mendapat `null`, sehingga akses fitur siswa dibatasi terlebih dahulu oleh router.

Data belajar tetap disimpan di database backend. LocalStorage pada proyek ini hanya untuk preferensi bahasa/notifikasi; antrean perubahan dan draft input tidak disimpan di sana. Reload tab membuat state memori baru lalu membaca ulang data server.

### Istilah pendek pada data

`m` sering berarti data siswa saat ini, `t` judul, `b` isi, `a` jawaban refleksi, `cls` kelas akun, `n` nama kelas, `imp` penting, `urg` mendesak, dan `pub` diterbitkan. Nama pendek dipertahankan dari kontrak HTML awal; bentuk data lengkap dijelaskan pada schema backend dan panduan model pada repo backend (`docs/alur-backend.md`, bagian model database).

## 5. Perpindahan halaman dan penggambaran ulang

```mermaid
flowchart TD
  Click[Klik menu atau tombol] --> Navigate[navigate: ubah appState.view]
  Navigate --> Stop[Hentikan timer fokus]
  Stop --> Render[renderApp: panggil callback renderer]
  Render --> Guard[router: periksa halaman dan peran]
  Guard --> Reset[resetBindings: bersihkan daftar callback sementara]
  Reset --> Page[pages view: jalankan renderer fitur]
  Page --> Html[Hasil string HTML termasuk appShell]
  Html --> Root[Pasang innerHTML pada root]
  Root --> Events[mountEvents: pasang addEventListener]
  Events --> Ready[Halaman siap menerima interaksi]
```

`main.js` memasang `renderCurrentPage` sebagai callback ke `initializeNavigation()`. Fitur cukup mengimpor `renderApp()` dari navigation. Cara ini membuat fitur tidak perlu mengimpor router yang sudah mengimpor semua fitur.

`navigate(v)` mengganti halaman, menghentikan timer fokus, menggambar ulang, dan menggulir ke atas. `renderApp()` hanya meminta render halaman aktif; fungsi ini tidak otomatis menghentikan timer atau menyimpan data. Menu internal tidak memiliki URL tersendiri. Pengecualian sejak 6 Desember 2026 adalah `/admin/login`: [entry-route.js](../src/lib/entry-route.js) mengenali URL, bootstrap membuka form admin saat belum login, dan navigasi kembali ke `/` ketika meninggalkan form. Back/Forward mengikuti perubahan URL pintu masuk ini.

Navbar publik hanya menampilkan logo, bahasa, dan **Login**. `topbar()` membuka `openLoginChoices()` melalui modal bersama; popup menyediakan **Siswa / Guru BK**, menutup dialog, lalu membuka formulir peran yang dipilih. Admin tidak ditampilkan pada navbar/popup dan memakai URL langsung. [vercel.json](../vercel.json) mengarahkan `/admin/login` ke `index.html` agar refresh tetap berjalan setelah deploy. Pemeriksaan akses tetap dilakukan API backend.

Router mengembalikan pengguna ke home sesuai peran jika perannya tidak sesuai. `panduan` hanya untuk siswa pada workspace; Guru BK yang membuka view lama `panduan` diarahkan kembali ke dasbor Guru BK. Pemeriksaan ini membantu alur UI; perlindungan data tetap dilakukan backend pada endpoint.

### Mengapa input dapat kosong setelah render?

Router mengganti seluruh isi `#root`. Input yang nilainya baru berada pada DOM akan hilang saat node diganti, kecuali nilainya sudah masuk state dan dipakai renderer berikutnya. Contohnya callback tujuan belajar menyimpan input ke state, sedangkan teks form pesan baru masih berada pada textarea sampai tombol kirim dibaca.

`manualRefresh()` pada [app/actions.js](../src/app/actions.js) meminta konfirmasi jika ada textarea berisi teks, memanggil `refreshData()`, lalu render. Konfirmasi ini memeriksa textarea, bukan seluruh jenis input. `feedback.js` menyimpan referensi elemen `#sync-status`; router memanggil `mountFeedback()` sesudah render agar status simpan/error dan tombol retry tetap ada pada halaman.

## 6. Bagaimana tombol di string HTML dapat bekerja?

[lib/events.js](../src/lib/events.js) menjembatani template dan event DOM:

```js
// Contoh pola dari renderer; kode ini menghasilkan markup, belum menjalankan navigate.
return `<button ${bindAction('click', function () {
  navigate('rencana');
})}>Buka perencana</button>`;
```

1. Renderer memanggil `bindAction('click', callback)` ketika menyusun string.
2. `bindAction()` menyimpan callback pada Map dan mengembalikan atribut seperti `data-action="action-12"`.
3. Router memasukkan string menjadi elemen DOM lewat `innerHTML`.
4. `mountEvents(container)` mencari atribut itu, memasang `addEventListener`, lalu menghapus atribut/entri Map sementara.
5. Saat tombol diklik, browser memanggil callback yang telah terpasang.

`data-route` pada menu adalah penanda nama halaman pada markup dan digunakan juga oleh tes browser. Perpindahan halaman dijalankan oleh callback `navigate()` yang dipasang `bindAction`, bukan otomatis oleh atribut `data-route`.

Callback `function (event) { ... }` menerima event browser. Pada handler checkbox, `this.checked` membaca elemen yang dipasangi listener. Renderer sering menutup variabel seperti ID tugas atau indeks kelas di dalam callback; pola ini disebut closure. Karena itu handler tahu item mana yang dipilih tanpa menaruh fungsi pada `window`.

Modal memakai jalur serupa: `openModal(h)` memasukkan markup ke `document.body` lalu memanggil `mountEvents(m)`. Modal berada di luar root; untuk menutupnya panggil `closeModal()` atau klik latar. Render halaman tidak otomatis menghapus modal yang masih terbuka.

## 7. Mengikuti login, daftar, dan logout

```text
router → renderStudentAuthPage / renderTeacherAuthPage
  → siswa memilih tab lewat setAuthTab(); guru hanya masuk dengan akun dari admin
  → baca form ketika tombol ditekan
  → loginStudent/registerStudent/loginTeacher
  → authenticate(role, register)
    → periksa konfirmasi password/persetujuan untuk daftar
    → authBusy menahan klik ganda dan tombol dinonaktifkan
    → requestApi('/auth/login' atau '/auth/register', POST)
    → backend memvalidasi dan memasang cookie session
    → refreshData(): GET /state
    → navigate('beranda' atau 'g-dasbor')
    → status/toast dan tombol dipulihkan
```

Validasi frontend membantu memberi respons cepat. Backend tetap memeriksa format input, sekolah aktif, kelas terbuka, email, password/peran, dan persetujuan siswa. Hanya role siswa diterima di `/auth/register`. Guru tidak memiliki formulir daftar; admin membuat akun guru melalui Pengguna → Tambah pengguna → Guru BK dan menentukan sekolahnya. Akun guru yang sudah ada tetap memakai `/auth/login` seperti sebelumnya.

`passwordField()` hanya membuat input dan tombol tampil/sembunyikan password. `showAccountHelp()` membuka penjelasan bantuan; belum ada alur reset password melalui email.

Saat logout, `logout()` memanggil `flushChanges()` dahulu. Jika penyimpanan gagal, proses berhenti di catch sehingga logout belum dilanjutkan. Jika berhasil, POST `/auth/logout` mencabut session, timer dihentikan, state user/tab direset, lalu state publik dimuat dan halaman digambar ulang.

## 8. Alur penyimpanan dan sinkronisasi

### Contoh lengkap: menambah tugas

```text
Klik Tambah pada fitur rencana
  → planner.js: addTask()
    → query membaca judul, tanggal/jam, penting/mendesak, dan opsi alarm
    → buat objek { id, t, imp, urg, day, date, time, remind, fired, done }
    → getCurrentStudent().tasks.push(objek)
    → saveChanges(): dirty=true, tampilkan status pending, tunggu 300 ms
    → renderApp(): daftar langsung menampilkan tugas di state lokal
  → sync.js: flushChanges()
    → pilih data siswa + revision
    → requestApi('/student', PUT, body)
  → backend: student.routes → studentUpdate → updateStudent → Prisma User.data
    → cocokkan revision → simpan → naikkan revision
  → frontend menerima revision baru
    → jika ada perubahan baru saat request, kirim putaran berikutnya
    → jika semua selesai: status Semua perubahan tersimpan
```

Perubahan langsung terlihat sebelum server mengonfirmasi. Jika simpan gagal, state lokal yang berubah dipertahankan dan status menampilkan error; tidak ada rollback otomatis.

### Fungsi pada sync.js

| Fungsi                 | Kapan dipakai                                                                   | Yang dikerjakan                                                                                             |
| ---------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `saveChanges()`        | Goal, jadwal, tugas, rangkuman, refleksi, kelas, tips, dan data sejenis berubah | Menandai dirty; menggabungkan perubahan cepat dengan waktu tunggu 300 ms.                                   |
| `flushChanges()`       | Waktu tunggu selesai atau aksi harus memastikan simpan selesai                  | Menjalankan satu antrean PUT secara berurutan; menunggu request yang sudah berjalan.                        |
| `refreshData()`        | Startup, sesudah login/aksi langsung, tombol refresh                            | Flush dulu jika perlu, GET `/state`, lalu mengganti state/revision bila tidak ada edit baru selama request. |
| `retrySync()`          | Tombol Coba lagi dari status error                                              | Menghapus error tercatat lalu mencoba flush lagi dengan revision yang masih dimiliki.                       |
| `startSyncListeners()` | Sekali pada startup main.js                                                     | Memperingatkan penutupan tab saat dirty/saving dan mencoba simpan saat browser kembali online.              |

`structuredClone(body)` membuat snapshot payload. Perubahan objek state selanjutnya tidak ikut mengubah objek yang sedang dikirim. `dirty` yang kembali aktif selama request membuat loop mengirim putaran berikutnya. `saving` dan `savePromise` mencegah beberapa pemanggil menjalankan antrean paralel.

Data siswa dikirim sebagai `{ revision, data: getCurrentStudent() }` ke `/student`. Backend membuang field tak dikenal seperti `outbox`, karena pesan berasal dari tabel Message.

Data sekolah guru dikirim ke `/school`: `revision: schoolRevision`, `classes`, `content`, `follow`, dan `guruReminders`. Pengiriman memakai seluruh kumpulan field tersebut, bukan PATCH satu atribut. Sejak 6 Desember 2026, lampiran tidak dikirim oleh antrean guru; admin menyimpannya melalui `PUT /admin/materials/:schoolId`. Keduanya memakai revisi sekolah agar konflik tidak menimpa data.

### Kegagalan dan revision 409

`revision` adalah versi data, bukan jumlah edit. Setelah PUT sukses, frontend menggantinya dengan angka dari backend. Dua tab yang menyimpan versi lama dapat mengalami 409. Layanan sync menyimpan error ini dan menolak flush berikutnya; status 409 tidak menampilkan tombol retry biasa.

`refreshData()` mencoba flush terlebih dahulu. Karena itu tombol **Perbarui data** juga dapat tertahan ketika masih ada konflik, bukan otomatis membuang state lokal dan menyelesaikannya. Salin perubahan penting, lalu reload tab untuk memulai state baru dari server. Reload dapat membuang perubahan lokal yang belum tersimpan.

Event `online` menghapus error tercatat dan mencoba lagi, tetapi tidak mengambil revision baru; konflik 409 tetap bisa terjadi. Tidak ada penggabungan perubahan antarperangkat atau antrean offline persisten pada versi ini. `beforeunload` hanya meminta browser menampilkan peringatan penutupan; bukan mengirim request simpan yang dijamin selesai.

### Request langsung di luar antrean

| Aksi                   | Endpoint                                             | Pemanggil                |
| ---------------------- | ---------------------------------------------------- | ------------------------ |
| Login/daftar/logout    | `POST /auth/login`, `/auth/register`, `/auth/logout` | auth-actions.js          |
| Ambil state            | `GET /state`                                         | sync.js                  |
| Pesan konsultasi siswa | `POST /messages`                                     | student-consultations.js |
| Balasan/status guru    | `PATCH /messages/:id`                                | teacher-consultations.js |
| Profil/password guru   | `PATCH /account`                                     | account.js               |
| Hapus data siswa       | `DELETE /student/data`                               | privacy.js               |

Semua path pada tabel mendapat awalan `/api` dari `requestApi()`. Fungsi ini menyusun header JSON, menserialisasi body, dan mengirim cookie same-origin. Respons gagal melempar Error dengan `status`; gangguan fetch melempar pesan koneksi. Pemanggil menentukan apakah error muncul di form, toast, atau indikator sync.

## 9. Konsultasi dari dua akun

1. Siswa membuka `hubungi`; `renderStudentConsultations()` membaca `m.outbox` dari state.
2. `/state` memasok `db.gurus` berisi Guru BK aktif di sekolah siswa. Form menampilkan pilihan wajib; roster yang tidak sesuai kontrak dianggap belum terverifikasi, sedangkan roster kosong yang berhasil dimuat menjelaskan bahwa belum ada Guru BK aktif.
3. `sendMessage()` memvalidasi ulang penerima terhadap roster, membaca teks/topik/pilihan berbagi dan menyiapkan `pendingMessage` dengan ID numerik string 10–16 digit.
4. `flushChanges()` menyelesaikan data belajar terlebih dahulu, sehingga refleksi terbaru tersedia bagi backend saat membuat salinan pesan.
5. POST `/messages` menyimpan `recipientId`; backend memvalidasi guru aktif dan sekolah, dan retry hanya menggunakan ID yang sama untuk payload identik.
6. Sesudah berhasil, `pendingMessage` dikosongkan lalu `/state` diambil ulang. Riwayat siswa dan inbox mengonsumsi `recipientName` dari server; pesan tanpa penerima khusus mengikuti akses legacy di sekolah.
7. Guru mengambil `/state`; inbox memuat pesan yang ditujukan kepada guru tersebut dan pesan legacy sekolah, beserta `revision` masing-masing.
8. `replyToMessage()` mengirim reply dan status Selesai; `setMessageStatus()` mengirim status dengan reply yang sudah ada. Keduanya PATCH dengan revision pesan, kemudian refresh/render.
9. Siswa menekan **Perbarui data** untuk memuat balasan terbaru.

Tidak ada WebSocket atau polling pesan otomatis. Perubahan akun lain baru terlihat saat `/state` diambil lagi. Revisi pesan terpisah dari revisi data belajar/sekolah.

`pendingMessage` hanya berada di memori modul selama tab hidup dan dikosongkan ketika konteks akses berubah. ID retry dipakai ulang hanya ketika penerima, topik, isi, dan pilihan berbagi sama; perubahan salah satu field membuat ID baru. Reload menghapus payload retry ini. Refleksi yang dilampirkan pesan adalah salinan dari data siswa di backend; mencabut berbagi refleksi utama tidak menghapus salinan pesan terdahulu.

## 10. Peta halaman, fungsi fitur, dan data yang terhubung

Semua path modul fitur pada tabel relatif terhadap `src/`. Renderer umumnya menghasilkan HTML; aksi lokal memanggil `saveChanges()` lalu `renderApp()`, kecuali disebut sebagai request langsung.

| View / modul                                                                                               | Fungsi dan alurnya                                                                                                                                                                                                                | Data / hubungan                                                                                               |
| ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `home` — [pages/home.js](../src/pages/home.js)                                                             | `renderHomePage()` membuat halaman pengenalan, kartu fitur, dan tombol panduan/login.                                                                                                                                             | `topbar`, `translate`, `navigate`, `openGuide`.                                                               |
| `login-siswa`, `login-guru` — [auth-page.js](../src/features/auth/auth-page.js)                            | `setAuthTab`, `authTabsMarkup`, `passwordField` menyusun mode/input; dua renderer membuat halaman; empat wrapper login/daftar meneruskan ke `authenticate`; `showAccountHelp` membuka modal.                                      | `authTabs`, kelas dari state, POST auth pada auth-actions.js.                                                 |
| `beranda` — [student-dashboard.js](../src/features/dashboard/student-dashboard.js)                         | `renderStudentDashboard()` menghitung tugas minggu ini, balasan, pengingat, dan total fokus. Tombol menuju fitur lain.                                                                                                            | `weeklyTasks`, `weeklyCompletion`, data siswa dan tips terbit.                                                |
| `g-dasbor`, `g-rekap` — [teacher-dashboard.js](../src/features/dashboard/teacher-dashboard.js)             | `renderTeacherDashboard()` merangkum state guru; `renderNeedsSummary()` menampilkan angket proposal tetap n=15.                                                                                                                   | Hitungan akun dari kelas/inbox/shared; rekap angket tidak berasal dari jawaban aplikasi.                      |
| `rencana` — [planner.js](../src/features/planner/planner.js)                                               | `renderPlannerPage()` menyusun form/daftar; `setScheduleBlock(k,v)` mengubah blok; `addTask`, `deleteTask`, `toggleTask` mengelola tugas. Input tujuan mengubah goal lewat callback.                                              | `goal`, `plan`, `tasks` pada siswa → PUT `/student`.                                                          |
| `fokus` — [focus.js](../src/features/focus/focus.js)                                                       | `renderFocusPage`, `formatTime`, `setFocusMode`, `resetTimer`, `toggleTimer`, dan `saveFocusCheck` mengatur tampilan, timer, serta checklist.                                                                                     | `focusTimer` sementara; total `focus`, `distractions`, `environment` → `/student`.                            |
| `panduan` — [guides.js](../src/features/guides/guides.js) | `studyGuides` memuat materi; `renderGuidesPage` membuat kartu dan `openGuide` membuka modal baca. Route workspace dibatasi ke siswa; materi publik tetap memakai pembaca bersama. | Lampiran dari `db.guideAttachments` melalui `/state`; siswa membaca. Guru BK tidak memiliki route/menu ini. |
| `a-materi` — [admin-materials.js](../src/features/admin/admin-materials.js) | Admin memilih sekolah/topik, menambah/edit/hapus metadata lampiran melalui editor. Snapshot sekolah/topik/revisi dipertahankan selama dialog dibuka. | `GET/PUT /admin/materials/:schoolId` → `SchoolState.attachments`; bukan upload biner. |
| `kenali` — [habits.js](../src/features/habits/habits.js)                                                   | `renderHabitsPage()` membuat enam pertanyaan; `saveHabits()` memastikan semua terisi; `habitFeedback(h)` membagi jawaban >=3 dan <3 menjadi umpan balik.                                                                          | `habit`: enam angka 1–4 → `/student`; refleksi umum, bukan diagnosis.                                         |
| `capaian` — [progress.js](../src/features/progress/progress.js)                                            | `weeklyCompletion(m)` membagi tugas selesai dengan total; `renderProgressPage` memberi saran dengan batas 75%. Tanpa tugas hasil 0.                                                                                               | Tugas tanggal hari ini sampai enam hari sebelumnya; menit fokus adalah total tersimpan.                       |
| `rangkum` — [notes.js](../src/features/notes/notes.js)                                                     | `renderNotesPage()` membuat form/daftar; `addNote()` menyimpan judul/isi/share; `deleteNote(id)` membuang catatan.                                                                                                                | `notes` → `/student`; `db.shared` lokal diperbarui sementara lalu disusun ulang backend saat refresh.         |
| `refleksi`, `g-refl` — [reflections.js](../src/features/reflections/reflections.js)                        | `renderReflectionPage`, `saveReflection` mengelola tiga jawaban dan izin; `renderSharedReflections` menampilkan hasil filter server dan tombol `addFollow`.                                                                       | `refl` siswa → `/student`; guru membaca `db.shared` dari `/state`.                                            |
| `hubungi` — [student-consultations.js](../src/features/consultations/student-consultations.js)             | `renderStudentConsultations`, `addStudentReminder`, `deleteStudentReminder`, `sendMessage`.                                                                                                                                       | Pengingat `bkReminders` → `/student`; pesan POST `/messages`; outbox dari `/state`.                           |
| `g-masuk`, `g-jadwal` — [teacher-consultations.js](../src/features/consultations/teacher-consultations.js) | `renderTeacherInbox`, `setMessageStatus`, `replyToMessage`; `renderCounselingSchedule`, `addTeacherReminder`, `deleteTeacherReminder`.                                                                                            | Balasan/status PATCH pesan langsung; `guruReminders` → `/school`.                                             |
| `g-kelas` — [classes.js](../src/features/classes/classes.js)                                               | `renderClassesPage` membuat tabel/buka-tutup; `showNewClassForm` membuka modal; `addClass` menolak nama kosong/duplikat lokal.                                                                                                    | `db.classes` → `/school` → Classroom; tutup kelas membatasi pendaftaran baru.                                 |
| `g-tl` — [follow-up.js](../src/features/follow-up/follow-up.js)                                            | `renderFollowUpPage` memiliki callback tambah, centang, hapus; `addFollow(index)` menyalin 150 karakter awal entri shared.                                                                                                        | `db.follow` → `/school`; salinan teks, bukan relasi ke catatan asli.                                          |
| `g-konten` — [tips.js](../src/features/tips/tips.js)                                                       | `renderTipsPage` membuat form/daftar; `saveTip(p)` membuat/memperbarui dengan pub sesuai p. Callback daftar memilih edit atau menghapus.                                                                                          | `editingTip` sementara; `db.content` → `/school`. Backend menyaring draf untuk siswa/pengunjung.              |
| `g-akun` — [account.js](../src/features/account/account.js)                                                | `renderAccountPage()` menampilkan profil; `saveAccount()` flush → PATCH → refresh/render.                                                                                                                                         | `/account`; password kosong berarti tetap memakai password lama.                                              |
| `privasi` — [privacy.js](../src/features/privacy/privacy.js)                                               | `renderPrivacyPage()` menjelaskan data; `clearMyData()` konfirmasi → flush → DELETE → refresh/render.                                                                                                                             | `/student/data` menghapus data belajar dan pesan, mempertahankan akun/session.                                |
| Pengingat global — [reminders.js](../src/features/reminders/reminders.js)                                  | `startReminders` memeriksa waktu; `playAlarmSound` membuat nada; `enableNotifications` meminta izin; `triggerSystemAlert` menampilkan suara/notifikasi/modal.                                                                     | Tugas/pengingat siswa atau guru; flag fired ikut disimpan lewat sync.                                         |

## 11. Timer, pengingat, dan tanggal

### Timer fokus

`focusTimer.left` awalnya 1500 detik (25 menit). Mode `rehat` memakai 300 detik. Saat mulai, kode menyimpan `deadline = Date.now() + left * 1000`, lalu menghitung sisa dari deadline setiap detik. Ini mengurangi penumpukan selisih akibat interval yang terlambat.

Ketika fokus selesai, kode menambah `m.focus` sebanyak 25, menjadwalkan simpan, dan menampilkan alarm. Setelah rehat/fokus selesai, mode diganti ke sesi berikutnya tetapi belum berjalan sampai tombol Mulai ditekan. `navigate()` menghentikan sesi yang sedang berjalan; sisa detik tidak dipersistenkan ke backend. Reload mengembalikan timer ke keadaan awal.

### Pengingat tugas dan konseling

`startReminders()` dipasang sekali dari main.js dan memeriksa setiap 15 detik:

- Siswa: tugas dengan `remind=true`, `done=false`, `fired=false`, tanggal dan menit yang cocok; juga `bkReminders` dengan `fired=false`.
- Guru: `guruReminders` dengan `fired=false` dan tanggal/menit yang cocok.
- Sebelum alarm, `fired=true` ditandai lalu `saveChanges()` dipanggil agar pemeriksaan berikutnya tidak mengulang item yang sama di state ini.

Perbandingan memakai tanggal dan jam lokal perangkat, sampai presisi menit. `day` adalah label; yang menentukan pemicu adalah `date` dan `time`. Tidak ada pemeriksaan susulan untuk semua pengingat yang sudah terlewat. Browser dapat menunda interval pada tab latar; halaman tertutup tidak menjalankan kode ini. Ini bukan push notification terjadwal oleh server.

`enableNotifications()` menyimpan preferensi UI meskipun browser tidak memberikan izin notifikasi sistem. `triggerSystemAlert()` hanya mencoba Notification bila izin sebenarnya `granted`. Loop pengingat saat ini tidak mengecek `remindersEnabled` sebagai syarat alarm; nilai itu dipakai untuk preferensi/label tombol. Suara Web Audio juga bergantung pada dukungan dan kebijakan interaksi browser.

### Tanggal dan capaian

[lib/study.js](../src/lib/study.js) menyediakan `localDate(date)` supaya tanggal tidak bergeser akibat `toISOString()`/UTC. `weeklyTasks(student, now)` memilih hari ini dan enam hari sebelumnya, termasuk kedua batas. Ini rentang bergerak tujuh hari, bukan reset Senin.

[lib/dates.js](../src/lib/dates.js) menyediakan `dayName(value)`. Tanggal formulir dijadikan waktu 12:00 lokal, lalu nama hari Indonesia diambil. Mengganti bahasa UI tidak menerjemahkan otomatis teks data pengguna atau label hari yang sudah disimpan.

## 12. Komponen dan utility bersama

| File                                                        | Fungsi                                                                                                                | Terhubung ke                                                                     |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| [components/navigation.js](../src/components/navigation.js) | `topbar`, `languageToggle`, `studentNavigation`, `teacherNavigation`, `appShell`, `pageHeader`, `countClassStudents`. | Menu, sidebar/tabbar, bahasa, logout, manualRefresh, dan hitungan kelas backend. |
| [components/modal.js](../src/components/modal.js)           | `openModal(h)`, `closeModal()`.                                                                                       | Panduan, form kelas, bantuan akun, alarm; event dipasang melalui mountEvents.    |
| [components/feedback.js](../src/components/feedback.js)     | `toast(m)`, `syncStatus(message,state,onRetry)`.                                                                      | Aksi fitur dan status koneksi/simpan; toast hilang setelah 2,5 detik.            |
| [lib/dom.js](../src/lib/dom.js)                             | `query(s)`, `escapeHtml(s)`.                                                                                          | Membaca elemen pertama cocok dan meloloskan teks dinamis sebelum template.       |
| [lib/events.js](../src/lib/events.js)                       | `bindAction`, `mountEvents`, `resetBindings`.                                                                         | Siklus renderer → HTML → DOM → callback.                                         |
| [lib/preferences.js](../src/lib/preferences.js)             | `loadPreference(k,d)`, `savePreference(k,v)`.                                                                         | JSON localStorage untuk bahasa/notifikasi; kegagalan storage memakai fallback.   |
| [i18n/index.js](../src/i18n/index.js)                       | `translate(k)`, `setLanguage(l)`.                                                                                     | Kamus id/en, bahasa state/dokumen, preferensi browser, dan render ulang.         |

`escapeHtml()` mengubah karakter `& < > " '` menjadi entity ketika menampilkan teks pengguna. Ini bukan validasi URL; protokol tautan lampiran diperiksa terpisah di fitur/backend. `innerHTML` tetap diperlukan untuk string markup yang sengaja disusun aplikasi. Pesan toast/status memakai `textContent`.

Sejak penyesuaian 6 Desember 2026, tidak ada bubble status/notifikasi melayang di bawah. Status siap/koneksi hanya tersedia untuk pembaca layar. Status `pending`/`saved` saat login dan error ditampilkan sebagai teks pada halaman; `toast()` menampilkan pesan singkat di halaman/dialog selama 2,5 detik. Referensi node dipertahankan ketika router mengganti HTML agar retry tidak kehilangan handler. Modal pilihan peran, panduan dan alarm tetap mengikuti alurnya sendiri.

Terjemahan memakai bahasa aktif, fallback kamus Indonesia, lalu key itu sendiri. Beberapa nilai kamus memang berisi markup statis. `setLanguage()` menggambar ulang halaman; draft form yang belum ada di state dapat ikut hilang sebagaimana render lainnya.

## 13. HTML dan pembagian CSS

`index.html` memuat metadata, font, root aplikasi, status, dan script module. CSS masuk dari main.js melalui [styles/index.css](../src/styles/index.css). Urutannya memengaruhi cascade: aturan lebih akhir dapat menimpa aturan sebelumnya sesuai specificity.

| Urutan / stylesheet                            | Peran dan markup yang memakai                                                                                                             |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| [base.css](../src/styles/base.css)             | Token warna/ukuran pada `:root`, reset, tipografi, tombol, form, kartu, grid, utility bersama. Mulai di sini untuk mengganti warna dasar. |
| [landing.css](../src/styles/landing.css)       | Topbar, hero, kartu fitur, langkah penggunaan, footer pada halaman publik.                                                                |
| [auth.css](../src/styles/auth.css)             | Form auth, tab, pesan error, checkbox, dan elemen login/daftar.                                                                           |
| [layout.css](../src/styles/layout.css)         | App shell, sidebar, navigasi, konten utama, header, dan dasar tabbar setelah login.                                                       |
| [features.css](../src/styles/features.css)     | Timer/ring, blok jadwal, daftar item, prioritas, konsultasi, dan grafik ringkas fitur.                                                    |
| [feedback.css](../src/styles/feedback.css)     | Overlay modal, kartu dialog, toast, dan animasinya.                                                                                       |
| [guides.css](../src/styles/guides.css)         | Kartu lampiran pada modal panduan baca; kontrol pengelolaan hanya pada halaman admin. |
| [responsive.css](../src/styles/responsive.css) | Penyesuaian breakpoint, sidebar menjadi tabbar, beberapa kontrol bersama, dan `#sync-status`. Diimpor terakhir.                           |

Sebagian komponen masih memakai atribut `style` di template, mengikuti desain HTML asal. Jika sebuah tampilan tidak berubah setelah mengedit CSS, periksa juga style pada renderer terkait. `--p` adalah warna utama ungu, `--t` toska, `--bg` latar, dan `--mu` warna teks redup; token lain dijelaskan lewat konteks pemakaiannya di base.css.

## 14. Perintah dan pengujian

Jalankan perintah dari root repo frontend. Repo memiliki package.json, lockfile, dan dependency sendiri; tidak memakai npm workspaces.

| Perintah              | Yang dijalankan                                                                          |
| --------------------- | ---------------------------------------------------------------------------------------- |
| `npm.cmd ci`          | Memasang dependency sesuai package-lock.json milik frontend.                             |
| `npm.cmd run dev`     | Vite pada localhost:5173; jalankan backend di terminal lain.                             |
| `npm.cmd run build`   | Menghasilkan dist/; tidak membuat tabel atau mengakses file backend.                     |
| `npm.cmd run preview` | Melihat hasil build pada localhost:5173 dengan proxy backend.                            |
| `npm.cmd test`        | Unit test Node untuk tanggal lokal dan batas tujuh hari.                                 |
| `npm.cmd run test:ui` | Menyalakan Vite lalu menguji interaksi browser terhadap backend tes yang sudah berjalan. |
| `npm.cmd run format`  | Merapikan kode dan dokumentasi frontend dengan Prettier.                                 |

Unit test tidak membuka browser karena fungsi tanggal tidak memerlukan DOM. Pengujian interaksi berada di [tests/e2e/study.spec.js](../tests/e2e/study.spec.js) dan [playwright.config.js](../playwright.config.js). Akun siswa/guru memakai browser context terpisah sehingga cookie tidak bercampur.

Untuk tes browser lokal, pada terminal backend jalankan `npm.cmd run generate` lalu `npm.cmd run dev:e2e`. Backend membuat schema PostgreSQL sementara, memakai APP_ORIGIN localhost:5173 dan akun admin tes untuk membuat guru. Setelah API siap, jalankan `npm.cmd run test:ui` pada terminal frontend. Tes memakai Microsoft Edge terpasang; port 5173/3001 harus tersedia. Tekan Ctrl+C pada terminal backend setelah tes selesai. Repo frontend tidak memerlukan folder sibling backend: koneksinya hanya melalui BACKEND_URL/HTTP.

## 15. Menentukan file saat mencari alur tertentu

| Yang dicari                                             | Mulai dari                                                                                                                                             |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Halaman mana yang pertama dibuka?                       | main.js → bootstrap.js → state dari `/state`.                                                                                                          |
| Tombol menu menuju fungsi mana?                         | components/navigation.js → navigate → router.pages.                                                                                                    |
| Kenapa tombol di template belum bekerja?                | bindAction, pemasangan innerHTML, lalu mountEvents pada root/modal.                                                                                    |
| Kenapa input kosong setelah klik/ganti bahasa?          | renderCurrentPage mengganti DOM; cek apakah nilai sudah masuk state.                                                                                   |
| Kenapa perubahan terlihat tetapi belum ada di database? | saveChanges → dirty/debounce → flushChanges → status/response API.                                                                                     |
| Kenapa Perbarui data tertahan?                          | refreshData memanggil flush; periksa error jaringan atau konflik revision.                                                                             |
| Kenapa pesan/balasan akun lain belum muncul?            | GET `/state` belum dijalankan kembali; gunakan Perbarui data.                                                                                          |
| Kenapa alarm tidak berbunyi?                            | reminders: tanggal/jam/fired/done, tab terbuka, interval browser, izin notifikasi/audio.                                                               |
| Kenapa timer berhenti saat pindah halaman?              | navigate menghentikan focusTimer; timer tidak disimpan sebagai job backend.                                                                            |
| Kenapa angka mingguan berbeda dari total tugas?         | weeklyTasks menyaring tanggal; focus yang tampil tetap total tersimpan.                                                                                |
| Di mana menambah halaman baru?                          | Buat renderer fitur, daftarkan pada pages di router, pasang menu/aksi navigate, dan tentukan akses peran. Jika memakai API baru, lanjutkan ke backend. |
| Di mana warna/layout diubah?                            | styles/index.css → stylesheet terkait → class atau style pada renderer.                                                                                |

Untuk latihan, ikuti satu aksi: **buka aplikasi → login siswa → tambah tugas → tunggu status tersimpan → centang tugas → buka capaian → kirim konsultasi → guru refresh dan membalas → siswa refresh**. Gunakan komentar pada file yang dilewati untuk mengikuti hubungan antara UI, state, sinkronisasi, dan backend.

## Perluasan materi dan persiapan rilis

Materi statis dipisahkan pada guide-content.js, guide-materials.js dan guide-exercises.js. Renderer memakai aset public/materi/; scripts/build-docs.mjs menghasilkan PDF/SVG tanpa database. Instrumen draf dan analisis skor ada pada scripts/research-forms.mjs dan analyze-evaluation.mjs. Paket pengujian ada pada docs/pengujian/README.md.

Resource janji memakai opsi freshOnEnter: snapshot baru diambil ketika halaman berubah, sedangkan render ulang pada halaman yang sama tetap memakai cache. Tombol Perbarui data global memuat /state dan membuang cache resource agar angka dan daftar terbaru dapat diminta lagi. Mutasi yang berhasil tetap membuang cache melalui writeResource().

## Identitas karya dan dokumen penyerahan

`src/content/work-identity.js` menyimpan identitas publik. `components/work-footer.js` dipasang sekali oleh router pada semua halaman. `pages/work-info.js` menampilkan kontribusi dan ketentuan; `lib/entry-route.js`, bootstrap dan navigation menjaga URL langsung/refresh/Back pada halaman publik. `scripts/build-docs.mjs` menggunakan identitas yang sama untuk PDF, ilustrasi serta `public/karya.json`, dan tidak menimpa template CSV yang sudah ada. Script `archive-handover.py` tersedia di kedua repo secara mandiri. Panduan serta batas hasilnya ada di [dokumentasi penyerahan](penyerahan/README.md).
