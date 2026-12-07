/** Editorial public home; static product copy and original guides, no fabricated account data. */
import { topbar } from '../components/navigation.js';
import { publicText as text, publicGo } from '../components/public-shell.js';
import { button, sectionHeading, badge } from '../components/ui/components.js';
import { icon } from '../components/ui/icons.js';
import { publicIllustration } from '../components/ui/public-illustration.js';
import { openGuide, studyGuides } from '../features/guides/guides.js';
import { translate } from '../i18n/index.js';
import { workLink } from '../components/work-footer.js';
import previewImage from '../assets/illustrations/dashboard-preview.png';
const routeButton = (view, label, variant = 'primary') =>
  button({ label, variant, icon: 'arrow-right', onClick: () => publicGo(view) }).replace(
    '<button',
    `<button data-route="${view}"`,
  );
export function renderHomePage() {
  const features = [
    [
      'calendar-days',
      'Atur waktu, tentukan prioritas',
      'Make time for what matters',
      'Susun jadwal fleksibel, urutkan tugas penting dan mendesak, serta atur pengingat tanggal/jam.',
      'Plan flexible study blocks, prioritize important and urgent tasks, and set dated reminders.',
    ],
    [
      'clock',
      'Beri ruang untuk fokus',
      'Make room to focus',
      'Latih fokus dengan timer belajar 25 menit dan istirahat 5 menit. Kelola gangguan di sekitarmu.',
      'Practice with a 25-minute study and 5-minute break timer. Manage distractions around you.',
    ],
    [
      'check',
      'Mulai dari target yang realistis',
      'Begin with realistic goals',
      'Tuliskan target belajar bertanggal dan susun blok jadwal tujuh hari melalui Target Harian.',
      'Set dated study goals and seven-day schedule blocks in Daily Goals.',
    ],
    [
      'circle-check',
      'Lihat proses, bukan perlombaan',
      'See progress, at your own pace',
      'Tinjau capaian tujuh hari, kenali kebiasaan dan refleksikan langkah berikutnya.',
      'Review seven-day progress, understand your habits and reflect on your next step.',
    ],
    [
      'book-open',
      'Temukan strategi belajarmu',
      'Find your study strategies',
      'Baca panduan, coba lembar latihan, dan tulis rangkuman dengan kata-katamu sendiri.',
      'Read the guides, try worksheets and summarize in your own words.',
    ],
    [
      'mail',
      'Ada ruang untuk bercerita',
      'There is room to talk',
      'Kirim konsultasi, baca balasan guru BK, serta ajukan atau atur pengingat jadwal konseling.',
      'Send consultations, read counselor replies, and request appointments or set personal reminders.',
    ],
  ];
  return `${topbar()}<main class="cp-public cp-home ds-root" id="public-main" tabindex="-1">
    <section class="cp-public-hero cp-public-container"><div><p class="ds-eyebrow">${text('MEDIA DIGITAL BK · UNTUK SISWA SMA', 'DIGITAL COUNSELING SUPPORT · HIGH SCHOOL')}</p><h1>${text('Belajar dengan\nritmemu sendiri.', 'Learn at\nyour own pace.')}</h1><p class="cp-public-lead">${text('Bangun kebiasaan belajar yang lebih terarah, kelola waktu, dan temukan ruang untuk fokus. Didampingi guru BK, satu langkah setiap hari.', 'Build more intentional study habits, manage your time, and make room to focus. Supported by your school counselor, one step at a time.')}</p><div class="ds-actions">${routeButton('login-siswa', text('Masuk / Daftar Siswa', 'Student Login / Register'))}${routeButton('login-guru', text('Masuk Guru BK', 'Counselor Login'), 'secondary')}</div><p class="cp-public-caption">${icon('leaf')}${text('Rencana yang realistis. Proses yang berarti.', 'Realistic plans. Meaningful progress.')}</p></div><div class="cp-public-hero-art">${publicIllustration()}<p>${text('Ruang untuk fokus. Waktu untuk bertumbuh.', 'Room to focus. Time to grow.')}</p></div></section>
    <section class="cp-public-section cp-public-container" id="fitur">${sectionHeading({ title: text('Belajar lebih terarah, tanpa terburu-buru.', 'Study with intention, without the rush.'), description: translate('featSub'), number: '01' })}<ol class="cp-benefits">${features.map(([glyph, id, en, description, english], index) => `<li><span class="cp-benefit-number">0${index + 1}</span><div>${icon(glyph)}<h3>${text(id, en)}</h3><p>${text(description, english)}</p></div></li>`).join('')}</ol><p class="cp-public-small-note">${text('Pengingat diperiksa saat aplikasi terbuka; suara dan notifikasi mengikuti izin browser.', 'Reminders are checked while the app is open; sound and notifications depend on browser permissions.')}</p></section>
    <section class="cp-product-section"><div class="cp-public-container"><div class="cp-product-intro"><div>${badge({ label: text('SEBUAH RUANG BELAJAR', 'YOUR STUDY SPACE') })}<h2>${text('Hal yang penting,\nlebih mudah terlihat.', 'Keep what matters\nin sight.')}</h2></div><p>${text('Agenda hari ini, sesi fokus, dan perkembangan belajar tersusun dalam satu beranda yang tenang.', 'Today’s agenda, a place to focus, and your learning progress, brought together in a calm home screen.')}</p></div><figure><img src="${previewImage}" alt="${text('Contoh dashboard siswa dengan data sintetis untuk ilustrasi, bukan data akun pengguna.', 'Illustrative student dashboard with synthetic data, not a user account.')}" width="1440" height="900" loading="lazy"><figcaption>${text('Contoh tampilan · data fixture terisolasi untuk ilustrasi produk, bukan data siswa sungguhan.', 'Product example · isolated fixture data for illustration, not real student information.')}</figcaption></figure></div></section>
    <section class="cp-public-section cp-public-container" id="alur-belajar">${sectionHeading({ title: text('Mulai kecil. Temukan ritmemu.', 'Start small. Find your rhythm.'), description: text('Empat langkah yang bisa kamu ulang dan sesuaikan.', 'Four steps you can revisit and adapt.'), number: '02' })}<ol class="cp-learning-journey">${[
      [
        'Kenali kebiasaan',
        'Know your habits',
        'Pahami cara kamu belajar.',
        'Understand how you learn.',
      ],
      [
        'Susun rencana',
        'Make a plan',
        'Atur tugas dan target yang realistis.',
        'Plan realistic tasks and goals.',
      ],
      [
        'Mulai fokus',
        'Make room to focus',
        'Kerjakan satu hal, lalu beristirahat.',
        'Work on one thing, then rest.',
      ],
      [
        'Evaluasi & refleksi',
        'Review & reflect',
        'Lihat proses dan tentukan langkah berikutnya.',
        'Reflect and choose your next step.',
      ],
    ]
      .map(
        ([id, en, description, english], index) =>
          `<li><span>0${index + 1}</span><h3>${text(id, en)}</h3><p>${text(description, english)}</p></li>`,
      )
      .join('')}</ol></section>
    <section class="cp-public-container cp-counseling" id="dukungan-bk"><div>${icon('mail')}<p class="ds-eyebrow">${text('DIDAMPINGI, BUKAN DINILAI', 'SUPPORTED, NOT JUDGED')}</p><h2>${text('Kamu tidak harus\nmenjalaninya sendiri.', 'You do not have to\ndo it all alone.')}</h2></div><div><p>${text('Guru BK menjadi teman berdiskusi tentang strategi belajar, pengaturan waktu, dan kendala yang kamu hadapi. Aplikasi menyediakan ruang konsultasi, refleksi yang dibagikan, dan layanan jadwal BK.', 'Your counselor is someone to talk to about study strategies, managing time and the challenges you face. The app supports consultations, shared reflections and counseling schedules.')}</p><h3>${text('Alat bantu, bukan pengganti guru BK', 'A supportive tool, not a replacement for counselors')}</h3><p>${translate('ethicsDesc')}</p>${routeButton('login-guru', text('Akses ruang Guru BK', 'Open counselor workspace'), 'secondary')}</div></section>
    <section class="cp-public-section cp-public-container" id="panduan-publik">${sectionHeading({ title: translate('guideSectionTitle'), description: translate('guideSectionSub'), number: '03' })}<ol class="cp-guide-library">${studyGuides.map((guide, index) => `<li><div><span class="cp-guide-number">${String(index + 1).padStart(2, '0')}</span><h3>${text(guide.id, guide.en)}</h3><p>${text(guide.dId, guide.dEn)}</p></div>${button({ label: translate('exploreBtn'), variant: 'ghost', icon: 'arrow-right', onClick: () => openGuide(index) })}</li>`).join('')}</ol></section>
    <section class="cp-public-container cp-public-privacy" id="privasi-publik"><div>${icon('shield-check')}<h2>${text('Kenali ruang dan pilihan berbagi datamu.', 'Understand your space and sharing choices.')}</h2></div><div><p>${text('Data belajar disimpan pada akunmu. Catatan dan refleksi memiliki pilihan berbagi; izin agregasi kebutuhan kelas mengikuti persetujuan yang tersedia. Akses layanan mengikuti peran dan sekolah.', 'Study data is saved to your account. Notes and reflections have sharing choices; class-needs aggregation follows the available consent settings. Service access depends on role and school.')}</p><p>${text('Baca tujuan penggunaan sebelum mendaftar. Setelah masuk, siswa dapat mengelola pilihan pada halaman Privasi Saya.', 'Read the purpose of this media before registering. After signing in, students can manage choices in My Privacy.')}</p>${workLink('ketentuan-penggunaan', text('Baca ketentuan penggunaan', 'Read the terms of use'))}</div></section>
  </main>`;
}
