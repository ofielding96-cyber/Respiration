// Keyboard-only walkthrough with screenshots: node tests/visual/keyboard.mjs <outDir>
// (E examines the hotspot under the crosshair in free-look mode; in guided mode hotspots are reached with Tab.)
// Uses only key presses (no mouse) and records which element has focus at each step, so the focus ring is visible.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { chromium } = createRequire(ROOT + '/')('playwright');
const OUT = path.resolve(process.argv[2] || 'shots-keyboard'); fs.mkdirSync(OUT, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
await new Promise(r => srv.listen(0, r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1366, height: 768 } });
const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.goto(`http://localhost:${srv.address().port}/index.html?intro=0`);
await pg.waitForFunction(() => window.__expedition && window.__expedition.world.current, null, { timeout: 180000 });
await pg.waitForTimeout(2500);
const log = [];
const focus = () => pg.evaluate(() => { const e = document.activeElement; return e ? `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''} "${(e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 50)}"` : 'none'; });
const shot = async (name, note) => { await pg.screenshot({ path: path.join(OUT, `kb_${name}.jpg`), type: 'jpeg', quality: 82 }); log.push(`${name}: ${note} | focus = ${await focus()}`); };
const settle = async () => { await pg.waitForTimeout(2500); await pg.evaluate(() => { const a = window.__expedition; if (a.nav.flight) a.nav.skipFlight(); }); await pg.waitForTimeout(2500); };
for (let i = 0; i < 4; i++) await pg.keyboard.press('Tab');
await shot('01_tab_focus', 'four Tab presses from page load');
await pg.keyboard.press('Escape'); await pg.evaluate(() => document.activeElement && document.activeElement.blur());
await pg.keyboard.press('n'); await settle(); await shot('02_next_N', 'N moves to the next stop');
for (let i = 0; i < 40 && !(await focus()).includes('Investigate'); i++) await pg.keyboard.press('Tab');
await pg.keyboard.press('Enter'); await pg.waitForTimeout(1200); await shot('03_hotspot_enter', 'Tab to a hotspot, Enter opens its card');
await pg.keyboard.press('Escape'); await pg.waitForTimeout(600); await shot('04_escape', 'Esc closes the card and returns focus');
await pg.keyboard.press('m'); await pg.waitForTimeout(1200); await shot('05_map_M', 'M opens the route map');
await pg.keyboard.press('Tab'); await pg.keyboard.press('Tab'); await shot('06_map_tab', 'Tab moves inside the map dialog');
await pg.keyboard.press('Escape'); await pg.waitForTimeout(600);
await pg.keyboard.press('j'); await pg.waitForTimeout(1200); await shot('07_journal_J', 'J opens the field journal');
await pg.keyboard.press('Escape'); await pg.waitForTimeout(600);
await pg.keyboard.press('x'); await settle(); await shot('08_switch_X', 'X tries the O₂ ⇄ CO₂ switch (only at twin stops)');
await pg.keyboard.press('h'); await pg.waitForTimeout(1200); await shot('09_help_H', 'H opens help');
await pg.keyboard.press('Escape'); await pg.waitForTimeout(600);
fs.writeFileSync(path.join(OUT, 'keyboard.log'), log.join('\n') + '\n' + (errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no errors') + '\n');
console.log(log.join('\n')); console.log(errs.length ? errs : 'no errors');
await b.close(); srv.close();
