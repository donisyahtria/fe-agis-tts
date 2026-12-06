/**
 * TUJUAN: Merangkum tugas tujuh hari, menit fokus, pengingat, balasan, dan tips siswa.
 * DIPANGGIL DARI: Router untuk halaman beranda setelah siswa login.
 * TERHUBUNG KE: getCurrentStudent membaca data sendiri; progress/study menghitung capaian; tombol mengarah ke fitur terkait.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { navigate } from '../../app/navigation.js';
import { appState, getCurrentStudent } from '../../app/state.js';
import { appShell } from '../../components/navigation.js';
import { weeklyCompletion } from '../progress/progress.js';
import { enableNotifications } from '../reminders/reminders.js';
import { translate } from '../../i18n/index.js';
import { escapeHtml } from '../../lib/dom.js';
import { bindAction } from '../../lib/events.js';
import { weeklyTasks, localDate } from '../../lib/study.js';
import { activeReminderCount } from '../../lib/planning.js';
/**
 * Baca data siswa dan susun ringkasan mingguan, fokus, pengingat, balasan, serta tips. Nilai dihitung dari state yang sudah dimuat.
 */
function renderStudentDashboard() {
  const m = getCurrentStudent();
  const tasks = weeklyTasks(m),
    tot = tasks.length,
    dn = tasks.filter((x) => x.done).length,
    pc = weeklyCompletion(m);
  const msgs = m.outbox.filter((o) => o.reply).length;
  const now = new Date();
  const activeAlarms = activeReminderCount(
    m,
    localDate(now),
    String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0'),
  );
  return appShell(`
    <div class="hello">
      <div class="row" style="justify-content:space-between">
        <div>
          <p style="opacity:.9">${appState.language === 'id' ? 'Halo 👋' : 'Hello 👋'}</p>
          <h2>${appState.language === 'id' ? 'Hai, ' : 'Hi, '}${escapeHtml(appState.user.name)}!</h2>
          <p>${appState.language === 'id' ? `Rencana pekan ini <b>${dn} dari ${tot}</b> selesai (${pc}%).` : `This week's plan: <b>${dn} of ${tot}</b> completed (${pc}%).`}</p>
        </div>
        <button class="btn sm" style="background:rgba(255,255,255,.22);box-shadow:none" ${bindAction(
          'click',
          function (event) {
            enableNotifications();
          },
        )}>
          ${appState.remindersEnabled ? translate('notifActive') : translate('notifEnable')}
        </button>
      </div>
      <div class="prog"><i style="width:${pc}%"></i></div>
      <div class="row" style="margin-top:12px">
        <button class="btn o" data-route="fokus" ${bindAction('click', function (event) {
          navigate('fokus');
        })}>▶ ${translate('navFokus')}</button>
        <button class="btn sm" style="background:#fff;color:var(--p)" data-route="capaian" ${bindAction(
          'click',
          function (event) {
            navigate('capaian');
          },
        )}>🏆 ${translate('navCapaian')}</button>
      </div>
    </div>

    <div class="grid g4">
      <div class="card"><span class="chip o">⏰ ${appState.language === 'id' ? 'Pengingat Aktif' : 'Active Alarms'}</span><h3 style="margin:10px 0 6px">${activeAlarms} ${appState.language === 'id' ? 'jadwal' : 'scheduled'}</h3><button class="btn g sm" data-route="rencana" ${bindAction(
        'click',
        function (event) {
          navigate('rencana');
        },
      )}>${appState.language === 'id' ? 'Atur alarm' : 'Set alarm'}</button></div>
      <div class="card"><span class="chip y">🏆 ${appState.language === 'id' ? 'Capaian 1 Minggu' : '7-Day Score'}</span><h3 style="margin:10px 0 6px">${pc}%</h3><button class="btn g sm" data-route="capaian" ${bindAction(
        'click',
        function (event) {
          navigate('capaian');
        },
      )}>${appState.language === 'id' ? 'Lihat evaluasi' : 'View summary'}</button></div>
      <div class="card"><span class="chip t">💬 ${translate('guruBadge')}</span><h3 style="margin:10px 0 6px">${msgs} ${appState.language === 'id' ? 'balasan' : 'replies'}</h3><button class="btn g sm" data-route="hubungi" ${bindAction(
        'click',
        function (event) {
          navigate('hubungi');
        },
      )}>${appState.language === 'id' ? 'Buka' : 'Open'}</button></div>
      <div class="card"><span class="chip">⏱ ${appState.language === 'id' ? 'Menit Fokus' : 'Focus Minutes'}</span><h3 style="margin:10px 0 6px">${m.focus} ${appState.language === 'id' ? 'menit' : 'mins'}</h3><button class="btn g sm" data-route="fokus" ${bindAction(
        'click',
        function (event) {
          navigate('fokus');
        },
      )}>${appState.language === 'id' ? 'Mulai' : 'Start'}</button></div>
    </div>

    <h3 style="margin:26px 0 12px">💡 ${appState.language === 'id' ? 'Tips dari Guru BK' : 'Counselor Tips'}</h3>
    <div class="grid g3">
      ${appState.db.content
        .filter((c) => c.pub)
        .map(
          (c) =>
            `<div class="card"><h3 style="font-size:1rem">${escapeHtml(c.t)}</h3><p class="muted" style="margin-top:6px;font-size:.9rem">${escapeHtml(c.b)}</p></div>`,
        )
        .join('')}
    </div>
  `);
}
export { renderStudentDashboard };
