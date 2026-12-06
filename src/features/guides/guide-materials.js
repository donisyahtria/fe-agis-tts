/** Materi latihan asli untuk sembilan topik. Dapat dibaca dan diunduh tanpa tautan video contoh. */
import { guideExercises } from './guide-exercises.js';
export const guideMaterials = [
  {
    id: [
      'Pilih satu masalah belajar yang ingin dibantu.',
      'Buka panduan terkait, lalu coba satu tindakan kecil.',
      'Gunakan evaluasi untuk menyesuaikan rencana.',
    ],
    en: [
      'Choose one study difficulty to work on.',
      'Read the related guide and try one small action.',
      'Use reflection to adjust your plan.',
    ],
    exampleId:
      'Kesulitan: menunda belajar. Langkah awal: buka buku dan baca satu halaman selama 10 menit.',
    exampleEn:
      'Difficulty: putting off study. First step: open the book and read one page for 10 minutes.',
  },
  {
    id: [
      'Catat waktu ketika kamu paling mudah mulai belajar.',
      'Tuliskan satu gangguan dan satu kebiasaan yang sudah membantu.',
      'Pilih satu kebiasaan yang ingin dicoba selama beberapa hari.',
    ],
    en: [
      'Notice when it is easiest for you to start studying.',
      'List one distraction and one habit that helps.',
      'Choose one habit to try for the next few days.',
    ],
    exampleId:
      'Saya lebih siap setelah makan sore. HP saya letakkan di luar jangkauan saat membaca.',
    exampleEn: 'I feel ready after an afternoon meal. I keep my phone out of reach while reading.',
  },
  {
    id: [
      'Ubah tugas besar menjadi hasil yang dapat dilihat.',
      'Bagi menjadi langkah pendek yang realistis.',
      'Tulis satu target harian dan mulai dari langkah pertama.',
    ],
    en: [
      'Turn a large assignment into an observable result.',
      'Break it into short, realistic steps.',
      'Write a daily goal and begin with the first step.',
    ],
    exampleId:
      'Tugas: memahami satu bab. Langkah: baca subbab pertama, tulis tiga ide, kerjakan dua soal.',
    exampleEn:
      'Task: understand a chapter. Steps: read one section, write three ideas, and try two questions.',
  },
  {
    id: [
      'Tandai kegiatan wajib seperti sekolah dan istirahat.',
      'Pilih blok belajar pendek pada waktu yang memungkinkan.',
      'Sesuaikan rencana bila ada kegiatan mendadak.',
    ],
    en: [
      'Mark fixed commitments such as school and rest.',
      'Choose a short study block at a workable time.',
      'Adjust your plan when unexpected commitments arise.',
    ],
    exampleId:
      '19.00–19.25 belajar, 19.25–19.30 istirahat. Jika ada kegiatan keluarga, pindahkan blok ke waktu lain.',
    exampleEn:
      '19:00–19:25 study, then a five-minute break. Move the block if a family commitment comes up.',
  },
  {
    id: [
      'Tulis tugas dan tanggal tenggatnya.',
      'Tentukan mana yang penting dan mana yang mendesak.',
      'Dahulukan tugas penting/mendesak; pada kategori sama lihat tenggat terdekat.',
    ],
    en: [
      'List assignments and their due dates.',
      'Decide which are important and which are urgent.',
      'Start with important/urgent work; use the nearest deadline to break ties.',
    ],
    exampleId: 'Laporan untuk besok didahulukan dari merapikan sampul tugas pekan depan.',
    exampleEn: 'A report due tomorrow takes priority over decorating next week’s assignment cover.',
  },
  {
    id: [
      'Kenali gangguan yang paling sering menghentikanmu.',
      'Jauhkan HP atau senyapkan notifikasi sebelum mulai.',
      'Siapkan tempat nyaman, air minum, dan bahan belajar.',
    ],
    en: [
      'Identify what interrupts you most often.',
      'Move your phone away or silence notifications before starting.',
      'Prepare a comfortable space, water, and study materials.',
    ],
    exampleId:
      'Saat sesi fokus, tutup aplikasi sosial dan gunakan daftar kertas untuk mencatat hal yang ingin diperiksa nanti.',
    exampleEn: 'During a focus session, close social apps and note things to check later on paper.',
  },
  {
    id: [
      'Susun jadwal dengan waktu mulai dan selesai.',
      'Tuliskan tugas yang cukup kecil untuk dicentang setelah selesai.',
      'Tinjau kembali beban tugas; sisakan waktu istirahat.',
    ],
    en: [
      'Schedule a start and end time.',
      'Write tasks small enough to check off when finished.',
      'Review the workload and leave time for breaks.',
    ],
    exampleId:
      'Checklist: baca dua halaman, tulis lima kata kunci, jawab satu soal. Tidak harus menyelesaikan semua bab sekaligus.',
    exampleEn:
      'Checklist: read two pages, write five key words, answer one question. You do not need to finish the whole chapter at once.',
  },
  {
    id: [
      'Tuliskan strategi yang membantu hari ini.',
      'Catat hambatan tanpa menyalahkan diri sendiri.',
      'Pilih satu penyesuaian kecil untuk besok atau pekan depan.',
    ],
    en: [
      'Write down a strategy that helped today.',
      'Record obstacles without blaming yourself.',
      'Choose one small adjustment for tomorrow or next week.',
    ],
    exampleId:
      'Berhasil: belajar 15 menit. Hambatan: mengantuk terlalu malam. Perbaikan: mulai 30 menit lebih awal.',
    exampleEn:
      'What worked: 15 minutes of study. Obstacle: feeling sleepy late at night. Next step: start 30 minutes earlier.',
  },
  {
    id: [
      'Minta bantuan bila kesulitan terus berulang meskipun sudah mencoba.',
      'Jelaskan kesulitan dan langkah yang sudah kamu lakukan.',
      'Bagikan hanya informasi yang kamu setujui, lalu sepakati tindak lanjut dengan guru.',
    ],
    en: [
      'Ask for support if difficulties persist despite your attempts.',
      'Explain the difficulty and what you have tried.',
      'Share only what you consent to, then agree on next steps with your counselor.',
    ],
    exampleId:
      '“Saya sudah membuat jadwal, tetapi masih sulit membagi waktu dengan organisasi. Boleh dibantu menyusun prioritas?”',
    exampleEn:
      '“I made a timetable but still struggle to balance study and activities. Could you help me set priorities?”',
  },
];

/** Unduh teks latihan yang nyata, bukan placeholder file/video. Bahasa mengikuti pilihan antarmuka. */
export function downloadWorksheet(index, title, language) {
  const m = guideMaterials[index],
    steps = language === 'en' ? m.en : m.id;
  const prompts = language === 'en' ? guideExercises[index].en : guideExercises[index].id;
  const text = `Time to Study — ${title}\n\n${steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n\n${language === 'en' ? m.exampleEn : m.exampleId}\n\n${prompts.map((q) => q + '\n\n________________________________________________\n').join('\n')}\n\n${language === 'en' ? 'Keep personal answers private unless you choose to share.' : 'Simpan jawaban pribadi kecuali kamu memilih untuk membagikannya.'}`;
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })),
    a = document.createElement('a');
  a.href = url;
  a.download = `time-to-study-latihan-${index + 1}-${language}.txt`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
