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
import {
  appShell,
  pageHeader,
  staffDraft,
  discardStaffDraft,
  transferStaffDraft,
  staffEmpty,
} from '../../components/staff-workspace.js';
import { subscribeAccessChanges } from '../../services/access-state.js';
import { enableNotifications, playAlarmSound } from '../reminders/reminders.js';
import { translate } from '../../i18n/index.js';
import { dayName, displayDay } from '../../lib/dates.js';
import { escapeHtml, query } from '../../lib/dom.js';
import { bindAction } from '../../lib/events.js';
import { localDate } from '../../lib/study.js';
import { requestApi } from '../../services/api.js';
import { refreshData, saveChanges } from '../../services/sync.js';
let inboxDetail = false;
subscribeAccessChanges(() => {
  inboxDetail = false;
});
const statusLabel = (status) =>
  ({
    Baru: L('Baru', 'New'),
    Diproses: L('Diproses', 'In progress'),
    Selesai: L('Selesai', 'Completed'),
  })[status] || status;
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
      `<p class="notice">${L('Konsultasi bukan live chat. Balasan diberikan ketika guru BK meninjau pesan. Informasi ini hanya untuk pendampingan sesuai akses sekolah.', 'Consultations are not live chat. Replies are provided when a counselor reviews the message. Information is limited to authorized school support.')}</p><div class="mw-inbox" data-detail="${inboxDetail && Boolean(sel)}">
      <section class="mw-message-list" aria-label="${L('Daftar konsultasi', 'Consultation list')}">${
        appState.db.inbox
          .map(
            (i) =>
              `<button type="button" class="mw-message-select" aria-pressed="${Boolean(sel && sel.id === i.id)}" ${bindAction(
                'click',
                function (event) {
                  appState.selectedMessage = `${i.id}`;
                  inboxDetail = true;
                  renderApp();
                  query('#message-title')?.focus({ preventScroll: true });
                },
              )}><span class="row"><b>${escapeHtml(i.from)}</b><span class="chip ${cc[i.status] || ''}">${escapeHtml(statusLabel(i.status))}</span></span><p class="muted">${escapeHtml(i.topic)}</p>${i.recipientName ? `<p class="muted">${L('Untuk', 'For')}: ${escapeHtml(i.recipientName)}</p>` : `<p class="muted">${L('Pesan lama tanpa penerima khusus', 'Legacy message without a specific recipient')}</p>`}</button>`,
          )
          .join('') ||
        staffEmpty(
          L('Belum ada konsultasi', 'No consultations yet'),
          L(
            'Pesan siswa yang diterima akan muncul di sini.',
            'Student inquiries will appear here.',
          ),
        )
      }</section>
      <section class="card mw-message-detail">${
        sel
          ? `<button class="btn g mw-inbox-back" ${bindAction('click', () => {
              inboxDetail = false;
              renderApp();
              document.querySelector('.mw-message-select[aria-pressed=true]')?.focus();
            })}>${L('Kembali ke daftar', 'Back to list')}</button><h2 id="message-title" tabindex="-1">${escapeHtml(sel.topic)}</h2><p class="muted">${escapeHtml(sel.from)} · ${escapeHtml(statusLabel(sel.status))}</p>${sel.recipientName ? `<p class="muted">${L('Guru BK tujuan', 'Assigned counselor')}: ${escapeHtml(sel.recipientName)}</p>` : `<p class="muted">${L('Pesan lama tanpa penerima khusus; mengikuti akses konsultasi sekolah.', 'Legacy message without a specific recipient; follows school consultation access.')}</p>`}<div class="mw-message-body">${escapeHtml(sel.text)}</div>${staffDraft(
              `<label for="rp">${L('Tulis balasan', 'Write reply')}</label><textarea id="rp">${escapeHtml(sel.reply || '')}</textarea><div class="form-actions"><button class="btn" ${bindAction(
                'click',
                function (event) {
                  replyToMessage(`${sel.id}`);
                },
              )}>${appState.language === 'id' ? 'Kirim balasan' : 'Send reply'}</button><button class="btn g" ${bindAction(
                'click',
                function (event) {
                  setMessageStatus(`${sel.id}`, 'Diproses');
                },
              )}>${appState.language === 'id' ? 'Tandai Diproses' : 'Mark In-Progress'}</button></div>`,
              `reply:${sel.id}:${sel.revision}`,
            )}`
          : staffEmpty(
              L('Belum ada pesan untuk dibaca', 'No message to read yet'),
              L(
                'Pilih konsultasi dari daftar saat pesan tersedia.',
                'Choose a consultation from the list when available.',
              ),
            )
      }</section>
    </div>`,
  );
}
/**
 * PATCH status satu pesan bersama reply dan revision terakhirnya, lalu refresh state. Endpoint pesan terpisah dari antrean penyimpanan sekolah.
 */
async function setMessageStatus(id, status) {
  const item = appState.db.inbox.find((x) => x.id === id);
  const draftKey = `reply:${id}:${item.revision}`;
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
    const updated = appState.db.inbox.find((x) => x.id === id);
    if (updated && updated.reply === item.reply)
      transferStaffDraft(draftKey, `reply:${id}:${updated.revision}`);
    renderApp();
  } catch (e) {
    toast(e);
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
    discardStaffDraft('reply:' + id);
    await refreshData();
    renderApp();
    toast(L('Balasan terkirim.', 'Reply sent.'), { tone: 'success' });
  } catch (e) {
    toast(e);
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
        })}>${appState.remindersEnabled ? L('Pengingat aktif', 'Reminders enabled') : L('Aktifkan pengingat', 'Enable reminders')}</button>
        <button class="btn g sm" ${bindAction('click', function (event) {
          playAlarmSound('bell');
          toast(L('Alarm Guru BK berbunyi.', 'Counselor alarm played.'));
        })}>${translate('testAlarm')}</button>
      </div>`,
    ) +
      `<p class="notice">${L('Pengingat manual terpisah dari janji bersama siswa. Alarm memerlukan tab aplikasi terbuka dan izin perangkat; tidak membuat pertemuan otomatis.', 'Manual reminders are separate from shared student appointments. Alarms require an open application tab and device permission; they do not create appointments.')}</p><div class="grid g2">
      <div class="card">${staffDraft(
        `
        <h2>${L('Tambah pengingat manual', 'Add a manual reminder')}</h2>
        <label for="gbk-st">${appState.language === 'id' ? 'Nama / Inisial Peserta Didik & Kelas' : 'Student Name / Initials & Class'}</label>
        <input type="text" id="gbk-st" placeholder="mis. Sinta (XI-2)">
        <label for="gbk-top">${appState.language === 'id' ? 'Topik / Tautan Pertemuan Daring' : 'Session Topic / Meeting Link'}</label>
        <input type="text" id="gbk-top" placeholder="mis. Konseling Manajemen Waktu (Google Meet)">
        <div class="grid g2" style="gap:12px;margin-top:10px">
          <div>
            <label for="gbk-date" style="margin-top:0">${appState.language === 'id' ? 'Tanggal' : 'Date'}</label>
            <input type="date" id="gbk-date" value="${localDate()}">
          </div>
          <div>
            <label for="gbk-time" style="margin-top:0">${appState.language === 'id' ? 'Jam' : 'Time'}</label>
            <input type="time" id="gbk-time" value="15:30">
          </div>
        </div>
        <button class="btn" style="margin-top:14px" ${bindAction('click', function (event) {
          addTeacherReminder();
        })}>${appState.language === 'id' ? 'Simpan Pengingat Jadwal' : 'Save Schedule Reminder'}</button>`,
        'manual-reminder',
      )}
      </div>

      <div class="card">
        <h2>${L('Daftar pengingat manual', 'Manual reminders')}</h2>
        <div style="margin-top:12px">
          ${
            (appState.db.guruReminders || [])
              .map(
                (r) => `
            <div class="item">
              <div class="tt">
                <span class="chip t">${escapeHtml(r.student)}</span>
                <div style="margin-top:4px">${escapeHtml(r.topic)}</div>
                <div class="muted">${escapeHtml(displayDay(r.day, appState.language))}, ${escapeHtml(r.date)} · ${escapeHtml(r.time)}</div><span class="chip ${r.fired ? 't' : ''}">${r.fired ? L('Sudah dipicu', 'Triggered') : L('Belum dipicu', 'Not triggered')}</span>
              </div>
              <button class="btn d sm" aria-label="${L('Hapus pengingat', 'Delete reminder')}: ${escapeHtml(r.student)}" ${bindAction(
                'click',
                function (event) {
                  deleteTeacherReminder(r.id);
                },
              )}>✕</button>
            </div>
          `,
              )
              .join('') ||
            staffEmpty(
              L('Belum ada pengingat manual', 'No manual reminders yet'),
              L(
                'Catat pengingat sesuai kebutuhan pendampingan.',
                'Add a reminder to support your counseling work.',
              ),
            )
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
  discardStaffDraft('manual-reminder');
  renderApp();
  toast(L('Pengingat jadwal BK daring disimpan.', 'Counseling reminder queued for saving.'));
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
