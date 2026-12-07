import * as THREE from 'three';
import { bioMat, membraneMat } from './materials.js';
import { V, COL, blobGeo, tagPick, mitochondrion, nucleus, chloroplast, scatter, ribosomeGeo, redBloodCellGeo, rng } from './parts.js';
import { striationTexture, celluloseTexture } from './textures.js';

// Specialised cells for the specimen gallery. Each builder returns { group, anchors, update(t), info }.
// Models are shown at EQUAL DISPLAY SIZE in the gallery (they are not to the same scale as each other);
// real sizes are given in info.size and used by the relative-size comparison tool.

const tube = (pts, r, mat, seg = 64, rad = 8, closed = false) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, rad, closed), mat);

// ------------------------------------------------------------ sperm cell
export function sperm({ q = 1 } = {}) {
  const g = new THREE.Group(), anchors = {};
  const s = 0.3; // display units per µm
  const head = new THREE.Mesh(blobGeo(1, { seg: 32, amp: 0.03 }), membraneMat(0xd8c8e8, 0.45, 0.4, { key: 'sp-head' }));
  head.scale.set(2.5 * s * 2, 1.5 * s * 2, 0.8 * s * 2); head.position.x = 0; head.userData.pick = 'cell membrane'; g.add(head);
  const nuc = new THREE.Mesh(blobGeo(1, { seg: 24, amp: 0.04 }), bioMat({ color: COL.nucleus, roughness: 0.6, key: 'sp-nuc' }));
  nuc.scale.set(1.9 * s * 2 * 0.5, 1.15 * s * 2 * 0.5, 0.6 * s * 2 * 0.5); nuc.position.x = -0.05; nuc.userData.pick = 'nucleus'; g.add(nuc);
  // acrosome: a cap over the front of the head containing enzymes
  const acro = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), bioMat({ color: 0x5fb8c8, opacity: 0.75, side: THREE.DoubleSide, key: 'acro', rimStrength: 0.2 }));
  acro.rotation.z = -Math.PI / 2; acro.scale.set(1.52 * s * 2 * 0.52, 2.6 * s * 2 * 0.52, 0.85 * s * 2 * 0.52); acro.position.x = 0.18; acro.userData.pick = 'acrosome'; g.add(acro);
  anchors.acrosome = V(1.4, 0.3, 0); anchors.nucleus = V(-0.1, 0.45, 0);
  // midpiece packed with mitochondria wound in a spiral
  const mpL = 5 * s, mpX0 = -2.5 * s * 2 * 0.5 - 0.05;
  const mp = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.28, mpL, 16), membraneMat(0xd8c8e8, 0.35, 0.3, { key: 'sp-mp' }));
  mp.rotation.z = Math.PI / 2; mp.position.x = mpX0 - mpL / 2; g.add(mp);
  const mm = bioMat({ color: COL.mito, roughness: 0.6, key: 'sp-mito', rimStrength: 0.15 });
  for (let i = 0; i < 26; i++) {
    const t = i / 26, a = t * Math.PI * 2 * 7;
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.16, 3, 8), mm);
    m.position.set(mpX0 - t * mpL, Math.cos(a) * 0.26, Math.sin(a) * 0.26); m.rotation.x = a; m.rotation.z = 0.5; m.userData.pick = 'mitochondrion'; g.add(m);
  }
  anchors.midpiece = V(mpX0 - mpL / 2, 0.45, 0);
  // tail (flagellum), rebuilt each frame as a travelling wave
  const tailMat = bioMat({ color: 0xcdbedc, roughness: 0.6, key: 'sp-tail' });
  const tailL = 45 * s, x0 = mpX0 - mpL;
  let tail = null;
  const build = (t) => {
    const pts = [];
    for (let i = 0; i <= 40; i++) { const u = i / 40, amp = 0.15 + u * 1.2; pts.push(V(x0 - u * tailL, Math.sin(u * 10 - t * 9) * amp * u, Math.cos(u * 6 - t * 9) * amp * 0.25 * u)); }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.12, 6);
    if (!tail) { tail = new THREE.Mesh(geo, tailMat); tail.userData.pick = 'flagellum (tail)'; g.add(tail); }
    else { tail.geometry.dispose(); tail.geometry = geo; }
  };
  build(0);
  anchors.tail = V(x0 - tailL * 0.35, 1, 0);
  g.position.x = 3.5;
  let acc = 0;
  return { group: g, anchors, update: (t, dt) => { acc += dt; if (acc > 0.05) { acc = 0; build(t); } }, info: { name: 'Sperm cell', size: '≈ 55–60 µm long (head ≈ 5 µm)' } };
}

// ------------------------------------------------------------ nerve cell (motor neurone, simplified)
export function neurone({ q = 1 } = {}) {
  const g = new THREE.Group(), anchors = {}, rand = rng(31);
  const cyto = bioMat({ color: 0xb8d878, roughness: 0.65, key: 'nv-body', rim: 0xe0ffb0, rimStrength: 0.15 });
  const body = new THREE.Mesh(blobGeo(1.6, { seg: 36, amp: 0.18, freq: 1.8 }), cyto); body.userData.pick = 'cell body'; g.add(body);
  const nuc = new THREE.Mesh(new THREE.SphereGeometry(0.75, 24, 16), bioMat({ color: COL.nucleus, opacity: 0.9, key: 'nv-nuc' }));
  nuc.position.set(0.1, 0.15, 0.95); nuc.userData.pick = 'nucleus'; g.add(nuc);
  anchors.body = V(0, 1.9, 0); anchors.nucleus = V(0.1, 0.3, 1.7);
  // dendrites: branching processes that receive impulses from other neurones
  const branch = (p, dir, len, r, depth) => {
    const pts = [p.clone()]; let c = p.clone(), d = dir.clone();
    for (let i = 0; i < 5; i++) { d.add(V(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.5)).normalize(); c = c.clone().addScaledVector(d, len / 5); pts.push(c); }
    const m = tube(pts, r, cyto, 20, 6); m.userData.pick = 'dendrite'; g.add(m);
    if (depth > 0) for (let k = 0; k < 2; k++) branch(c, d.clone().add(V(rand() - 0.5, rand() - 0.5, rand() - 0.5)).normalize(), len * 0.6, r * 0.6, depth - 1);
  };
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.5; const d = V(Math.cos(a) * 0.7 + 0.35, Math.sin(a), (rand() - 0.5) * 0.6).normalize(); branch(d.clone().multiplyScalar(1.3), d, 2.6, 0.18, 2); }
  anchors.dendrite = V(1.8, 3, 0);
  // axon with myelin sheath segments (Schwann cells) and gaps (nodes)
  const axL = 22, axPts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; axPts.push(V(-1.2 - u * axL, Math.sin(u * 3) * 0.6, Math.cos(u * 2) * 0.3)); }
  const axCurve = new THREE.CatmullRomCurve3(axPts);
  const ax = new THREE.Mesh(new THREE.TubeGeometry(axCurve, 120, 0.2, 8), bioMat({ color: 0xc46ad6, roughness: 0.6, key: 'nv-axon' })); ax.userData.pick = 'axon'; g.add(ax);
  const my = bioMat({ color: 0xe8b8a0, roughness: 0.7, opacity: 0.9, key: 'myelin', rimStrength: 0.15 });
  const nSeg = 7;
  for (let i = 0; i < nSeg; i++) {
    const u0 = 0.08 + i * 0.12, u1 = u0 + 0.1;
    const pts = []; for (let k = 0; k <= 8; k++) pts.push(axCurve.getPointAt(u0 + (u1 - u0) * k / 8));
    const seg = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.52, 14), my); seg.userData.pick = 'myelin sheath'; g.add(seg);
  }
  anchors.axon = axCurve.getPointAt(0.04).add(V(0, 0.7, 0)); anchors.myelin = axCurve.getPointAt(0.3).add(V(0, 1, 0)); anchors.node = axCurve.getPointAt(0.56).add(V(0, 0.8, 0));
  // axon terminals: branches ending in bulbs that pass impulses to other cells
  const end = axCurve.getPointAt(1);
  for (let i = 0; i < 6; i++) {
    const d = V(-1, (rand() - 0.5) * 1.6, (rand() - 0.5) * 1.2).normalize();
    const pts = [end.clone(), end.clone().addScaledVector(d, 0.8), end.clone().addScaledVector(d, 1.6).add(V(0, (rand() - 0.5) * 0.4, 0))];
    const t1 = tube(pts, 0.1, cyto, 10, 6); t1.userData.pick = 'axon terminal'; g.add(t1);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), cyto); bulb.position.copy(pts[2]); bulb.userData.pick = 'axon terminal'; g.add(bulb);
  }
  anchors.terminal = end.clone().add(V(-1.4, 1, 0));
  // an impulse travelling along the axon (illustrative)
  const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff2a0, transparent: true, opacity: 0.8 }));
  g.add(pulse);
  g.position.x = 11;
  return { group: g, anchors, update: (t) => { const u = (t * 0.18) % 1; pulse.position.copy(axCurve.getPointAt(u)); pulse.visible = u > 0.01; }, info: { name: 'Nerve cell (neurone)', size: 'cell body ≈ 10–100 µm; axon up to ≈ 1 m long' } };
}

// ------------------------------------------------------------ skeletal muscle fibre
export function muscleFibre({ q = 1 } = {}) {
  const g = new THREE.Group(), anchors = {}, rand = rng(12);
  const R = 3, L = 16;
  const sl = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L, 48, 1, true), membraneMat(0xe07a6a, 0.3, 0.35, { key: 'sarcolemma' }));
  sl.rotation.z = Math.PI / 2; sl.userData.pick = 'cell membrane (sarcolemma)'; g.add(sl);
  // myofibrils (contractile protein filaments) – striated: banding from overlapping actin and myosin
  const tex = striationTexture(256); tex.repeat.set(4, 1);
  const myoMat = bioMat({ color: 0xc8505a, map: tex, roughness: 0.65, mottle: 0.1, key: 'myofibril' });
  const endMat = bioMat({ color: 0x8a2a36, roughness: 0.7, key: 'myo-end' });
  const r = 0.42; let n = 0;
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
    const y = (i + (j % 2) * 0.5) * r * 2.15, z = j * r * 1.87;
    if (Math.hypot(y, z) > R - r * 1.6) continue;
    const len = L * (0.96 - rand() * 0.04);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12, 1, false), [myoMat, endMat, endMat]);
    c.rotation.z = Math.PI / 2; c.position.set(0.15 * (rand() - 0.5), y, z); c.userData.pick = 'myofibril (contractile filaments)'; g.add(c); n++;
  }
  // many mitochondria between the myofibrils
  const mito = scatter(new THREE.CapsuleGeometry(0.17, 0.5, 3, 8), bioMat({ color: COL.mito, roughness: 0.6, key: 'mf-mito' }), Math.round(140 * q), () => {
    const a = rand() * Math.PI * 2, rr = (R - 0.4) * Math.sqrt(rand()); return V((rand() - 0.5) * L * 0.9, Math.cos(a) * rr, Math.sin(a) * rr);
  }, rand, 0.8, 1.2);
  mito.userData.pick = 'mitochondrion'; g.add(mito);
  // several nuclei, flattened against the membrane (a fibre forms from fused cells)
  const nm = bioMat({ color: COL.nucleus, roughness: 0.6, key: 'mf-nuc' });
  for (let i = 0; i < 6; i++) {
    const a = i * 2.2 + 0.4, x = -L / 2 + 1.5 + i * (L - 3) / 5;
    const nn = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), nm); nn.scale.set(1.1, 0.28, 0.45);
    nn.position.set(x, Math.cos(a) * (R - 0.32), Math.sin(a) * (R - 0.32)); nn.rotation.x = a; nn.userData.pick = 'nucleus'; g.add(nn);
  }
  anchors.myofibril = V(L / 2 + 0.3, 1.2, 1.2); anchors.mito = V(2, R + 0.5, 0); anchors.nuclei = V(-4, R + 0.6, 0.5); anchors.membrane = V(-6, R + 0.4, -1);
  g.position.x = 0;
  return { group: g, anchors, update: (t) => { const c = 1 - 0.035 * Math.max(0, Math.sin(t * 1.2)); g.scale.set(c, 1 / Math.sqrt(c), 1 / Math.sqrt(c)); }, info: { name: 'Muscle cell (skeletal muscle fibre)', size: '≈ 10–100 µm wide; up to several cm long' } };
}

// ------------------------------------------------------------ plant cells
function wallMat() { const t = celluloseTexture(256); t.repeat.set(2, 2); return bioMat({ color: COL.wall, map: t, opacity: 0.5, side: THREE.DoubleSide, rimStrength: 0.25, rim: 0xe8f0b0, key: 'swall' }); }

export function rootHairCell({ q = 1 } = {}) {
  const g = new THREE.Group(), anchors = {}, rand = rng(44);
  const wm = wallMat(), mem = membraneMat(COL.plantMembrane, 0.25, 0.25, { key: 'rh-mem' }), vac = bioMat({ color: COL.vacuole, opacity: 0.28, side: THREE.DoubleSide, key: 'rh-vac', rimStrength: 0.3, rim: 0xc0fff4 });
  // cell body (part of the root epidermis) and its long hair extension
  const body = new THREE.Mesh(new THREE.BoxGeometry(5, 4, 4), wm); body.userData.pick = 'cell wall'; g.add(body);
  const bodyVac = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.2, 3.2), vac); bodyVac.userData.pick = 'vacuole'; g.add(bodyVac);
  const hairPts = []; for (let i = 0; i <= 14; i++) { const u = i / 14; hairPts.push(V(2.2 + u * 15, -1.2 - u * u * 3.5, Math.sin(u * 2) * 0.4)); }
  const hc = new THREE.CatmullRomCurve3(hairPts);
  const hw = new THREE.Mesh(new THREE.TubeGeometry(hc, 80, 0.85, 16), wm); hw.userData.pick = 'cell wall'; g.add(hw);
  const hm = new THREE.Mesh(new THREE.TubeGeometry(hc, 80, 0.74, 14), mem); hm.userData.pick = 'cell membrane'; g.add(hm);
  const hv = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hairPts.slice(0, 13)), 70, 0.5, 12), vac); hv.userData.pick = 'vacuole'; g.add(hv);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 12), wm); tip.position.copy(hairPts[14]); g.add(tip);
  const nuc = new THREE.Mesh(blobGeo(0.6, { seg: 20 }), bioMat({ color: COL.nucleus, key: 'rh-nuc' }));
  nuc.position.copy(hc.getPointAt(0.45)); nuc.scale.set(1.4, 0.8, 0.8); nuc.userData.pick = 'nucleus'; g.add(nuc);
  const mm = bioMat({ color: COL.mito, roughness: 0.6, key: 'rh-mito' });
  for (let i = 0; i < 16; i++) {
    const p = i < 9 ? hc.getPointAt(0.1 + i * 0.09).add(V(0, (rand() < 0.5 ? 1 : -1) * 0.6, (rand() - 0.5) * 0.6)) : V((rand() - 0.5) * 4.2, (rand() < 0.5 ? 1 : -1) * 1.8, (rand() - 0.5) * 3.6);
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.25, 3, 8), mm); m.position.copy(p); m.rotation.set(rand() * 3, rand() * 3, 0); m.userData.pick = 'mitochondrion'; g.add(m);
  }
  // soil particles with a water film, and a neighbouring epidermal cell
  const soil = bioMat({ color: 0x7a5a38, roughness: 0.95, key: 'soil', mottle: 0.4 });
  const water = bioMat({ color: 0x6fb6e8, opacity: 0.25, key: 'soilwater', rimStrength: 0.3, rim: 0xbfe6ff });
  for (let i = 0; i < 22; i++) {
    const u = rand(), p = hc.getPointAt(0.25 + u * 0.75).add(V((rand() - 0.5) * 3, (rand() < 0.5 ? 1 : -1) * (1.8 + rand() * 1.8), (rand() < 0.5 ? 1 : -1) * (1.6 + rand() * 1.5)));
    const sp = new THREE.Mesh(blobGeo(0.7 + rand() * 0.7, { seg: 14, amp: 0.3, freq: 2, seed: i }), soil); sp.position.copy(p); sp.userData.pick = 'soil particle'; g.add(sp);
    const wf = new THREE.Mesh(new THREE.SphereGeometry(1.25 + rand() * 0.5, 14, 10), water); wf.position.copy(p); g.add(wf);
  }
  const nb = new THREE.Mesh(new THREE.BoxGeometry(5, 4, 4), wm); nb.position.x = -5.1; g.add(nb);
  anchors.hair = hc.getPointAt(0.6).add(V(0, 1.4, 0)); anchors.wall = V(-1, 2.4, 0); anchors.vacuole = V(0, 0.6, 2.4); anchors.mito = hc.getPointAt(0.2).add(V(0, 1.2, 0)); anchors.soil = hc.getPointAt(0.85).add(V(0, -3, 2));
  g.position.set(-6, 2, 0);
  return { group: g, anchors, update: () => {}, info: { name: 'Root hair cell', size: 'hair ≈ 10 µm wide, up to ≈ 1–1.5 mm long' } };
}

export function xylem({ q = 1 } = {}) {
  const g = new THREE.Group(), anchors = {}, rand = rng(55);
  const wall = bioMat({ color: 0xe6dcc0, opacity: 0.4, side: THREE.DoubleSide, key: 'xy-wall', rimStrength: 0.3, rim: 0xfff4d0 });
  const lignin = bioMat({ color: 0x9a3a2a, roughness: 0.6, key: 'lignin', mottle: 0.3 });
  const H = 20;
  // two vessels: one with annular (ring) lignin, one with helical (spiral) lignin
  [[-2.6, 'ring'], [2.6, 'spiral']].forEach(([x, kind]) => {
    const v = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, H, 32, 1, true), wall); v.position.x = x; v.userData.pick = 'xylem vessel (hollow tube)'; g.add(v);
    if (kind === 'ring') for (let y = -H / 2 + 0.5; y < H / 2; y += 0.9) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.86, 0.13, 6, 32), lignin); r.rotation.x = Math.PI / 2; r.position.set(x, y, 0); r.userData.pick = 'lignin'; g.add(r); }
    else { const pts = []; for (let i = 0; i <= 400; i++) { const u = i / 400, a = u * Math.PI * 2 * 22; pts.push(V(x + Math.cos(a) * 1.86, -H / 2 + u * H, Math.sin(a) * 1.86)); } const s = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 900, 0.12, 6), lignin); s.userData.pick = 'lignin'; g.add(s); }
    // faint rims where the end walls of the dead cells broke down
    for (let y = -H / 2 + 5; y < H / 2; y += 5) { const rim = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.06, 4, 32), bioMat({ color: 0xbfae88, key: 'xy-rim' })); rim.rotation.x = Math.PI / 2; rim.position.set(x, y, 0); g.add(rim); }
  });
  // living parenchyma cells around the vessels
  const pm = bioMat({ color: 0xf0e0a0, opacity: 0.7, key: 'xy-par', rimStrength: 0.2 }), pn = bioMat({ color: 0xc8a0e0, key: 'xy-parn' });
  for (const x of [-5.8, 5.8]) for (let y = -H / 2 + 1.2; y < H / 2; y += 2.4) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, 3, 1, 1, 1), pm); c.position.set(x, y, 0); g.add(c);
    const nn = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), pn); nn.position.set(x, y, 1.0); nn.scale.set(1, 1.3, 0.8); g.add(nn);
  }
  // water and mineral ions moving upwards (illustrative particles)
  const n = Math.round(160 * q), wgeo = new THREE.SphereGeometry(0.12, 6, 4);
  const water = new THREE.InstancedMesh(wgeo, new THREE.MeshStandardMaterial({ color: 0x7ac8ff, roughness: 0.4 }), n);
  const ions = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshStandardMaterial({ color: 0xffd060, roughness: 0.5 }), Math.round(n / 6));
  const parts = Array.from({ length: n + ions.count }, (_, i) => ({ x: (i % 2 ? 2.6 : -2.6) + (rand() - 0.5) * 2.6, y: rand() * H - H / 2, z: (rand() - 0.5) * 2.6, s: 2 + rand() * 1.5 }));
  g.add(water, ions);
  water.userData.pick = 'water'; ions.userData.pick = 'mineral ion';
  anchors.vessel = V(-2.6, H / 2 - 1, 2.2); anchors.lignin = V(2.6, 2, 2.2); anchors.lumen = V(-2.6, -3, 0); anchors.flow = V(2.6, -6, 0);
  const M = new THREE.Matrix4();
  g.position.set(0, 1, 0);
  return { group: g, anchors, update: (t, dt) => {
    parts.forEach((p, i) => { p.y += p.s * dt; if (p.y > H / 2) p.y -= H; M.makeTranslation(p.x, p.y, p.z); if (i < n) water.setMatrixAt(i, M); else ions.setMatrixAt(i - n, M); });
    water.instanceMatrix.needsUpdate = true; ions.instanceMatrix.needsUpdate = true;
  }, info: { name: 'Xylem vessel', size: 'vessels ≈ 20–200 µm wide' } };
}

export function phloem({ q = 1 } = {}) {
  const g = new THREE.Group(), anchors = {}, rand = rng(66);
  const wm = bioMat({ color: COL.wall, opacity: 0.38, side: THREE.DoubleSide, key: 'ph-wall', rimStrength: 0.3, rim: 0xe8f0b0 });
  const H = 20, R = 1.8, segL = 5;
  const st = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 32, 1, true), wm); st.userData.pick = 'sieve tube element'; g.add(st);
  // sieve plates: end walls with large pores
  const shape = new THREE.Shape(); shape.absarc(0, 0, R, 0, Math.PI * 2);
  [[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9], [0.65, 0.65], [-0.65, -0.65], [0.65, -0.65], [-0.65, 0.65]].forEach(([x, y]) => { const hh = new THREE.Path(); hh.absarc(x, y, 0.28, 0, Math.PI * 2, true); shape.holes.push(hh); });
  const plateGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.15, bevelEnabled: false, curveSegments: 20 }); plateGeo.rotateX(Math.PI / 2);
  const plateMat = bioMat({ color: 0xb8c878, roughness: 0.7, key: 'sieve-plate' });
  for (let y = -H / 2 + segL; y < H / 2; y += segL) { const p = new THREE.Mesh(plateGeo, plateMat); p.position.y = y; p.userData.pick = 'sieve plate'; g.add(p); }
  // few organelles inside sieve tube elements: thin strands of cytoplasm only, no nucleus
  // companion cells alongside: dense cytoplasm, nucleus and many mitochondria
  const cm = bioMat({ color: 0xe8d8a0, opacity: 0.55, key: 'cc', rimStrength: 0.2 }), nm = bioMat({ color: COL.nucleus, key: 'cc-n' }), mm = bioMat({ color: COL.mito, key: 'cc-m' });
  for (let y = -H / 2 + segL / 2; y < H / 2; y += segL) {
    const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.75, segL - 2, 4, 12), cm); c.position.set(R + 0.9, y, 0); c.userData.pick = 'companion cell'; g.add(c);
    const nn = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), nm); nn.position.set(R + 0.9, y + 0.4, 0.3); nn.userData.pick = 'nucleus'; g.add(nn);
    for (let k = 0; k < 9; k++) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.22, 3, 6), mm); m.position.set(R + 0.9 + (rand() - 0.5) * 0.8, y + (rand() - 0.5) * (segL - 1.6), (rand() - 0.5) * 0.8); m.rotation.set(rand() * 3, rand() * 3, 0); m.userData.pick = 'mitochondrion'; g.add(m); }
    for (let k = -1; k <= 1; k++) { const pd = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 6), plateMat); pd.rotation.z = Math.PI / 2; pd.position.set(R + 0.05, y + k * 0.8, 0); pd.userData.pick = 'plasmodesmata'; g.add(pd); }
  }
  // dissolved sugar (sucrose) moving through the sieve tubes (can move up or down the plant)
  const n = Math.round(70 * q), sug = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.2), new THREE.MeshStandardMaterial({ color: 0xff7a5a, roughness: 0.5 }), n);
  sug.userData.pick = 'sucrose (dissolved sugar)'; g.add(sug);
  const ps = Array.from({ length: n }, () => ({ y: rand() * H - H / 2, a: rand() * 6.28, r: rand() * R * 0.75, s: (rand() < 0.75 ? -1 : 1) * (0.8 + rand()) }));
  anchors.sieve = V(-R - 0.3, 2.5, 0); anchors.plate = V(0, -H / 2 + segL * 2 + 0.6, R); anchors.companion = V(R + 1.8, 7.5, 0.6); anchors.sugar = V(0, -3, R);
  const M = new THREE.Matrix4();
  g.position.y = 1;
  return { group: g, anchors, update: (t, dt) => { ps.forEach((p, i) => { p.y += p.s * dt; if (p.y < -H / 2) p.y += H; if (p.y > H / 2) p.y -= H; M.makeTranslation(Math.cos(p.a) * p.r, p.y, Math.sin(p.a) * p.r); sug.setMatrixAt(i, M); }); sug.instanceMatrix.needsUpdate = true; },
    info: { name: 'Phloem (sieve tubes and companion cells)', size: 'sieve tube elements ≈ 10–50 µm wide' } };
}

export function palisadeCell({ q = 1 } = {}) {
  const g = new THREE.Group(), anchors = {}, rand = rng(77);
  const w = new THREE.Mesh(new THREE.CapsuleGeometry(2, 7, 6, 24), wallMat()); w.userData.pick = 'cell wall'; g.add(w);
  const v = new THREE.Mesh(new THREE.CapsuleGeometry(1.45, 6, 6, 20), bioMat({ color: COL.vacuole, opacity: 0.25, side: THREE.DoubleSide, key: 'pal-vac' })); v.userData.pick = 'vacuole'; g.add(v);
  for (let i = 0; i < Math.round(40 * q + 14); i++) {
    const a = rand() * Math.PI * 2, y = (rand() - 0.5) * 8;
    const c = chloroplast(0.9, i, { detail: false }); c.position.set(Math.cos(a) * 1.72, y, Math.sin(a) * 1.72); c.rotation.y = -a; c.rotation.z = Math.PI / 2; g.add(c);
  }
  const nn = new THREE.Mesh(blobGeo(0.7, { seg: 18 }), bioMat({ color: COL.nucleus, key: 'pal-n' })); nn.position.set(1.6, 1, 0.3); nn.userData.pick = 'nucleus'; g.add(nn);
  anchors.chloro = V(0, 3, 2.3); anchors.vac = V(0, -1, 2.2);
  return { group: g, anchors, update: () => {}, info: { name: 'Palisade mesophyll cell', size: '≈ 30–80 µm tall' } };
}

export function redBloodCell() {
  const g = new THREE.Group();
  const m = new THREE.Mesh(redBloodCellGeo(3), bioMat({ color: 0xc8302e, roughness: 0.55, key: 'rbc', rimStrength: 0.15 })); m.rotation.x = Math.PI / 2.4; m.userData.pick = 'red blood cell (no nucleus)'; g.add(m);
  return { group: g, anchors: { rbc: V(0, 2.4, 0) }, update: () => {}, info: { name: 'Red blood cell', size: '≈ 7–8 µm across' } };
}

export function whiteBloodCell() {
  const g = new THREE.Group();
  const b = new THREE.Mesh(blobGeo(2.6, { seg: 36, amp: 0.12, freq: 2.2 }), membraneMat(0xe8e0f0, 0.5, 0.35, { key: 'wbc' })); b.userData.pick = 'cell membrane'; g.add(b);
  const nm = bioMat({ color: COL.nucleus, key: 'wbc-n' });
  [[-0.9, 0.3, 0], [0, -0.4, 0.3], [0.9, 0.3, 0]].forEach(([x, y, z], i) => { const l = new THREE.Mesh(blobGeo(0.75, { seg: 18, seed: i }), nm); l.position.set(x, y, z); l.userData.pick = 'lobed nucleus'; g.add(l); });
  return { group: g, anchors: { wbc: V(0, 3, 0) }, update: () => {}, info: { name: 'White blood cell (phagocyte)', size: '≈ 10–15 µm across' } };
}

export function ciliatedCells({ q = 1 } = {}) {
  const g = new THREE.Group(), cilia = [], rand = rng(88);
  const cm = bioMat({ color: 0xf0c8b8, opacity: 0.85, key: 'cil-cell', rimStrength: 0.2 }), nm = bioMat({ color: COL.nucleus, key: 'cil-n' }), ci = bioMat({ color: 0xf8e8d0, key: 'cilium' });
  for (let i = -2; i <= 2; i++) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(1.8, 6, 1.8), cm); c.position.set(i * 1.9, 0, 0); c.userData.pick = 'ciliated epithelial cell'; g.add(c);
    const n = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), nm); n.position.set(i * 1.9, -1.4, 0.5); n.scale.y = 1.4; n.userData.pick = 'nucleus'; g.add(n);
    for (let k = 0; k < Math.round(18 * q + 6); k++) {
      const cl = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.4, 4), ci); cl.geometry.translate(0, 0.7, 0);
      cl.position.set(i * 1.9 + (rand() - 0.5) * 1.6, 3, (rand() - 0.5) * 1.6); cl.userData.pick = 'cilia'; g.add(cl); cilia.push(cl);
    }
  }
  return { group: g, anchors: { cilia: V(0, 4.6, 0) }, update: (t) => cilia.forEach(c => { c.rotation.z = 0.5 * Math.sin(t * 6 - c.position.x * 0.8); }), info: { name: 'Ciliated epithelial cells', size: '≈ 20 µm tall; cilia ≈ 5–10 µm long' } };
}
