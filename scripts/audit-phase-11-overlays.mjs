import fs from 'node:fs';
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { setup, view } from './phase-10-support.mjs';
const b = await chromium.launch({ channel: 'msedge' }),
  results = [];
const cases = [
  ['public', 'home', 'public-menu'],
  ['public', 'login-siswa', 'help'],
  ['siswa', 'panduan', 'reader'],
  ['siswa', 'panduan', 'zoom'],
  ['guru', 'g-masuk', 'menu'],
  ['admin', 'a-pengguna', 'editor'],
  ['admin', 'a-sekolah', 'validation'],
  ['guru', 'g-dasbor', 'alarm'],
];
try {
  for (const [role, id, scenario] of cases) {
    const c = await b.newContext({
      baseURL: 'http://127.0.0.1:5174',
      viewport: { width: 390, height: 844 },
    });
    const p = await c.newPage();
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await setup(p, role);
    await view(p, id);
    if (scenario === 'public-menu')
      await p.getByRole('button', { name: 'Buka menu publik' }).click();
    if (scenario === 'help') await p.getByRole('button', { name: 'Lupa kata sandi?' }).click();
    if (['reader', 'zoom'].includes(scenario)) {
      await p.getByRole('button', { name: 'Jelajahi Panduan', exact: true }).first().click();
      if (scenario === 'zoom')
        await p.getByRole('button', { name: 'Perbesar gambar materi', exact: true }).click();
    }
    if (scenario === 'menu') await p.locator('[data-shell-menu]').click();
    if (scenario === 'editor')
      await p.getByRole('button', { name: 'Tambah pengguna', exact: true }).click();
    if (scenario === 'validation') {
      await p.getByRole('button', { name: 'Tambah sekolah', exact: true }).click();
      await p.locator('#resource-form [type=submit]').click();
    }
    if (scenario === 'alarm')
      await p.evaluate(async () =>
        (await import('/src/features/reminders/reminders.js')).triggerSystemAlert(
          'Pengingat fixture',
          'Konteks sintetis',
        ),
      );
    const a = await new AxeBuilder({ page: p })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'])
      .analyze();
    results.push({
      role,
      route: id,
      scenario,
      viewport: p.viewportSize(),
      violations: a.violations,
      incomplete: a.incomplete.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })),
    });
    console.log(
      scenario,
      a.violations.map((v) => v.id),
    );
    await c.close();
  }
  fs.writeFileSync(
    'docs/redesign-phase-11/overlay-axe-results.json',
    JSON.stringify(
      {
        browser: b.version(),
        language: 'id',
        source: 'isolated API fixture, 390x844, reduced motion for stable inspection',
        results,
      },
      null,
      2,
    ),
  );
} finally {
  await b.close();
}
