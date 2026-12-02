/**
 * TUJUAN: Menyediakan sembilan panduan bawaan dan pengelolaan tautan lampiran oleh guru.
 * DIPANGGIL DARI: Home membuka openGuide(); router menampilkan panduan bagi siswa/guru.
 * TERHUBUNG KE: Materi bawaan ada di studyGuides; lampiran dari db.guideAttachments; modal menampilkan detail; sync menyimpan perubahan sekolah.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { appState } from '../../app/state.js';
import { toast } from '../../components/feedback.js';
import { closeModal, openModal } from '../../components/modal.js';
import { appShell, pageHeader } from '../../components/navigation.js';
import { translate } from '../../i18n/index.js';
import { escapeHtml, query } from '../../lib/dom.js';
import { bindAction } from '../../lib/events.js';
import { saveChanges } from '../../services/sync.js';
const studyGuides = [
  {
    id: 'Mengenal Time to Study',
    en: 'Getting to Know Time to Study',
    dId: 'Pengertian, tujuan, manfaat, dan cara menggunakan media.',
    dEn: 'Definition, goals, benefits, and how to use this digital tool.',
    ic: '🌟',
    bodyId:
      'Time to Study adalah media pendukung layanan BK untuk membantu kamu membangun kebiasaan belajar teratur. Gunakan secara mandiri untuk merencanakan waktu, melatih fokus, dan hubungi guru BK kapan pun butuh pendampingan.',
    bodyEn:
      'Time to Study is a guidance and counseling support tool designed to help you build consistent study habits. Use it independently to plan your time, train focus, and contact your school counselor whenever needed.',
  },
  {
    id: 'Kenali Kebiasaan Belajarmu',
    en: 'Recognize Your Study Habits',
    dId: 'Mengenali kebiasaan belajar, waktu belajar, dan gangguan yang sering dialami.',
    dEn: 'Identify your study patterns, optimal study hours, and common distractions.',
    ic: '🔍',
    bodyId:
      'Perhatikan kapan energimu paling optimal untuk belajar dan hal apa yang paling sering memecah konsentrasi. Kenali pola ini secara jujur tanpa menyalahkan diri sendiri.',
    bodyEn:
      'Observe when your energy is highest for studying and what most often breaks your focus. Recognize these patterns honestly without self-judgment.',
  },
  {
    id: 'Mulai Belajar dengan Terarah',
    en: 'Start Studying with Direction',
    dId: 'Menentukan tujuan belajar dan membagi tugas besar menjadi langkah kecil.',
    dEn: 'Set clear study goals and break big assignments into small, actionable steps.',
    ic: '🚀',
    bodyId:
      'Saat merasa bingung memulai, pecah tugas besar menjadi target sangat kecil—misalnya cukup 10 menit pertama membaca satu subbab. Langkah kecil membuat otak lebih mudah bergerak.',
    bodyEn:
      'When feeling stuck on where to begin, break large tasks into tiny targets—such as spending just 10 minutes reviewing one section. Small steps lower mental resistance.',
  },
  {
    id: 'Atur Waktu Belajarmu',
    en: 'Manage Your Study Time',
    dId: 'Memahami pentingnya jadwal dan membagi waktu belajar dengan kegiatan lain.',
    dEn: 'Understand the value of scheduling and balancing study with personal activities.',
    ic: '⏰',
    bodyId:
      'Buat blok waktu yang seimbang antara belajar, mengerjakan tugas, dan beristirahat. Anggap jadwal sebagai kompas fleksibel yang bisa disesuaikan, bukan aturan kaku.',
    bodyEn:
      'Create balanced time blocks for studying, completing assignments, and resting. Treat your schedule as a flexible compass rather than a rigid rulebook.',
  },
  {
    id: 'Tentukan Prioritas',
    en: 'Set Your Priorities',
    dId: 'Membedakan kegiatan yang penting, mendesak, dan dapat ditunda.',
    dEn: 'Distinguish between urgent, important, and deferrable activities.',
    ic: '🎯',
    bodyId:
      'Gunakan matriks prioritas: kerjakan segera tugas yang penting & mendesak, jadwalkan tugas penting yang belum mendesak, dan tunda aktivitas yang kurang mendesak.',
    bodyEn:
      'Use a priority matrix: tackle urgent & important tasks first, schedule important non-urgent tasks, and postpone low-priority distractions.',
  },
  {
    id: 'Hindari Distraksi',
    en: 'Minimize Distractions',
    dId: 'Mengelola HP, media sosial, dan gangguan lingkungan.',
    dEn: 'Manage smartphones, social media, and environmental interruptions.',
    ic: '📵',
    bodyId:
      'Letakkan HP di luar jangkauan tangan saat sesi fokus berlangsung, matikan notifikasi media sosial sementara, dan pilih sudut belajar yang rapi serta nyaman.',
    bodyEn:
      'Place your phone out of reach during focus sessions, silence social media notifications temporarily, and choose a tidy, comfortable study spot.',
  },
  {
    id: 'Buat Jadwal dan Checklist',
    en: 'Create Schedules & Checklists',
    dId: 'Menyusun jadwal pribadi dan mencatat kegiatan yang sudah dilakukan.',
    dEn: 'Build a personal timetable and check off completed study activities.',
    ic: '✅',
    bodyId:
      'Menuliskan rencana dan mencentang setiap kegiatan yang selesai memberikan rasa pencapaian nyata serta memudahkan evaluasi di akhir pekan.',
    bodyEn:
      'Writing down your plan and checking off completed items builds tangible momentum and makes weekend reviews effortless.',
  },
  {
    id: 'Refleksi dan Evaluasi Diri',
    en: 'Self-Reflection & Evaluation',
    dId: 'Menilai strategi yang berhasil, mengenali hambatan, merencanakan perbaikan.',
    dEn: 'Review what worked, identify obstacles, and plan small improvements.',
    ic: '🪞',
    bodyId:
      'Setiap akhir minggu, tinjau kembali strategi apa yang berjalan baik, hambatan apa yang muncul, dan satu perbaikan kecil untuk minggu berikutnya.',
    bodyEn:
      'At the end of each week, review which strategies worked well, what obstacles showed up, and one small adjustment for next week.',
  },
  {
    id: 'Kapan Perlu Bantuan BK?',
    en: 'When to Seek Counselor Support?',
    dId: 'Mengenali situasi ketika perlu berkonsultasi dengan guru BK.',
    dEn: 'Recognize situations when consulting your school counselor is helpful.',
    ic: '💬',
    bodyId:
      'Jika kesulitan mengatur waktu atau rasa kewalahan terus berlanjut meski sudah mencoba berbagai strategi mandiri, segera jadwalkan obrolan dengan guru BK.',
    bodyEn:
      'If time management struggles or academic overwhelm persist despite trying self-directed strategies, schedule a session with your school counselor.',
  },
];
/**
 * Ambil materi statis studyGuides[i] dan lampiran dari state, lalu susun modal. Guru melihat kontrol tambahan; server tetap memeriksa izin penyimpanan lampiran.
 */
function openGuide(i) {
  const g = studyGuides[i];
  const atts = appState.db.guideAttachments[i] || [];
  const isOwner = appState.user?.role === 'guru';
  openModal(`
    <div class="row" style="justify-content:space-between;align-items:center">
      <span class="chip y">${appState.language === 'id' ? 'Panduan' : 'Guide'} ${i + 1}</span>
      ${isOwner ? '<span class="chip t">Dikelola guru BK</span>' : ''}
    </div>
    <div style="font-size:2.2rem;margin-top:10px">${g.ic}</div>
    <h3 style="margin-top:4px">${appState.language === 'id' ? g.id : g.en}</h3>
    <p style="margin:10px 0 16px">${appState.language === 'id' ? g.bodyId : g.bodyEn}</p>

    <div style="border-top:1px solid var(--bd);padding-top:14px">
      <div class="row" style="justify-content:space-between">
        <h4>📎 ${appState.language === 'id' ? 'Lampiran Pendukung (File / Video)' : 'Supporting Attachments (Files / Videos)'}</h4>
        ${
          isOwner
            ? `<button class="plus-circle" title="${translate('addAttachmentBtn')}" ${bindAction(
                'click',
                function (event) {
                  showAddAttForm(i);
                },
              )}>+</button>`
            : ''
        }
      </div>
      <p class="muted" style="font-size:.78rem;margin-top:4px">
        ${isOwner ? (appState.language === 'id' ? 'Klik tanda + untuk menambah file, video, atau tautan sesuai kebutuhan.' : 'Click + to add supporting files, videos, or links.') : appState.language === 'id' ? 'Konten lampiran dikelola khusus oleh pengembang media.' : 'Attachments are curated exclusively by the media creator.'}
      </p>

      <div id="att-form-${i}" style="display:none;margin-top:12px;padding:14px;background:var(--bg);border-radius:16px;border:1px solid var(--bd)">
        <label style="margin-top:0">${appState.language === 'id' ? 'Jenis Lampiran' : 'Attachment Type'}</label>
        <select id="att-type-${i}">
          <option value="video">🎬 Video / YouTube Link</option>
          <option value="file">📄 File / Dokumen (PDF / DOCX / PPT)</option>
          <option value="note">📝 Catatan / Ringkasan Tambahan</option>
        </select>
        <label>${appState.language === 'id' ? 'Judul Lampiran' : 'Attachment Title'}</label>
        <input type="text" id="att-title-${i}" placeholder="${appState.language === 'id' ? 'mis. Video Teknik Pomodoro 5 Menit' : 'e.g. 5-Minute Pomodoro Video'}">
        <label>${appState.language === 'id' ? 'Tautan URL' : 'URL Link / File Name'}</label>
        <input type="text" id="att-url-${i}" placeholder="https://... (tautan dokumen atau video)">
        <label>${appState.language === 'id' ? 'Keterangan Singkat (Opsional)' : 'Short Note (Optional)'}</label>
        <input type="text" id="att-note-${i}" placeholder="${appState.language === 'id' ? 'Catatan singkat untuk peserta didik...' : 'Brief note for students...'}">
        <div class="row" style="margin-top:12px">
          <button class="btn sm" ${bindAction('click', function (event) {
            saveAttachment(i);
          })}>${appState.language === 'id' ? 'Simpan Lampiran' : 'Save Attachment'}</button>
          <button class="btn g sm" ${bindAction('click', function (event) {
            query(`#att-form-${i}`).style.display = 'none';
          })}>${appState.language === 'id' ? 'Batal' : 'Cancel'}</button>
        </div>
      </div>

      <div style="margin-top:10px">
        ${
          atts.length
            ? atts
                .map(
                  (a) => `
          <div class="att-card">
            <div>
              <span class="chip ${a.type === 'video' ? 'o' : a.type === 'file' ? 't' : ''}">${a.type === 'video' ? '🎬 Video' : a.type === 'file' ? '📄 File' : '📝 Catatan'}</span>
              <div style="font-weight:700;margin-top:4px">${escapeHtml(a.title)}</div>
              ${a.note ? `<div class="muted" style="font-size:.8rem">${escapeHtml(a.note)}</div>` : ''}
              ${a.url && a.url !== '#' ? `<a href="${escapeHtml(a.url)}" target="_blank" rel="noopener noreferrer" style="font-size:.8rem;color:var(--p);font-weight:700">🔗 ${appState.language === 'id' ? 'Buka Tautan' : 'Open Link'}</a>` : ''}
            </div>
            ${
              isOwner
                ? `<button class="btn d sm" ${bindAction('click', function (event) {
                    delAttachment(i, a.id);
                  })}>✕</button>`
                : ''
            }
          </div>
        `,
                )
                .join('')
            : `<p class="muted" style="font-size:.85rem;margin-top:8px">${appState.language === 'id' ? 'Belum ada lampiran tambahan pada topik ini.' : 'No additional attachments for this topic yet.'}</p>`
        }
      </div>
    </div>

    <div class="row" style="margin-top:18px;justify-content:flex-end">
      <button class="btn" ${bindAction('click', function (event) {
        closeModal();
      })}>${appState.language === 'id' ? 'Tutup' : 'Close'}</button>
    </div>
  `);
}
/**
 * Periksa role guru, set flag tampilan adminUnlocked, lalu buka ulang modal. Fungsi lama ini tidak dipanggil oleh UI saat ini; bukan mekanisme login atau pengamanan API.
 */
function toggleAdminLock(i) {
  if (appState.user?.role !== 'guru')
    return toast('Masuk sebagai guru BK untuk mengelola lampiran.');
  appState.db.adminUnlocked = true;
  closeModal();
  openGuide(i);
}
/**
 * Tampilkan area input lampiran topik i di modal yang sudah dibuka oleh openGuide().
 */
function showAddAttForm(i) {
  query('#att-form-' + i).style.display = 'block';
}
/**
 * Periksa judul/tautan, tambahkan metadata lampiran topik i ke state sekolah, antrekan simpan, lalu buka ulang detail. File biner tidak diunggah oleh fungsi ini.
 */
function saveAttachment(i) {
  const type = query('#att-type-' + i).value;
  const title = query('#att-title-' + i).value.trim();
  const url = query('#att-url-' + i).value.trim();
  if (url && !/^https?:\/\//i.test(url)) return toast('Gunakan tautan http atau https.');
  if (type !== 'note' && !url) return toast('Isi tautan dokumen atau video.');
  const note = query('#att-note-' + i).value.trim();
  if (!title)
    return toast(
      appState.language === 'id'
        ? 'Isi judul lampiran terlebih dahulu'
        : 'Please enter an attachment title',
    );
  appState.db.guideAttachments[i] = appState.db.guideAttachments[i] || [];
  appState.db.guideAttachments[i].push({
    id: Date.now(),
    type,
    title,
    url,
    note,
  });
  saveChanges();
  closeModal();
  openGuide(i);
  toast(appState.language === 'id' ? 'Lampiran berhasil ditambahkan! ✨' : 'Attachment added! ✨');
}
/**
 * Hapus metadata lampiran ber-ID id dari topik i, antrekan simpan sekolah, lalu tampilkan ulang modal panduan.
 */
function delAttachment(i, id) {
  appState.db.guideAttachments[i] = (appState.db.guideAttachments[i] || []).filter(
    (a) => a.id !== id,
  );
  saveChanges();
  closeModal();
  openGuide(i);
}
/**
 * Kembalikan daftar kartu sembilan topik; masing-masing kartu mendaftarkan aksi openGuide(index).
 */
function renderGuidesPage() {
  return appShell(
    pageHeader(translate('guideSectionTitle'), translate('guideSectionSub')) +
      `<div class="grid g2">
      ${studyGuides
        .map((g, i) => {
          const count = (appState.db.guideAttachments[i] || []).length;
          return `<div class="card fcard">
          <div class="row" style="justify-content:space-between">
            <div style="font-size:2rem">${g.ic}</div>
            <span class="chip y">${appState.language === 'id' ? 'Panduan' : 'Guide'} ${i + 1}</span>
          </div>
          <h3 style="margin-top:8px">${appState.language === 'id' ? g.id : g.en}</h3>
          <p class="muted" style="margin-top:6px;flex:1">${appState.language === 'id' ? g.dId : g.dEn}</p>
          <div class="row" style="justify-content:space-between;margin-top:14px">
            <button class="btn g sm" ${bindAction('click', function (event) {
              openGuide(i);
            })}>${translate('exploreBtn')}</button>
            ${count ? `<span class="chip t">📎 ${count} ${appState.language === 'id' ? 'lampiran' : 'items'}</span>` : ''}
          </div>
        </div>`;
        })
        .join('')}
    </div>`,
  );
}
export { studyGuides, openGuide, renderGuidesPage };
