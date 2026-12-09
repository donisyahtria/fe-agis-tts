import {
  localSections,
  localPanel,
  activateLocalSection,
  focusStudentField,
  refreshButton,
  naturalDate,
} from '../../components/student-interactions.js';
import { manualRefresh } from '../../app/actions.js';
import { presentLegacyValidation } from '../../components/student-validation.js';
import {
  studentPage,
  section,
  empty,
  draft,
  linkTo,
  discardStudentDraft,
  icon,
} from '../../components/student-workspace.js';
import {
  button as uiButton,
  input as uiInput,
  select as uiSelect,
  textarea,
  checkbox,
  badge,
} from '../../components/ui/components.js';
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
import { subscribeAccessChanges } from '../../services/access-state.js';
/**
 * Susun pesan keluar/balasan, form pesan baru, dan pengingat BK siswa. Balasan diperbarui lewat GET /state, bukan polling otomatis.
 */
function renderStudentConsultations() {
  const m = getCurrentStudent();
  const topics = [
    'Membagi waktu',
    'Sulit fokus / HP',
    'Memulai belajar',
    'Mengulang materi',
    'Jadwal BK Daring',
    'Lainnya',
  ];
  const english = [
    'Managing time',
    'Focus / phone distractions',
    'Starting to study',
    'Reviewing material',
    'Online counseling schedule',
    'Other',
  ];
  const roster = appState.db.gurus;
  const gurus =
    appState.user?.role === 'siswa' &&
    Array.isArray(roster) &&
    roster.every(
      (guru) =>
        guru &&
        typeof guru.id === 'string' &&
        guru.id &&
        typeof guru.name === 'string' &&
        guru.name.trim(),
    )
      ? roster
      : null;
  const rosterState =
    gurus === null
      ? `<div class="sw-hint" role="status"><p>${L('Daftar Guru BK belum dapat diverifikasi. Perbarui data untuk mencoba kembali.', 'The counselor list could not be verified. Refresh data to try again.')}</p>${uiButton({ label: L('Perbarui data', 'Refresh data'), variant: 'secondary', icon: 'refresh-cw', onClick: manualRefresh })}</div>`
      : gurus.length
        ? ''
        : `<div class="sw-hint" role="status"><p>${L('Belum ada Guru BK aktif yang tersedia untuk sekolahmu. Hubungi pengelola sekolah agar akun Guru BK dapat diaktifkan.', 'No active counselor is currently available for your school. Contact the school operator to activate a counselor account.')}</p></div>`;
  const form = `<div class="sw-fields">${rosterState}${uiSelect({ id: 'recipientId', label: L('Guru BK tujuan', 'Counselor'), required: true, disabled: !gurus?.length, options: [['', L('Pilih Guru BK', 'Choose a counselor')], ...(gurus || []).map((guru) => [guru.id, guru.name])] })}${uiSelect({ id: 'tp', label: L('Topik', 'Topic'), options: topics.map((t, i) => [t, L(t, english[i])]), value: topics[0] })}${textarea({ id: 'pm', label: L('Pesanmu', 'Your message'), rows: 6, placeholder: L('Tulis pesan atau ajukan jadwal konseling daring…', 'Write your message or request an online counseling time…') })}${checkbox({ id: 'bs', label: L('Bagikan refleksi mingguan saya', 'Attach my weekly reflection'), help: L('Opsional. Lampiran pesan terkait identitas pengirim.', 'Optional. Message attachments are linked to the sender’s identity.') })}${uiButton(
    {
      label: L('Kirim Pesan', 'Send Message'),
      icon: 'mail',
      disabled: !gurus?.length,
      onClick: presentLegacyValidation(async () => {
        const count = getCurrentStudent().outbox.length;
        await sendMessage();
        if (getCurrentStudent().outbox.length > count)
          activateLocalSection('consultation', 'history');
      }, [
        { messages: ['Pilih Guru BK tujuan.', 'Choose a counselor.'], fields: ['recipientId'] },
        { messages: ['Tulis pesan dulu.', 'Write a message first.'], fields: ['pm'] },
      ]),
    },
  )}<p class="ds-help">${L('Guru BK yang kamu pilih menerima pesan ini. Refleksi hanya dilampirkan jika kamu memilihnya. Konsultasi menampilkan nama dan kelasmu.', 'The counselor you choose receives this message. Your reflection is attached only if you choose it. Consultations show your name and class.')}</p></div>`;
  const history = m.outbox
    .map(
      (o) =>
        `<article class="sw-message"><div class="sw-section-head"><h3>${escapeHtml(o.topic)}</h3>${badge({ label: o.reply ? L('Balasan tersedia', 'Reply available') : L('Menunggu balasan', 'Awaiting reply'), tone: o.reply ? 'success' : 'neutral' })}</div><p class="ds-help">${o.recipientName ? `${L('Guru BK tujuan', 'Counselor')}: ${escapeHtml(o.recipientName)}` : L('Pesan ini tidak memiliki penerima khusus dan mengikuti akses pesan lama di sekolah.', 'This message has no specific recipient and follows the school’s legacy message access.')}</p>${o.status ? `<p class="ds-help">${L('Status', 'Status')}: ${escapeHtml(o.status)}</p>` : ''}<p>${escapeHtml(o.text)}</p>${o.reply ? `<div class="sw-reply"><strong>${L('Balasan guru:', 'Counselor reply:')}</strong><p>${escapeHtml(o.reply)}</p></div>` : `<p class="ds-help">${L('Pesan terkirim. Periksa kembali untuk melihat balasan guru.', 'Message sent. Check back for your counselor’s reply.')}</p>`}</article>`,
    )
    .join('');
  const reminders = (m.bkReminders || [])
    .map(
      (r) =>
        `<div class="sw-task"><div><h3>${escapeHtml(r.topic)}</h3><p class="ds-muted">${escapeHtml(naturalDate(r.date))} · ${escapeHtml(r.time)}</p></div>${uiButton({ label: L('Hapus pengingat', 'Delete reminder'), variant: 'ghost', icon: 'trash-2', onClick: () => deleteStudentReminder(r.id) })}</div>`,
    )
    .join('');
  const reminderForm = `<div class="sw-fields">${uiInput({ id: 'sbk-top', label: L('Topik / Link Konseling Daring', 'Online Session Topic / Link') })}<div class="sw-two">${uiInput({ id: 'sbk-date', label: L('Tanggal', 'Date'), type: 'date', value: localDate() })}${uiInput({ id: 'sbk-time', label: L('Jam', 'Time'), type: 'time', value: '15:30' })}</div>${uiButton(
    {
      label: L('Tambah Pengingat BK', 'Add Counseling Reminder'),
      variant: 'secondary',
      icon: 'plus',
      onClick: presentLegacyValidation(addStudentReminder, [
        {
          messages: ['Isi topik konseling daring', 'Enter the counseling topic'],
          fields: ['sbk-top'],
        },
        {
          messages: ['Lengkapi tanggal dan jam.', 'Enter a date and time.'],
          fields: ['sbk-date', 'sbk-time'],
        },
      ]),
    },
  )}</div>`;
  return studentPage(
    translate('navHubungi'),
    L(
      'Kirim pesan konsultasi. Guru BK dapat membalas saat tersedia.',
      'Send a consultation message. Your counselor can reply when available.',
    ),
    `<div class="sw-hint">${icon('info')}<p>${L('Pesan konsultasi bukan live chat. Gunakan “Perbarui data” untuk memeriksa balasan terbaru.', 'Consultation messages are not live chat. Use “Refresh data” to check for new replies.')}</p></div>${localSections(
      'consultation',
      [
        ['write', L('Tulis pesan', 'Write a message')],
        ['history', L('Riwayat konsultasi', 'Consultation history')],
      ],
      `<div class="sw-layout">${localPanel('history', section(L('Riwayat Pesanku', 'My Messages'), history || empty(L('Belum ada pesan.', 'No messages yet.'), L('Saat kamu mengirim konsultasi, pesan dan balasan akan tersedia di sini.', 'Your sent consultations and replies will appear here.')), { actions: refreshButton(manualRefresh) }))}${localPanel('write', section(L('Kirim Pesan ke Guru BK', 'Message School Counselor'), draft(form, 'consultation')))}</div>`,
    )}${section(L('Pengingat Jadwal BK Daring', 'Online Counseling Reminders'), `<div class="sw-two"><div>${reminders || empty(L('Belum ada pengingat pribadi', 'No personal reminders yet'), L('Catat jadwal yang telah disepakati agar lebih mudah diingat.', 'Record an agreed time so it is easier to remember.'))}</div>${draft(reminderForm, 'counseling-reminder')}</div><div class="sw-spaced">${linkTo('jadwal-bk', L('Buka jadwal BK bersama', 'Open counseling appointments'))}</div>`, { className: 'sw-reminder', description: L('Catatan pengingat pribadi, terpisah dari pengajuan janji bersama. Notifikasi memerlukan izin dan tab terbuka.', 'Personal reminders, separate from shared appointment requests. Notifications require permission and an open tab.'), actions: uiButton({ label: L('Aktifkan notifikasi', 'Enable notifications'), variant: 'ghost', icon: 'clock', onClick: enableNotifications }) })}`,
    uiButton({
      label: L('Tulis pesan', 'Write a message'),
      icon: 'mail',
      onClick: () => {
        focusStudentField('pm');
      },
    }),
    'consultation',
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
  discardStudentDraft('counseling-reminder');
  renderApp();
  toast(L('Pengingat BK menunggu penyimpanan.', 'Counseling reminder queued for saving.'));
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
    recipientId = query('#recipientId')?.value || '',
    shareReflection = query('#bs').checked;
  const roster = Array.isArray(appState.db.gurus) ? appState.db.gurus : null;
  if (!roster || !roster.some((guru) => guru.id === recipientId))
    return toast(L('Pilih Guru BK aktif yang tersedia.', 'Choose an available active counselor.'));
  if (!text) return toast(L('Tulis pesan dulu.', 'Write a message first.'));
  if (
    !pendingMessage ||
    pendingMessage.recipientId !== recipientId ||
    pendingMessage.text !== text ||
    pendingMessage.topic !== topic ||
    pendingMessage.shareReflection !== shareReflection
  )
    pendingMessage = {
      id: nextMessageId(),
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
    discardStudentDraft('consultation');
    renderApp();
    toast(L('Pesan terkirim ke guru BK.', 'Message sent to your counselor.'), { tone: 'success' });
  } catch (e) {
    toast(e);
  } finally {
    messageBusy = false;
  }
}
// Guard klik ganda dan payload retry hanya tersimpan selama modul/tab ini hidup.
let messageBusy = false;
// Payload identik memakai ID yang sama; perubahan field apa pun menghasilkan ID baru.
let pendingMessage = null;
let lastMessageId = 0;
const messageIds = new Set();
function nextMessageId() {
  let next = Math.max(Date.now(), lastMessageId + 1);
  while (messageIds.has(String(next))) next++;
  lastMessageId = next;
  messageIds.add(String(next));
  return String(next);
}
subscribeAccessChanges((change) => {
  if (change.type !== 'resource') pendingMessage = null;
});
export { renderStudentConsultations };
