/**
 * TUJUAN: Menyediakan kamus Indonesia/Inggris dan mengganti bahasa tampilan.
 * DIPANGGIL DARI: Komponen/fitur memanggil translate; tombol ID/EN memanggil setLanguage.
 * TERHUBUNG KE: appState.language menentukan kamus; preferences menyimpan pilihan; renderApp menggambar ulang teks antarmuka.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { renderApp } from '../app/navigation.js';
import { appState } from '../app/state.js';
import { savePreference } from '../lib/preferences.js';
const translations = {
  id: {
    appSub: 'Media Digital BK • Strategi Belajar Efektif SMA',
    heroTitle: 'Belajar lebih <span>teratur</span>, lebih <span>fokus</span>, lebih paham.',
    heroDesc:
      'Time to Study membantu peserta didik SMA memulai belajar, menyusun jadwal, menentukan prioritas, dan mengelola gangguan HP — didampingi guru BK.',
    btnStudentRole: '🎒 Masuk / Daftar Siswa',
    btnGuruRole: '👩‍🏫 Masuk / Daftar Guru BK',
    privacyBanner:
      '🔒 Daftar sekali dengan email, lalu masuk kapan saja. Hanya refleksi yang kamu bagikan yang bisa dilihat guru BK.',
    featTitle: 'Fitur Time to Study',
    featSub: 'Dirancang dari kebutuhan peserta didik: sederhana, fleksibel, dan mandiri.',
    flowTitle: 'Alur Penggunaan',
    guideSectionTitle: 'Topik Strategi Belajar Efektif',
    guideSectionSub: 'Pilih topik untuk membaca panduan ringkas, video, atau dokumen pendukung.',
    exploreBtn: 'Jelajahi Panduan',
    ethicsTitle: '🤝 Alat bantu, bukan pengganti guru BK',
    ethicsDesc:
      'Time to Study tidak memberi diagnosis atau label seperti "malas". Hasilnya berupa panduan umum dan bahan refleksi. Jika butuh bantuan lebih lanjut, hubungi guru BK.',
    tabMasuk: 'Masuk',
    tabDaftar: 'Daftar',
    studentBadge: 'Peserta Didik',
    guruBadge: 'Guru BK',
    studentLoginTitle: 'Masuk sebagai Siswa 🎒',
    studentRegTitle: 'Daftar Akun Siswa 🎒',
    studentLoginSub: 'Selamat datang kembali! Masuk dengan email dan kata sandimu.',
    studentRegSub: 'Buat akun sekali untuk menyimpan jadwal, pengingat, dan progres belajarmu.',
    guruLoginTitle: 'Masuk sebagai Guru BK 👩‍🏫',
    guruRegTitle: 'Daftar Akun Guru BK 👩‍🏫',
    guruLoginSub: 'Masuk untuk melihat kotak masuk, jadwal konseling, dan ringkasan kelas.',
    guruRegSub: 'Buat akun untuk mengelola kelas dan mendampingi peserta didik.',
    navBeranda: 'Beranda',
    navPanduan: 'Panduan Belajar',
    navKenali: 'Kenali Kebiasaan',
    navRencana: 'Perencana & Alarm',
    navFokus: 'Mode Fokus',
    navRangkum: 'Rangkum & Ulang',
    navCapaian: 'Pencapaian Mingguan',
    navRefleksi: 'Refleksi Mingguan',
    navHubungi: 'Hubungi Guru BK',
    navPrivasi: 'Privasi Saya',
    navKeluar: 'Keluar',
    gDasbor: 'Dasbor',
    gKelas: 'Kelola Kelas',
    gMasuk: 'Kotak Masuk',
    gJadwal: 'Jadwal BK Daring',
    gRefl: 'Refleksi Dibagikan',
    gTL: 'Tindak Lanjut',
    gKonten: 'Kelola Tips',
    gRekap: 'Rekap Kebutuhan',
    gAkun: 'Pengaturan Akun',
    notifEnable: '🔔 Aktifkan pengingat',
    notifActive: '✅ Suara pengingat aktif',
    testAlarm: '🔊 Tes Suara Alarm',
    weeklyTitle: 'Pencapaian Mingguan (Siklus 7 Hari)',
    weeklySub: 'Evaluasi otomatis pelaksanaan jadwal & tugas selama 1 minggu terakhir.',
    weeklyHighTitle: '🌟 Luar Biasa! Pertahankan dan tingkatkan lagi!',
    weeklyHighMsg:
      'Kamu berhasil menjalankan sebagian besar rencana dan jadwal belajarmu minggu ini dengan konsisten. Pertahankan dan tingkatkan lagi, lalu luangkan waktu mengisi refleksi mingguan!',
    weeklyHighCta: '🪞 Isi Refleksi Mingguan',
    weeklyLowTitle: '💪 Tetap Semangat! Langkah kecil tetap berarti',
    weeklyLowMsg:
      'Hasil pencapaian minggu ini belum maksimal, dan itu wajar saat sedang membangun kebiasaan baru. Yuk atur ulang jadwalmu agar lebih ringan, realistis, dan bisa dijalankan lebih maksimal!',
    weeklyLowCta: '📅 Atur Ulang Jadwal',
    adminLockLabel: 'Mode Pengelola Konten (Khusus Pemilik Web)',
    addAttachmentBtn: 'Tambah Lampiran (File / Video / Link)',
  },
  en: {
    appSub: 'Digital Guidance & Counseling • Effective Study Strategies for High School',
    heroTitle:
      'Study more <span>consistently</span>, stay <span>focused</span>, understand better.',
    heroDesc:
      'Time to Study helps high school students start studying, organize schedules, set priorities, and manage smartphone distractions — supported by school counselors.',
    btnStudentRole: '🎒 Student Login / Register',
    btnGuruRole: '👩‍🏫 Counselor Login / Register',
    privacyBanner:
      '🔒 Register once with your email and sign in anytime. Only reflections you choose to share are visible to your school counselor.',
    featTitle: 'Time to Study Features',
    featSub: 'Designed around student needs: simple, flexible, and self-directed.',
    flowTitle: 'User Flow',
    guideSectionTitle: 'Effective Study Strategy Topics',
    guideSectionSub: 'Select a topic to explore concise guides, videos, or supporting documents.',
    exploreBtn: 'Explore Guide',
    ethicsTitle: '🤝 A supportive tool, not a replacement for counselors',
    ethicsDesc:
      'Time to Study never diagnoses or labels students as "lazy". It provides general guidance and self-reflection tools. Reach out to your school counselor whenever you need personal support.',
    tabMasuk: 'Sign In',
    tabDaftar: 'Register',
    studentBadge: 'Student',
    guruBadge: 'School Counselor',
    studentLoginTitle: 'Sign In as Student 🎒',
    studentRegTitle: 'Create Student Account 🎒',
    studentLoginSub: 'Welcome back! Sign in with your email and password.',
    studentRegSub: 'Create an account once to save your schedule, reminders, and weekly progress.',
    guruLoginTitle: 'Sign In as Counselor 👩‍🏫',
    guruRegTitle: 'Create Counselor Account 👩‍🏫',
    guruLoginSub:
      'Sign in to view consultation inbox, online counseling schedules, and class summaries.',
    guruRegSub: 'Create an account to manage classes and support students.',
    navBeranda: 'Home',
    navPanduan: 'Study Guides',
    navKenali: 'Study Habits',
    navRencana: 'Planner & Alarms',
    navFokus: 'Focus Mode',
    navRangkum: 'Summarize & Review',
    navCapaian: 'Weekly Achievement',
    navRefleksi: 'Weekly Reflection',
    navHubungi: 'Contact Counselor',
    navPrivasi: 'My Privacy',
    navKeluar: 'Sign Out',
    gDasbor: 'Dashboard',
    gKelas: 'Manage Classes',
    gMasuk: 'Consultation Inbox',
    gJadwal: 'Online Counseling',
    gRefl: 'Shared Reflections',
    gTL: 'Follow-Up Notes',
    gKonten: 'Manage Tips',
    gRekap: 'Needs Recap',
    gAkun: 'Account Settings',
    notifEnable: '🔔 Enable Mobile Notifications & Sound',
    notifActive: '✅ Notifications & Sound Alarm Active',
    testAlarm: '🔊 Test Alarm Sound',
    weeklyTitle: 'Weekly Achievement (7-Day Cycle)',
    weeklySub: 'Automatic summary of your scheduled study blocks and tasks over the past 7 days.',
    weeklyHighTitle: '🌟 Awesome Work! Keep it up and level up!',
    weeklyHighMsg:
      'You completed most of your study plans and tasks consistently this week. Keep it up and improve even further — now take a moment to fill out your weekly reflection!',
    weeklyHighCta: '🪞 Fill Weekly Reflection',
    weeklyLowTitle: '💪 Keep Going! Every small step counts',
    weeklyLowMsg:
      'Your achievement this week was not at its peak yet, and that is completely okay while building new habits. Let’s reschedule your study blocks so they feel lighter and more achievable!',
    weeklyLowCta: '📅 Reschedule Study Plan',
    adminLockLabel: 'Content Creator Mode (Owner Only)',
    addAttachmentBtn: 'Add Attachment (File / Video / Link)',
  },
};
/**
 * Cari key k pada bahasa aktif, lalu kamus Indonesia, lalu k sendiri jika tidak ditemukan. Kamus memuat beberapa potongan HTML statis yang memang digunakan template.
 */
const translate = (k) => translations[appState.language][k] || translations.id[k] || k;
/**
 * Ganti bahasa state dan atribut lang dokumen, simpan tts_lang di browser, lalu render ulang. Pilihan bahasa tidak dikirim ke database akun.
 */
function setLanguage(l) {
  appState.language = l;
  document.documentElement.lang = l;
  savePreference('tts_lang', l);
  renderApp();
}
export { translate, setLanguage };
