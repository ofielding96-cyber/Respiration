import * as THREE from 'three';
import { makeEnv, vp } from '../envkit.js';
import { applyLook } from '../lib/lighting.js';
import { bioMat } from '../materials.js';
import { V, blobGeo, rng } from '../parts.js';
import { randomWalkers, labelSprite, rbcColour } from '../kit.js';
import { hbSaturation, NORMAL_EXCHANGE } from '../../sim/respiration.js';

// The gas-exchange barrier in cross-section (ILLUSTRATIVE scale: layers drawn about 20× thicker than real, molecules as
// enlarged SYMBOLS – the real barrier is about 0.5 µm thick). From the air (left, −x) to the blood (right, +x):
//   moist lining fluid (with surfactant) → type I alveolar cell → shared basement membrane → capillary endothelial cell
//   → plasma → red blood cell membrane → haemoglobin inside the red blood cell.
// Every particle moves RANDOMLY in all directions; oxygen has a slight bias towards the blood only because there are
// more oxygen molecules on the air side (net movement down the concentration gradient). Crossings of the barrier are
// counted both ways. In the red blood cell oxygen BINDS to haemoglobin (4 sites per molecule) and can be released again
// (reversible). Carbon dioxide moves the other way: most is carried as hydrogencarbonate ions in the plasma, some on
// haemoglobin, a little dissolved.

const LAYERS = [ // [id, x0, x1, colour, pick]
  ['film', 0, 1.2, 0xbfe4f4, 'moist lining (water film with surfactant)'],
  ['type1', 1.2, 3.4, 0xf2b8c0, 'alveolar wall cell (type I cell, very thin)'],
  ['bm', 3.4, 4.4, 0xd8c8e0, 'basement membrane (shared)'],
  ['endo', 4.4, 6.6, 0xe8a8a8, 'capillary wall cell (endothelium, one cell thick)'],
  ['plasma', 6.6, 12, 0xf4e2b0, 'plasma'],
  ['rbcm', 12, 12.8, 0xc8303e, 'red blood cell membrane']
];
const Y0 = -15, Y1 = 15, Z0 = -12, Z1 = 12, AIR0 = -30, RBC1 = 34;

export function buildBarrier(ctx) {
  const { low } = ctx, rand = rng(77);
  // V1.1: lit like the alveolus it is part of (warm haze instead of a black void); the layers run on into the distance
  // and curve gently, so the slab reads as a piece of the continuous alveolar wall rather than a floating block
  const env = makeEnv('barrier', { unitUm: null, radius: 120, fog: { color: 0x5a3a44, density: 0.0085 }, headlamp: 0.7, params: { gas: 'o2', exchange: true } });
  const G = env.group;
  applyLook(G, 'alveolar', { keyPos: [-30, 60, 80] });
  // ---------------------------------------------------------------- layers (thin slabs with slightly wavy faces)
  const layerMeshes = {};
  LAYERS.forEach(([id, x0, x1, col, pick]) => {
    const ZB = -90, g = new THREE.BoxGeometry(x1 - x0, Y1 - Y0, Z1 - ZB, 1, 18, 60), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i) + (Z1 + ZB) / 2; const bend = z < Z0 ? 0.0011 * (Z0 - z) ** 2 : 0; p.setX(i, p.getX(i) + 0.18 * Math.sin(y * 0.4 + z * 0.3 + x0) - bend); }
    g.computeVertexNormals(); g.translate((x0 + x1) / 2, (Y0 + Y1) / 2, (Z1 + ZB) / 2);
    const op = id === 'plasma' ? 0.35 : id === 'film' ? 0.5 : 0.78;
    const m = new THREE.Mesh(g, bioMat({ color: col, roughness: 0.55, mottle: 0.25, opacity: op, side: THREE.DoubleSide, rimStrength: 0.3, key: 'bar-' + id }));
    m.material.depthWrite = false; m.userData.pick = pick; m.renderOrder = 2; G.add(m); layerMeshes[id] = m;
  });
  // red blood cell interior (cytoplasm packed with haemoglobin) – drawn as a translucent block on the right
  const rbcIn = new THREE.Mesh(new THREE.BoxGeometry(RBC1 - 12.8, Y1 - Y0, Z1 - Z0), bioMat({ color: 0xd04050, roughness: 0.5, opacity: 0.14, side: THREE.DoubleSide, key: 'bar-rbcin' }));
  rbcIn.material.depthWrite = false; rbcIn.position.set((12.8 + RBC1) / 2, 0, 0); rbcIn.userData.pick = 'inside a red blood cell'; G.add(rbcIn);
  // nuclei of the two thin cells (they bulge where the nucleus is – elsewhere the cells are extremely thin)
  const nucM = bioMat({ color: 0x8a5aa0, roughness: 0.5, key: 'bar-nuc' });
  [[2.3, 9, -6], [5.5, -9, 5]].forEach(([x, y, z]) => { const n = new THREE.Mesh(blobGeo(1.3, { seg: 14, sx: 0.7, sy: 2, sz: 1.6, seed: x }), nucM); n.position.set(x, y, z); n.userData.pick = 'nucleus'; G.add(n); });
  // ---------------------------------------------------------------- haemoglobin: 4 subunits, each with a haem binding site
  const NH = low ? 10 : 16, hbs = [], subG = blobGeo(1.05, { seg: 12, amp: 0.15, seed: 4 });
  const subIM = new THREE.InstancedMesh(subG, new THREE.MeshStandardMaterial({ roughness: 0.55, color: 0xffffff }), NH * 4); subIM.userData.pick = 'haemoglobin (4 subunits)';
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(), S = V(1, 1, 1), col = new THREE.Color();
  const tetra = [V(1, 1, 1), V(1, -1, -1), V(-1, 1, -1), V(-1, -1, 1)].map(v => v.multiplyScalar(0.62));
  for (let h = 0; h < NH; h++) {
    const c = V(15.5 + rand() * (RBC1 - 18), Y0 + 3 + rand() * (Y1 - Y0 - 6), Z0 + 3 + rand() * (Z1 - Z0 - 6));
    const sites = tetra.map(t => ({ p: c.clone().add(t.clone().multiplyScalar(1.55)), bound: null }));
    hbs.push({ c, sites });
    tetra.forEach((t, k) => { M.compose(c.clone().add(t), Q.identity(), S.setScalar(1)); subIM.setMatrixAt(h * 4 + k, M); });
  }
  G.add(subIM);
  // hydrogencarbonate ions in the plasma (how most CO2 is carried) – small orange tetrahedra (symbols)
  const hco = [], NB = low ? 10 : 18;
  const hcoIM = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.75), new THREE.MeshStandardMaterial({ color: 0xf0b878, roughness: 0.5, emissive: 0x402000, emissiveIntensity: 0.3 }), NB); hcoIM.userData.pick = 'hydrogencarbonate ion (carries most CO₂ in the plasma)';
  for (let i = 0; i < NB; i++) hco.push({ p: V(7 + rand() * 4.6, Y0 + 1 + rand() * (Y1 - Y0 - 2), Z0 + 1 + rand() * (Z1 - Z0 - 2)), r: rand() * 6 });
  G.add(hcoIM);
  // ---------------------------------------------------------------- gas particles (random walkers)
  const box = { min: V(AIR0, Y0 + 0.5, Z0 + 0.5), max: V(RBC1, Y1 - 0.5, Z1 - 0.5) };
  const o2 = randomWalkers({ id: 'o2', n: low ? 70 : 110, size: 1.2, box, axis: 0, dir: 1, jitter: 5, drift: 1.4, gate: 0, rand });
  const co2 = randomWalkers({ id: 'co2', n: low ? 22 : 36, size: 1.2, box, axis: 0, dir: -1, jitter: 5, drift: 1.4, gate: 0, rand });
  // start with more oxygen on the air side and more CO2 on the blood side (the gradients the model keeps steep)
  o2.parts.forEach(q => { q.p[0] = AIR0 + Math.pow(rand(), 1.6) * (RBC1 - AIR0); });
  co2.parts.forEach(q => { q.p[0] = RBC1 - Math.pow(rand(), 1.6) * (RBC1 - AIR0); });
  // blood arriving from the body is already ≈ 75 % saturated: about 3 of every 4 haem sites start with O2 bound
  { let k = 0; const free = o2.parts.slice().sort((a, b) => b.p[0] - a.p[0]); hbs.forEach(h => h.sites.forEach(s => { if (rand() < 0.72 && k < free.length) { const q = free[k++]; s.bound = q; q.hold = 1e9; q.p[0] = s.p.x; q.p[1] = s.p.y; q.p[2] = s.p.z; } })); }
  G.add(o2.mesh, co2.mesh);
  const n2 = randomWalkers({ id: 'n2', n: low ? 24 : 44, size: 1.0, box: { min: V(AIR0, Y0 + 0.5, Z0 + 0.5), max: V(-1, Y1 - 0.5, Z1 - 0.5) }, axis: 0, dir: 1, jitter: 5, drift: 0, rand });
  n2.recycle = false; G.add(n2.mesh);
  // ---------------------------------------------------------------- labels
  const lab = (t, x, y) => { const s = labelSprite(t, { font: 22, bg: 'rgba(10,20,30,0.66)' }); s.position.set(x, y, Z1); G.add(s); return s; };
  lab('AIR in the alveolus', -16, Y1 + 3); lab('BLOOD', 9, Y1 + 3); lab('inside a red blood cell', 24, Y1 + 3);
  // every layer named (staggered rows below the section, with leader lines)
  const lineM = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 });
  [['moist lining', 0.6], ['type I cell', 2.3], ['basement membrane', 3.9], ['endothelium', 5.5], ['plasma', 9.3], ['red blood cell membrane', 12.4]].forEach(([t, x], i) => {
    const y = Y0 - 1.6 - i * 1.95, s2 = labelSprite(t, { font: 17, bg: 'rgba(10,20,30,0.72)' }); s2.position.set(x + 4 + i * 0.6, y, Z1 + 1); G.add(s2);
    G.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(x, Y0 + 0.2, Z1 + 0.2), V(x + 0.6, y + 0.4, Z1 + 1)]), lineM));
  });
  const key = labelSprite('Particles are symbols, hugely enlarged · layers ≈ 20× thicker than real', { font: 20, bg: 'rgba(40,30,10,0.75)' }); key.position.set(2, Y0 - 14.4, Z1); G.add(key);
  // ---------------------------------------------------------------- animation: diffusion + reversible binding
  const kOff = 0.18; // per second per bound O2 (illustrative)
  let bound = 0;
  env.updaters.push((dt) => {
    const showO2 = env.params.gas !== 'co2', showCO2 = env.params.gas !== 'o2';
    o2.mesh.visible = showO2; co2.mesh.visible = showCO2; hcoIM.visible = showCO2;
    o2.enabled = co2.enabled = env.params.exchange !== false;
    o2.update(dt); co2.update(dt); n2.update(dt);
    // binding: a free O2 inside the red blood cell close to a free haem site binds there
    bound = 0;
    for (const h of hbs) for (const s of h.sites) {
      if (s.bound) { bound++; if (rand() < kOff * dt) { s.bound.hold = 0; s.bound.p[0] += 0.6; s.bound = null; } } // released again
    }
    for (const q of o2.parts) {
      if (q.hold > 0 || q.p[0] < 13) continue;
      for (const h of hbs) { if (Math.abs(q.p[0] - h.c.x) > 2.6) continue; for (const s of h.sites) if (!s.bound) { const dx = q.p[0] - s.p.x, dy = q.p[1] - s.p.y, dz = q.p[2] - s.p.z; if (dx * dx + dy * dy + dz * dz < 3.2) { s.bound = q; q.hold = 1e9; q.p[0] = s.p.x; q.p[1] = s.p.y; q.p[2] = s.p.z; break; } } if (q.hold > 0) break; }
    }
    // subunit colour: bright red with O2 bound, dark red without (never blue)
    hbs.forEach((h, i) => h.sites.forEach((s, k) => subIM.setColorAt(i * 4 + k, rbcColour(s.bound ? 1 : 0, col))));
    if (subIM.instanceColor) subIM.instanceColor.needsUpdate = true;
    for (let i = 0; i < hco.length; i++) { const c = hco[i]; c.r += dt; M.compose(P.copy(c.p).add(V(Math.sin(c.r * 1.3) * 0.4, Math.cos(c.r) * 0.4, 0)), Q.setFromAxisAngle(V(0.3, 1, 0.2).normalize(), c.r), S.setScalar(1)); hcoIM.setMatrixAt(i, M); }
    hcoIM.instanceMatrix.needsUpdate = true;
  });
  env.counts = () => ({ o2In: o2.forward, o2Out: o2.back, co2Out: co2.forward, co2In: co2.back, bound, sites: hbs.length * 4 });
  env.resetCounts = () => { o2.resetCounts(); co2.resetCounts(); };
  env.model = { satArterial: hbSaturation(NORMAL_EXCHANGE?.pO2Arterial ?? 13.3) };
  env.onSet.gas = () => env.resetCounts();
  env.onEnterVp = (id) => { env.set('gas', id === 'br_co2' ? 'co2' : id === 'br_o2' || id === 'br_hb' ? 'o2' : 'both'); env.set('exchange', true); };
  env.vps = {
    br_layers: vp([-2, 5, 24], [6.5, 0, 0]),
    br_o2: vp([-6, 10, 58], [2, 0, 0]),
    br_co2: vp([10, 10, 58], [2, 0, 0]),
    br_hb: vp([30, 4, 26], [22, 0, 0])
  };
  env.anchors = {
    air: V(-18, 8, Z1), film: V(0.6, 11, Z1 + 0.5), type1: V(2.3, 3, Z1 + 0.5), bm: V(3.9, -4, Z1 + 0.5), endo: V(5.5, 6, Z1 + 0.5), plasma: V(9.3, -10, Z1 + 0.5),
    rbcm: V(12.4, 9, Z1 + 0.5), hb: hbs[0].c.clone().add(V(0, 2, 0)), o2: V(-10, -6, Z1), co2: V(-8, 4, Z1), hco3: V(9.3, 0, Z1 - 2), gradient: V(-2, -12, Z1)
  };
  env.hsRange = 140;
  return env;
}
