// Performance figures per environment: node tests/visual/perf.mjs [high|low]
// Reports triangles, draw calls, geometries and textures from renderer.info at each environment's first stop, the time
// to build each environment on first visit, and the mean frame time over 3 s. Uses the BUILT app with software WebGL
// (SwiftShader) unless a GPU is available, so frame times are a worst case, not what a pupil's device will show.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { chromium } = createRequire(ROOT + '/')('playwright');
const Q = process.argv[2] || 'high';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
await new Promise(r => srv.listen(0, r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1366, height: 768 } });
const t0 = Date.now();
await pg.goto(`http://localhost:${srv.address().port}/index.html?intro=0&quality=${Q}`);
await pg.waitForFunction(() => window.__expedition && window.__expedition.world.current, null, { timeout: 180000 });
const boot = Date.now() - t0;
const { STOPS } = await import(path.join(ROOT, 'src/content/stops.js'));
const envs = []; const seen = new Set(); for (const s of STOPS) if (!seen.has(s.env)) { seen.add(s.env); envs.push([s.env, s.id]); }
const rows = [];
for (const [env, stop] of envs) {
  const r = await pg.evaluate(async ({ env, stop }) => {
    const a = window.__expedition, built = !!a.world.get?.(env) && a.world.current?.id === env;
    const t = performance.now(); a.travelToId(stop);
    for (let i = 0; i < 200 && a.world.current?.id !== env; i++) await new Promise(r => setTimeout(r, 50));
    const build = performance.now() - t;
    if (a.nav.flight) a.nav.skipFlight();
    await new Promise(r => setTimeout(r, 1500));
    let n = 0; const t1 = performance.now(); await new Promise(res => { const f = () => { n++; if (performance.now() - t1 < 3000) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
    const ms = (performance.now() - t1) / n, info = a.renderer.info;
    return { build: Math.round(build), ms: +ms.toFixed(1), tris: info.render.triangles, calls: info.render.calls, geo: info.memory.geometries, tex: info.memory.textures };
  }, { env, stop });
  rows.push({ env, stop, ...r }); console.log(env, JSON.stringify(r));
}
const heap = await pg.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null);
console.log(JSON.stringify({ quality: Q, bootMs: boot, heapMB: heap, rows }));
await b.close(); srv.close();
