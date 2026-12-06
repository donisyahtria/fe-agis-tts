/**
 * TUJUAN: Menampilkan ringkasan pendampingan guru dan angket awal proposal.
 * DIPANGGIL DARI: Router untuk g-dasbor dan g-rekap.
 * TERHUBUNG KE: appState.db berisi data yang disaring backend; renderNeedsSummary memakai angka tetap dari proposal, bukan analitik pengguna.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { appState } from '../../app/state.js';
import { appShell, countClassStudents, pageHeader } from '../../components/navigation.js';
import { enableNotifications } from '../reminders/reminders.js';
import { translate } from '../../i18n/index.js';
import { bindAction } from '../../lib/events.js';
import { needsSummary } from '../questions/questions.js';
import { resource } from '../../services/resources.js';
/**
 * Ringkas jumlah akun siswa, pesan baru, jadwal guru, dan entri dibagikan dari db. Label siswa aktif memakai jumlah akun, bukan pelacakan siapa sedang online.
 */
function renderTeacherDashboard() {
  const aktif = appState.db.classes.reduce((a, c) => a + countClassStudents(c), 0);
  const baru = appState.db.inbox.filter((i) => i.status === 'Baru').length;
  // Janji bersama dibaca dari resource peserta guru; pengingat manual bukan jumlah janji.
  const appointments = appState.capabilities.appointments
    ? resource('/appointments', { freshOnEnter: true })
    : null;
  const appointmentsCount = appointments
    ? appointments.status === 'ready'
      ? (appointments.data.items || []).filter((a) => ['pending', 'confirmed'].includes(a.status))
          .length
      : '—'
    : (appState.db.guruReminders || []).length;
  return appShell(
    pageHeader(
      appState.language === 'id' ? 'Dasbor Guru BK' : 'Counselor Dashboard',
      appState.language === 'id'
        ? 'Jumlah akun, pesan, dan refleksi yang benar-benar tersimpan.'
        : 'Registered accounts, messages, and voluntarily shared entries.',
      `<button class="btn t sm" ${bindAction('click', function (event) {
        enableNotifications();
      })}>${appState.remindersEnabled ? translate('notifActive') : translate('notifEnable')}</button>`,
    ) +
      `<div class="grid g4">
      <div class="card" style="background:var(--pl)"><span class="muted">${appState.language === 'id' ? 'Siswa aktif' : 'Active students'}</span><h2 style="font-size:2rem">${aktif}</h2></div>
      <div class="card" style="background:var(--ol)"><span class="muted">${appState.language === 'id' ? 'Konsultasi baru' : 'New inquiries'}</span><h2 style="font-size:2rem">${baru}</h2></div>
      <div class="card" style="background:var(--tl)"><span class="muted">${appointments ? (appState.language === 'id' ? 'Janji BK aktif' : 'Active appointments') : appState.language === 'id' ? 'Pengingat manual' : 'Manual reminders'}</span><h2 style="font-size:2rem">${appointmentsCount}</h2></div>
      <div class="card" style="background:var(--yl)"><span class="muted">${appState.language === 'id' ? 'Refleksi dibagikan' : 'Shared reflections'}</span><h2 style="font-size:2rem">${appState.db.shared.length}</h2></div>
    </div>
    <div class="card" style="margin-top:18px">
      <h3>${appState.language === 'id' ? 'Pendampingan belajar' : 'Study support'}</h3>
      <div style="margin-top:14px">${appState.capabilities.questionnairesV2 ? needsSummary() : appState.language === 'id' ? 'Rekap kelas tersedia setelah layanan pengumpulan jawaban diaktifkan. Angket Proposal ditampilkan terpisah sebagai data penelitian awal.' : 'Class summaries are available once response collection is enabled. The Proposal Survey is separate baseline research data.'}</div>
      <p class="note">${appState.language === 'id' ? 'Tanpa nama siswa, tanpa peringkat, tanpa label.' : 'No student names, no rankings, no negative labels.'}</p>
    </div>`,
  );
}
/**
 * Tampilkan angka angket awal proposal n=15 yang ditulis tetap di fungsi ini. Tidak menghitung jawaban pengguna aplikasi.
 */
function renderNeedsSummary() {
  const R = [
    ['Sering belajar hanya saat ujian', 'Often study only before exams', 73.3],
    ['Bingung saat memulai belajar', 'Unsure how to begin studying', 86.7],
    ['Sulit membagi waktu', 'Difficulty managing time', 80],
    ['Mudah terganggu HP/medsos', 'Distracted by phones or social media', 73.3],
    ['Tempat belajar kurang nyaman', 'An uncomfortable study space', 60],
    ['Tertarik media digital BK', 'Interested in digital counseling resources', 86.7],
  ];
  return appShell(
    pageHeader(
      translate('gRekap'),
      appState.language === 'id'
        ? 'Angket awal proposal (n = 15), bukan data pengguna website.'
        : 'Proposal baseline survey (n = 15), not website usage data.',
    ) +
      `<div class="card">${R.map((r) => `<div class="hb"><div class="l"><span>${r[appState.language === 'id' ? 0 : 1]}</span><span>${r[2]}%</span></div><div class="bar2"><i style="width:${r[2]}%"></i></div></div>`).join('')}<p class="note">${appState.language === 'id' ? 'Sumber: Tabel 1 proposal, hlm. 1–3 (PDF 6–8). Angket awal n = 15; profil lampiran mencakup 12 siswa SMA dan 3 siswa SMK. Angka ketertarikan memakai 13/15 pada Tabel 1; lampiran memuat angka berbeda. Perlu konfirmasi penyusun.' : 'Source: proposal Table 1, printed pages 1–3 (PDF 6–8). Baseline n = 15; the appendix lists 12 senior high and 3 vocational students. Interest uses 13/15 from Table 1; the appendix differs and needs author confirmation.'}</p></div>`,
  );
}
export { renderTeacherDashboard, renderNeedsSummary };
