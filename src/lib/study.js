/**
 * TUJUAN: Mengolah tanggal lokal dan memilih tugas dalam rentang tujuh hari terakhir.
 * DIPANGGIL DARI: planner, reminders, konsultasi, dashboard/progress, serta tests/study.test.js.
 * TERHUBUNG KE: localDate menghasilkan YYYY-MM-DD; weeklyTasks menyaring tanggal tugas sebelum persentase dihitung.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
/**
 * Bentuk YYYY-MM-DD dari komponen tanggal lokal perangkat, tanpa konversi toISOString() yang dapat menggeser tanggal ke UTC.
 */
export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
/**
 * Pilih student.tasks dengan date antara hari ini dan enam hari sebelumnya, termasuk kedua batas. Rentang ini bergerak setiap hari, bukan pekan kalender Senin–Minggu.
 */
export function weeklyTasks(student, now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
  const first = localDate(start);
  const last = localDate(now);
  return student.tasks.filter((task) => task.date >= first && task.date <= last);
}
