/** Rekam demo atribusi dengan Edge + encoder MediaRecorder browser, tanpa ffmpeg/akun/database produksi.
 * npm run handover:demo membuka Vite sementara dan menyimpan WebM + catatan pada releases/demo/.
 */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createPreviewApi } from '../dev/preview-api.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const port = Number(process.env.DEMO_PORT || 5176);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('DEMO_PORT tidak valid.');
const base = `http://127.0.0.1:${port}`;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const server = spawn(
  process.execPath,
  ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
  {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
  },
);
const stopped = once(server, 'exit');
let browser;
try {
  let ready = false;
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null)
      throw Error('Vite demo gagal dimulai; gunakan port demo yang kosong.');
    try {
      ready = (await fetch(base)).ok;
    } catch {}
    if (ready) break;
    await pause(100);
  }
  if (!ready) throw Error('Vite demo belum siap.');
  browser = await chromium.launch({ channel: 'msedge', headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const api = createPreviewApi('public');
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const response = await api(request.url(), {
      method: request.method(),
      body: request.postData() || undefined,
    });
    await route.fulfill({
      status: response.status,
      contentType: 'application/json',
      body: JSON.stringify(response.body),
    });
  });
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
  const cdp = await context.newCDPSession(page);
  const frames = [];
  const start = Date.now();
  cdp.on('Page.screencastFrame', (event) => {
    frames.push({ data: event.data, time: Date.now() - start });
    void cdp.send('Page.screencastFrameAck', { sessionId: event.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 70,
    maxWidth: 1280,
    maxHeight: 800,
    everyNthFrame: 2,
  });
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.locator('.work-footer').waitFor();
  // Jeda di bawah sengaja memberi waktu membaca pada rekaman, bukan penantian kondisi tes.
  await pause(1400);
  await page.locator('.work-footer').scrollIntoViewIfNeeded();
  await pause(1800);
  await page
    .getByRole('contentinfo')
    .getByRole('link', { name: 'Tentang Karya & Kontribusi' })
    .click();
  await page.getByRole('heading', { name: 'Tentang Karya & Kontribusi' }).waitFor();
  await pause(2200);
  await page.locator('#kontribusi').scrollIntoViewIfNeeded();
  await pause(1800);
  await page
    .getByRole('contentinfo')
    .getByRole('link', { name: 'Ketentuan Penggunaan', exact: true })
    .click();
  await page.getByRole('heading', { name: 'Ketentuan Penggunaan Karya' }).waitFor();
  await pause(2200);
  await page.locator('main section').nth(3).scrollIntoViewIfNeeded();
  await pause(1800);
  const duration = Date.now() - start;
  await cdp.send('Page.stopScreencast');
  if (frames.length < 3) throw Error('Frame demo tidak cukup untuk direkam.');

  // Mengodekan frame browser yang ditangkap menjadi WebM melalui encoder browser terpasang.
  const encoder = await context.newPage();
  await encoder.setContent('<canvas width="1280" height="800"></canvas>');
  const bytes = await encoder.evaluate(
    async ({ frames, duration }) => {
      const canvas = document.querySelector('canvas');
      const ctx = canvas.getContext('2d');
      const stream = canvas.captureStream(12);
      const mimeType = ['video/webm;codecs=vp8', 'video/webm'].find((type) =>
        MediaRecorder.isTypeSupported(type),
      );
      if (!mimeType) throw Error('Browser tidak memiliki encoder WebM.');
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 1200000 });
      const chunks = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      const done = new Promise((resolve, reject) => {
        recorder.onstop = async () =>
          resolve(
            Array.from(new Uint8Array(await new Blob(chunks, { type: mimeType }).arrayBuffer())),
          );
        recorder.onerror = reject;
      });
      recorder.start();
      for (let i = 0; i < frames.length; i++) {
        const image = new Image();
        image.src = 'data:image/jpeg;base64,' + frames[i].data;
        await image.decode();
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        const nextTime = frames[i + 1]?.time ?? duration;
        await new Promise((resolve) =>
          setTimeout(resolve, Math.max(30, nextTime - frames[i].time)),
        );
      }
      recorder.stop();
      const result = await done;
      stream.getTracks().forEach((track) => track.stop());
      return result;
    },
    { frames, duration },
  );
  const out = root + 'releases/demo/';
  await mkdir(out, { recursive: true });
  await writeFile(out + 'demo-atribusi.webm', Buffer.from(bytes));
  await writeFile(
    out + 'README.txt',
    'Demo otomatis halaman publik Time to Study dengan API fixture sintetis.\n' +
      'Menampilkan footer, kontribusi dan ketentuan penggunaan. Tidak memakai akun/data produksi.\n' +
      'Rekaman ini bukan bukti uji manusia, hasil penelitian, persetujuan penerima atau pencatatan DJKI.\n' +
      `Dibuat UTC: ${new Date().toISOString()}\n`,
  );
  console.log(`Demo tersimpan: releases/demo/demo-atribusi.webm (${frames.length} frame sumber).`);
} finally {
  await browser?.close();
  server.kill();
  await stopped;
  // Tutup pipe milik proses yang dihentikan agar helper builder Windows tidak menahan CLI.
  server.stdout.destroy();
  server.stderr.destroy();
}
