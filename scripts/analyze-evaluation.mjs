/** Analisis deskriptif penilaian nyata. Isian kosong bukan nol; responden belum lengkap tidak diberi skor akhir. */
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { researchForms } from './research-forms.mjs';

export function parseCsv(text) {
  const rows = [];
  let row = [],
    cell = '',
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === ',' && !quoted) {
      row.push(cell);
      cell = '';
    } else if (c === '\n' && !quoted) {
      row.push(cell.replace(/\r$/, ''));
      if (row.some((v) => v.trim())) rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (quoted) throw Error('CSV memiliki tanda kutip yang belum ditutup.');
  if (cell || row.length) {
    row.push(cell.replace(/\r$/, ''));
    if (row.some((v) => v.trim())) rows.push(row);
  }
  const header = rows.shift()?.map((v) => v.replace(/^\uFEFF/, '').trim()) || [];
  for (const name of ['participant_code', 'form', 'item_id', 'score'])
    if (!header.includes(name)) throw Error('Kolom CSV belum lengkap: ' + name);
  return rows.map((values, i) => {
    if (values.length !== header.length)
      throw Error('Jumlah kolom tidak sesuai pada baris ' + (i + 2));
    return Object.fromEntries(header.map((k, j) => [k, values[j].trim()]));
  });
}
export function analyze(records) {
  const groups = new Map(),
    seen = new Set();
  for (const row of records) {
    if (!row.score) continue;
    const form = researchForms.find((f) => f.id === row.form),
      score = Number(row.score);
    if (!form || !form.items.some(([id]) => id === row.item_id))
      throw Error('Jenis formulir atau ID butir tidak dikenal.');
    if (!row.participant_code || !Number.isInteger(score) || score < 1 || score > 4)
      throw Error('Kode responden wajib dan skor harus bilangan bulat 1–4.');
    const key = JSON.stringify([row.participant_code, row.form]),
      item = key + ':' + row.item_id;
    if (seen.has(item)) throw Error('Butir responden terisi dua kali.');
    seen.add(item);
    if (!groups.has(key)) groups.set(key, { form: row.form, answers: new Map() });
    groups.get(key).answers.set(row.item_id, score);
  }
  const round = (n) => Math.round(n * 100) / 100;
  return {
    status: groups.size ? 'responses_available' : 'no_responses',
    method:
      'Jumlah skor / skor maksimum × 100%; hanya formulir lengkap. Skala 1–4. Tanpa diagnosis, klaim efektivitas, atau kategori kelayakan otomatis.',
    forms: researchForms.map((form) => {
      const all = [...groups.values()].filter((g) => g.form === form.id),
        complete = all.filter((g) => g.answers.size === form.items.length);
      const aspects = [...new Set(form.items.map(([, aspect]) => aspect))].map((aspect) => {
        const items = form.items.filter(([, a]) => a === aspect),
          scores = complete.flatMap((g) => items.map(([id]) => g.answers.get(id))),
          sum = scores.reduce((a, b) => a + b, 0);
        return {
          aspect,
          items: items.length,
          mean: scores.length ? round(sum / scores.length) : null,
          percent: scores.length ? round((sum / (4 * scores.length)) * 100) : null,
        };
      });
      const sum = complete.reduce(
          (total, g) => total + [...g.answers.values()].reduce((a, b) => a + b, 0),
          0,
        ),
        maximum = complete.length * form.items.length * 4;
      return {
        form: form.id,
        complete: complete.length,
        incomplete: all.length - complete.length,
        score: maximum ? sum : null,
        maximum: maximum || null,
        percent: maximum ? round((sum / maximum) * 100) : null,
        aspects,
      };
    }),
  };
}
// Impor fungsi untuk tes tidak menjalankan CLI atau membaca data pribadi dari filesystem.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [file, ...args] = process.argv.slice(2);
    if (!file)
      throw Error('Gunakan: node scripts/analyze-evaluation.mjs PATH.csv [--out HASIL.json]');
    const result = analyze(parseCsv(await readFile(file, 'utf8'))),
      text = JSON.stringify(result, null, 2) + '\n';
    const index = args.indexOf('--out');
    if (index >= 0) {
      if (!args[index + 1]) throw Error('Isi path hasil JSON.');
      await writeFile(args[index + 1], text);
      console.log('Ringkasan agregat disimpan. Identitas dan komentar tidak disertakan.');
    } else console.log(text);
  } catch (error) {
    console.error('Analisis gagal:', error.message);
    process.exitCode = 1;
  }
}
