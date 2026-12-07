// Visual review screenshots.  node tests/visual/shots.mjs <outDir> [width height] [query]
// Captures every stop plus interface states. Uses the BUILT app (index.html + dist/app.js).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { chromium } = createRequire(ROOT + '/')('playwright');
const OUT = path.resolve(process.argv[2] || 'shots'); fs.mkdirSync(OUT, { recursive: true });
const W = +process.argv[3] || 1280, H = +process.argv[4] || 800, EXTRA = process.argv[5] || '';
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
await new Promise(r => srv.listen(0, r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: W, height: H } });
const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await pg.goto(`http://localhost:${srv.address().port}/index.html?intro=0${EXTRA ? '&' + EXTRA : ''}`);
await pg.waitForFunction(() => window.__expedition, null, { timeout: 180000 });
await pg.waitForTimeout(1500);
const go = async (id) => {
  await pg.evaluate(id => window.__expedition.travelToId(id), id); await pg.waitForTimeout(2500);
  await pg.evaluate(() => { const a = window.__expedition; if (a.nav.flight) a.nav.skipFlight(); }); await pg.waitForTimeout(4200);
  await pg.evaluate(() => document.querySelectorAll('#toasts > *').forEach(t => t.remove()));
};
const STOPS = ['t_body',  't_head',  't_lungs',  't_three',  'm_inhale',  'm_exhale',  'm_exercise',  'a_trachea',  'e_cilia',  'e_clear',  'a_bronchi',  'a_bronchiole',  'a_terminal',  'al_duct',  'al_inside',  'al_net',  'al_section',  'br_layers',  'br_o2',  'br_co2',  'br_hb',  'c_left',  'c_body',  'mu_tissue',  'mu_o2',  'mu_co2',  'c_right',  'mu_fibre',  'mi_outer',  'mi_cristae',  'mo_equation',  'cy_muscle',  'cy_yeast',  'lab_room',  'lab_bike',  'lab_recover']; // all 36 stops
for (const id of STOPS) { if (ONLY && !ONLY.includes(id)) continue; await go(id); await pg.screenshot({ path: path.join(OUT, `stop_${id}.jpg`), type: 'jpeg', quality: 82 }); }
if (!ONLY || ONLY.includes('ui')) {
  await go('br_o2');
  const shot = (n) => pg.evaluate(() => document.querySelectorAll('#toasts > *').forEach(t => t.remove())).then(() => pg.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 82 }));
  await shot('ui_tracker_compact');
  await pg.evaluate(() => document.querySelector('#tracker .panel-head button').click()); await pg.waitForTimeout(400); await shot('ui_tracker_collapsed');
  await pg.evaluate(() => document.querySelector('#tracker .panel-head button').click()); await pg.waitForTimeout(300);
  await pg.evaluate(() => { const t = document.querySelector('#tracker [data-act=expand], #tracker .tr-expand'); t && t.click(); }); await pg.waitForTimeout(500);
  await pg.screenshot({ path: path.join(OUT, 'ui_tracker_expanded.jpg'), type: 'jpeg', quality: 82 });
  await pg.evaluate(() => { const t = document.querySelector('#tracker [data-act=expand], #tracker .tr-expand'); t && t.click(); });
  await pg.evaluate(() => window.__expedition.setFocusMode && window.__expedition.setFocusMode(true, true)); await pg.waitForTimeout(500);
  await pg.screenshot({ path: path.join(OUT, 'ui_focus_mode.jpg'), type: 'jpeg', quality: 82 });
  await pg.evaluate(() => window.__expedition.setFocusMode && window.__expedition.setFocusMode(false)); await pg.waitForTimeout(300);
  await pg.evaluate(() => { const s = window.__expedition.settings; s.set('largeText', true); s.set('dyslexia', true); }); await pg.waitForTimeout(800);
  await pg.screenshot({ path: path.join(OUT, 'ui_largetext_dyslexia.jpg'), type: 'jpeg', quality: 82 });
  await pg.evaluate(() => { const s = window.__expedition.settings; s.set('largeText', false); s.set('dyslexia', false); });
  await go('mi_cristae'); await pg.selectOption('#ec-isolate', 'o2').catch(() => {}); await pg.waitForTimeout(600); await shot('ui_isolate_o2');
  await pg.selectOption('#ec-isolate', '').catch(() => {});
  for (const [n, id] of [['ui_inv_debt', 'debt'], ['ui_inv_volumes', 'volumes'], ['ui_inv_yeast', 'yeast']]) {
    await pg.evaluate(id => window.__expedition.openInv(id), id); await pg.waitForTimeout(400);
    await pg.evaluate(() => { const m = document.querySelector('#modal-root'); [...m.querySelectorAll('.inv button')].filter(b => /Record|Run session|Breathe/.test(b.textContent)).forEach(b => b.click()); m.querySelector('.inv .card')?.scrollIntoView(); });
    await pg.waitForTimeout(300); await shot(n);
    await pg.evaluate(() => document.querySelectorAll('#modal-root .modal-close, #modal-root [aria-label="Close"]').forEach(b => b.click()));
  }
}
console.log(errs.length ? 'ERRORS:\n' + [...new Set(errs)].join('\n') : 'no errors');
await b.close(); srv.close();
