import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { writeFile, mkdir } from 'node:fs/promises';
import { routes, viewports, setup, view, geometry } from './phase-10-support.mjs';
const browser = await chromium.launch({ channel: 'msedge' }),
  results = [],
  scans = [];
const selectedViewports =
  process.env.PHASE10_SAMPLE === '1'
    ? viewports.filter(([w]) => [1440, 390].includes(w))
    : viewports;
try {
  for (const [role, ids] of Object.entries(routes)) {
    const context = await browser.newContext({ baseURL: 'http://127.0.0.1:5174' });
    const page = await context.newPage();
    const errors = await setup(page, role);
    for (const [width, height] of selectedViewports) {
      await page.setViewportSize({ width, height });
      for (const id of ids) {
        await view(page, id);
        const data = await geometry(page);
        results.push({ role, id, width, height, ...data });
        if (process.env.PHASE10_AXE === '1' && [1440, 390].includes(width)) {
          const a = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'])
            .analyze();
          scans.push({
            role,
            id,
            width,
            violations: a.violations.map((v) => ({
              id: v.id,
              impact: v.impact,
              help: v.help,
              nodes: v.nodes.map((n) => ({
                target: n.target,
                html: n.html,
                summary: n.failureSummary,
              })),
            })),
            incomplete: a.incomplete.map((v) => ({
              id: v.id,
              nodes: v.nodes.map((n) => n.target),
            })),
          });
        }
      }
    }
    console.log(role, ids.length * selectedViewports.length, 'page errors', errors);
    await context.close();
  }
  await mkdir('test-results', { recursive: true });
  await writeFile(
    'test-results/phase-10-audit.json',
    JSON.stringify({ version: browser.version(), results, scans }, null, 2),
  );
  console.log('overflow', JSON.stringify(results.filter((r) => r.scrollWidth > r.width + 1)));
  const rules = {};
  for (const s of scans)
    for (const v of s.violations)
      (rules[v.id] ||= []).push({ role: s.role, id: s.id, width: s.width, nodes: v.nodes });
  console.log('axe', JSON.stringify(rules));
} finally {
  await browser.close();
}
