/** Aturan analisis penelitian: tidak menghasilkan angka contoh, mengecualikan formulir belum lengkap, menolak duplikasi. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, parseCsv } from '../scripts/analyze-evaluation.mjs';
import { researchForms } from '../scripts/research-forms.mjs';
test('template kosong tidak menghasilkan nilai kelayakan', () => {
  const data = parseCsv('participant_code,form,item_id,score,comment\n,materi,M01,,\n');
  const result = analyze(data);
  assert.equal(result.status, 'no_responses');
  assert.equal(result.forms[0].percent, null);
});
test('persentase memakai seluruh butir lengkap dan tidak memasukkan respons parsial', () => {
  const records = researchForms[0].items.map(([item_id]) => ({
    participant_code: 'A01',
    form: 'materi',
    item_id,
    score: '3',
  }));
  records.push({ participant_code: 'A02', form: 'materi', item_id: 'M01', score: '4' });
  const result = analyze(records).forms[0];
  assert.equal(result.percent, 75);
  assert.equal(result.complete, 1);
  assert.equal(result.incomplete, 1);
  assert.equal(result.maximum, 48);
  assert.equal(
    result.aspects.every((a) => a.mean === 3),
    true,
  );
});
test('duplikasi, nilai di luar skala dan ID salah ditolak; komentar CSV dapat memiliki koma/baris', () => {
  const row = { participant_code: 'A01', form: 'materi', item_id: 'M01', score: '4' };
  assert.throws(() => analyze([row, row]), /dua kali/);
  assert.throws(() => analyze([{ ...row, score: '5' }]), /1–4/);
  assert.throws(() => analyze([{ ...row, item_id: 'unknown' }]), /tidak dikenal/);
  const csv =
    'participant_code,form,item_id,score,comment\nA01,materi,M01,4,"Teks, terbaca\nbaris berikut"\n';
  assert.equal(parseCsv(csv)[0].comment, 'Teks, terbaca\nbaris berikut');
});
