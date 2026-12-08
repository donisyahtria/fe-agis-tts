import { label as L } from '../../components/resource-ui.js';
/**
 * TUJUAN: Menampilkan inbox guru, balasan/status pesan, dan pengingat jadwal guru.
 * DIPANGGIL DARI: Router untuk g-masuk dan g-jadwal.
 * TERHUBUNG KE: PATCH /messages/:id memakai revision pesan; pengingat guru masuk /school melalui sync; /state memasok inbox terbaru.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { renderApp } from '../../app/navigation.js';
import { appState } from '../../app/state.js';
import { toast } from '../../components/feedback.js';
import { appShell, pageHeader } from '../../components/navigation.js';
import { enableNotifications, playAlarmSound } from '../reminders/reminders.js';
import { translate } from '../../i18n/index.js';
import { dayName, displayDay } from '../../lib/dates.js';
import { escapeHtml, query } from '../../lib/dom.js';
import { bindAction } from '../../lib/events.js';
import { localDate } from '../../lib/study.js';
import { requestApi } from '../../services/api.js';
import { refreshData, saveChanges } from '../../services/sync.js';
/**
 * Pilih pesan aktif berdasarkan selectedMessage atau pesan pertama, lalu susun daftar, detail, dan form balasan.
 */
function renderTeacherInbox() {
  const sel =
    appState.db.inbox.find((i) => i.id === appState.selectedMessage) || appState.db.inbox[0];
  const cc = {
    Baru: 'o',
    Diproses: 'y',
    Selesai: 't',
  };
  return appShell(
    pageHeader(
      translate('gMasuk'),
      appState.language === 'id'
        ? 'Permintaan konsultasi dari peserta didik.'
        : 'Consultation messages from students.',
    ) +
      `<div class="grid g2">
      <div>${appState.db.inbox
        .map(
          (i) =>
            `<div class="msg ${sel && sel.id === i.id ? 'sel' : ''}" ${bindAction(
              'click',
              function (event) {
                appState.selectedMessage = `${i.id}`;
                renderApp();
              },
            )}><div class="row" style="justify-content:space-between"><b>${escapeHtml(i.from)}</b><span class="chip ${cc[i.status]}">${i.status}</span></div><p class="muted" style="font-size:.85rem">${escapeHtml(i.topic)}</p>${i.recipientName ? `<p class="note">${appState.language === 'id' ? 'Ditujukan kepada' : 'For'}: ${escapeHtml(i.recipientName)}</p>` : ''}</div>`,
        )
        .join('')}</div>
      <div class="card">${
        sel
          ? `<h3>${appState.language === 'id' ? 'Detail pesan' : 'Message details'}</h3><p style="margin:10px 0;padding:12px;background:var(--bg);border-radius:12px">${escapeHtml(sel.text)}</p><label>${appState.language === 'id' ? 'Tulis balasan' : 'Write reply'}</label><textarea id="rp">${escapeHtml(sel.reply)}</textarea><div class="row" style="margin-top:12px"><button class="btn" ${bindAction(
              'click',
              function (event) {
                replyToMessage(`${sel.id}`);
              },
            )}>${appState.language === 'id' ? 'Kirim balasan' : 'Send reply'}</button><button class="btn g" ${bindAction(
              'click',
              function (event) {
                setMessageStatus(`${sel.id}`, 'Diproses');
              },
            )}>${appState.language === 'id' ? 'Tandai Diproses' : 'Mark In-Progress'}</button></div>`
          : '<p class="muted">Tidak ada pesan.</p>'
      }</div>
    </div>`,
  );
}
/**
 * PATCH status satu pesan bersama reply dan revision terakhirnya, lalu refresh state. Endpoint pesan terpisah dari antrean penyimpanan sekolah.
 */
async function setMessageStatus(id, status) {
  const item = appState.db.inbox.find((x) => x.id === id);
  try {
    await requestApi('/messages/' + id, {
      method: 'PATCH',
      body: {
        revision: item.revision,
        reply: item.reply,
        status,
      },
    });
    await refreshData();
    renderApp();
  } catch (e) {
    toast(e.message);
  }
}
/**
 * Baca balasan nonkosong, PATCH pesan dengan revision dan status Selesai, lalu refresh/render. Backend menolak revision lama dengan 409.
 */
async function replyToMessage(id) {
  const item = appState.db.inbox.find((x) => x.id === id),
    reply = query('#rp').value.trim();
  if (!reply) return toast(L('Tulis balasan dulu.', 'Write a reply first.'));
  try {
    await requestApi('/messages/' + id, {
      method: 'PATCH',
      body: {
        revision: item.revision,
        reply,
        status: 'Selesai',
      },
    });
    await refreshData();
    renderApp();
    toast(L('Balasan terkirim.', 'Reply sent.'));
  } catch (e) {
    toast(e.message);
  }
}
/**
 * Susun form serta daftar pengingat guru dari guruReminders; ini pengingat jadwal yang diinput guru, bukan permintaan booking otomatis.
 */
function renderCounselingSchedule() {
  return appShell(
    pageHeader(
      appState.language === 'id'
        ? 'Pengingat Jadwal BK Daring'
        : 'Online Counseling Schedule & Reminders',
      appState.language === 'id'
        ? 'Daftar pengingat manual ini dipakai bersama para guru di sekolah ini. Jadwal bersama siswa tersedia pada menu Jadwal BK Daring.'
        : 'This manual reminder list is shared by counselors in this school. Shared student appointments are in the counseling schedule menu.',
      `<div class="row">
        <button class="btn t sm" ${bindAction('click', function (event) {
          enableNotifications();
        })}>${appState.remindersEnabled ? translate('notifActive') : translate('notifEnable')}</button>
        <button class="btn g sm" ${bindAction('click', function (event) {
          playAlarmSound('bell');
          toast('🔊 Alarm Guru BK berbunyi!');
        })}>${translate('testAlarm')}</button>
      </div>`,
    ) +
      `<div class="grid g2">
      <div class="card">
        <h3>➕ ${appState.language === 'id' ? 'Tambah Pengingat BK Daring' : 'Add Online Counseling Reminder'}</h3>
        <label>${appState.language === 'id' ? 'Nama / Inisial Peserta Didik & Kelas' : 'Student Name / Initials & Class'}</label>
        <input type="text" id="gbk-st" placeholder="mis. Sinta (XI-2)">
        <label>${appState.language === 'id' ? 'Topik / Tautan Pertemuan Daring' : 'Session Topic / Meeting Link'}</label>
        <input type="text" id="gbk-top" placeholder="mis. Konseling Manajemen Waktu (Google Meet)">
        <div class="grid g3" style="gap:8px;margin-top:10px">
          <div>
            <label style="margin-top:0">${appState.language === 'id' ? 'Hari' : 'Day'}</label>

          </div>
          <div>
            <label style="margin-top:0">${appState.language === 'id' ? 'Tanggal' : 'Date'}</label>
            <input type="date" id="gbk-date" value="${localDate()}">
          </div>
          <div>
            <label style="margin-top:0">${appState.language === 'id' ? 'Jam' : 'Time'}</label>
            <input type="time" id="gbk-time" value="15:30">
          </div>
        </div>
        <button class="btn" style="margin-top:14px" ${bindAction('click', function (event) {
          addTeacherReminder();
        })}>🔔 ${appState.language === 'id' ? 'Simpan Pengingat Jadwal' : 'Save Schedule Reminder'}</button>
      </div>

      <div class="card">
        <h3>📅 ${appState.language === 'id' ? 'Daftar Jadwal BK Daring Mendatang' : 'Upcoming Online Counseling Sessions'}</h3>
        <div style="margin-top:12px">
          ${
            (appState.db.guruReminders || [])
              .map(
                (r) => `
            <div class="item">
              <div class="tt">
                <span class="chip t">${escapeHtml(r.student)}</span>
                <div style="margin-top:4px">${escapeHtml(r.topic)}</div>
                <div class="muted" style="font-size:.8rem">🗓 ${escapeHtml(displayDay(r.day, appState.language))}, ${escapeHtml(r.date)} • ⏰ ${escapeHtml(r.time)}</div>
              </div>
              <button class="btn d sm" ${bindAction('click', function (event) {
                deleteTeacherReminder(r.id);
              })}>✕</button>
            </div>
          `,
              )
              .join('') ||
            `<p class="muted">${appState.language === 'id' ? 'Belum ada jadwal BK daring tersimpan.' : 'No online counseling reminders yet.'}</p>`
          }
        </div>
      </div>
    </div>`,
  );
}
/**
 * Validasi nama/topik/tanggal/jam, tambah pengingat guru dengan fired=false, lalu antrekan simpan sekolah dan render.
 */
function addTeacherReminder() {
  const st = query('#gbk-st').value.trim(),
    top = query('#gbk-top').value.trim();
  if (!st || !top)
    return toast(L('Lengkapi nama siswa dan topik', 'Enter the student name and topic'));
  if (!query('#gbk-date').value || !query('#gbk-time').value)
    return toast(L('Lengkapi tanggal dan jam.', 'Enter a date and time.'));
  appState.db.guruReminders = appState.db.guruReminders || [];
  appState.db.guruReminders.push({
    id: Date.now(),
    student: st,
    topic: top,
    day: dayName(query('#gbk-date').value),
    date: query('#gbk-date').value,
    time: query('#gbk-time').value,
    fired: false,
  });
  saveChanges();
  renderApp();
  toast('Pengingat jadwal BK daring disimpan! 🔔');
}
/**
 * Hapus pengingat guru ber-ID id, lalu antrekan simpan sekolah dan render.
 */
function deleteTeacherReminder(id) {
  appState.db.guruReminders = appState.db.guruReminders.filter((x) => x.id !== id);
  saveChanges();
  renderApp();
}
export { renderTeacherInbox, renderCounselingSchedule };
