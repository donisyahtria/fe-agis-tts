/**
 * TUJUAN: Memuat resource fitur baru tanpa mencampurkannya dengan antrean JSON lama.
 * TERHUBUNG: renderer admin/learning/questions → cache per akun → requestApi → endpoint di docs/kontrak-api-frontend.md.
 * Cache dibuang ketika akun berganti. Respons akun lama tidak boleh menggambar halaman akun baru.
 */
import { appState } from '../app/state.js';
import { renderApp } from '../app/navigation.js';
import { requestApi } from './api.js';
import { notice, label, button } from '../components/resource-ui.js';
const cache = new Map();
let scope = '';
const identity = () =>
  `${appState.user?.id || appState.user?.email || 'public'}:${appState.user?.role || ''}`;

/** Renderer membaca snapshot. Request pertama berjalan async lalu menggambar ulang hanya halaman yang sama. */
export function resource(path, { freshOnEnter = false } = {}) {
  const owner = identity();
  if (scope !== owner) {
    cache.clear();
    scope = owner;
  }
  // Resource bersama seperti janji dapat berubah dari browser peserta lain.
  // Saat berganti halaman, ambil snapshot baru; render ulang pada halaman sama tetap memakai cache.
  if (freshOnEnter && cache.has(path) && cache.get(path).view !== appState.view) cache.delete(path);
  if (!cache.has(path)) {
    const view = appState.view;
    const record = { path, view, status: 'loading', data: null, error: null };
    cache.set(path, record);
    requestApi(path)
      .then((data) => Object.assign(record, { status: 'ready', data }))
      .catch((error) => Object.assign(record, { status: 'error', error }))
      .finally(() => {
        if (owner === identity() && appState.view === view && cache.get(path) === record)
          renderApp();
      });
  }
  return cache.get(path);
}

/** Keadaan kosong berbeda dari server gagal; tidak mengisi angka contoh sebagai pengganti data. */
export function resourceStatus(record) {
  if (record.status === 'loading') return notice(label('Memuat data…', 'Loading data…'));
  if (record.status === 'error') {
    return (
      notice(
        [404, 405, 501].includes(record.error.status)
          ? label(
              'Layanan fitur ini belum tersedia. Data belum dapat dimuat atau disimpan.',
              'This service is not available yet. Data cannot be loaded or saved.',
            )
          : record.error.message,
        'error',
      ) +
      button(label('Coba lagi', 'Try again'), () => {
        cache.delete(record.path);
        renderApp();
      })
    );
  }
  return '';
}

/** Setelah mutasi berhasil, buang seluruh cache agar ringkasan, daftar, dan detail tidak berbeda versi. */
export function invalidateResources() {
  cache.clear();
}
export async function writeResource(path, method, body) {
  const result = await requestApi(path, { method, body });
  invalidateResources();
  return result;
}

/** Unduh file asli dari server. JSON/error tidak boleh tersimpan sebagai file Excel palsu. */
export async function downloadExcel(path) {
  const response = await fetch('/api' + path, { credentials: 'same-origin' });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || label('Unduhan belum tersedia.', 'Download is unavailable.'));
  }
  if (
    !(response.headers.get('content-type') || '').includes(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    )
  )
    throw new Error(
      label(
        'Format laporan tidak sesuai. File belum diunduh.',
        'Unexpected report format. No file was downloaded.',
      ),
    );
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = 'time-to-study-laporan.xlsx';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
