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
/**
 * Ringkas jumlah akun siswa, pesan baru, jadwal guru, dan entri dibagikan dari db. Label siswa aktif memakai jumlah akun, bukan pelacakan siapa sedang online.
 */
function renderTeacherDashboard() {
  const aktif = appState.db.classes.reduce((a, c) => a + countClassStudents(c), 0);
  const baru = appState.db.inbox.filter((i) => i.status === 'Baru').length;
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
      <div class="card" style="background:var(--tl)"><span class="muted">${appState.language === 'id' ? 'Jadwal BK Daring' : 'Online sessions'}</span><h2 style="font-size:2rem">${(appState.db.guruReminders || []).length}</h2></div>
      <div class="card" style="background:var(--yl)"><span class="muted">${appState.language === 'id' ? 'Refleksi dibagikan' : 'Shared reflections'}</span><h2 style="font-size:2rem">${appState.db.shared.length}</h2></div>
    </div>
    <div class="card" style="margin-top:18px">
      <h3>${appState.language === 'id' ? 'Pendampingan belajar' : 'Study support'}</h3>
      <div style="margin-top:14px">${appState.language === 'id' ? 'Belum ada pengukuran hambatan kelompok secara langsung. Buka Rekap Kebutuhan untuk melihat data angket awal proposal.' : 'Open Needs Summary to view the proposal survey. No live group assessment is collected.'}</div>
      <p class="note">${appState.language === 'id' ? 'Tanpa nama siswa, tanpa peringkat, tanpa label.' : 'No student names, no rankings, no negative labels.'}</p>
    </div>`,
  );
}
/**
 * Tampilkan angka angket awal proposal n=15 yang ditulis tetap di fungsi ini. Tidak menghitung jawaban pengguna aplikasi.
 */
function renderNeedsSummary() {
  const R = [
    ['Sering belajar hanya saat ujian', 73.3],
    ['Bingung saat memulai belajar', 86.7],
    ['Sulit membagi waktu', 80],
    ['Mudah terganggu HP/medsos', 73.3],
    ['Tempat belajar kurang nyaman', 60],
    ['Tertarik media digital BK', 86.7],
  ];
  return appShell(
    pageHeader(
      translate('gRekap'),
      appState.language === 'id'
        ? 'Angket awal proposal (n = 15), bukan data pengguna website.'
        : 'Proposal baseline survey (n = 15), not website usage data.',
    ) +
      `<div class="card">${R.map((r) => `<div class="hb"><div class="l"><span>${r[0]}</span><span>${r[1]}%</span></div><div class="bar2"><i style="width:${r[1]}%"></i></div></div>`).join('')}<p class="note">Sumber: Tabel 1 proposal, hlm. 1–3 (PDF 6–8). Angket awal n = 15; profil lampiran mencakup 12 siswa SMA dan 3 siswa SMK. Angka ketertarikan memakai 13/15 pada Tabel 1; lampiran memuat angka berbeda. Perlu konfirmasi penyusun.</p></div>`,
  );
}
export { renderTeacherDashboard, renderNeedsSummary };
