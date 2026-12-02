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
      'Koneksi terputus. Perubahan belum tersimpan. Tetap buka halaman ini dan coba lagi.',
    );
  }
  const data = await response.json().catch(() => ({
    error: 'Server tidak memberikan respons yang valid.',
  }));
  if (!response.ok) {
    const error = new Error(data.error || 'Permintaan gagal.');
    error.status = response.status;
    throw error;
  }
  return data;
}
export { requestApi };
