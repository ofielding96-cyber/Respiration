import * as THREE from 'three';
import { makeEnv, vp } from '../envkit.js';
import { bioMat } from '../materials.js';
import { V, rng } from '../parts.js';
import { curve, flowAlong } from '../kit.js';
import { SDFGrid, smin, sdRoundCone, relaxInterior, filterTris, sampleSparse } from '../lib/sdf.js';
import { applyLook } from '../lib/lighting.js';

// Version 1.1: the airways are seen from INSIDE, as in a bronchoscopy. The lumen of the whole followed route (and the
// openings of the side branches) is one signed-distance surface, so every junction is smooth and every branch is
// connected; the camera flies along the centre line and cannot leave the lumen. Inner-surface detail comes from the
// wall structure: pale horseshoe ridges where C-shaped cartilage rings lie under the lining of the trachea and main
// bronchi, a flat, redder back wall (trachealis muscle), irregular plates in smaller bronchi, and longitudinal folds
// with faint circular bands of smooth muscle in the bronchioles. The route ends in a respiratory bronchiole whose wall
// carries the first alveoli, leading into the alveolar duct of the next scene.
//
// The bronchial tree (1 unit ≈ 1 mm; ILLUSTRATIVE – about 10 generations are drawn instead of the real ~23, so each
// step shrinks more than in a real lung). Every branch is connected to its parent and splits into two narrower
// branches; the branching plane turns 90° at each generation, as in real lungs. The right main bronchus is shorter,
// wider and steeper than the left. Supporting tissue changes along the tree:
//   trachea + main bronchi: C-shaped cartilage rings, open at the back (trachealis smooth muscle closes the gap)
//   smaller bronchi: irregular cartilage plates
//   bronchioles: no cartilage; rings of smooth muscle
// Branches that are not followed end in small clusters of alveoli; the followed path ends in an alveolar duct.

const Y = V(0, 1, 0);
const rot = (v, axis, a) => v.clone().applyAxisAngle(axis, a);

export function buildAirways(ctx) {
  const { low } = ctx, rand = rng(23);
  const look0 = applyLook(new THREE.Group(), 'airway');
  const env = makeEnv('airways', { unitUm: null, radius: 260, fog: look0.fog, headlamp: look0.headlamp, params: { flow: 'breathing' } });
  const G = env.group;
  applyLook(G, 'airway', { keyPos: [0, 80, 30] });
  const MAXG = 9, branches = [];
  // ------------------------------------------------------------ grow the tree
  function grow(b) {
    branches.push(b);
    b.end = b.start.clone().addScaledVector(b.dir, b.len);
    const more = b.g < MAXG && b.path; // seen from inside, only the followed route divides further; side branches lead off into the haze
    if (!more) { b.leaf = true; return; }
    const kids = [];
    for (const k of [0, 1]) {
      let ang, rr;
      if (b.g === 0) { ang = k === 0 ? 0.42 : -0.78; rr = k === 0 ? 0.78 : 0.68; } // right (−x): steeper and wider; left: more horizontal
      else { ang = (k === 0 ? 1 : -1) * (0.5 + rand() * 0.18); rr = 0.76 + rand() * 0.05; }
      const dir = rot(b.dir, b.plane, ang * (b.g === 0 ? -1 : 1)).normalize();
      if (dir.y > 0.2) dir.y = 0.2, dir.normalize(); // the tree spreads downwards and outwards, never back up the trachea
      const r = b.r * rr, len = b.g === 0 ? (k === 0 ? 24 : 42) : Math.max(4.5, r * 5.2 * (0.85 + rand() * 0.3));
      const path = b.path && k === 0, rem = b.path || b.g < 2 ? 2 : b.rem - 1;
      kids.push({ g: b.g + 1, start: b.end.clone().addScaledVector(b.dir, -b.r * 0.35), dir, r, len, plane: rot(b.plane, dir, Math.PI / 2).normalize(), path, rem, parent: b });
    }
    b.kids = kids; kids.forEach(grow);
  }
  grow({ g: 0, start: V(0, 60, 0), dir: V(0, -1, 0), r: 9, len: 58, plane: V(0, 0, 1), path: true, rem: 0 });


  // ------------------------------------------------------------ lumen primitives (round cones along each branch)
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const type = (b) => b.g === 0 ? 'trachea' : b.g === 1 ? 'main' : b.g <= 3 ? 'bronchus' : 'bronchiole';
  const cones = [];
  const addCone = (a, b, ra, rb, ty, s0, br, ref) => {
    const ax = b.clone().sub(a), len = ax.length(); ax.normalize();
    const e1 = ref.clone().addScaledVector(ax, -ref.dot(ax)); if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0).addScaledVector(ax, -ax.x); e1.normalize();
    const e2 = V().crossVectors(ax, e1);
    const rmax = Math.max(ra, rb);
    cones.push({ a, b, ra, rb, len, ax, e1, e2, ty, s0, br, rmax, k: ty === 'trachea' || ty === 'main' ? 0.6 : Math.max(0.05, rmax * 0.14), band: rmax >= 3 ? 0 : rmax >= 0.9 ? 1 : 2 });
  };
  const BACK = V(0, 0, -1);
  for (const b of branches) {
    const mid = b.start.clone().lerp(b.end, 0.5).addScaledVector(b.plane, b.len * 0.03);
    b.curve = curve([b.start, mid, b.end]);
    const r0 = b.parent ? Math.min(b.parent.r * 0.92, b.r * 1.12) : b.r;
    let end = b.end, rEnd = b.r;
    if (b.leaf && !b.path) { end = b.start.clone().addScaledVector(b.dir, Math.min(b.len * 1.6, b.r * 5)); rEnd = b.r * 0.7; } // side branches run on, out of sight
    const n = b.g <= 1 ? 6 : 3, ty = type(b), ref = b.g <= 1 ? BACK : b.plane;
    let prev = b.start, s = 0;
    for (let i = 1; i <= n; i++) {
      const u = i / n, P = (end === b.end ? b.curve.getPointAt(u) : b.start.clone().lerp(end, u));
      const ra = i === 1 ? r0 : b.r + (rEnd - b.r) * ((i - 1) / n), rb = b.r + (rEnd - b.r) * u;
      addCone(prev, P, ra, rb, ty, s, b, ref); s += prev.distanceTo(P); prev = P;
    }
  }
  // the followed route ends: terminal bronchiole → respiratory bronchiole (first alveoli in its wall) → alveolar duct
  const term = branches.find(b => b.path && b.g === MAXG);
  const tr = term.r, rbStart = term.end.clone(), rbEnd = rbStart.clone().addScaledVector(term.dir, tr * 7).addScaledVector(term.plane, tr * 0.6);
  const ductEnd = rbEnd.clone().addScaledVector(term.dir, tr * 9).addScaledVector(term.plane, -tr * 0.4);
  addCone(rbStart, rbEnd, tr, tr * 0.95, 'resp', 0, term, term.plane);
  addCone(rbEnd, ductEnd, tr * 0.95, tr * 0.95, 'duct', 0, term, term.plane);
  const alvBuds = [];
  { const T = term.dir, N = term.plane.clone(), B = V().crossVectors(T, N);
    const bud = (c, u, ang, rr, out) => { const p = c.a.clone().lerp(c.b, u), dir = N.clone().multiplyScalar(Math.cos(ang)).addScaledVector(B, Math.sin(ang)); p.addScaledVector(dir, tr * out); alvBuds.push(p); cones.push({ a: p, b: p, ra: rr, rb: rr, len: 0, ax: T, e1: N, e2: B, ty: 'alv', s0: 0, br: term, rmax: rr, k: tr * 0.12, band: 2 }); };
    const cR = cones[cones.length - 2], cD = cones[cones.length - 1];
    [[0.3, 0.4], [0.55, 2.6], [0.8, 4.3], [0.9, 1.3]].forEach(([u, a]) => bud(cR, u, a, tr * 0.62, 1.15)); // respiratory bronchiole: a few alveoli
    for (let i = 0; i < (low ? 12 : 16); i++) bud(cD, 0.06 + 0.94 * (i + 0.5) / (low ? 12 : 16), i * 2.4 + rand() * 0.6, tr * (0.72 + rand() * 0.12), 1.42); // duct: lined with alveoli
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const p = ductEnd.clone().addScaledVector(T, tr * 0.9).addScaledVector(N, Math.cos(a) * tr * 0.9).addScaledVector(B, Math.sin(a) * tr * 0.9); alvBuds.push(p); cones.push({ a: p, b: p, ra: tr * 0.8, rb: tr * 0.8, len: 0, ax: T, e1: N, e2: B, ty: 'alv', s0: 0, br: term, rmax: tr * 0.8, k: tr * 0.12, band: 2 }); } // alveolar sac at the end
  }

  // ------------------------------------------------------------ lumen field with wall detail
  const W = V();
  function local(c, x, y, z) {
    W.set(x - c.a.x, y - c.a.y, z - c.a.z);
    const h = c.len > 0 ? Math.max(0, Math.min(1, W.dot(c.ax) / c.len)) : 0;
    const qx = W.x - c.ax.x * h * c.len, qy = W.y - c.ax.y * h * c.len, qz = W.z - c.ax.z * h * c.len;
    const p1 = qx * c.e1.x + qy * c.e1.y + qz * c.e1.z, p2 = qx * c.e2.x + qy * c.e2.y + qz * c.e2.z;
    return { along: c.s0 + h * c.len, th: Math.atan2(p2, p1), r: c.ra + (c.rb - c.ra) * h };
  }
  /** lumen field of one primitive (negative inside the lumen); positive m narrows the lumen (ridges, folds) */
  function detail(c, L) {
    const r = L.r, cs = Math.cos(L.th);
    if (c.ty === 'trachea' || c.ty === 'main') {
      const P = c.ty === 'trachea' ? 3.4 : 2.6, ph = (L.along / P) % 1, ridge = Math.exp(-(((ph - 0.5) / 0.16) ** 2)), am = smooth(0.4, -0.15, cs);
      const back = Math.max(0, cs);
      return { m: r * (0.05 * ridge * am + 0.12 * back ** 3 + 0.014 * Math.cos(18 * L.th) * back * back), ridge: ridge * am, back };
    }
    if (c.ty === 'bronchus') { const pl = Math.max(0, Math.sin(L.along * 1.7 / r * 2 + 2.3 * L.th) * Math.sin(L.along * 0.9 / r * 2 - 1.7 * L.th + 1.3)); return { m: r * 0.035 * pl, ridge: pl, back: 0 }; }
    if (c.ty === 'bronchiole') { const f = (0.5 + 0.5 * Math.cos(8 * L.th + 0.25 * L.along / r)) ** 2; return { m: r * 0.075 * f, ridge: f, back: 0 }; }
    return { m: 0, ridge: 0, back: 0 };
  }
  function coneField(c, x, y, z) {
    const base = c.len > 0 ? sdRoundCone(x, y, z, c.a, c.b, c.ra, c.rb) : Math.hypot(x - c.a.x, y - c.a.y, z - c.a.z) - c.ra;
    if (base > c.rmax * 0.3 || base < -c.rmax * 0.5 || c.ty === 'alv' || c.ty === 'duct' || c.ty === 'resp') return base;
    return base + detail(c, local(c, x, y, z)).m;
  }

  // ------------------------------------------------------------ mesh the inner surface in three resolution bands
  const H = low ? [0.5, 0.2, 0.075] : [0.36, 0.14, 0.052];
  const COL = { trachea: new THREE.Color(0xeab4ac), main: new THREE.Color(0xe8aca6), bronchus: new THREE.Color(0xe6a6a2), bronchiole: new THREE.Color(0xe39ea2), resp: new THREE.Color(0xeaa8ae), duct: new THREE.Color(0xeeb6ba), alv: new THREE.Color(0xf0c0c4) };
  const cart = new THREE.Color(0xf6e2da), trm = new THREE.Color(0xc06a6e), smc = new THREE.Color(0xc6707a), cc = new THREE.Color();
  const nearest = (list, x, y, z) => { let best = null, bd = Infinity; for (const c of list) { const d = c.len > 0 ? sdRoundCone(x, y, z, c.a, c.b, c.ra, c.rb) : Math.hypot(x - c.a.x, y - c.a.y, z - c.a.z) - c.ra; if (d < bd) { bd = d; best = c; } } return best; };
  const geos = [];
  for (let B = 0; B < 3; B++) {
    const h = H[B], span = 40 * h, mine = cones.filter(c => c.band === B); if (!mine.length) continue;
    const pad = (c) => c.rmax + c.k + 3 * h;
    const lo = V(Infinity, Infinity, Infinity), hi = V(-Infinity, -Infinity, -Infinity);
    mine.forEach(c => { const p = pad(c); lo.min(c.a.clone().subScalar(p)).min(c.b.clone().subScalar(p)); hi.max(c.a.clone().addScalar(p)).max(c.b.clone().addScalar(p)); });
    const bbs = cones.map(c => { const p = pad(c); return [Math.min(c.a.x, c.b.x) - p, Math.min(c.a.y, c.b.y) - p, Math.min(c.a.z, c.b.z) - p, Math.max(c.a.x, c.b.x) + p, Math.max(c.a.y, c.b.y) + p, Math.max(c.a.z, c.b.z) + p]; });
    const nX = Math.ceil((hi.x - lo.x) / span), nY = Math.ceil((hi.y - lo.y) / span), nZ = Math.ceil((hi.z - lo.z) / span);
    for (let cz = 0; cz < nZ; cz++) for (let cy = 0; cy < nY; cy++) for (let cx = 0; cx < nX; cx++) {
      const clo = V(lo.x + cx * span - h, lo.y + cy * span - h, lo.z + cz * span - h), chi = clo.clone().addScalar(span + 2 * h);
      const here = []; let own = false;
      cones.forEach((c, i) => { const q = bbs[i]; if (q[3] >= clo.x && q[0] <= chi.x && q[4] >= clo.y && q[1] <= chi.y && q[5] >= clo.z && q[2] <= chi.z) { here.push(c); if (c.band === B) own = true; } });
      if (!own) continue;
      // skip chunks wholly inside the lumen or wholly inside the (unmeshed) solid
      const ctr = clo.clone().add(chi).multiplyScalar(0.5), half = (span + 2 * h) * 0.87;
      const bd = here.map(c => c.len > 0 ? sdRoundCone(ctr.x, ctr.y, ctr.z, c.a, c.b, c.ra, c.rb) : ctr.distanceTo(c.a) - c.ra);
      if (bd.some(d => d < -half * 1.15) || bd.every((d, i) => d > half + here[i].k + here[i].rmax * 0.15)) continue;
      // solid = everything outside the lumen (sign flipped), sampled densely only near the wall
      const g = sampleSparse(new SDFGrid(clo, chi, h), (x, y, z) => { let d = 1e3; for (const c of here) d = smin(d, coneField(c, x, y, z), c.k); return -d; });
      const geo = g.mesh({ smooth: 0, colour: (x, y, z) => {
        const c = nearest(here, x, y, z); cc.copy(COL[c.ty]);
        if (c.ty === 'trachea' || c.ty === 'main' || c.ty === 'bronchus' || c.ty === 'bronchiole') {
          const L = local(c, x, y, z), d = detail(c, L);
          if (c.ty === 'bronchiole') { cc.multiplyScalar(0.9 + 0.1 * (1 - d.ridge)); cc.lerp(smc, 0.22 * (0.5 + 0.5 * Math.cos(2 * Math.PI * L.along / (L.r * 1.3))) ** 4); }
          else { cc.lerp(cart, 0.75 * d.ridge); cc.lerp(trm, 0.55 * d.back * d.back); }
        }
        return [cc.r, cc.g, cc.b];
      } });
      if (!geo.index.count) continue;
      relaxInterior(geo, clo, chi, h, 1);
      filterTris(geo, (x, y, z) => nearest(here, x, y, z).band === B);
      if (geo.index.count) geos.push(geo);
    }
  }
  const wallM = bioMat({ color: 0xffffff, vertexColors: true, roughness: 0.34, mottle: 0.22, mottleScale: 0.8, rimStrength: 0.12, rim: 0xffe0dc });
  const wall = new THREE.Group(); G.add(wall);
  geos.forEach(g => { const m = new THREE.Mesh(g, wallM); m.userData.pick = 'airway lining'; wall.add(m); });
  // the picked name depends on where the wall was clicked: name each mesh after the airway type around its centre
  const PICKS = { trachea: 'trachea', main: 'bronchus (bronchi)', bronchus: 'bronchus (bronchi)', bronchiole: 'bronchiole', resp: 'respiratory bronchiole', duct: 'alveolar duct', alv: 'alveoli' };
  wall.children.forEach(m => { m.geometry.computeBoundingSphere(); const c = m.geometry.boundingSphere.center, n = nearest(cones, c.x, c.y, c.z); m.userData.pick = PICKS[n.ty] || 'airway lining'; });

  // ------------------------------------------------------------ centre line of the followed route (camera flights, bounds, air)
  const pathBranches = branches.filter(b => b.path);
  const pathPts = [V(0, 58, 0)];
  pathBranches.forEach(b => { for (let i = 1; i <= 3; i++) pathPts.push(b.curve.getPointAt(i / 3)); });
  pathPts.push(rbStart.clone().lerp(rbEnd, 0.5), rbEnd, ductEnd);
  const pathC = new THREE.CatmullRomCurve3(pathPts, false, 'centripetal');
  const NS = 600, samp = [];
  for (let i = 0; i <= NS; i++) { const u = i / NS, p = pathC.getPointAt(u), c = nearest(cones.filter(q => q.ty !== 'alv'), p.x, p.y, p.z); samp.push({ u, p, r: c ? (c.len > 0 ? local(c, p.x, p.y, p.z).r : c.ra) : 1 }); }
  const nearestS = (p) => { let best = samp[0], bd = Infinity; for (const s of samp) { const d = s.p.distanceToSquared(p); if (d < bd) { bd = d; best = s; } } return best; };
  env.bounds = (p) => { const s = nearestS(p), d = p.clone().sub(s.p), m = s.r * 0.62; if (d.length() > m) p.copy(s.p).add(d.setLength(m)); };
  // haze and headlamp scale with the airway: a long view down the trachea, a short one in a bronchiole
  env.live = (cam, fog, lamp) => { const s = nearestS(cam); fog.density = 0.095 / s.r; lamp.intensity = 1.9; lamp.distance = s.r * 12; lamp.decay = 1.0; env.hsRange = s.r * 14; };
  env.lumenCheck = (p) => { const s = nearestS(p); return p.distanceTo(s.p) / s.r; }; // for tests: 0 = centre line, 1 = wall
  // flights between stops follow the centre line
  const uOf = (p) => nearestS(p).u;
  env.route = (fromPos, toPos) => {
    const u0 = uOf(fromPos), u1 = uOf(toPos); if (Math.abs(u1 - u0) < 0.01) return null;
    const pts = [fromPos.clone()]; const n = Math.max(4, Math.round(Math.abs(u1 - u0) * 60));
    for (let i = 1; i < n; i++) pts.push(pathC.getPointAt(u0 + (u1 - u0) * i / n));
    pts.push(toPos.clone()); return new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  };

  // ------------------------------------------------------------ air moving in and out (illustrative symbols)
  const airBig = flowAlong(curve([V(0, 56, 0), V(0, 30, 0), V(0, 6, 0)]), { types: [{ id: 'o2', n: low ? 6 : 10, size: 0.75 }, { id: 'n2', n: low ? 18 : 34, size: 0.65 }], radius: 4.5, speed: 0.03, rand });
  const b4 = pathBranches.find(b => b.g === 4), u4 = uOf(b4.start);
  const smallPts = []; for (let i = 0; i <= 40; i++) smallPts.push(pathC.getPointAt(u4 + (1 - u4) * i / 40));
  const airSmall = flowAlong(new THREE.CatmullRomCurve3(smallPts), { types: [{ id: 'o2', n: low ? 8 : 16, size: 0.1 }, { id: 'n2', n: low ? 20 : 44, size: 0.09 }], radius: 0.22, speed: 0.012, rand });
  G.add(airBig.group, airSmall.group);
  let t = 0;
  env.updaters.push((dt) => {
    t += dt; const f = Math.sin(t * Math.PI * 2 / 5); // one breath every 5 s: air in, then out
    airBig.speed = 0.045 * f; airSmall.speed = 0.012 * f; airBig.update(dt); airSmall.update(dt);
  });

  // ------------------------------------------------------------ viewpoints and anchors (all inside the lumen)
  const br = (g) => pathBranches.find(b => b.g === g);
  const onWall = (b, u, ang, f = 0.82) => { const c = cones.find(q => q.br === b) || cones[0]; const p = b.curve.getPointAt(u); const d = c.e1.clone().multiplyScalar(Math.cos(ang)).addScaledVector(c.e2, Math.sin(ang)); return p.addScaledVector(d, b.r * f); };
  // carina: first point below the trachea that is outside the lumen, on the centre line
  let carY = 4; for (let y = 6; y > -15; y -= 0.05) { let d = Infinity; for (const c of cones) if (c.band === 0) d = smin(d, coneField(c, 0, y, 0), c.k); if (d > 0) { carY = y; break; } }
  const b0 = br(0), b1 = br(1), b5 = br(5);
  env.vps = {
    a_trachea: vp([0, 52, -3.2], [0, 22, 2.2]),
    a_bronchi: vp([0, 15, 2.8], [0, carY - 1, -0.3]),
    a_bronchiole: { pos: b5.curve.getPointAt(0.08).addScaledVector(b5.plane, b5.r * 0.25), look: b5.curve.getPointAt(1) },
    a_terminal: { pos: term.curve.getPointAt(0.12), look: rbEnd.clone().lerp(ductEnd, 0.35) }
  };
  env.anchors = {
    trachea: V(0, 40, 6), rings: onWall(b0, 0.42, Math.PI * 0.85, 0.86), trachealis: onWall(b0, 0.55, 0, 0.8), carina: V(0, carY + 0.7, 0),
    bronchus: b1.curve.getPointAt(0.35), plates: onWall(br(2), 0.5, 1.2), bronchiole: onWall(b5, 0.55, 1.0), muscle: onWall(b5, 0.62, 2.4, 0.78),
    terminal: onWall(term, 0.75, 1.6, 0.72), duct: rbEnd.clone().lerp(ductEnd, 0.5).addScaledVector(term.plane, tr * 0.5), alveoli: alvBuds[2].clone()
  };
  void b0;
  env.stats = { generations: MAXG + 1, branches: branches.length, primitives: cones.length, meshes: geos.length };
  return env;
}
