import { label as L } from '../../components/resource-ui.js';
/**
 * TUJUAN: Menampilkan konsultasi, balasan, dan pengingat BK pribadi siswa.
 * DIPANGGIL DARI: Router untuk hubungi; tombol form memanggil sendMessage/addStudentReminder.
 * TERHUBUNG KE: Pengingat masuk antrean /student; konsultasi memakai POST /messages langsung, kemudian /state diambil ulang.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { renderApp } from '../../app/navigation.js';
import { appState, getCurrentStudent } from '../../app/state.js';
import { toast } from '../../components/feedback.js';
import { appShell, pageHeader } from '../../components/navigation.js';
import { enableNotifications } from '../reminders/reminders.js';
import { translate } from '../../i18n/index.js';
import { dayName, displayDay } from '../../lib/dates.js';
import { escapeHtml, query } from '../../lib/dom.js';
import { bindAction } from '../../lib/events.js';
import { localDate } from '../../lib/study.js';
import { requestApi } from '../../services/api.js';
import { flushChanges, refreshData, saveChanges } from '../../services/sync.js';
/**
 * Susun pesan keluar/balasan, form pesan baru, dan pengingat BK siswa. Balasan diperbarui lewat GET /state, bukan polling otomatis.
 */
function renderStudentConsultations() {
  const m = getCurrentStudent();
  return appShell(
    pageHeader(
      translate('navHubungi'),
      appState.language === 'id'
        ? 'Kirim pesan konsultasi dan atur pengingat jadwal BK daringmu sendiri.'
        : 'Send consultation messages and set personal reminders for your online counseling sessions.',
    ) +
      `<div class="grid g2">
      <div class="card">
        <h3>✉️ ${appState.language === 'id' ? 'Kirim Pesan ke Guru BK' : 'Message School Counselor'}</h3>
        <label for="recipient">${appState.language === 'id' ? 'Guru BK yang ingin dihubungi' : 'Counselor to contact'}</label>
        <select id="recipient" required ${appState.db.gurus.length ? '' : 'disabled'}>
          <option value="" disabled selected>${appState.language === 'id' ? 'Pilih guru BK' : 'Select a counselor'}</option>
          ${appState.db.gurus.map((guru) => `<option value="${escapeHtml(guru.id)}">${escapeHtml(guru.name)}</option>`).join('')}
        </select>
        ${appState.db.gurus.length ? '' : `<p class="note">${appState.language === 'id' ? 'Belum ada guru BK aktif di sekolah ini. Hubungi admin untuk menambahkan akun guru BK.' : 'There are no active counselors at this school. Contact an administrator to add a counselor account.'}</p>`}
        <label>${appState.language === 'id' ? 'Topik' : 'Topic'}</label>
        <select id="tp">${['Membagi waktu', 'Sulit fokus / HP', 'Memulai belajar', 'Mengulang materi', 'Jadwal BK Daring', 'Lainnya'].map((o) => `<option>${o}</option>`).join('')}</select>
        <label>${appState.language === 'id' ? 'Pesanmu' : 'Your message'}</label>
        <textarea id="pm" placeholder="${appState.language === 'id' ? 'Tulis pesan atau ajukan jadwal konseling daring…' : 'Write your message or request an online counseling time…'}"></textarea>
        <label class="ck"><input type="checkbox" id="bs"><span>${appState.language === 'id' ? 'Bagikan refleksi mingguan saya' : 'Attach my weekly reflection'}</span></label>
        <button class="btn t" ${appState.db.gurus.length ? '' : 'disabled'} ${bindAction(
          'click',
          function (event) {
            sendMessage();
          },
        )}>${appState.language === 'id' ? 'Kirim Pesan' : 'Send Message'}</button>
        <p class="note">${appState.language === 'id' ? 'Guru hanya melihat pesan dan refleksi yang kamu kirim.' : 'Your counselor only sees messages and reflections you choose to send.'}</p>
      </div>

      <div>
        <div class="card" style="background:var(--pl)">
          <div class="row" style="justify-content:space-between">
            <h3>📅 ${appState.language === 'id' ? 'Pengingat Jadwal BK Daring' : 'Online Counseling Reminders'}</h3>
            <button class="btn sm" ${bindAction('click', function (event) {
              enableNotifications();
            })}>🔔</button>
          </div>
          <p class="muted" style="font-size:.82rem;margin-top:4px">${appState.language === 'id' ? 'Catat janji konseling daring agar kamu mendapat pengingat tepat waktu.' : 'Log your agreed online counseling appointment for timely reminders.'}</p>
          <input type="text" id="sbk-top" placeholder="${appState.language === 'id' ? 'Topik / Link Konseling Daring' : 'Online Session Topic / Link'}" style="margin-top:10px">
          <div class="grid g3" style="gap:8px;margin-top:8px">

            <input type="date" id="sbk-date" value="${localDate()}">
            <input type="time" id="sbk-time" value="15:30">
          </div>
          <button class="btn sm" style="margin-top:10px" ${bindAction('click', function (event) {
            addStudentReminder();
          })}>+ ${appState.language === 'id' ? 'Tambah Pengingat BK' : 'Add Counseling Reminder'}</button>
          <div style="margin-top:12px">
            ${(m.bkReminders || [])
              .map(
                (r) => `
              <div class="item">
                <div class="tt">
                  <div>${escapeHtml(r.topic)}</div>
                  <div class="muted" style="font-size:.78rem">🗓 ${escapeHtml(displayDay(r.day, appState.language))}, ${escapeHtml(r.date)} • ⏰ ${escapeHtml(r.time)}</div>
                </div>
                <button class="btn d sm" ${bindAction('click', function (event) {
                  deleteStudentReminder(r.id);
                })}>✕</button>
              </div>
            `,
              )
              .join('')}
          </div>
        </div>

        <h3 style="margin:18px 0 10px">${appState.language === 'id' ? 'Riwayat Pesanku' : 'My Messages'}</h3>
        ${m.outbox.map((o) => `<div class="msg"><div class="row" style="justify-content:space-between"><span class="chip">${escapeHtml(o.topic)}</span>${o.recipientName ? `<span class="chip t">${appState.language === 'id' ? 'Kepada' : 'To'}: ${escapeHtml(o.recipientName)}</span>` : ''}</div><p style="margin-top:6px">${escapeHtml(o.text)}</p>${o.reply ? `<p style="margin-top:8px;padding:10px;background:var(--tl);border-radius:12px">💬 <b>${appState.language === 'id' ? 'Balasan guru:' : 'Counselor reply:'}</b> ${escapeHtml(o.reply)}</p>` : `<p class="muted" style="font-size:.8rem;margin-top:6px">${appState.language === 'id' ? 'Menunggu balasan…' : 'Awaiting reply…'}</p>`}</div>`).join('') || `<p class="muted">${appState.language === 'id' ? 'Belum ada pesan.' : 'No messages yet.'}</p>`}
      </div>
    </div>`,
  );
}
/**
 * Validasi topik/tanggal/jam, buat pengingat pribadi di bkReminders dengan fired=false, antrekan simpan dan render.
 */
function addStudentReminder() {
  const top = query('#sbk-top').value.trim();
  if (!top) return toast(L('Isi topik konseling daring', 'Enter the counseling topic'));
  if (!query('#sbk-date').value || !query('#sbk-time').value)
    return toast(L('Lengkapi tanggal dan jam.', 'Enter a date and time.'));
  const m = getCurrentStudent();
  m.bkReminders = m.bkReminders || [];
  m.bkReminders.push({
    id: Date.now(),
    topic: top,
    day: dayName(query('#sbk-date').value),
    date: query('#sbk-date').value,
    time: query('#sbk-time').value,
    fired: false,
  });
  saveChanges();
  renderApp();
  toast('Pengingat BK Daring disimpan! 🔔');
}
/**
 * Hapus pengingat BK ber-ID id dari data siswa, antrekan simpan dan render.
 */
function deleteStudentReminder(id) {
  const m = getCurrentStudent();
  m.bkReminders = m.bkReminders.filter((x) => x.id !== id);
  saveChanges();
  renderApp();
}
/**
 * Buat atau gunakan kembali pendingMessage, tunggu antrean simpan, lalu POST /messages langsung. Setelah sukses kosongkan pendingMessage dan muat /state; ID yang sama membantu retry tidak menggandakan pesan.
 */
async function sendMessage() {
  if (messageBusy) return;
  const text = query('#pm').value.trim(),
    topic = query('#tp').value,
    recipientId = query('#recipient').value,
    shareReflection = query('#bs').checked;
  if (!recipientId)
    return toast(
      L('Pilih guru BK yang ingin dihubungi.', 'Select the counselor you want to contact.'),
    );
  if (!text) return toast(L('Tulis pesan dulu.', 'Write a message first.'));
  if (
    !pendingMessage ||
    pendingMessage.text !== text ||
    pendingMessage.recipientId !== recipientId ||
    pendingMessage.topic !== topic ||
    pendingMessage.shareReflection !== shareReflection
  )
    pendingMessage = {
      id: String(Date.now()),
      recipientId,
      text,
      topic,
      shareReflection,
    };
  messageBusy = true;
  try {
    await flushChanges();
    await requestApi('/messages', {
      method: 'POST',
      body: pendingMessage,
    });
    pendingMessage = null;
    await refreshData();
    renderApp();
    toast(L('Pesan terkirim ke guru BK.', 'Message sent to your counselor.'));
  } catch (e) {
    toast(e.message);
  } finally {
    messageBusy = false;
  }
}
// Guard klik ganda dan payload retry hanya tersimpan selama modul/tab ini hidup.
let messageBusy = false;
// Payload dipakai ulang selama topik/teks sama; perubahan checkbox saja tidak membentuk payload baru setelah gagal.
let pendingMessage = null;
export { renderStudentConsultations };
