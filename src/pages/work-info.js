/** Halaman atribusi dan izin publik; terhubung ke router serta metadata yang juga dicetak pada dokumen. */
import { appState } from '../app/state.js';
import { homeForRole } from '../app/access.js';
import { navigate } from '../app/navigation.js';
import { topbar } from '../components/navigation.js';
import { workLink } from '../components/work-footer.js';
import { bindAction } from '../lib/events.js';
import { workIdentity as work } from '../content/work-identity.js';

function frame(title, body) {
  const id = appState.language === 'id';
  return `${topbar()}<main class="cp-public ds-root work-info" id="public-main" tabindex="-1"><button class="btn g sm" ${bindAction('click', () => navigate(homeForRole(appState.user?.role)))}>${id ? 'Kembali ke aplikasi' : 'Back to the app'}</button><header><span class="chip">Time to Study</span><h1>${title}</h1><p class="muted">${id ? 'Versi' : 'Version'} ${work.version} · ${id ? 'Dokumentasi diperbarui' : 'Documentation updated'} ${work.documentationDate}</p></header>${body}</main>`;
}

export function renderAboutWork() {
  const id = appState.language === 'id';
  return frame(
    id ? 'Tentang Karya & Kontribusi' : 'About & Contributions',
    `
    <section class="card"><h2>${id ? 'Tujuan karya' : 'Purpose'}</h2><p>${id ? 'Time to Study dikembangkan sebagai media digital pendukung Bimbingan dan Konseling untuk tugas akademik mengenai strategi belajar efektif siswa SMA. Aplikasi membantu perencanaan, latihan, refleksi dan komunikasi dengan guru BK.' : 'Time to Study is an academic project providing digital guidance and counseling support for effective high-school study strategies. It supports planning, practice, reflection and communication with school counselors.'}</p></section>
    <section class="card" id="kontribusi"><h2>${id ? 'Kontribusi pembuat' : 'Contributions'}</h2><dl class="work-contributors"><div><dt>${work.developer}</dt><dd>${id ? 'Pengembangan dan integrasi web: frontend, backend, database, pengujian teknis dan persiapan deployment.' : 'Web development and integration: frontend, backend, database, technical testing and deployment preparation.'}</dd></div><div><dt>${work.author}</dt><dd>${id ? 'Penyusunan konsep dan proposal akademik serta HTML awal yang menjadi dasar pengembangan aplikasi.' : 'Academic concept and proposal, and the initial HTML used as the basis for application development.'}</dd></div></dl><p class="muted">${id ? 'Kredit mengikuti kontribusi yang dinyatakan untuk proyek ini. Rujukan akademik, pustaka perangkat lunak dan aset pihak lain tetap mengikuti atribusi serta hak masing-masing.' : 'Credits reflect the contributions stated for this project. Academic references, software libraries and third-party assets retain their respective attribution and rights.'}</p></section>
    <section class="card"><h2>${id ? 'Identitas versi' : 'Version details'}</h2><dl class="work-contributors"><div><dt>${id ? 'Kode karya internal' : 'Internal work identifier'}</dt><dd>${work.workId}</dd></div><div><dt>${id ? 'Alamat aplikasi' : 'Application address'}</dt><dd><a href="${work.website}">${work.website}</a></dd></div></dl><p>${id ? 'Tanggal di halaman ini adalah pembaruan dokumentasi atribusi, bukan klaim tanggal pertama penciptaan. Kode internal bukan nomor pencatatan hak cipta. Riwayat pengembangan dan arsip versi disimpan pada repositori serta paket penyerahan.' : 'The date on this page records an attribution documentation update, not a claimed original creation date. The internal identifier is not a copyright registration number. Development history and version archives are maintained with the repositories and handover package.'}</p><p><a href="/dokumen/identitas-karya.pdf" download>${id ? 'Unduh identitas karya (PDF)' : 'Download work identity (PDF)'}</a></p></section>
    <section class="card"><h2>${id ? 'Penggunaan dan permintaan izin' : 'Use and permission requests'}</h2><p>${id ? 'Versi ini disediakan untuk demonstrasi dan penilaian akademik. Untuk pitching, publikasi ulang, distribusi source, pengembangan lanjutan atau pemanfaatan komersial di luar lingkup izin yang diberikan, hubungi penyusun/pengembang melalui jalur penyerahan tugas untuk membahas persetujuan tertulis dari pemegang hak terkait.' : 'This version is provided for academic demonstration and assessment. For pitching, republication, source distribution, further development or commercial use outside an existing permission, contact the author/developer through the project handover channel to discuss written permission from the relevant rights holders.'}</p>${workLink('ketentuan-penggunaan', id ? 'Baca ketentuan penggunaan' : 'Read the terms of use')}</section>`,
  );
}

export function renderWorkTerms() {
  const id = appState.language === 'id';
  const items = id
    ? [
        [
          'Lingkup evaluasi akademik',
          'Penerima boleh mengakses aplikasi dan menggunakan dokumen pendamping untuk memeriksa, mendemonstrasikan dan menilai tugas. Identitas serta kontribusi pembuat perlu dipertahankan ketika karya digunakan atau ditampilkan.',
        ],
        [
          'Penggunaan di luar lingkup penyerahan',
          'Pitching, publikasi ulang, distribusi source, adaptasi untuk proyek lain dan pemanfaatan komersial di luar izin yang sudah diberikan perlu dibahas melalui persetujuan tertulis dari pemegang hak terkait. Izin dan kewajiban berdasarkan hukum, aturan kampus atau perjanjian yang sah tetap berlaku.',
        ],
        [
          'Atribusi dan hak masing-masing',
          'Doni Syahtria dicantumkan untuk pengembangan web; Asyura Nur Agisha untuk konsep, proposal dan HTML awal. Ketentuan ini mencakup kontribusi orisinal sejauh haknya dimiliki atau dikuasakan. Pustaka, kutipan dan aset pihak ketiga mengikuti izin masing-masing. Pencantuman nama tidak dengan sendirinya menetapkan kepemilikan bersama atas seluruh karya.',
        ],
        [
          'Batas perlindungan',
          'Atribusi dan arsip membantu menjelaskan asal serta riwayat karya. Keduanya tidak mengunci ide atau konsep umum, tidak mencegah seluruh penyalinan secara teknis dan tidak menggantikan penentuan hak atau kesepakatan penggunaan. Belum ada nomor pencatatan DJKI yang dicantumkan pada versi ini.',
        ],
        [
          'Akses dan data pengguna',
          'Akses aplikasi mengikuti peran dan sekolah. Izin menggunakan karya tidak memberikan akses ke akun hosting, kredensial database atau data pribadi siswa. Permintaan penggunaan data memerlukan dasar dan persetujuan yang sesuai.',
        ],
        [
          'Permintaan izin dan klarifikasi',
          'Hubungi penyusun/pengembang melalui kontak yang menyertai penyerahan tugas. Sebutkan tujuan, bagian karya, pihak penerima, bentuk publikasi dan penggunaan komersial yang direncanakan. Halaman ini merupakan pemberitahuan lingkup penggunaan, bukan pernyataan bahwa penerima sudah menandatangani perjanjian.',
        ],
      ]
    : [
        [
          'Academic assessment',
          'Recipients may access the application and supporting documents to inspect, demonstrate and assess the academic project. Creator identities and contribution credits should be retained when the work is used or presented.',
        ],
        [
          'Use beyond the handover scope',
          'Pitching, republication, source distribution, adaptation for other projects and commercial use outside existing permission should be discussed through written permission from the relevant rights holders. Applicable law, institutional rules and valid agreements continue to apply.',
        ],
        [
          'Attribution and respective rights',
          'Credit Doni Syahtria for web development and Asyura Nur Agisha for the concept, proposal and initial HTML. These terms cover original contributions only to the extent the rights are held or authorized. Third-party libraries, quotations and assets retain their respective terms. Attribution alone does not establish joint ownership of the entire work.',
        ],
        [
          'Limits of protection',
          'Attribution and archives help document provenance. They do not monopolize general ideas, prevent all copying or replace rights determinations and usage agreements. This version displays no DJKI registration number.',
        ],
        [
          'Access and user data',
          'Application access depends on role and school. Permission to use the work does not provide hosting accounts, database credentials or private student data. Use of personal data requires an appropriate basis and consent.',
        ],
        [
          'Permission requests and clarification',
          'Contact the author/developer through the project handover channel. Describe the purpose, portions of the work, recipients, publication format and intended commercial use. This page states the intended scope; it does not claim that recipients have signed an agreement.',
        ],
      ];
  return frame(
    id ? 'Ketentuan Penggunaan Karya' : 'Terms of Use',
    `${items.map(([title, text]) => `<section class="card"><h2>${title}</h2><p>${text}</p></section>`).join('')}<p>${workLink('tentang-karya', id ? 'Lihat identitas dan kontribusi pembuat' : 'View creator credits and contributions')}</p>`,
  );
}
