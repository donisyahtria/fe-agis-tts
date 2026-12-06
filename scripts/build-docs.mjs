/** Menghasilkan aset materi dan diagram dari sumber repo, memakai Graphviz dan Chromium lokal. Tidak menyentuh database. */
import { instance } from '@viz-js/viz';
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { diagrams } from './flowcharts.mjs';
import { studyGuides } from '../src/features/guides/guide-content.js';
import { guideMaterials } from '../src/features/guides/guide-materials.js';
import { guideExercises } from '../src/features/guides/guide-exercises.js';
import { researchForms } from './research-forms.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const out = root + 'docs/diagram-alur',
  materials = root + 'public/materi';
const escape = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
await mkdir(out + '/sumber', { recursive: true });
await mkdir(materials, { recursive: true });
await mkdir(root + 'docs/pengujian', { recursive: true });
const viz = await instance();
for (const d of diagrams) {
  await writeFile(`${out}/sumber/${d.slug}.dot`, d.dot);
  const result = viz.render(d.dot, { format: 'svg', engine: 'dot' });
  if (result.status !== 'success') throw Error(JSON.stringify(result.errors));
  const view = result.output
    .match(/viewBox="([\d. -]+)"/)[1]
    .split(/\s+/)
    .map(Number);
  d.width = Math.ceil((view[2] * 4) / 3);
  d.height = Math.ceil((view[3] * 4) / 3);
  d.svg = result.output
    .replace(/<\?xml[\s\S]*?\?>/, '')
    .replace(/<!DOCTYPE[\s\S]*?>/, '')
    .replace('<svg ', `<svg role="img" aria-label="${escape(d.title)}" `);
  await writeFile(`${out}/${d.slug}.svg`, d.svg);
}
function wrap(text, length = 25) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if (line && line.length + word.length + 1 > length) {
      lines.push(line);
      line = '';
    }
    line += (line ? ' ' : '') + word;
  }
  if (line) lines.push(line);
  return lines;
}
function visual(index, lang) {
  const title = lang === 'id' ? studyGuides[index].id : studyGuides[index].en,
    steps = guideMaterials[index][lang];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 430" role="img" aria-labelledby="title desc"><title id="title">${escape(title)}</title><desc id="desc">${escape(steps.join(' '))}</desc><rect width="960" height="430" rx="20" fill="#F2F6FA"/><text x="36" y="47" font-family="Arial,sans-serif" font-size="18" fill="#087F7B">TIME TO STUDY · ${String(index + 1).padStart(2, '0')}</text><text x="36" y="88" font-family="Arial,sans-serif" font-size="27" font-weight="bold" fill="#18233A">${escape(title)}</text>${steps
    .map((step, i) => {
      const x = 36 + i * 306;
      return `<rect x="${x}" y="127" width="276" height="243" rx="14" fill="white" stroke="#C7D6E4"/><circle cx="${x + 33}" cy="161" r="18" fill="#087F7B"/><text x="${x + 33}" y="168" text-anchor="middle" fill="white" font-family="Arial,sans-serif" font-size="19">${i + 1}</text><text x="${x + 20}" y="210" font-family="Arial,sans-serif" font-size="18" fill="#18233A">${wrap(
        step,
      )
        .map((line, n) => `<tspan x="${x + 20}" dy="${n ? 25 : 0}">${escape(line)}</tspan>`)
        .join(
          '',
        )}</text>${i < 2 ? `<path d="M${x + 283} 245h16m-6-6 6 6-6 6" fill="none" stroke="#087F7B" stroke-width="3"/>` : ''}`;
    })
    .join(
      '',
    )}<text x="36" y="407" font-family="Arial,sans-serif" font-size="16" fill="#52647A">${lang === 'id' ? 'Coba satu langkah kecil, lalu sesuaikan dengan kebutuhanmu.' : 'Try one small step, then adjust it to your needs.'}</text></svg>`;
}
const css = `@page{size:A4;margin:15mm}*{box-sizing:border-box}body{font:12px/1.5 Arial,sans-serif;color:#18233A;margin:0}section.sheet{height:266mm;break-after:page;position:relative}section.sheet:last-child{break-after:auto}h1{font-size:22px;line-height:1.2;margin:7px 0 12px}.eyebrow{color:#087F7B;letter-spacing:1px;font-weight:bold}img{width:100%;height:auto}ol{padding-left:20px}.example{background:#EDF5F5;border-left:3px solid #087F7B;padding:10px}.question{margin:12px 0 0}.line{border-bottom:1px solid #CCD6E3;height:21px}.footer{position:absolute;bottom:0;font-size:10px;color:#52647A}.subtitle{color:#52647A;margin:0 0 10px}`;
function worksheet(index, lang) {
  const g = studyGuides[index],
    m = guideMaterials[index],
    q = guideExercises[index];
  return `<section class="sheet"><div class="eyebrow">TIME TO STUDY · ${lang === 'id' ? 'LEMBAR LATIHAN' : 'WORKSHEET'} ${index + 1}/9</div><h1>${escape(lang === 'id' ? g.id : g.en)}</h1><p class="subtitle">${escape(lang === 'id' ? g.dId : g.dEn)}</p><img src="data:image/svg+xml;base64,${Buffer.from(visual(index, lang)).toString('base64')}" alt=""><p class="example"><b>${lang === 'id' ? 'Contoh:' : 'Example:'}</b> ${escape(lang === 'id' ? m.exampleId : m.exampleEn)}</p>${q[lang].map((text, i) => `<div class="question"><b>${i + 1}. ${escape(text)}</b><div class="line"></div><div class="line"></div></div>`).join('')}<p class="footer">${lang === 'id' ? 'Latihan pendamping, bukan diagnosis. Simpan jawaban pribadi kecuali memilih membagikannya. Materi untuk ditinjau guru BK.' : 'A practice aid, not a diagnosis. Keep answers private unless you choose to share. For counselor review.'}</p></section>`;
}
const browser = await chromium.launch({
  ...(process.platform === 'win32' ? { channel: 'msedge' } : {}),
  headless: true,
});
try {
  const page = await browser.newPage({ deviceScaleFactor: 1.5 });
  for (const d of diagrams) {
    await page.setViewportSize({ width: d.width, height: d.height });
    await page.setContent(
      `<html lang="id"><body style="margin:0;background:white">${d.svg}</body></html>`,
    );
    await page.screenshot({ path: `${out}/${d.slug}.png`, fullPage: true });
  }
  await page.setContent(
    `<html lang="id"><head><meta charset="utf-8"><style>@page{size:A3 portrait;margin:12mm}*{box-sizing:border-box}body{margin:0}section{width:273mm;height:394mm;break-after:page;display:flex;align-items:center;justify-content:center}section:last-child{break-after:auto}svg{display:block;width:100%;height:100%;object-fit:contain}</style></head><body>${diagrams.map((d) => `<section>${d.svg}</section>`).join('')}</body></html>`,
  );
  await page.pdf({
    path: `${out}/alur-aplikasi-time-to-study.pdf`,
    preferCSSPageSize: true,
    printBackground: true,
  });
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.setContent(
    `<html lang="id"><head><meta charset="utf-8"><style>*{box-sizing:border-box}body{padding:28px;margin:0;font-family:Arial,sans-serif;background:#EEF2F8;color:#18233A}main{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}article{background:white;border-radius:12px;padding:12px;align-self:start}h2{font-size:16px}svg{width:100%;height:auto}</style></head><body><h1>Time to Study · Alur aplikasi terbaru</h1><p>Pengunjung · Siswa · Guru BK · Admin · Konsultasi · Janji bersama · Privasi</p><main>${diagrams.map((d) => `<article><h2>${escape(d.title)}</h2>${d.svg}</article>`).join('')}</main></body></html>`,
  );
  await page.screenshot({ path: `${out}/00-pratinjau.png`, fullPage: true });
  const manifest = [];
  for (const lang of ['id', 'en']) {
    for (let i = 0; i < 9; i++) {
      const number = String(i + 1).padStart(2, '0'),
        svgName = `${number}-visual-${lang}.svg`,
        pdfName = `${number}-latihan-${lang}.pdf`;
      await writeFile(materials + '/' + svgName, visual(i, lang));
      await page.setContent(
        `<html lang="${lang}"><head><meta charset="utf-8"><style>${css}</style></head><body>${worksheet(i, lang)}</body></html>`,
      );
      await page.pdf({
        path: materials + '/' + pdfName,
        preferCSSPageSize: true,
        printBackground: true,
      });
      manifest.push({ topic: i + 1, language: lang, visual: svgName, worksheet: pdfName });
    }
    await page.setContent(
      `<html lang="${lang}"><head><meta charset="utf-8"><style>${css}</style></head><body>${studyGuides.map((_, i) => worksheet(i, lang)).join('')}</body></html>`,
    );
    await page.pdf({
      path: `${materials}/time-to-study-latihan-${lang}.pdf`,
      preferCSSPageSize: true,
      printBackground: true,
    });
  }
  await writeFile(
    materials + '/manifest.json',
    JSON.stringify({ version: '2026-12-03', items: manifest }, null, 2) + '\n',
  );
  for (const form of researchForms) {
    const html = `<html lang="id"><head><meta charset="utf-8"><style>@page{size:A4;margin:15mm}body{font:11px/1.4 Arial,sans-serif;color:#18233A}h1{font-size:21px}table{border-collapse:collapse;width:100%;font-size:10px}th,td{border:1px solid #BCC9D8;padding:5px}td.score{width:24px;text-align:center}.line{border-bottom:1px solid #BCC9D8;height:24px}.note{font-size:10px;color:#52647A}</style></head><body><p>TIME TO STUDY · DRAF INSTRUMEN UNTUK DITINJAU</p><h1>${escape(form.title)}</h1><p>Sasaran menurut proposal: ${escape(form.audience)}. Kode penilai/responden: __________ Tanggal: __________ Perangkat/browser: __________</p><p>Usulan skala: 1 = sangat tidak sesuai; 2 = tidak sesuai; 3 = sesuai; 4 = sangat sesuai. Pilih satu nilai setiap butir setelah mencoba media. Tandai butir yang belum bisa dinilai pada catatan, jangan mengarang nilai.</p><table><thead><tr><th>ID / Aspek</th><th>Pernyataan</th>${[1, 2, 3, 4].map((n) => '<th>' + n + '</th>').join('')}</tr></thead><tbody>${form.items.map(([id, aspect, text]) => `<tr><td>${id}<br>${escape(aspect)}</td><td>${escape(text)}</td>${[1, 2, 3, 4].map(() => '<td class="score">□</td>').join('')}</tr>`).join('')}</tbody></table><p><b>Catatan / perbaikan yang disarankan:</b></p><div class="line"></div><div class="line"></div><div class="line"></div><p class="note">Butir disusun sebagai draf berdasarkan aspek Tabel 9 (PDF hlm. 33), bukan instrumen yang telah divalidasi. Dosen/pembimbing perlu meninjau isi, skala dan prosedurnya sebelum digunakan. Tidak memerlukan nama siswa atau isi konsultasi.</p></body></html>`;
    await page.setContent(html);
    await page.pdf({
      path: `${root}docs/pengujian/form-${form.id}.pdf`,
      preferCSSPageSize: true,
      printBackground: true,
    });
    const csv =
      'participant_code,form,item_id,score,comment\n' +
      form.items.map(([id]) => `,${form.id},${id},,`).join('\n') +
      '\n';
    await writeFile(`${root}docs/pengujian/template-${form.id}.csv`, csv);
  }
} finally {
  await browser.close();
}
await writeFile(
  `${out}/manifest.json`,
  JSON.stringify(
    diagrams.map(({ slug, title, width, height }) => ({ slug, title, width, height })),
    null,
    2,
  ) + '\n',
);
console.log(
  'Selesai: 7 flowchart (DOT/SVG/PNG/PDF), 18 ilustrasi dan 18 lembar latihan + 2 buku PDF.',
);
