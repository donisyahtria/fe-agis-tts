/**
 * TUJUAN: Memuat resource fitur baru tanpa mencampurkannya dengan antrean JSON lama.
 * TERHUBUNG: renderer admin/learning/questions → cache per akun → requestApi → endpoint di docs/kontrak-api-frontend.md.
 * Cache dibuang ketika akun berganti. Respons akun lama tidak boleh menggambar halaman akun baru.
 */
import { appState } from '../app/state.js';
import { renderApp } from '../app/navigation.js';
import { requestApi } from './api.js';
import { notice, label, button } from '../components/resource-ui.js';
import {
  currentAccessOwner,
  captureAccessContext,
  isCurrentAccess,
  sessionAccessError,
  subscribeAccessChanges,
  observeAccessFailure,
} from './access-state.js';
const cache = new Map();
const identity = currentAccessOwner;
subscribeAccessChanges((change) => {
  for (const [path, record] of cache) {
    if (change.type === 'resource' && path !== change.path) continue;
    record.data = null;
    record.status = 'error';
    record.error = change.error;
    if (change.type !== 'resource') cache.delete(path);
  }
});
export const isCurrentResource = (record) =>
  isCurrentAccess(record?.accessContext) && !sessionAccessError();

/** Renderer membaca snapshot. Request pertama berjalan async lalu menggambar ulang hanya halaman yang sama. */
export function resource(path, { freshOnEnter = false } = {}) {
  const owner = identity();
  const denied = sessionAccessError();
  if (denied)
    return {
      path,
      status: 'error',
      data: null,
      error: denied,
      accessContext: captureAccessContext(path),
    };
  // Resource bersama seperti janji dapat berubah dari browser peserta lain.
  // Saat berganti halaman, ambil snapshot baru; render ulang pada halaman sama tetap memakai cache.
  if (freshOnEnter && cache.has(path) && cache.get(path).view !== appState.view) cache.delete(path);
  if (!cache.has(path)) {
    const view = appState.view;
    const record = {
      path,
      view,
      status: 'loading',
      data: null,
      error: null,
      accessContext: captureAccessContext(path),
    };
    cache.set(path, record);
    requestApi(path)
      .then((data) => {
        if (cache.get(path) === record && isCurrentResource(record))
          Object.assign(record, { status: 'ready', data });
      })
      .catch((error) => {
        if (cache.get(path) === record && isCurrentAccess(record.accessContext))
          Object.assign(record, { status: 'error', data: null, error });
      })
      .finally(() => {
        if (owner === identity() && appState.view === record.view && cache.get(path) === record)
          renderApp();
      });
  }
  const record = cache.get(path);
  // A shared in-flight resource can be read by another view before it completes.
  // Notify that current consumer, retaining the owner/context and cache-identity guards.
  record.view = appState.view;
  return record;
}

/** Keadaan kosong berbeda dari server gagal; tidak mengisi angka contoh sebagai pengganti data. */
export function resourceStatus(record) {
  if (record.status === 'loading') return notice(label('Memuat data…', 'Loading data…'), 'loading');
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
export function invalidateResources({ discardData = false, error = null } = {}) {
  if (discardData) {
    for (const record of cache.values()) {
      record.data = null;
      record.status = 'error';
      record.error = error;
    }
  }
  cache.clear();
}
export async function writeResource(path, method, body) {
  const result = await requestApi(path, { method, body });
  invalidateResources();
  return result;
}

/** Unduh file asli dari server. JSON/error tidak boleh tersimpan sebagai file Excel palsu. */
export async function downloadExcel(path) {
  const context = captureAccessContext(path);
  const requireCurrentAccess = () => {
    if (!isCurrentAccess(context) || sessionAccessError())
      throw new Error(
        label(
          'Akses telah berubah. File belum diunduh.',
          'Access changed. No file was downloaded.',
        ),
      );
  };
  const response = await fetch('/api' + path, { credentials: 'same-origin', cache: 'no-store' });
  requireCurrentAccess();
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    requireCurrentAccess();
    const error = new Error(
      data?.error || label('Unduhan belum tersedia.', 'Download is unavailable.'),
    );
    error.status = response.status;
    observeAccessFailure(path, error, context);
    throw error;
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
  const blob = await response.blob();
  requireCurrentAccess();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'time-to-study-laporan.xlsx';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
