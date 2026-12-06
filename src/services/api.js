import { appState } from '../app/state.js';
import { apiErrorMessage } from '../i18n/api-errors.js';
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
  let response;
  try {
    response = await fetch('/api' + path, {
      credentials: 'same-origin',
      ...options,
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
    throw new Error(
      appState.language === 'id'
        ? 'Koneksi terputus. Perubahan belum tersimpan. Tetap buka halaman ini dan coba lagi.'
        : 'Connection lost. Changes are not saved. Keep this page open and try again.',
    );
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
    error.status = 502;
    throw error;
  }
  // HTTP 200 tidak cukup jika isi respons justru error/invalid; jangan memunculkan sukses simpan palsu.
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    const error = new Error(
      appState.language === 'id'
        ? 'Respons layanan tidak sesuai. Perubahan belum dikonfirmasi.'
        : 'Unexpected response. Changes have not been confirmed.',
    );
    error.status = 502;
    throw error;
  }
  if (!response.ok || data.error || data.ok === false) {
    const error = new Error(apiErrorMessage(data, response.status, appState.language));
    error.status = response.ok ? 502 : response.status;
    throw error;
  }
  return data;
}
export { requestApi };
