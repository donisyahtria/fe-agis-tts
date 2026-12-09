# Kontrak integrasi frontend tahap kelengkapan PDF

**Pembaruan integrasi:** endpoint baru sudah dibuat pada backend PostgreSQL. Lihat [perubahan kontrak dan uji nyata](integrasi-backend.md). Teks berikut adalah kontrak rancangan tahap frontend, dengan ketentuan revisi terbaru pada dokumen integrasi. Pratinjau memakai transport sintetis dalam memori, bukan implementasi database dan bukan bukti keamanan server.

## Aturan umum

- Awalan semua endpoint `/api`; browser tetap menggunakan proxy pada domain frontend dan cookie HttpOnly. Role adalah `siswa`, `guru`, atau `admin`.
- Backend wajib memeriksa role, status akun/sekolah, keanggotaan sekolah, kepemilikan, dan field yang dapat diubah pada setiap request. Menyembunyikan tombol tidak menjadi pengamanan server.
- Jangan kirim password/hash, catatan pribadi, atau teks konsultasi ke respons admin. Audit berisi metadata tindakan yang aman, bukan salinan isi sensitif.
- Error memakai HTTP 4xx/5xx dan `{error: string, messageEn?: string, code?: string}`. Validasi tanggal `from <= to`, email unik, relasi sekolah/kelas, batas panjang, URL http/https, status, dan revision dilakukan server.
- Tanggal kalender lokal: `YYYY-MM-DD`; jam: `HH:mm`. Timestamp audit/consent: ISO 8601. Zona jadwal dikirim eksplisit, misalnya `Asia/Jakarta`.
- GET daftar paginasi: `{items: [], total, page, limit}`. Daftar tanpa paginasi cukup `{items: []}`. Angka nol hanya dipakai untuk hasil penghitungan nyata, bukan pengganti kegagalan query.
- Mutasi sukses mengembalikan 2xx dan JSON, misalnya `{ok:true}`. Cache resource frontend dibuang hanya setelah mutasi berhasil.

## 1. State dan autentikasi

`GET /state` mempertahankan bentuk lama `{user, db, revision, schoolRevision}` dan menambahkan:

```json
{
  "capabilities": {
    "multiSchool": true,
    "questionnairesV2": true,
    "learningV2": true,
    "appointments": true,
    "privacyV2": true,
    "privacyCascade": false
  }
}
```

Capability harus berasal dari backend. Jangan mengaktifkan `privacyCascade` sebelum seluruh salinan internal yang dijanjikan benar-benar ditangani. Tanpa capability, pertanyaan siswa lama dan antrean simpan lama tetap digunakan; halaman baru yang diakses menampilkan keadaan layanan belum tersedia bila endpoint tidak ada.

`user` berisi `{id, role, name, email, cls?, school?, schoolId?, nip?}`. Untuk admin, `db` tetap menyediakan array/objek kosong pada key yang dipakai kerangka (`classes`, `inbox`, `students`, `content`, `shared`, `users`, `gurus`, `follow`, `guideAttachments`, `guruReminders`). Jangan memasukkan seluruh pengguna ke `db.users` demi mengisi halaman admin; halaman tersebut menggunakan endpoint terpisah.

`POST /auth/login`: `{email,password,role}`; mendukung `admin` tanpa pendaftaran admin publik. `POST /auth/register` hanya menerima `role: "siswa"`, dengan `name`, `email`, `password`, `cls`, `schoolId`, `consent: true` dan `consentVersion: "2026-12-03"`. Guru/admin dibuat melalui `POST /admin/users` yang memerlukan session admin; NIP guru opsional di endpoint admin. Role guru/admin pada pendaftaran publik ditolak dengan 400 dan tidak membuat akun/session. Kode undangan lama tidak digunakan. Server mencatat persetujuan dan menentukan apakah sekolah/kelas sah. Admin awal disiapkan melalui proses backend terkendali.

`GET /public/schools` tanpa login:

```json
{
  "items": [
    { "id": "school-1", "name": "Nama sekolah", "classes": [{ "name": "X-1", "open": true }] }
  ]
}
```

Hanya sekolah aktif dan informasi kelas publik yang diperlukan. Tidak menyertakan identitas siswa atau jumlah kelompok kecil. Pilihan sekolah mengubah pilihan kelas tanpa menghapus isian formulir lain.

### Kontrak aktual backend terbaru — sinkronisasi owner request

Rincian berikut diverifikasi dari source backend pada checkpoint `0a47cb3` dan menjadi target integrasi V2. Bukti hosting/migration produksi tetap belum tersedia.

- `GET /state`: untuk siswa, `db.gurus` adalah daftar `{id,name}` Guru BK aktif dari sekolah sesi. `db.students[email].outbox` menyertakan `recipientName` (string kosong untuk pesan tanpa penerima), `text`, dan `reply`. Untuk guru, `db.inbox` hanya memuat pesan yang ditujukan kepada akun itu dan pesan dengan `recipientId=null` dalam sekolahnya; item menyertakan `recipientName` dan `revision`.
- `POST /messages`: backend menerima `{id,recipientId?,topic,text,shareReflection}`. `id` adalah string 10–16 digit. `recipientId` bersifat opsional di kontrak agar V1 yang masih live tetap dapat mengirim pesan legacy; V2 meminta pilihan penerima dan selalu mengirimkannya. Penerima yang tidak aktif, bukan guru, atau lintas sekolah mendapat 400. Pesan baru mendapat 201; retry identik mendapat 200; ID sama dengan payload berbeda mendapat 409.
- `PATCH /messages/:id`: `{revision,reply,status}` dengan status `Baru`, `Diproses`, atau `Selesai`. Hanya guru penerima atau guru sekolah untuk pesan legacy yang dapat mengubahnya. Target salah, lintas sekolah, atau revision basi menghasilkan 409 sesuai service saat ini.
- `GET /public/schools`: mengembalikan sekolah aktif beserta kelas `{name,open}`. Frontend menampilkan hanya sekolah yang memiliki setidaknya satu kelas terbuka dan meneruskan nilai kelas aktual; backend tetap memeriksa kelas terbuka saat pendaftaran.

Pesan legacy tanpa penerima khusus tetap dapat dilihat guru BK pada sekolahnya. Source `/state` untuk outbox saat ini tidak mengirim `status` atau timestamp pesan; UI hanya mempertahankan status/waktu bila properti tersebut disediakan, tanpa membuat nilai baru. Tidak ada endpoint frontend untuk menghapus akun pengguna; deactivation melalui `PATCH /admin/users/:id` mencabut session. Operasi penghapusan permanen database yang memicu `ON DELETE SET NULL` pada penerima berpotensi mengubah pesan bertarget menjadi legacy dan memperluas visibilitas dalam sekolah, sehingga keputusan privasi diperlukan sebelum penghapusan administratif.

## 2. Admin: sekolah dan pengguna

| Endpoint                   | Payload/hasil                                                                       |
| -------------------------- | ----------------------------------------------------------------------------------- |
| `GET /admin/schools`       | `{items:[{id,name,code,address,active,students,teachers}]}`                         |
| `POST /admin/schools`      | `{name,code,address}`                                                               |
| `PATCH /admin/schools/:id` | Identitas atau `{active:boolean}`; menonaktifkan tidak diam-diam menghapus data.    |
| `GET /admin/users`         | Query `schoolId,search,role,status,page`; status `active/inactive`; hasil paginasi. |
| `POST /admin/users`        | `{name,email,password,role,schoolId,cls,nip}`; password wajib saat membuat.         |
| `PATCH /admin/users/:id`   | Field profil/peran/sekolah yang diizinkan, password opsional, atau `{active}`.      |

Item pengguna: `{id,name,email,role,schoolId,schoolName,cls,nip,active}`. Server menolak menonaktifkan diri sendiri dan mempertahankan minimal satu admin yang dapat mengelola sistem. Perubahan peran, sekolah, password, dan status harus menangani session lama serta kepemilikan data secara konsisten dan mencatat audit. Perubahan peran tidak boleh membuat data siswa lama terbuka ke peran lain.

## 3. Admin: ringkasan, laporan, audit, uji

**Tambahan 6 Desember 2026 — materi:** `GET /admin/materials/:schoolId` mengembalikan `{schoolId,schoolName,revision,guideAttachments}`. `PUT` pada URL yang sama menerima `{revision,guideAttachments}`. Objek `guideAttachments` berkey `0`–`8`, berisi maksimal 50 item per topik dengan `{id:number,type:"file"|"video"|"note",title,url,note}`; ID unik per topik. Dokumen/video wajib URL HTTP(S), catatan boleh tanpa URL. Hanya admin yang boleh membaca endpoint pengelolaan atau menulisnya. Guru/siswa membaca materi melalui `/state` sekolah sendiri. Konflik revisi menghasilkan 409; perubahan guru terhadap lampiran melalui `/school` menghasilkan 403. Revisi sekolah yang sama melindungi lampiran dari tertimpa penyimpanan tips/kelas guru. Ini belum endpoint upload biner.

Query laporan/ringkasan: `schoolId`, `from`, `to`. Endpoint boleh mengabaikan filter lain yang tidak relevan dari state filter antarmuka; jangan memperluas akses karenanya. Jika tidak memilih tanggal, backend menetapkan tujuh hari terakhir untuk grafik dan mengirim data dengan label tanggal yang benar.

`GET /admin/summary`:

```json
{
  "metrics": {
    "schools": 0,
    "students": 0,
    "teachers": 0,
    "newRequests": 0,
    "urgentRequests": 0,
    "sharedReflections": 0
  },
  "activity": [{ "date": "2026-12-03", "count": 0 }],
  "requestsByStatus": [{ "label": "Baru", "count": 0 }]
}
```

Definisi setiap KPI dan event grafik perlu ditetapkan pada backend/dokumentasi penelitian. `urgentRequests` tidak boleh dipalsukan dari kata dalam pesan; jika belum ada klasifikasi resmi, nyatakan keterbatasannya dan jangan memberi diagnosis otomatis.

`GET /admin/reports`: `{items:[{schoolName,total,new,processing,completed}]}`. `GET /admin/reports/export` menggunakan filter yang sama dan mengembalikan **berkas XLSX valid** dengan Content-Type `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`. Frontend menolak JSON/error atau format berbeda dan tidak mengganti ekstensi CSV menjadi XLSX.

`GET /admin/audit`: query `schoolId,from,to,action,page`. Paginasi berisi `{id,createdAt,actorName,schoolName,action,entityType,entityId,entityLabel,summary}`. `action` pada query adalah pencarian aksi/pelaku. Detail yang dikirim harus sudah disaring server.

`GET /admin/product-checks`: `{items:[{id,status,note,checkedAt}]}`. `PUT /admin/product-checks/:id`: `{status,note}`, status `not_checked/passed/failed`. ID checklist: `roles`, `schools`, `privacy`, `learning`, `counseling`, `questions`, `reports`, `audit`, `language`. Waktu/pelaku ditetapkan server. Checklist ini mencatat pemeriksaan manual, bukan menghasilkan hasil validasi ahli secara otomatis.

## 4. Pertanyaan dan jawaban berversi

| Endpoint                            | Payload/hasil                                                                     |
| ----------------------------------- | --------------------------------------------------------------------------------- |
| `GET /teacher/questions?kind=habit` | `{items:[{id,kind,textId,textEn,order,version,active}]}`; kind juga `reflection`. |
| `POST /teacher/questions`           | `{kind,textId,textEn,order}`                                                      |
| `PATCH /teacher/questions/:id`      | Perubahan teks/urutan atau `{active}`.                                            |
| `GET /questionnaires?kind=habit`    | Set aktif untuk siswa sekolahnya; bentuk di bawah.                                |
| `PUT /student/questionnaires/:kind` | `{version,answers:[{questionId,value}],share,allowAggregate}`                     |

Respons set siswa: `{version,questions:[{id,textId,textEn,required?}],answers:[{questionId,value}],share,allowAggregate}`. Nilai habit angka 1–4, reflection teks. Tidak boleh mengikat jawaban hanya melalui indeks array. Edit pertanyaan membuat versi yang mempertahankan interpretasi jawaban lama; konflik versi ditolak 409 dan meminta pengguna memuat ulang.

`share` berarti izin guru membaca isi refleksi; `allowAggregate` adalah izin berbeda untuk rekap. Server mencatat perubahan izin dan tidak menggabungkan izin lama secara diam-diam. Set kosong menampilkan keadaan tanpa pertanyaan, bukan isian contoh.

`GET /teacher/needs?classroom=X-1&from=...&to=...`:

```json
{
  "respondents": 0,
  "suppressed": true,
  "periodLabel": "Label periode",
  "themes": [],
  "methodDescription": "Instrumen, versi, penyebut, dan metode yang digunakan"
}
```

Jika `suppressed:false`, setiap tema `{labelId,labelEn,percent}`. Hanya respons dengan izin yang sesuai, sekolah/kelas berizin, dan periode yang ditetapkan masuk perhitungan. Backend menentukan ukuran kelompok minimum dan menekan kelompok kecil; browser tidak menerima semua jawaban individu untuk menghitung agregat sendiri. Metode penghitungan belum ditetapkan oleh PDF dan tidak boleh memakai angka contoh wireframe.

## 5. Target dan evaluasi harian

`GET /student/learning`: `{goals:[],evaluations:[],scheduleBlocks:[]}`.

| Resource    | Bentuk item                        | Mutasi                                                                                                                         |
| ----------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Target      | `{id,date,text,done}`              | `POST /student/goals` `{date,text}`; `PATCH /student/goals/:id` perubahan tanggal/teks atau done; `DELETE /student/goals/:id`. |
| Evaluasi    | `{date,worked,obstacle,next}`      | `PUT /student/evaluations/:date` `{worked,obstacle,next}`; tanggal lain tidak ditimpa.                                         |
| Blok jadwal | `{id,day,start,end,activity,text}` | `POST /student/schedule-blocks`, `PATCH /student/schedule-blocks/:id`, `DELETE /student/schedule-blocks/:id`.                  |

`day` ISO 1–7 (Senin–Minggu), `start < end`, activity `study/task/break/other`. Blok ini jadwal mingguan yang bisa disesuaikan; tidak otomatis menghasilkan alarm harian. Alarm tugas lama tetap memakai endpoint siswa lama. Tentukan aturan revisi/konflik untuk resource baru di backend sebelum banyak perangkat digunakan.

## 6. Jadwal BK bersama

`GET /appointments`: `{timezone,items,counselors,students}`. Daftar pilihan peserta hanya untuk sekolah dan hak akses pemilik. Item `{id,studentId,teacherId,studentName,teacherName,topic,date,time,status,meetingUrl,revision}`.

- `POST /appointments`: `{studentId? atau teacherId?,topic,date,time,meetingUrl}`. Pemilik yang login ditentukan server, bukan dipercaya dari body. Status awal `pending`.
- `PATCH /appointments/:id`: status atau usulan waktu/topik/tautan dengan `revision`.
- Status: `pending`, `confirmed`, `completed`, `cancelled`. Hanya guru terkait dapat menyetujui/menyelesaikan. Siswa terkait dapat mengusulkan perubahan atau membatalkan.
- Perubahan tanggal/jam membatalkan konfirmasi lama dan mengembalikan status `pending`. Tolak revision lama dengan 409. Server memeriksa tenggat, benturan jadwal, dan transisi yang sah.
- Peserta lain dan guru sekolah lain tidak boleh membaca/mengubah janji. Link pertemuan divalidasi dan bukan berarti video call disediakan aplikasi.

Pengingat manual lama pada `User.data.bkReminders` dan `SchoolState.reminders` tetap berbeda dari janji bersama. Sampai backend memisahkan pemiliknya, halaman guru menjelaskan daftar pengingat manual sebagai data bersama instalasi.

## 7. Privasi dan kompatibilitas

`GET /student/privacy`: `{consents:[{purposeId,purposeEn,allowed,recordedAt,version}]}` untuk akun sendiri. Tidak menampilkan persetujuan pengguna lain. Capability menentukan apakah bagian riwayat ditampilkan.

`DELETE /student/data` perlu diperluas kelak untuk target/evaluasi/blok, jawaban berversi, snapshot pesan, serta aturan penarikan salinan tindak lanjut. Akun tetap ada. Frontend sekarang menjelaskan keterbatasan salinan tindak lanjut dan tidak mengklaim penghapusan menyeluruh.

Idempotensi pesan harus memperhitungkan pilihan lampiran/refleksi dan hasil request yang tidak pasti. Frontend memperbarui payload ketika pilihan lampiran berubah setelah kegagalan; backend tetap perlu memastikan retry tidak menyimpan snapshot yang bertentangan dengan persetujuan atau menggandakan pesan.

## 8. Verifikasi sebelum integrasi dinyatakan selesai

Tes `npm.cmd run test:frontend` hanya menguji antarmuka dengan transport tiruan. Setelah backend dibuat, jalankan uji integrasi database dan browser nyata untuk ketiga peran, dua sekolah dengan nama kelas sama, penolakan akses, revisi pertanyaan/jadwal, persetujuan, penghapusan salinan, laporan terfilter, file XLSX valid, dan audit. Jangan menjadikan pratinjau sebagai pengganti pemeriksaan tersebut.
