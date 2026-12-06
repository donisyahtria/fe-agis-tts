/**
 * TUJUAN: Menyusun enam pertanyaan kebiasaan dan umpan balik berdasarkan jawaban siswa.
 * DIPANGGIL DARI: Router untuk kenali; tombol simpan menjalankan saveHabits().
 * TERHUBUNG KE: Jawaban masuk ke getCurrentStudent().habit lalu sync menyimpan /student; umpan balik dihitung lokal sebagai bahan refleksi.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
import { navigate, renderApp } from '../../app/navigation.js';
import { appState, getCurrentStudent } from '../../app/state.js';
import { toast } from '../../components/feedback.js';
import { appShell, pageHeader } from '../../components/navigation.js';
import { translate } from '../../i18n/index.js';
import { bindAction } from '../../lib/events.js';
import { saveChanges } from '../../services/sync.js';
import { renderQuestionnaire } from '../questions/questions.js';
const habitQuestionsId = [
  'Saya membuat jadwal belajar agar lebih teratur.',
  'Saya tahu langkah pertama saat akan mulai belajar.',
  'Saya mampu membagi waktu belajar, tugas, dan istirahat.',
  'Saya menjauhkan HP ketika belajar.',
  'Saya belajar di tempat yang nyaman.',
  'Saya mengevaluasi hasil belajar untuk tahu materi yang belum paham.',
];
const habitQuestionsEn = [
  'I create a study schedule to stay organized.',
  'I know the first small step to take when starting to study.',
  'I can balance time between studying, homework, and rest.',
  'I keep my smartphone away while studying.',
  'I study in a comfortable environment.',
  'I review my study results to identify topics I need to improve.',
];
/**
 * Susun enam kelompok pilihan 1–4, tampilkan jawaban tersimpan serta umpan balik bila sudah ada.
 */
function renderHabitsPage() {
  if (appState.capabilities.questionnairesV2) return renderQuestionnaire('habit');
  const m = getCurrentStudent();
  const h = m.habit;
  const Q = appState.language === 'id' ? habitQuestionsId : habitQuestionsEn;
  const OPTS =
    appState.language === 'id'
      ? ['Tidak pernah', 'Kadang', 'Sering', 'Selalu']
      : ['Never', 'Sometimes', 'Often', 'Always'];
  return appShell(
    pageHeader(
      translate('navKenali'),
      appState.language === 'id'
        ? 'Jawab jujur. Ini bahan refleksi, bukan penilaian atau label.'
        : 'Answer honestly. This is for self-reflection, not grading or labeling.',
    ) +
      `<div class="card">${Q.map((q, i) => `<div style="margin-bottom:16px"><b>${i + 1}. ${q}</b><div class="opt" style="margin-top:8px">${OPTS.map((o, j) => `<label><input type="radio" name="h${i}" value="${j + 1}" ${h && h[i] == j + 1 ? 'checked' : ''}><span>${o}</span></label>`).join('')}</div></div>`).join('')}
    <button class="btn" ${bindAction('click', function (event) {
      saveHabits();
    })}>${appState.language === 'id' ? 'Lihat Hasil Refleksi' : 'View Reflection Result'}</button></div>${h ? habitFeedback(h) : ''}`,
  );
}
/**
 * Kelompokkan jawaban h>=3 sebagai kebiasaan yang sudah baik dan h<3 sebagai saran perbaikan; hasilnya HTML refleksi sederhana, bukan diagnosis.
 */
function habitFeedback(h) {
  const Q = appState.language === 'id' ? habitQuestionsId : habitQuestionsEn;
  const good = Q.filter((q, i) => h[i] >= 3),
    imp = Q.filter((q, i) => h[i] < 3);
  return `<div class="grid g2" style="margin-top:18px">
    <div class="card" style="background:var(--tl)"><h3>🌱 ${appState.language === 'id' ? 'Yang sudah baik' : 'What is already going well'}</h3><ul style="margin:8px 0 0 18px">${good.map((g) => `<li>${g}</li>`).join('') || `<li>${appState.language === 'id' ? 'Kamu sudah mau mencoba mengenali kebiasaan — itu awal yang bagus!' : 'Recognizing your habits is already a great first step!'}</li>`}</ul></div>
    <div class="card" style="background:var(--yl)"><h3>🔧 ${appState.language === 'id' ? 'Bisa dicoba perbaiki pelan-pelan' : 'Areas to improve step by step'}</h3><ul style="margin:8px 0 0 18px">${imp.map((g) => `<li>${g}</li>`).join('') || `<li>${appState.language === 'id' ? 'Pertahankan kebiasaanmu!' : 'Keep up your great habits!'}</li>`}</ul><button class="btn o sm" style="margin-top:12px" data-route="rencana" ${bindAction(
      'click',
      function (event) {
        navigate('rencana');
      },
    )}>${appState.language === 'id' ? 'Buat Rencana & Alarm' : 'Create Plan & Alarm'}</button></div>
  </div>`;
}
/**
 * Pastikan enam radio sudah dipilih, ubah nilainya menjadi angka, simpan ke habit, lalu antrekan simpan dan render hasil.
 */
function saveHabits() {
  const m = getCurrentStudent();
  const a = [];
  for (let i = 0; i < 6; i++) {
    const v = document.querySelector(`input[name=h${i}]:checked`);
    if (!v)
      return toast(
        appState.language === 'id'
          ? 'Jawab semua pertanyaan dulu ya'
          : 'Please answer all questions',
      );
    a.push(+v.value);
  }
  m.habit = a;
  saveChanges();
  renderApp();
  toast(appState.language === 'id' ? 'Hasil refleksi siap ✨' : 'Reflection ready ✨');
}
export { renderHabitsPage };
