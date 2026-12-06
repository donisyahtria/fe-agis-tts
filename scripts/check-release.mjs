/** Pemeriksaan build lokal dan smoke test URL frontend setelah deploy. Tidak membuat akun atau mengubah data. */
import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const json = async (file) => JSON.parse(await readFile(root + file, 'utf8'));
const assert = (condition, message) => {
  if (!condition) throw Error(message);
};
const args = process.argv.slice(2),
  target = args.indexOf('--url');
try {
  if (target >= 0) {
    const url = new URL(args[target + 1]);
    assert(['https:', 'http:'].includes(url.protocol), 'Gunakan URL HTTP/HTTPS.');
    assert(
      !url.username && !url.password && !url.search && !url.hash && url.pathname === '/',
      'Gunakan origin frontend saja, tanpa path, query atau kredensial.',
    );
    assert(
      url.protocol === 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname),
      'Alamat publik harus HTTPS.',
    );
    const check = async (path, status, validate) => {
      const r = await fetch(new URL(path, url), {
        signal: AbortSignal.timeout(20000),
        redirect: 'manual',
      });
      assert(
        r.status === status,
        `${path}: HTTP ${r.status}, seharusnya ${status}. Periksa proxy/protection/origin.`,
      );
      assert((r.headers.get('content-type') || '').includes('json'), `${path}: bukan JSON API.`);
      const data = await r.json();
      assert(validate(data), `${path}: bentuk respons tidak sesuai.`);
      console.log('OK', path);
    };
    await check('/api/health', 200, (d) => d.ok === true);
    await check(
      '/api/state',
      200,
      (d) =>
        d.user === null && d.capabilities?.multiSchool === true && Array.isArray(d.db?.classes),
    );
    await check('/api/public/schools', 200, (d) => Array.isArray(d.items));
    await check('/api/admin/users', 401, (d) => typeof d.error === 'string');
    await check('/api/student/learning', 401, (d) => typeof d.error === 'string');
    const worksheet = await fetch(new URL('/materi/01-latihan-id.pdf', url), {
      signal: AbortSignal.timeout(20000),
    });
    assert(
      worksheet.status === 200 && (worksheet.headers.get('content-type') || '').includes('pdf'),
      'Lembar latihan PDF tidak tersedia.',
    );
    assert(
      Buffer.from(await worksheet.arrayBuffer())
        .subarray(0, 5)
        .toString() === '%PDF-',
      'Unduhan bukan PDF.',
    );
    console.log(
      'Smoke test publik lulus. Login tiga peran, cookie Secure, penyimpanan dan alur pengguna tetap harus diuji melalui browser pada domain ini.',
    );
  } else {
    const config = await json('vercel.json'),
      manifest = await json('public/materi/manifest.json'),
      diagrams = await json('docs/diagram-alur/manifest.json');
    assert(
      config.routes?.some(
        (r) =>
          r.src === '/api/(.*)' &&
          r.dest === '${BACKEND_URL}/api/$1' &&
          r.env?.includes('BACKEND_URL'),
      ),
      'Konfigurasi proxy BACKEND_URL berubah.',
    );
    assert(
      config.routes?.some((r) => r.src === '/admin/login/?' && r.dest === '/index.html'),
      'Route login admin belum diarahkan ke entry frontend.',
    );
    assert(
      config.routes?.some(
        (r) => r.src === '/(tentang-karya|ketentuan-penggunaan)/?' && r.dest === '/index.html',
      ),
      'Route informasi karya belum diarahkan ke entry frontend.',
    );
    const identity = await json('dist/karya.json');
    assert(
      identity.developer === 'Doni Syahtria' && identity.author === 'Asyura Nur Agisha',
      'Identitas publik tidak sesuai.',
    );
    const identityPdf = await readFile(root + 'dist/dokumen/identitas-karya.pdf');
    assert(
      identityPdf.subarray(0, 5).toString() === '%PDF-',
      'PDF identitas karya tidak tersedia.',
    );
    assert(
      diagrams.length === 7 && diagrams.some((d) => d.slug === '05-admin-pusat'),
      'Diagram tiga peran belum lengkap.',
    );
    assert(
      manifest.items.length === 18,
      'Aset sembilan topik dua bahasa belum lengkap. Jalankan docs:build.',
    );
    for (const item of manifest.items) {
      await access(root + 'dist/materi/' + item.visual);
      const pdf = await readFile(root + 'dist/materi/' + item.worksheet);
      assert(pdf.subarray(0, 5).toString() === '%PDF-', item.worksheet + ' bukan PDF.');
    }
    const index = await readFile(root + 'dist/index.html', 'utf8');
    assert(index.includes('/assets/'), 'Build frontend tidak tersedia.');
    await access(root + 'docs/diagram-alur/alur-aplikasi-time-to-study.pdf');
    const sourceIndex = await readFile(root + 'index.html', 'utf8');
    assert(!sourceIndex.includes('preview-entry'), 'Entry pratinjau masuk produksi.');
    console.log('Build, proxy, tujuh diagram dan 18 lembar latihan dua bahasa siap diperiksa.');
    console.log(
      'Belum memverifikasi cloud. Setelah deploy: npm.cmd run check:deployment -- --url https://DOMAIN_FRONTEND',
    );
  }
} catch (error) {
  console.error('Pemeriksaan gagal:', error.message);
  process.exitCode = 1;
}
