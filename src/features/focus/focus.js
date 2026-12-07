import { controlIcon } from '../../components/ui/control-icons.js';
import { studentPage, section } from '../../components/student-workspace.js';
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
  const m = getCurrentStudent(),
    tot = focusTimer.mode === 'fokus' ? 1500 : 300;
  const choices = `<div class="opt">${[
    ['fokus', L('Belajar 25′', 'Study 25′')],
    ['rehat', L('Istirahat 5′', 'Break 5′')],
  ]
    .map(
      ([mode, label]) =>
        `<label><input type="radio" name="md" ${focusTimer.mode === mode ? 'checked' : ''} ${bindAction('click', () => setFocusMode(mode))}><span>${label}</span></label>`,
    )
    .join('')}</div>`;
  const stage = `<section class="sw-focus-stage" aria-label="${L('Timer fokus', 'Focus timer')}">${choices}<div class="ring" id="ring" style="--deg:${(1 - focusTimer.left / tot) * 360}deg"><div><div class="timer" id="tm" aria-label="${L('Waktu tersisa', 'Time remaining')}" role="timer" aria-live="off">${formatTime(focusTimer.left)}</div><span>${focusTimer.mode === 'fokus' ? L('Waktunya belajar', 'Time to study') : L('Waktunya istirahat', 'Time to rest')}</span></div></div><div class="sw-actions"><button class="btn" id="tg" ${bindAction('click', toggleTimer)}>${focusTimer.run ? L('⏸ Jeda', '⏸ Pause') : L('▶ Mulai', '▶ Start')}</button><button class="btn sw-focus-reset" ${bindAction('click', resetTimer)}>${controlIcon('reset')}<span>${L('Ulang', 'Reset')}</span></button></div><p data-timer-status role="status" aria-live="polite" class="sw-timer-status"></p><p class="sw-focus-caption">${L('Total fokusmu:', 'Total focus:')} <b id="fm">${m.focus}</b> ${L('menit · kumulatif', 'minutes · cumulative')}</p></section>`;
  const check = (options, key) =>
    options
      .map(
        (value) =>
          `<label class="ck"><input type="checkbox" value="${value}" ${(m[key] || []).includes(value) ? 'checked' : ''} ${bindAction(
            'change',
            function () {
              saveFocusCheck(key, this);
            },
          )}><span>${L(value, optionEnglish[value])}</span></label>`,
      )
      .join('');
  return studentPage(
    translate('navFokus'),
    L(
      'Satu sesi belajar. Lalu, beri ruang untuk istirahat.',
      'One study session. Then, make room for a break.',
    ),
    `<div class="sw-layout">${stage}<div class="sw-stack sw-focus-checks">${section(L('Gangguan yang dijauhkan', 'Distractions kept away'), check(distractionOptions, 'distractions'), { description: L('Tandai yang sudah kamu siapkan. Perangkat tidak dikunci atau diblokir.', 'Check what you have prepared. Devices are not locked or blocked.') })}${section(L('Tempat yang nyaman', 'A comfortable space'), check(environmentOptions, 'environment'))}<p class="ds-help">${L('Timer berjalan di tab ini. Berpindah halaman menjeda sesi; menutup atau memuat ulang tab tidak menyimpan sisa timer. Suara mengikuti izin browser.', 'The timer runs in this tab. Switching pages pauses the session; closing or reloading the tab does not save the remaining timer. Sound depends on browser permissions.')}</p></div></div>`,
    '',
    'focus',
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
