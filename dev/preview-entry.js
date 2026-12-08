/** Entry khusus Vite development. Entry produksi src/main.js tidak mengimpor transport ini. */
if (!import.meta.env.DEV) throw new Error('Pratinjau hanya tersedia saat development.');
const { createPreviewApi } = await import('./preview-api.js');
const role = new URL(location.href).searchParams.get('role') || 'admin';
const scenario = new URL(location.href).searchParams.get('scenario');
const handle =
  ['guru', 'admin'].includes(role) && ['workspace', 'workspace-empty'].includes(scenario)
    ? (await import('./staff-workspace-fixture.js')).createStaffWorkspacePreview(role, {
        empty: scenario === 'workspace-empty',
      })
    : role === 'siswa' && ['workspace', 'workspace-empty', 'workspace-legacy'].includes(scenario)
      ? (await import('./student-workspace-fixture.js')).createStudentWorkspacePreview({
          empty: scenario === 'workspace-empty',
          legacy: scenario === 'workspace-legacy',
        })
      : role === 'siswa' && ['calm', 'empty'].includes(scenario)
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
const firstRender = new Promise((resolve) => {
  const root = document.getElementById('root');
  const observer = new MutationObserver(() => {
    if (!root.querySelector('[data-public],.cp-shell')) return;
    observer.disconnect();
    resolve();
  });
  observer.observe(root, { childList: true });
});
await import('../src/main.js');
const parameters = new URL(location.href).searchParams;
const publicViews = [
  'home',
  'login-siswa',
  'login-guru',
  'login-admin',
  'tentang-karya',
  'ketentuan-penggunaan',
];
const studentViews = [
  'beranda',
  'panduan',
  'kenali',
  'rencana',
  'target-harian',
  'fokus',
  'capaian',
  'rangkum',
  'refleksi',
  'hubungi',
  'privasi',
  'jadwal-bk',
];
if (
  publicViews.includes(parameters.get('view')) ||
  (role === 'siswa' && studentViews.includes(parameters.get('view'))) ||
  (role === 'guru' &&
    [
      'g-dasbor',
      'g-kelas',
      'g-masuk',
      'g-jadwal',
      'g-pengingat',
      'g-refl',
      'g-tl',
      'g-konten',
      'g-pertanyaan',
      'g-kebutuhan',
      'g-rekap',
      'panduan',
      'g-akun',
    ].includes(parameters.get('view'))) ||
  (role === 'admin' &&
    [
      'a-ringkasan',
      'a-siswa',
      'a-sekolah',
      'a-pengguna',
      'a-materi',
      'a-laporan',
      'a-audit',
      'a-panduan',
    ].includes(parameters.get('view')))
) {
  await firstRender;
  const { authTabs } = await import('../src/app/state.js');
  if (parameters.get('mode') === 'register') authTabs.s = 'daftar';
  (await import('../src/app/navigation.js')).navigate(parameters.get('view'), { updateUrl: false });
  const section = parameters.get('section');
  if (['fitur', 'panduan-publik', 'privasi-publik', 'dukungan-bk'].includes(section))
    document.getElementById(section)?.scrollIntoView();
  const guide = parameters.get('guide');
  if (guide !== null && /^[0-8]$/.test(guide))
    (await import('../src/features/guides/guides.js')).openGuide(Number(guide));
}
