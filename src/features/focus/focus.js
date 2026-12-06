/**
 * TUJUAN: Mengatur timer fokus/istirahat dan checklist gangguan/lingkungan belajar.
 * DIPANGGIL DARI: Router untuk fokus; tombol timer dan checkbox memakai callback di file ini.
 * TERHUBUNG KE: focusTimer adalah state sementara; sesi fokus selesai menambah User.data.focus melalui sync; reminders menyediakan suara/dialog.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { renderApp } from '../../app/navigation.js';
import { appState, getCurrentStudent, focusTimer } from '../../app/state.js';
import { appShell, pageHeader } from '../../components/navigation.js';
import { playAlarmSound, triggerSystemAlert } from '../reminders/reminders.js';
import { translate } from '../../i18n/index.js';
import { query } from '../../lib/dom.js';
import { bindAction } from '../../lib/events.js';
import { saveChanges } from '../../services/sync.js';
import { label as L } from '../../components/resource-ui.js';
const distractionOptions = ['HP', 'Media sosial', 'Game', 'TV', 'Obrolan grup'],
  environmentOptions = ['Meja rapi', 'Cahaya cukup', 'Air minum siap', 'Tenang / nyaman'];
const optionEnglish = {
  HP: 'Phone',
  'Media sosial': 'Social media',
  Game: 'Games',
  TV: 'TV',
  'Obrolan grup': 'Group chats',
  'Meja rapi': 'Tidy desk',
  'Cahaya cukup': 'Good lighting',
  'Air minum siap': 'Water ready',
  'Tenang / nyaman': 'Quiet / comfortable',
};
/**
 * Susun tampilan menit:detik dan checklist berdasarkan focusTimer serta data siswa; tombol kontrol mengarah ke fungsi timer di bawah.
 */
function renderFocusPage() {
  const m = getCurrentStudent();
  const tot = focusTimer.mode === 'fokus' ? 1500 : 300;
  return appShell(
    pageHeader(
      translate('navFokus'),
      appState.language === 'id'
        ? 'Belajar 25 menit, istirahat 5 menit dengan alarm suara otomatis saat waktu belajar/istirahat selesai.'
        : 'Study 25 minutes, rest 5 minutes with automatic sound alarms when study or break ends.',
    ) +
      `<div class="grid g2">
      <div class="card" style="text-align:center">
        <div class="opt" style="justify-content:center;margin-bottom:16px">
          <label><input type="radio" name="md" ${focusTimer.mode === 'fokus' ? 'checked' : ''} ${bindAction(
            'click',
            function (event) {
              setFocusMode('fokus');
            },
          )}><span>${appState.language === 'id' ? 'Belajar 25′' : 'Study 25′'}</span></label>
          <label><input type="radio" name="md" ${focusTimer.mode === 'rehat' ? 'checked' : ''} ${bindAction(
            'click',
            function (event) {
              setFocusMode('rehat');
            },
          )}><span>${appState.language === 'id' ? 'Istirahat 5′' : 'Break 5′'}</span></label>
        </div>
        <div class="ring" id="ring" style="--deg:${(1 - focusTimer.left / tot) * 360}deg">
          <div>
            <div class="timer" id="tm">${formatTime(focusTimer.left)}</div>
            <span class="chip ${focusTimer.mode === 'fokus' ? '' : 't'}">${focusTimer.mode === 'fokus' ? (appState.language === 'id' ? 'Waktunya belajar' : 'Time to study') : appState.language === 'id' ? 'Waktunya istirahat' : 'Time to rest'}</span>
          </div>
        </div>
        <div class="row" style="justify-content:center;margin-top:18px">
          <button class="btn" id="tg" ${bindAction('click', function (event) {
            toggleTimer();
          })}>${focusTimer.run ? (appState.language === 'id' ? '⏸ Jeda' : '⏸ Pause') : appState.language === 'id' ? '▶ Mulai' : '▶ Start'}</button>
          <button class="btn g" ${bindAction('click', function (event) {
            resetTimer();
          })}>↺ ${appState.language === 'id' ? 'Ulang' : 'Reset'}</button>
        </div>
        <p class="muted" style="margin-top:12px">${appState.language === 'id' ? 'Total fokusmu:' : 'Total focus:'} <b id="fm">${m.focus}</b> ${appState.language === 'id' ? 'menit' : 'mins'}</p>
      </div>
      <div>
        <div class="card"><h3>📵 ${appState.language === 'id' ? 'Gangguan yang dijauhkan' : 'Distractions kept away'}</h3><div class="opt" style="margin-top:10px">${distractionOptions
          .map(
            (d) =>
              `<label><input type="checkbox" value="${d}" ${(m.distractions || []).includes(d) ? 'checked' : ''} ${bindAction(
                'change',
                function (event) {
                  saveFocusCheck('distractions', this);
                },
              )}><span>${L(d, optionEnglish[d])}</span></label>`,
          )
          .join('')}</div></div>
        <div class="card" style="margin-top:18px"><h3>🪑 ${appState.language === 'id' ? 'Cek tempat belajar nyaman?' : 'Comfortable study space check'}</h3><div style="margin-top:10px">${environmentOptions
          .map(
            (c) =>
              `<label class="ck" style="margin:6px 0"><input type="checkbox" value="${c}" ${(m.environment || []).includes(c) ? 'checked' : ''} ${bindAction(
                'change',
                function (event) {
                  saveFocusCheck('environment', this);
                },
              )}><span>${L(c, optionEnglish[c])}</span></label>`,
          )
          .join('')}</div></div>
      </div>
    </div>`,
  );
}
/**
 * Ubah detik s menjadi string MM:SS untuk angka timer; tidak menjalankan hitung mundur.
 */
const formatTime = (s) =>
  String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
/**
 * Hentikan interval, pilih mode x, isi 1500 detik fokus atau 300 detik rehat, lalu render. Mode baru belum otomatis berjalan.
 */
function setFocusMode(x) {
  clearInterval(focusTimer.i);
  focusTimer.run = false;
  focusTimer.mode = x;
  focusTimer.left = x === 'fokus' ? 1500 : 300;
  renderApp();
}
/**
 * Kembalikan durasi awal untuk mode yang sedang dipilih melalui setFocusMode().
 */
function resetTimer() {
  setFocusMode(focusTimer.mode);
}
/**
 * Jeda atau mulai hitung mundur berbasis deadline. Fokus selesai menambah 25 menit pada data siswa dan memunculkan alarm; setelah itu pilih mode berikutnya tanpa otomatis mulai.
 */
function toggleTimer() {
  if (focusTimer.run) {
    clearInterval(focusTimer.i);
    focusTimer.run = false;
    query('#tg').textContent = appState.language === 'id' ? '▶ Mulai' : '▶ Start';
    return;
  }
  playAlarmSound('bell');
  // Hitung dari target waktu, bukan sekadar mengurangi 1 tiap tick, agar keterlambatan interval tidak menumpuk.
  focusTimer.deadline = Date.now() + focusTimer.left * 1000;
  focusTimer.run = true;
  query('#tg').textContent = appState.language === 'id' ? '⏸ Jeda' : '⏸ Pause';
  focusTimer.i = setInterval(() => {
    focusTimer.left = Math.max(0, Math.ceil((focusTimer.deadline - Date.now()) / 1000));
    const tot = focusTimer.mode === 'fokus' ? 1500 : 300;
    const e = query('#tm');
    if (!e) {
      clearInterval(focusTimer.i);
      return;
    }
    e.textContent = formatTime(focusTimer.left);
    query('#ring').style.setProperty('--deg', (1 - focusTimer.left / tot) * 360 + 'deg');
    if (focusTimer.left <= 0) {
      clearInterval(focusTimer.i);
      focusTimer.run = false;
      if (focusTimer.mode === 'fokus') {
        const m = getCurrentStudent();
        // Hanya sesi fokus yang selesai menambah total menit; sisa detik timer tidak dikirim ke backend.
        m.focus += 25;
        saveChanges();
        triggerSystemAlert(
          appState.language === 'id'
            ? '🎉 Waktu Belajar Selesai! Saatnya Istirahat 5 Menit'
            : '🎉 Study Session Complete! Take a 5-Minute Break',
          appState.language === 'id'
            ? 'Hebat! 25 menit fokus berhasil diselesaikan.'
            : 'Great job! You completed 25 minutes of focused study.',
          'break',
        );
      } else {
        triggerSystemAlert(
          appState.language === 'id' ? '⏰ Waktu Istirahat Selesai!' : '⏰ Break Time is Over!',
          appState.language === 'id'
            ? 'Siap melanjutkan sesi belajar berikutnya?'
            : 'Ready to start your next study session?',
          'bell',
        );
      }
      setFocusMode(focusTimer.mode === 'fokus' ? 'rehat' : 'fokus');
    }
  }, 1000);
}
/**
 * Simpan/hapus label checkbox pada array data siswa key distractions atau environment. Hanya checkbox yang memanggil fungsi ini yang menentukan key.
 */
function saveFocusCheck(key, input) {
  const value = input.value;
  const m = getCurrentStudent();
  m[key] = m[key] || [];
  m[key] = input.checked ? [...new Set([...m[key], value])] : m[key].filter((v) => v !== value);
  saveChanges();
}
export { renderFocusPage };
