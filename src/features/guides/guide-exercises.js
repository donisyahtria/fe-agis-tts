/** Pertanyaan latihan asli untuk sembilan topik. Dipakai unduhan TXT dan pembuat PDF, bukan instrumen diagnosis. */
export const guideExercises = [
  {
    id: [
      'Kesulitan belajar apa yang ingin saya tangani?',
      'Fitur mana yang akan saya coba terlebih dahulu?',
      'Kapan saya akan meninjau hasil percobaan ini?',
    ],
    en: [
      'Which study difficulty do I want to work on?',
      'Which feature will I try first?',
      'When will I review what happened?',
    ],
  },
  {
    id: [
      'Kapan dan di mana saya biasanya mulai belajar?',
      'Apa satu gangguan dan satu kebiasaan yang membantu?',
      'Kebiasaan kecil apa yang akan saya coba besok?',
    ],
    en: [
      'When and where do I usually start studying?',
      'What is one distraction and one helpful habit?',
      'What small habit will I try tomorrow?',
    ],
  },
  {
    id: [
      'Apa hasil kecil yang ingin saya selesaikan hari ini?',
      'Apa tiga langkah untuk mencapainya?',
      'Apa langkah pertama dan kapan saya mulai?',
    ],
    en: [
      'What small result do I want to finish today?',
      'What three steps will help me reach it?',
      'What is the first step and when will I start?',
    ],
  },
  {
    id: [
      'Apa kegiatan tetap saya hari ini?',
      'Kapan waktu belajar dan waktu istirahat yang realistis?',
      'Jika rencana berubah, ke waktu mana blok belajar dipindahkan?',
    ],
    en: [
      'What are my fixed commitments today?',
      'What are realistic times for study and rest?',
      'If my plan changes, when can I move the study block?',
    ],
  },
  {
    id: [
      'Apa tugas saya dan kapan tenggatnya?',
      'Tugas mana yang penting atau perlu segera dikerjakan?',
      'Apa urutan tiga tindakan berikutnya?',
    ],
    en: [
      'What are my tasks and their deadlines?',
      'Which tasks are important or need attention soon?',
      'What are my next three actions in order?',
    ],
  },
  {
    id: [
      'Gangguan apa yang paling sering muncul?',
      'Apa satu perubahan pada HP atau tempat belajar yang bisa dicoba?',
      'Setelah mencoba, apa yang membantu dan apa yang perlu disesuaikan?',
    ],
    en: [
      'Which distraction occurs most often?',
      'What change to my phone setup or study space can I try?',
      'After trying it, what helped and what needs adjustment?',
    ],
  },
  {
    id: [
      'Hari dan jam berapa saya menempatkan kegiatan belajar serta istirahat?',
      'Apa tiga kegiatan kecil yang dapat dicentang setelah selesai?',
      'Apa kegiatan yang belum selesai dan perlu dijadwalkan ulang?',
    ],
    en: [
      'On which days and times will I study and rest?',
      'What three small activities can I check off when done?',
      'Which unfinished activity needs a new time?',
    ],
  },
  {
    id: [
      'Strategi apa yang membantu saya hari ini?',
      'Hambatan apa yang muncul tanpa menyalahkan diri sendiri?',
      'Apa satu penyesuaian kecil untuk besok?',
    ],
    en: [
      'Which strategy helped me today?',
      'What obstacle appeared, without blaming myself?',
      'What small adjustment will I make tomorrow?',
    ],
  },
  {
    id: [
      'Kesulitan apa yang ingin saya bicarakan dengan guru BK?',
      'Apa yang sudah saya coba dan informasi apa yang ingin saya bagikan?',
      'Kapan saya dapat mengusulkan waktu pertemuan?',
    ],
    en: [
      'What difficulty would I like to discuss with my counselor?',
      'What have I tried and what information do I want to share?',
      'When could I propose a meeting?',
    ],
  },
];

/** Jalur aset statis yang benar-benar dibuat scripts/build-docs.mjs dan ikut hasil build Vite. */
export function guideAsset(index, language, type) {
  const number = String(index + 1).padStart(2, '0');
  return `/materi/${number}-${type}-${language === 'en' ? 'en' : 'id'}.${type === 'visual' ? 'svg' : 'pdf'}`;
}
