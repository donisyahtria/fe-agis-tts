/** Entry khusus Vite development. Entry produksi src/main.js tidak mengimpor transport ini. */
if (!import.meta.env.DEV) throw new Error('Pratinjau hanya tersedia saat development.');
const { createPreviewApi } = await import('./preview-api.js');
const role = new URL(location.href).searchParams.get('role') || 'admin';
const scenario = new URL(location.href).searchParams.get('scenario');
const handle =
  role === 'siswa' && ['calm', 'empty'].includes(scenario)
    ? (await import('./redesign-fixture.js')).createDashboardPreview({
        empty: scenario === 'empty',
      })
    : createPreviewApi(['admin', 'guru', 'siswa'].includes(role) ? role : null);
// Seluruh request API ditangani lokal di memori. Tidak ada fallback ke backend asli.
window.fetch = async (url, options = {}) => {
  if (!new URL(String(url), location.href).pathname.startsWith('/api/'))
    throw new Error('Pratinjau tidak mengirim request eksternal.');
  const response = await handle(String(url), options);
  return new Response(JSON.stringify(response.body), {
    status: response.status,
    headers: { 'Content-Type': 'application/json' },
  });
};
const banner = document.createElement('div');
banner.className = 'preview-banner';
banner.innerHTML =
  '<strong>PRATINJAU FRONTEND · DATA CONTOH · tidak tersimpan di database</strong><a href="/preview.html?role=admin">Admin</a><a href="/preview.html?role=guru">Guru BK</a><a href="/preview.html?role=siswa">Siswa</a><a href="/preview.html?role=login">Form masuk</a><span>Masuk: admin / guru / siswa @preview.test · sandi preview123</span>';
document.body.prepend(banner);
await import('../src/main.js');
