/**
 * TUJUAN: Menghitung dan menampilkan persentase tugas selesai dalam tujuh hari terakhir.
 * DIPANGGIL DARI: Router untuk capaian; student-dashboard juga memakai weeklyCompletion().
 * TERHUBUNG KE: weeklyTasks dari lib/study.js membatasi rentang; membaca data siswa tanpa endpoint rekap khusus.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { navigate } from '../../app/navigation.js';
import { appState, getCurrentStudent } from '../../app/state.js';
import { appShell, pageHeader } from '../../components/navigation.js';
import { translate } from '../../i18n/index.js';
import { bindAction } from '../../lib/events.js';
import { weeklyTasks } from '../../lib/study.js';
/**
 * Hitung persentase tugas done dari weeklyTasks(m), bulatkan ke bilangan bulat; jika tidak ada tugas, hasilnya 0.
 */
function weeklyCompletion(m) {
  const tasks = weeklyTasks(m);
  return tasks.length ? Math.round((tasks.filter((x) => x.done).length / tasks.length) * 100) : 0;
}
/**
 * Susun capaian tujuh hari dan saran berdasarkan batas 75%. Menit fokus yang ditampilkan adalah total tersimpan, tidak disaring mingguan.
 */
function renderProgressPage() {
  const m = getCurrentStudent();
  const pct = weeklyCompletion(m);
  const isMaximal = pct >= 75;
  const tasks = weeklyTasks(m),
    dn = tasks.filter((x) => x.done).length,
    tot = tasks.length;
  return appShell(
    pageHeader(translate('weeklyTitle'), translate('weeklySub')) +
      `<div class="grid g3">
      <div class="card" style="background:var(--pl)"><span class="muted">${appState.language === 'id' ? 'Keterlaksanaan Jadwal' : 'Schedule Completion'}</span><h2 style="font-size:2.1rem;margin-top:4px">${pct}%</h2></div>
      <div class="card" style="background:var(--tl)"><span class="muted">${appState.language === 'id' ? 'Tugas Selesai Minggu Ini' : 'Tasks Completed'}</span><h2 style="font-size:2.1rem;margin-top:4px">${dn} / ${tot}</h2></div>
      <div class="card" style="background:var(--yl)"><span class="muted">${appState.language === 'id' ? 'Total Waktu Fokus' : 'Total Focus Time'}</span><h2 style="font-size:2.1rem;margin-top:4px">${m.focus} mnt</h2></div>
    </div>

    <div class="card" style="margin-top:20px;border-width:2px;border-color:${isMaximal ? 'var(--t)' : 'var(--o)'};background:${isMaximal ? 'linear-gradient(135deg,#ECFDF5,#CCFBF1)' : 'linear-gradient(135deg,#FFF7ED,#FFEDD5)'}">
      <span class="chip ${isMaximal ? 't' : 'o'}">${isMaximal ? (appState.language === 'id' ? 'Evaluasi 1 Minggu: Maksimal' : '7-Day Result: Optimal') : appState.language === 'id' ? 'Evaluasi 1 Minggu: Perlu Penyesuaian' : '7-Day Result: Needs Adjustment'}</span>
      <h2 style="margin-top:12px">${isMaximal ? translate('weeklyHighTitle') : translate('weeklyLowTitle')}</h2>
      <p style="margin:10px 0 18px;font-size:1.02rem">${isMaximal ? translate('weeklyHighMsg') : translate('weeklyLowMsg')}</p>
      <div class="row">
        ${
          isMaximal
            ? `<button class="btn t" data-route="refleksi" ${bindAction('click', function (event) {
                navigate('refleksi');
              })}>${translate('weeklyHighCta')}</button><button class="btn g" data-route="rencana" ${bindAction(
                'click',
                function (event) {
                  navigate('rencana');
                },
              )}>${appState.language === 'id' ? 'Lihat Jadwal Pekan Depan' : 'View Next Week Plan'}</button>`
            : `<button class="btn o" data-route="rencana" ${bindAction('click', function (event) {
                navigate('rencana');
              })}>${translate('weeklyLowCta')}</button><button class="btn g" data-route="panduan" ${bindAction(
                'click',
                function (event) {
                  navigate('panduan');
                },
              )}>${appState.language === 'id' ? 'Baca Tips Mulai Belajar' : 'Read Study Start Tips'}</button>`
        }
      </div>
    </div>

`,
  );
}
export { weeklyCompletion, renderProgressPage };
