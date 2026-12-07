/** Presentation metadata only. Route guards and role authorization remain in app/access.js. */
const item = (view, glyph, id, en, group) => ({ view, glyph, id, en, group });
export const roleNavigation = {
  siswa: [
    item('beranda', 'leaf', 'Beranda', 'Home', 0),
    item('rencana', 'calendar-days', 'Perencana & Alarm', 'Planner & Alarms', 0),
    item('target-harian', 'check', 'Target Harian', 'Daily Goals', 0),
    item('fokus', 'clock', 'Mode Fokus', 'Focus Mode', 0),
    item('rangkum', 'book-open', 'Rangkum & Ulang', 'Summarize & Review', 0),
    item('kenali', 'search', 'Kenali Kebiasaan', 'Study Habits', 1),
    item('capaian', 'circle-check', 'Pencapaian Mingguan', 'Weekly Progress', 1),
    item('refleksi', 'book-open', 'Refleksi Mingguan', 'Weekly Reflection', 1),
    item('panduan', 'book-open', 'Panduan Belajar', 'Study Guides', 2),
    item('hubungi', 'mail', 'Hubungi Guru BK', 'Contact Counselor', 2),
    item('jadwal-bk', 'calendar-days', 'Jadwal BK', 'Appointments', 2),
    item('privasi', 'shield-check', 'Pengaturan & Privasi', 'Settings & Privacy', 3),
  ],
  guru: [
    item('g-dasbor', 'leaf', 'Dasbor Guru BK', 'Counselor Dashboard', 0),
    item('g-kelas', 'book-open', 'Kelola Kelas', 'Manage Classes', 0),
    item('g-masuk', 'mail', 'Kotak Masuk', 'Inbox', 0),
    item('g-jadwal', 'calendar-days', 'Jadwal Konseling', 'Appointments', 0),
    item('g-pengingat', 'clock', 'Pengingat Manual', 'Manual Reminders', 0),
    item('g-refl', 'book-open', 'Refleksi Siswa', 'Student Reflections', 1),
    item('g-tl', 'check', 'Tindak Lanjut', 'Follow-up', 1),
    item('g-konten', 'book-open', 'Kelola Konten', 'Manage Content', 2),
    item('g-pertanyaan', 'info', 'Kelola Pertanyaan', 'Questions', 2),
    item('g-kebutuhan', 'circle-check', 'Rekap Kelas', 'Class Summary', 2),
    item('g-rekap', 'book-open', 'Angket Proposal', 'Proposal Survey', 2),
    item('panduan', 'book-open', 'Panduan Belajar', 'Study Guides', 2),
    item('g-akun', 'settings-2', 'Pengaturan Akun', 'Account Settings', 3),
  ],
  admin: [
    item('a-ringkasan', 'leaf', 'Ringkasan', 'Overview', 0),
    item('a-siswa', 'user', 'Data Siswa', 'Students', 0),
    item('a-sekolah', 'book-open', 'Sekolah Mitra', 'Schools', 0),
    item('a-pengguna', 'user', 'Pengguna', 'Users', 0),
    item('a-materi', 'book-open', 'Kelola Materi', 'Learning Materials', 1),
    item('a-laporan', 'download', 'Laporan Layanan', 'Reports', 1),
    item('a-audit', 'shield-check', 'Audit Log', 'Audit Log', 1),
    item('a-panduan', 'info', 'Panduan & Uji', 'Guide & Checks', 2),
  ],
};
export const groupNames = {
  siswa: [
    ['Belajar', 'Study'],
    ['Perkembangan', 'Progress'],
    ['Dukungan', 'Support'],
    ['Akun', 'Account'],
  ],
  guru: [
    ['Layanan BK', 'Counseling'],
    ['Pendampingan', 'Support'],
    ['Sumber belajar', 'Resources'],
    ['Akun', 'Account'],
  ],
  admin: [
    ['Kelola', 'Manage'],
    ['Sumber & laporan', 'Resources & reports'],
    ['Bantuan', 'Help'],
  ],
};
export const mobileNavigation = {
  siswa: [
    ['beranda', 'Beranda', 'Home'],
    ['rencana', 'Rencana', 'Plan'],
    ['fokus', 'Fokus', 'Focus'],
    ['capaian', 'Perkembangan', 'Progress'],
  ],
  guru: [
    ['g-dasbor', 'Dasbor', 'Home'],
    ['g-masuk', 'Pesan', 'Inbox'],
    ['g-jadwal', 'Jadwal', 'Schedule'],
    ['g-tl', 'Tindak lanjut', 'Follow-up'],
  ],
  admin: [
    ['a-ringkasan', 'Ringkasan', 'Home'],
    ['a-sekolah', 'Sekolah', 'Schools'],
    ['a-pengguna', 'Pengguna', 'Users'],
    ['a-laporan', 'Laporan', 'Reports'],
  ],
};
