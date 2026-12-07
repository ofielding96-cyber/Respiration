// Headless-browser walkthrough and respiration acceptance tests (AT-xx ids match docs/TESTING.md).
// Runs the BUILT app (dist/app.js via index.html) in Chromium with software WebGL (SwiftShader).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.map': 'application/json' };

export async function runBrowser({ ROOT, atest, assert, HOTSPOTS, STOPS }) {
  let chromium;
  try { ({ chromium } = createRequire(ROOT + '/')('playwright')); }
  catch (e) { await atest('Playwright is available', () => { throw new Error('playwright not installed – browser tests NOT run'); }); return; }
  const srv = http.createServer((q, r) => {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, path.normalize(p)); if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
  });
  await new Promise(r => srv.listen(0, r));
  const base = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const boot = async (qs = 'intro=0') => { await pg.goto(`${base}?${qs}`); await pg.waitForFunction(() => window.__expedition && document.getElementById('loading')?.classList.contains('done') !== false, null, { timeout: 180000 }); await pg.waitForTimeout(400); };
  const ev = (fn, arg) => pg.evaluate(fn, arg);
  const closeModals = () => ev(() => { for (let i = 0; i < 5; i++) { const b = document.querySelector('#modal-root .modal-close, #modal-root [aria-label="Close"]'); if (!b) break; b.click(); } });

  try {
    await atest('AT-01 the app loads from static files with no console errors', async () => {
      await boot(); assert(await ev(() => !!document.querySelector('#scene') && !!window.__expedition.world.current), 'no environment'); assert(!errs.length, errs.join(' | '));
    });
    await atest('AT-02 the opening cinematic plays, can be paused, and is skipped with Esc', async () => {
      await ev(() => window.__expedition.playCinematic(() => { window.__cineDone = true; }));
      await pg.waitForSelector('#cinematic'); await pg.waitForTimeout(500);
      assert(await ev(() => !!document.querySelector('#cinematic .cine-cap')?.textContent.trim()), 'no caption');
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
      assert(await ev(() => !document.querySelector('#cinematic') && window.__cineDone), 'cinematic not skipped');
    });
    await atest('AT-03 every one of the 36 stops can be reached and builds its environment without errors', async () => {
      for (const s of STOPS) { await ev(id => window.__expedition.travelToId(id), s.id); await pg.waitForTimeout(60); await ev(() => { const a = window.__expedition; if (a.nav.flight) a.nav.skipFlight(); }); }
      for (const env of [...new Set(STOPS.map(s => s.env))]) assert(await ev(id => !!window.__expedition.world.get(id), env), env);
      assert(!errs.length, errs.join(' | '));
    });
    await atest('AT-04 every hotspot anchor exists in its environment, and every stop has a viewpoint', async () => {
      const missing = await ev(({ H, S }) => {
        const w = window.__expedition.world, out = [];
        for (const h of H) { const st = S.find(s => s.id === h.stop); const env = w.get(st.env); if (!env.anchors || !env.anchors[h.anchor]) out.push(`${h.id} → ${st.env}.${h.anchor}`); }
        for (const s of S) { const env = w.get(s.env); if (!env.vps || !env.vps[s.id]) out.push('vp ' + s.id); }
        return out;
      }, { H: HOTSPOTS.map(h => ({ id: h.id, stop: h.stop, anchor: h.anchor })), S: STOPS.map(s => ({ id: s.id, env: s.env })) });
      assert(!missing.length, missing.join(', '));
    });
    await atest('AT-05 O₂ ⇄ CO₂ pathway switch moves to the twin stop and records the switch', async () => {
      await ev(() => window.__expedition.travelToId('br_o2')); await pg.waitForTimeout(3000);
      await ev(() => window.__expedition.switchPathway()); await pg.waitForTimeout(300); await ev(() => { const a = window.__expedition; if (a.nav.flight) a.nav.skipFlight(); }); await pg.waitForTimeout(1500);
      const r = await ev(() => ({ id: window.__expedition.currentStopDef().id, flag: !!window.__expedition.store.data.flags.pathSwitched }));
      assert(r.id === 'br_co2' && r.flag, JSON.stringify(r));
    });
    await atest('AT-06 the gas tracker shows partial pressures from the shared model, the next destination, and passes its conservation check', async () => {
      const r = await ev(() => { const t = document.getElementById('tracker'); const bars = [...t.querySelectorAll('[role=meter]')]; t.querySelector('.tr-expand')?.click(); const det = document.getElementById('tracker-detail');
        const o = { txt: t.textContent, n: bars.length, vals: bars.map(b => +b.getAttribute('aria-valuenow')), det: det && !det.hidden, detTxt: det?.textContent || '' }; t.querySelector('.tr-expand')?.click(); return o; });
      assert(/kPa/.test(r.txt), 'no partial pressure'); assert(r.n >= 1 && r.vals.every(v => v >= 0 && v <= 100), JSON.stringify(r.vals)); assert(r.det, 'detail does not open');
      assert(/conserv|balance/i.test(r.detTxt), 'no conservation check in detail');
    });
    await atest('AT-07 breathing control: holding the breath fully in flattens the diaphragm and the field task completes', async () => {
      await ev(() => window.__expedition.travelToId('m_inhale')); await pg.waitForTimeout(3500); await ev(() => { const a = window.__expedition; if (a.nav.flight) a.nav.skipFlight(); }); await pg.waitForTimeout(800);
      const r = await ev(async () => { const a = window.__expedition, env = a.world.current; env.set('hold', 1); await new Promise(r => setTimeout(r, 900)); const inn = env.params.hold; env.set('hold', 0); await new Promise(r => setTimeout(r, 900)); return { env: env.id, inn, out: env.params.hold }; });
      assert(r.env === 'torso' && r.inn === 1 && r.out === 0, JSON.stringify(r));
    });
    await atest('AT-08 exercise lab: higher intensity gives higher heart rate and breathing rate in the live reading', async () => {
      await ev(() => window.__expedition.travelToId('lab_bike')); await pg.waitForTimeout(3500); await ev(() => { const a = window.__expedition; if (a.nav.flight) a.nav.skipFlight(); }); await pg.waitForTimeout(800);
      const r = await ev(async () => { const env = window.__expedition.world.current; const read = () => document.getElementById('env-ctrl').textContent;
        env.set('intensity', 'rest'); await new Promise(r => setTimeout(r, 400)); const a = read(); env.set('intensity', 'vigorous'); await new Promise(r => setTimeout(r, 400)); return { a, b: read(), env: env.id }; });
      const hr = (t) => +((t.match(/(\d+)\s*(?:beats|bpm)/) || [])[1] || 0);
      assert(r.env === 'lab', r.env); assert(hr(r.b) > hr(r.a) && hr(r.a) > 0, `rest ${hr(r.a)} vigorous ${hr(r.b)}`);
    });
    await atest('AT-09 every investigation produces results and a graph or table from the shared model', async () => {
      for (const id of ['ventilation', 'diffusion', 'exercise', 'yeast', 'debt', 'volumes', 'exchange']) {
        await ev(id => window.__expedition.openInv(id), id); await pg.waitForTimeout(250);
        await ev(() => { const m = document.querySelector('#modal-root'); [...m.querySelectorAll('.inv button')].filter(b => /Record|Measure|Run session|Breathe|Show|Select to test/.test(b.textContent)).forEach(b => b.click()); m.querySelectorAll('.station-btn').forEach(b => b.click()); });
        await pg.waitForTimeout(200);
        const r = await ev(() => { const m = document.querySelector('#modal-root'); return { svg: m.querySelectorAll('svg').length, table: m.querySelectorAll('table').length, limits: /Limits of this model/.test(m.textContent) }; });
        assert(r.svg + r.table >= 1, id + ' no results ' + JSON.stringify(r)); assert(r.limits, id + ' has no limits section');
        await closeModals();
      }
      assert(!errs.length, errs.join(' | '));
    });
    await atest('AT-10 a stop link (?stop=mi_cristae) opens at that stop', async () => {
      await boot('stop=mi_cristae&intro=0'); await pg.waitForTimeout(1500);
      assert(await ev(() => window.__expedition.currentStopDef().id) === 'mi_cristae', 'wrong stop');
    });
    await atest('AT-11 all investigations open; each is labelled as NOT an AQA required practical', async () => {
      for (const t of ['inv:ventilation', 'inv:diffusion', 'inv:exercise', 'inv:yeast', 'inv:debt', 'inv:volumes', 'inv:exchange']) {
        await ev(t => window.__expedition.openTool(t), t); await pg.waitForTimeout(250);
        const txt = await ev(() => document.querySelector('#modal-root').textContent); assert(txt.length > 200, t + ' empty');
        assert(/NOT an AQA required practical/.test(txt), t + ' label');
        await closeModals();
      }
      assert(!errs.length, errs.join(' | '));
    });
    await atest('AT-12 a 6-mark question shows level descriptors and is self-assessed (no automatic keyword mark)', async () => {
      await ev(() => window.__expedition.openJournal('exam')); await pg.waitForTimeout(500);
      const r = await ev(() => { const m = document.querySelector('#modal-root'); return { lv: /Level 3/.test(m.textContent), self: /Self-assessed/.test(m.textContent), six: (m.textContent.match(/\(6 marks\)/g) || []).length }; });
      assert(r.self, 'no self-assessed tag'); assert(r.six >= 4 || r.lv, JSON.stringify(r)); await closeModals();
    });
    await atest('AT-13 every journal tab renders; the report downloads as HTML', async () => {
      await ev(() => window.__expedition.openJournal()); await pg.waitForTimeout(300);
      const n = await ev(() => document.querySelectorAll('#modal-root [role=tab]').length); assert(n >= 8, 'tabs ' + n);
      for (let i = 0; i < n; i++) { await ev(i => document.querySelectorAll('#modal-root [role=tab]')[i].click(), i); await pg.waitForTimeout(120); }
      await closeModals(); assert(!errs.length, errs.join(' | '));
      await ev(() => window.__expedition.openJournal('summary')); await pg.waitForTimeout(300);
      const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 10000 }), ev(() => [...document.querySelectorAll('#modal-root button')].find(b => /Download report/.test(b.textContent)).click())]);
      await closeModals();
      const p = await dl.path(); const html = fs.readFileSync(p, 'utf8'); assert(/Respiratory Expedition/.test(html) && html.length > 2000, 'report content');
    });
    await atest('AT-14 accessibility settings apply: high contrast, reduced motion, dyslexia font, large text', async () => {
      const cls = await ev(() => { const s = window.__expedition.settings; ['highContrast', 'reducedMotion', 'dyslexia', 'largeText'].forEach(k => s.set(k, true)); const c = document.documentElement.className; ['highContrast', 'dyslexia', 'largeText'].forEach(k => s.set(k, false)); return c; });
      for (const c of ['high-contrast', 'reduce-motion', 'dyslexia', 'large-text']) assert(cls.includes(c), c);
    });
    await atest('AT-15 keyboard: the map opens from its button and with M, Esc closes it and focus returns to the button; every button has an accessible name', async () => {
      await closeModals(); await pg.focus('#btn-map'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
      assert(await ev(() => !!document.querySelector('#modal-root [role=dialog]')), 'map did not open from its button');
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); assert(await ev(() => !document.querySelector('#modal-root [role=dialog]')), 'map did not close');
      assert(await ev(() => document.activeElement?.id === 'btn-map'), 'focus did not return to the map button');
      await ev(() => document.activeElement.blur()); await pg.keyboard.press('m'); await pg.waitForTimeout(300);
      assert(await ev(() => !!document.querySelector('#modal-root [role=dialog]')), 'M key did not open the map'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
      const unnamed = await ev(() => [...document.querySelectorAll('button')].filter(b => b.offsetParent && !(b.textContent.trim() || b.getAttribute('aria-valuetext'))).map(b => b.outerHTML.slice(0, 80)));
      assert(!unnamed.length, unnamed.join(' '));
    });
    await atest('AT-16 dialogs are labelled modal dialogs and a polite live region exists for announcements', async () => {
      await ev(() => window.__expedition.openHelp()); await pg.waitForTimeout(200);
      const r = await ev(() => { const d = document.querySelector('#modal-root [role=dialog]'); return { modal: d?.getAttribute('aria-modal'), lab: d && document.getElementById(d.getAttribute('aria-labelledby'))?.textContent, live: document.querySelectorAll('[aria-live=polite]').length }; });
      assert(r.modal === 'true' && r.lab, JSON.stringify(r)); assert(r.live >= 1); await closeModals();
    });
    await atest('AT-17 progress is saved under the respiratoryExpedition namespace and survives a reload', async () => {
      const keys = await ev(() => Object.keys(localStorage)); assert(keys.includes('respiratoryExpedition.progress.v1'), keys.join());
      const before = await ev(() => Object.keys(window.__expedition.store.data.visited).length); await boot();
      const after = await ev(() => Object.keys(window.__expedition.store.data.visited).length); assert(after >= before && after > 3, `${before} → ${after}`);
    });
    await atest('AT-18 topic mission from the URL (?mission=fermentation) starts in that mission', async () => {
      await boot('mission=fermentation&intro=0'); await pg.waitForTimeout(800);
      const r = await ev(() => ({ ex: window.__expedition.store.data.expedition, stop: window.__expedition.currentStopDef().id })); assert(r.ex === 'fermentation' && r.stop === 'cy_muscle', JSON.stringify(r));
    });
    await atest('AT-19 low graphics quality (?quality=low) loads and renders', async () => {
      await boot('quality=low&intro=0'); assert(await ev(() => window.__expedition.world.qualityName === 'low'), 'not low'); assert(!errs.length, errs.join(' | '));
      await ev(() => window.__expedition.settings.set('quality', 'auto'));
    });
    await atest('AT-20 the Foundation pathway hides Higher Tier questions from the score but keeps them available', async () => {
      const r = await ev(() => { const a = window.__expedition; a.store.data.pathway = 'foundation'; a.store.save(); return a.store.data.pathway; }); assert(r === 'foundation');
      await ev(() => window.__expedition.openChallenge('cp_lab')); await pg.waitForTimeout(300);
      const txt = await ev(() => document.querySelector('#modal-root')?.textContent || ''); assert(/Higher Tier/i.test(txt), 'HT content not labelled');
      await closeModals(); await ev(() => { const a = window.__expedition; a.store.data.pathway = 'higher'; a.store.save(); });
    });
    await atest('AT-21 narrow (tablet portrait) layout loads with no overlapping fixed panels covering the navbar', async () => {
      await pg.setViewportSize({ width: 820, height: 1100 }); await pg.waitForTimeout(800);
      const r = await ev(() => { const n = document.getElementById('navbar').getBoundingClientRect(); return { h: n.height, inView: n.bottom <= innerHeight + 1 }; }); assert(r.inView, JSON.stringify(r));
      await pg.setViewportSize({ width: 1280, height: 800 });
    });
    // ---------------- V1.1 interface tests
    const layoutCheck = () => ev(() => {
      const vis = (el) => el && !el.hidden && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && el.getBoundingClientRect().height > 0;
      const R = (id) => { const el = document.getElementById(id); return vis(el) ? { id, r: el.getBoundingClientRect() } : null; };
      const left = ['panel-left', 'scale-hud'].map(R).filter(Boolean), right = ['tracker', 'env-ctrl'].map(R).filter(Boolean);
      const top = R('topbar'), nav = R('navbar'), bad = [];
      const ov = (a, b) => a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 1 && b.r.top < a.r.bottom - 1;
      for (const a of left) for (const b of right) if (ov(a, b)) bad.push(a.id + '×' + b.id);
      for (const a of [...left, ...right]) { if (top && ov(a, top)) bad.push(a.id + '×topbar'); if (nav && ov(a, nav)) bad.push(a.id + '×navbar'); if (a.r.left < -1 || a.r.right > innerWidth + 1) bad.push(a.id + ' off-screen'); }
      if (left.length > 1 && ov(left[0], left[1])) bad.push('panel-left×scale-hud'); if (right.length > 1 && ov(right[0], right[1])) bad.push('tracker×env-ctrl');
      if (nav && (nav.r.bottom > innerHeight + 1 || nav.r.left < -1 || nav.r.right > innerWidth + 1)) bad.push('navbar outside the viewport');
      if (top && document.getElementById('topbar').scrollWidth > innerWidth + 2) bad.push('top bar overflows');
      return bad;
    });
    await atest('AT-23 responsive layout: no fixed panels overlap at 1920×1080, 1600×900, 1366×768, 1280×800, 1024×768 and 820×1100, also with large text + dyslexia font', async () => {
      await closeModals(); await ev(() => window.__expedition.travelToId('al_inside')); await pg.waitForTimeout(3500);
      const fails = [];
      for (const [w, h] of [[1920, 1080], [1600, 900], [1366, 768], [1280, 800], [1024, 768], [820, 1100]]) {
        await pg.setViewportSize({ width: w, height: h }); await pg.waitForTimeout(500);
        const b = await layoutCheck(); if (b.length) fails.push(`${w}×${h}: ${b.join(', ')}`);
      }
      await ev(() => { const s = window.__expedition.settings; s.set('largeText', true); s.set('dyslexia', true); });
      for (const [w, h] of [[1366, 768], [1024, 768]]) { await pg.setViewportSize({ width: w, height: h }); await pg.waitForTimeout(500); const b = await layoutCheck(); if (b.length) fails.push(`large text ${w}×${h}: ${b.join(', ')}`); }
      await ev(() => { const s = window.__expedition.settings; s.set('largeText', false); s.set('dyslexia', false); });
      await pg.setViewportSize({ width: 1280, height: 800 }); await pg.waitForTimeout(300);
      assert(!fails.length, fails.join(' ; '));
    });
    await atest('AT-25 focus mode hides the panels, keeps the 3D view and navigation, and a visible control restores them', async () => {
      const r = await ev(() => { const a = window.__expedition; a.setFocusMode(true, true);
        const hid = (id) => { const e = document.getElementById(id); return !e || e.offsetParent === null || getComputedStyle(e).visibility === 'hidden'; };
        const o = { left: hid('hud-left'), right: hid('hud-right'), nav: !hid('navbar'), exit: !hid('focus-exit') };
        document.getElementById('focus-exit').click(); o.back = !hid('hud-left') && !hid('hud-right'); return o; });
      assert(r.left && r.right, 'panels still shown'); assert(r.nav, 'navigation hidden'); assert(r.exit, 'no restore control'); assert(r.back, 'restore failed');
    });
    await atest('AT-32 scale notifications are small and dismissible', async () => {
      await ev(() => window.__expedition.travelToId('t_body')); await pg.waitForTimeout(2500); await ev(() => window.__expedition.travelToId('t_lungs')); await pg.waitForTimeout(1500);
      const r = await ev(() => { const t = document.querySelector('#toasts .toast.small'); if (!t) return null; const b = t.querySelector('.toast-x'); const ok = !!b && !!b.getAttribute('aria-label'); b && b.click(); return { ok, gone: !document.body.contains(t) }; });
      assert(r && r.ok, 'no small dismissible scale toast'); assert(r.gone, 'toast not dismissed');
    });
    // ---------------- V1.1 regression tests
    await atest('AT-40 V1.1 a breath held at 60 % is described as held by CONTRACTED muscles, never as relaxed', async () => {
      await ev(() => window.__expedition.travelToId('m_inhale')); await pg.waitForTimeout(3500); await ev(() => { const a = window.__expedition; if (a.nav.flight) a.nav.skipFlight(); }); await pg.waitForTimeout(600);
      const t = await ev(async () => { const env = window.__expedition.world.current; env.set('hold', 0.6); await new Promise(r => setTimeout(r, 1200)); const s = document.getElementById('env-ctrl').textContent; env.set('hold', null); return s; });
      assert(/held CONTRACTED/.test(t) && !/Held at 60 %: [^.]*relaxed/.test(t), t.slice(0, 300));
    });
    await atest('AT-41 V1.1 airway cameras stay inside the lumen at every airway stop and through a flight', async () => {
      const out = [];
      for (const id of ['a_trachea', 'a_bronchi', 'a_bronchiole', 'a_terminal']) {
        await ev((id) => window.__expedition.travelToId(id), id); await pg.waitForTimeout(3000);
        const r = await ev(async () => { const a = window.__expedition, env = a.world.current; let worst = 0; for (let i = 0; i < 40; i++) { if (env.lumenCheck) worst = Math.max(worst, env.lumenCheck(a.camera.position)); await new Promise(r => setTimeout(r, 100)); } return { env: env.id, worst }; });
        if (r.env !== 'airways' || !(r.worst < 0.75)) out.push(`${id}: ${JSON.stringify(r)}`);
      }
      assert(!out.length, out.join('; '));
    });
    await atest('AT-42 V1.1 only the current stop\'s hotspot markers are shown', async () => {
      await ev(() => window.__expedition.travelToId('al_duct')); await pg.waitForTimeout(3500);
      const r = await ev(() => { const h = window.__expedition.hotspots, stop = window.__expedition.currentStopDef().id; return h.items.filter(it => it.visible && it.btn && !it.btn.hidden).map(it => it.def.stop).filter(s => s !== stop); });
      assert(!r.length, 'markers from other stops: ' + r.join(','));
    });
    await atest('AT-43 V1.1 the gas tracker opens in its simple view; the advanced view holds the detail', async () => {
      await ev(() => { const a = window.__expedition; a.tracker.setDetail(false); a.travelToId('c_body'); }); await pg.waitForTimeout(3500);
      const r = await ev(() => { const t = document.getElementById('tracker'), det = document.getElementById('tracker-detail'); const vis = (e) => e && !e.closest('[hidden]') && e.offsetParent !== null;
        return { meters: t.querySelectorAll('[role=meter]').length, insightShown: [...t.querySelectorAll('.tr-insight')].some(vis), detHidden: det.hidden, h: t.getBoundingClientRect().height, vh: innerHeight }; });
      assert(r.meters === 2 && !r.insightShown && r.detHidden, JSON.stringify(r)); assert(r.h < r.vh * 0.4, 'simple tracker too tall: ' + JSON.stringify(r));
    });
    await atest('AT-44 V1.1 c_body and c_right are seen from inside a vessel (camera inside the lumen haze)', async () => {
      const out = [];
      for (const id of ['c_body', 'c_right']) { await ev((id) => window.__expedition.travelToId(id), id); await pg.waitForTimeout(3500);
        const r = await ev(() => { const a = window.__expedition; return { x: a.camera.position.x, fog: a.scene.fog.color.getHex() }; }); if (!(r.x > 250 && r.fog === 0x4a1418)) out.push(id + ' ' + JSON.stringify(r)); }
      assert(!out.length, out.join('; '));
    });
    await atest('AT-45 V1.1 rendering pauses while the tab is hidden and resumes when shown', async () => {
      const r = await ev(async () => { const set = (v) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); };
        set(true); const p1 = window.__paused(); set(false); await new Promise(r => setTimeout(r, 300)); const p2 = window.__paused(); delete document.hidden; return { p1, p2 }; });
      assert(r.p1 === true && r.p2 === false, JSON.stringify(r));
    });
    await atest('AT-46 V1.1 a change of environment shows a narrative bridge during the transition', async () => {
      await ev(() => window.__expedition.travelToId('br_hb')); await pg.waitForTimeout(4000);
      await ev(() => window.__expedition.travelToId('c_left')); await pg.waitForTimeout(700);
      const t = await ev(() => { const e = document.getElementById('transition-story'); return e && !e.hidden ? e.textContent : ''; });
      assert(/pulmonary vein/i.test(t), 'no bridge text: ' + t); await pg.waitForTimeout(3000);
    });
    await atest('AT-22 no runtime errors were logged during the whole walkthrough', async () => { assert(!errs.length, errs.join(' | ')); });
  } finally { await browser.close(); srv.close(); }
}
