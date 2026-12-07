import { appState } from '../app/state.js';
import { apiErrorMessage } from '../i18n/api-errors.js';
import {
  captureAccessContext,
  isCurrentAccess,
  observeAccessFailure,
  observeAccessSuccess,
  sessionAccessError,
} from './access-state.js';
/**
 * TUJUAN: Satu pintu HTTP client untuk request JSON ke backend.
 * DIPANGGIL DARI: sync.js, auth-actions.js, konsultasi, account, dan privacy.
 * TERHUBUNG KE: fetch /api diproksikan Vite saat lokal atau diteruskan vercel.json saat deploy; backend mengirim JSON/error dan cookie session.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
/**
 * Kirim request ke /api + path. options.body berupa objek, diserialisasi di sini; cookie same-origin ikut dikirim browser. Kembalikan JSON atau lempar Error dengan status HTTP bila respons gagal.
 */
async function requestApi(path, options = {}) {
  const context = captureAccessContext(path, options.method || 'GET');
  const outdated = () => {
    const error = new Error(
      appState.language === 'id'
        ? 'Respons lama diabaikan karena akses telah berubah.'
        : 'An outdated response was ignored because access changed.',
    );
    error.staleResponse = true;
    return error;
  };
  const fail = (error) => {
    if (!isCurrentAccess(context)) throw outdated();
    observeAccessFailure(path, error, context);
    throw error;
  };
  let response;
  try {
    response = await fetch('/api' + path, {
      credentials: 'same-origin',
      ...options,
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...(options.body
        ? {
            body: JSON.stringify(options.body),
          }
        : {}),
    });
  } catch {
    const error = new Error(
      appState.language === 'id'
        ? 'Koneksi terputus. Perubahan belum tersimpan. Tetap buka halaman ini dan coba lagi.'
        : 'Connection lost. Changes are not saved. Keep this page open and try again.',
    );
    error.status = 0;
    throw error;
  }
  let data;
  try {
    data = await response.json();
  } catch {
    const error = new Error(
      appState.language === 'id'
        ? 'Server tidak memberikan respons yang valid.'
        : 'The service returned an invalid response.',
    );
    error.status = response.ok ? 502 : response.status;
    return fail(error);
  }
  // HTTP 200 tidak cukup jika isi respons justru error/invalid; jangan memunculkan sukses simpan palsu.
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    const error = new Error(
      appState.language === 'id'
        ? 'Respons layanan tidak sesuai. Perubahan belum dikonfirmasi.'
        : 'Unexpected response. Changes have not been confirmed.',
    );
    error.status = response.ok ? 502 : response.status;
    return fail(error);
  }
  if (!response.ok || data.error || data.ok === false) {
    const error = new Error(apiErrorMessage(data, response.status, appState.language));
    error.status = response.ok ? 502 : response.status;
    return fail(error);
  }
  if (
    !isCurrentAccess(context) ||
    (sessionAccessError() &&
      !['/state', '/auth/login', '/auth/register', '/auth/logout'].includes(path))
  ) {
    throw outdated();
  }
  observeAccessSuccess(path, data, context);
  return data;
}
export { requestApi };
