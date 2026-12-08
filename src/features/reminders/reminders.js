import { sessionAccessError } from '../../services/access-state.js';
import { staffDataUnavailable, staffDialog } from '../../components/staff-workspace.js';
/**
 * TUJUAN: Memainkan suara, meminta izin notifikasi, dan memeriksa waktu pengingat di tab browser.
 * DIPANGGIL DARI: main.js memanggil startReminders sekali; dashboard/planner/konsultasi/focus memanggil fungsi suara/notifikasi.
 * TERHUBUNG KE: Membaca tasks/bkReminders/guruReminders; fired disimpan lewat sync; modal menampilkan alarm. Tidak ada worker alarm saat halaman ditutup.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { renderApp } from '../../app/navigation.js';
import { appState, getCurrentStudent } from '../../app/state.js';
import { toast } from '../../components/feedback.js';
import { closeModal } from '../../components/modal.js';
import { icon } from '../../components/ui/icons.js';
import { escapeHtml } from '../../lib/dom.js';
import { savePreference } from '../../lib/preferences.js';
import { localDate } from '../../lib/study.js';
import { saveChanges } from '../../services/sync.js';
import { studentDialog, button as uiButton, L } from '../../components/student-workspace.js';
/**
 * Buat nada dengan Web Audio oscillator/gain; tidak mengunduh file suara. Browser dapat membatasi audio sebelum ada interaksi pengguna; kegagalan ditangkap.
 */
function playAlarmSound(type = 'bell') {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const notes = type === 'break' ? [523.25, 659.25, 783.99] : [587.33, 880, 587.33, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.22);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.28, ctx.currentTime + idx * 0.22 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.22 + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.22);
      osc.stop(ctx.currentTime + idx * 0.22 + 0.21);
    });
  } catch (e) {}
}
/**
 * Minta izin Notification bila didukung dan simpan preferensi tts_notif_on. Jika izin tidak tersedia, tetap aktifkan preferensi suara dalam aplikasi.
 */
async function enableNotifications() {
  playAlarmSound('bell');
  if ('Notification' in window) {
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      appState.remindersEnabled = true;
      savePreference('tts_notif_on', true);
      new Notification('Time to Study ⏱', {
        body:
          appState.language === 'id'
            ? 'Notifikasi & alarm suara aktif di perangkatmu!'
            : 'Notifications & sound alarms are now active!',
      });
      toast(
        appState.language === 'id'
          ? 'Notifikasi & suara alarm aktif! 🔔'
          : 'Notifications & sound alarm enabled! 🔔',
      );
      renderApp();
      return;
    }
  }
  appState.remindersEnabled = true;
  savePreference('tts_notif_on', true);
  toast(
    appState.language === 'id'
      ? 'Alarm suara dalam aplikasi diaktifkan! 🔊'
      : 'In-app sound alarm enabled! 🔊',
  );
  renderApp();
}
/**
 * Mainkan suara, coba notifikasi sistem bila izin granted, dan buka dialog dalam aplikasi. Pemanggilan fungsi ini bergantung pada tab yang menjalankan JavaScript.
 */
function triggerSystemAlert(title, body, soundType = 'bell') {
  if (sessionAccessError() || staffDataUnavailable()) return;
  playAlarmSound(soundType);
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(title, {
        body,
      });
    } catch (e) {}
  }
  const content = `<div class="cp-alarm"><span class="cp-alarm-icon" aria-hidden="true">${icon('clock')}</span><p class="sw-alarm-message">${escapeHtml(body)}</p><p class="ds-help">${L('Pengingat bergantung pada tab yang terbuka. Browser dapat membatasi suara dan notifikasi.', 'Reminders depend on an open tab. Your browser may limit sounds and notifications.')}</p></div>`;
  const actions = uiButton({
    id: 'alarm-ack',
    label: L('OK, Mengerti', 'OK, understood'),
    onClick: closeModal,
  });
  if (appState.user?.role === 'siswa') {
    studentDialog(title, content, actions, { initialFocus: '#alarm-ack' });
    return;
  }
  staffDialog(title, content + `<div class="ds-actions cp-dialog-actions">${actions}</div>`, {
    initialFocus: '#alarm-ack',
  });
}
/**
 * Mulai pemeriksaan setiap 15 detik untuk tanggal/jam lokal yang cocok. Tandai fired dan antrekan simpan sebelum alarm agar item yang sama tidak terus berbunyi.
 */
function startReminders() {
  // Pemeriksaan ini tetap berbasis tab aktif, bukan push/service worker. Tab tertutup atau dibatasi browser bisa melewatkan menit yang cocok.
  // Preferensi aktivasi dipakai sebagai syarat; suara tidak berjalan sebelum pengguna mengaktifkannya.
  return setInterval(() => {
    if (!appState.remindersEnabled || sessionAccessError() || staffDataUnavailable()) return;
    const now = new Date();
    const curDate = localDate(now);
    const curTime =
      String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    if (appState.user && appState.user.role === 'siswa') {
      const m = getCurrentStudent();
      (m.tasks || []).forEach((tk) => {
        if (tk.remind && !tk.done && !tk.fired && tk.date === curDate && tk.time === curTime) {
          tk.fired = true;
          saveChanges();
          triggerSystemAlert(
            appState.language === 'id'
              ? '⏰ Waktunya Belajar / Mengerjakan Tugas!'
              : '⏰ Time to Study / Complete Task!',
            `${tk.t} (${tk.day}, ${tk.date} • ${tk.time})`,
            'bell',
          );
        }
      });
      (m.bkReminders || []).forEach((rm) => {
        if (!rm.fired && rm.date === curDate && rm.time === curTime) {
          rm.fired = true;
          saveChanges();
          triggerSystemAlert(
            appState.language === 'id'
              ? '📅 Pengingat Jadwal BK Daring'
              : '📅 Online Counseling Reminder',
            `${rm.topic} (${rm.day}, ${rm.date} • ${rm.time})`,
            'bell',
          );
        }
      });
    }
    if (appState.user && appState.user.role === 'guru') {
      (appState.db.guruReminders || []).forEach((rm) => {
        if (!rm.fired && rm.date === curDate && rm.time === curTime) {
          rm.fired = true;
          saveChanges();
          triggerSystemAlert(
            appState.language === 'id'
              ? '📅 Pengingat Jadwal Konseling Daring'
              : '📅 Online Counseling Schedule Alert',
            `${rm.student} — ${rm.topic} (${rm.day}, ${rm.date} • ${rm.time})`,
            'bell',
          );
        }
      });
    }
  }, 15000);
}
export { playAlarmSound, enableNotifications, triggerSystemAlert, startReminders };
