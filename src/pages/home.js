/**
 * TUJUAN: Menyusun halaman perkenalan publik, fitur, dan akses masuk siswa/guru.
 * DIPANGGIL DARI: pages.home pada app/router.js.
 * TERHUBUNG KE: topbar dan terjemahan menyusun tampilan; navigate membuka form login; openGuide membuka materi dalam modal.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { navigate } from '../app/navigation.js';
import { appState } from '../app/state.js';
import { topbar } from '../components/navigation.js';
import { openGuide, studyGuides } from '../features/guides/guides.js';
import { translate } from '../i18n/index.js';
import { bindAction } from '../lib/events.js';
/**
 * Kembalikan HTML halaman publik sesuai bahasa. Kartu panduan membuka modal; tombol masuk memakai navigate(). Tidak mengambil data API sendiri.
 */
function renderHomePage() {
  const feats =
    appState.language === 'id'
      ? [
          [
            '📅',
            'Perencana & Alarm HP',
            'Jadwal fleksibel, pengingat tanggal/jam, & alarm suara.',
            'var(--pl)',
          ],
          ['🎯', 'Panduan Prioritas', 'Urutkan tugas berdasarkan penting & mendesak.', 'var(--ol)'],
          [
            '⏱',
            'Mode Fokus',
            'Timer belajar–istirahat dengan notifikasi suara otomatis.',
            'var(--tl)',
          ],
          [
            '🏆',
            'Pencapaian Mingguan',
            'Evaluasi 7 hari dengan motivasi & penyesuaian jadwal.',
            'var(--yl)',
          ],
          [
            '🪞',
            'Refleksi & Evaluasi',
            'Kenali kebiasaan dan tentukan perbaikan pekanan.',
            'var(--pkl)',
          ],
          [
            '💬',
            'BK Daring & Pengingat',
            'Konsultasi & pengingat jadwal konseling daring.',
            'var(--tl)',
          ],
        ]
      : [
          [
            '📅',
            'Planner & Mobile Alarms',
            'Flexible schedules, date/time reminders, & sound alarms.',
            'var(--pl)',
          ],
          ['🎯', 'Priority Guide', 'Rank tasks by importance and urgency.', 'var(--ol)'],
          ['⏱', 'Focus Mode', 'Study–break timer with automatic sound notifications.', 'var(--tl)'],
          [
            '🏆',
            'Weekly Achievement',
            '7-day progress tracking with tailored motivation.',
            'var(--yl)',
          ],
          [
            '🪞',
            'Self-Reflection',
            'Recognize study habits and plan weekly improvements.',
            'var(--pkl)',
          ],
          [
            '💬',
            'Online Counseling',
            'Consultation & reminders for scheduled online sessions.',
            'var(--tl)',
          ],
        ];
  return (
    topbar() +
    `<div class="wrap fade">
  <div class="hero">
    <div>
      <span class="chip">${translate('appSub')}</span>
      <h1 style="margin-top:14px">${translate('heroTitle')}</h1>
      <p>${translate('heroDesc')}</p>
      <div class="row">
        <button class="btn t" data-route="login-siswa" ${bindAction('click', function (event) {
          navigate('login-siswa');
        })}>${translate('btnStudentRole')}</button>
        <button class="btn" data-route="login-guru" ${bindAction('click', function (event) {
          navigate('login-guru');
        })}>${translate('btnGuruRole')}</button>
      </div>
      <div class="note" style="max-width:540px">${translate('privacyBanner')}</div>
    </div>
    <div class="mock">
      <div class="bar"><b></b><b></b><b></b></div>
      <div class="tiles">
        <div class="tile" style="background:var(--pl)"><div>🏠</div>${translate('navBeranda')}</div>
        <div class="tile" style="background:var(--ol)"><div>⏰</div>${translate('navRencana')}</div>
        <div class="tile" style="background:var(--tl)"><div>⏱</div>${translate('navFokus')}</div>
        <div class="tile" style="background:var(--yl)"><div>🏆</div>${translate('navCapaian')}</div>
      </div>
      <div style="text-align:center;margin-top:16px;font-weight:800;font-size:2rem">25:00</div>
      <div class="bar2"><i style="width:68%"></i></div>
    </div>
  </div>

  <section class="s" id="fitur">
    <h2>${translate('featTitle')}</h2>
    <p class="muted">${translate('featSub')}</p>
    <div class="grid g3" style="margin-top:20px">
      ${feats.map((f) => `<div class="card fcard"><div class="ic" style="background:${f[3]}">${f[0]}</div><h3>${f[1]}</h3><p class="muted" style="margin-top:6px">${f[2]}</p></div>`).join('')}
    </div>
  </section>

  <section class="s">
    <h2>${translate('flowTitle')}</h2>
    <div class="flow">
      <div class="tile" style="background:var(--pl)"><div>🏠</div>${appState.language === 'id' ? 'Beranda & Tujuan' : 'Home & Goals'}</div><span class="ar">→</span>
      <div class="tile" style="background:var(--ol)"><div>📖</div>${appState.language === 'id' ? 'Topik Strategi Belajar' : 'Study Strategy Guides'}</div><span class="ar">→</span>
      <div class="tile" style="background:var(--yl)"><div>⏰</div>${appState.language === 'id' ? 'Jadwal & Pengingat' : 'Schedule & Alarms'}</div><span class="ar">→</span>
      <div class="tile" style="background:var(--tl)"><div>🏆</div>${appState.language === 'id' ? 'Capaian & Refleksi' : 'Achievement & Reflection'}</div>
    </div>
  </section>

  <section class="s">
    <h2>${translate('guideSectionTitle')}</h2>
    <p class="muted">${translate('guideSectionSub')}</p>
    <div class="grid g3" style="margin-top:18px">
      ${studyGuides
        .map(
          (g, i) => `<div class="card fcard">
        <div style="font-size:1.85rem">${g.ic}</div>
        <span class="chip y" style="margin:8px 0;align-self:flex-start">${appState.language === 'id' ? 'Panduan' : 'Guide'} ${i + 1}</span>
        <h3 style="font-size:1.05rem">${appState.language === 'id' ? g.id : g.en}</h3>
        <p class="muted" style="font-size:.88rem;margin-top:4px;flex:1">${appState.language === 'id' ? g.dId : g.dEn}</p>
        <button class="btn g sm" style="margin-top:14px;align-self:flex-start" ${bindAction(
          'click',
          function (event) {
            openGuide(i);
          },
        )}>${translate('exploreBtn')}</button>
      </div>`,
        )
        .join('')}
    </div>
  </section>

  <section class="s">
    <div class="card" style="background:linear-gradient(120deg,var(--yl),var(--ol))">
      <h3>${translate('ethicsTitle')}</h3>
      <p style="margin-top:6px">${translate('ethicsDesc')}</p>
    </div>
  </section>
  </div>
  <footer>Time to Study • Media Digital BK • UIN Raden Intan Lampung</footer>`
  );
}
export { renderHomePage };
