/** Urutkan tanpa mengubah array asli: belum selesai, skor penting/mendesak, lalu tenggat terdekat. */
export function sortTasks(tasks) {
  return [...tasks].sort(
    (a, b) =>
      Number(a.done) - Number(b.done) ||
      b.imp * 2 + b.urg - (a.imp * 2 + a.urg) ||
      String(a.date || '9999').localeCompare(String(b.date || '9999')) ||
      String(a.time || '').localeCompare(String(b.time || '')),
  );
}

/** Pengingat aktif berarti belum berbunyi, belum selesai, dan tanggal/jamnya belum berlalu. */
export function activeReminderCount(student, date, time) {
  return [
    ...(student.tasks || []).filter((t) => t.remind && !t.done),
    ...(student.bkReminders || []),
  ].filter((r) => !r.fired && (r.date > date || (r.date === date && r.time >= time))).length;
}
