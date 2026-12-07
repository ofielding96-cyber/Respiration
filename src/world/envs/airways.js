import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeEnv, vp, addLights } from '../envkit.js';
import { bioMat } from '../materials.js';
import { V, blobGeo, rng } from '../parts.js';
import { curve, varTubeGeo, flowAlong } from '../kit.js';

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
  const env = makeEnv('airways', { unitUm: null, radius: 260, fog: { color: 0x15101a, density: 0.0045 }, params: { flow: 'breathing' } });
  const G = env.group;
  addLights(G, { sky: 0xfff0ec, ground: 0x2a1820, hemi: 1.35, key: 1.5, keyPos: [60, 120, 90] });
  const MAXG = 9, branches = [];
  // ------------------------------------------------------------ grow the tree
  function grow(b) {
    branches.push(b);
    b.end = b.start.clone().addScaledVector(b.dir, b.len);
    const more = b.g < MAXG && (b.path || b.g < 3 || b.rem > 0);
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

  // ------------------------------------------------------------ walls (merged per type → few draw calls)
  const cat = (b) => b.g === 0 ? 'trachea' : b.g <= 3 ? 'bronchus' : (b.path && b.g === MAXG ? 'terminal' : 'bronchiole');
  const geos = { trachea: [], bronchus: [], bronchiole: [], terminal: [] };
  for (const b of branches) {
    const mid = b.start.clone().lerp(b.end, 0.5).addScaledVector(b.plane, b.len * 0.03);
    const c = curve([b.start, mid, b.end]); b.curve = c;
    const r0 = b.parent ? Math.min(b.parent.r * 0.92, b.r * 1.12) : b.r;
    const seg = Math.max(8, Math.round(b.len / Math.max(1.2, b.r * 0.5))), radial = b.g < 2 ? 32 : b.g < 5 ? 18 : 12;
    const g = varTubeGeo(c, (u) => b.r + (r0 - b.r) * Math.max(0, 1 - u * 4), { seg: low ? Math.ceil(seg / 2) : seg, radial: low ? Math.ceil(radial * 0.6) : radial, capEnd: b.leaf && !b.path });
    g.deleteAttribute('uv'); geos[cat(b)].push(g);
  }
  const wallM = {
    trachea: bioMat({ color: 0xe9b6ae, roughness: 0.6, mottle: 0.3, rimStrength: 0.22, side: THREE.DoubleSide, key: 'aw-tr' }),
    bronchus: bioMat({ color: 0xe5a9a4, roughness: 0.6, mottle: 0.3, rimStrength: 0.22, side: THREE.DoubleSide, key: 'aw-br' }),
    bronchiole: bioMat({ color: 0xdc969a, roughness: 0.62, mottle: 0.3, rimStrength: 0.22, side: THREE.DoubleSide, key: 'aw-bl' }),
    terminal: bioMat({ color: 0xd88a96, roughness: 0.62, mottle: 0.3, rimStrength: 0.25, side: THREE.DoubleSide, key: 'aw-tb' })
  };
  const PICKS = { trachea: 'trachea', bronchus: 'bronchus (bronchi)', bronchiole: 'bronchiole', terminal: 'terminal bronchiole' };
  for (const k of Object.keys(geos)) if (geos[k].length) { const m = new THREE.Mesh(mergeGeometries(geos[k]), wallM[k]); m.userData.pick = PICKS[k]; G.add(m); }

  // ------------------------------------------------------------ cartilage and smooth muscle (instanced)
  const cartM = bioMat({ color: 0xdce8ee, roughness: 0.45, mottle: 0.12, rimStrength: 0.3, key: 'aw-cart' });
  const smM = bioMat({ color: 0xa83c44, roughness: 0.6, mottle: 0.25, key: 'aw-sm' });
  const cRing = new THREE.TorusGeometry(1, 0.075, 6, 28, Math.PI * 1.62); cRing.rotateZ(Math.PI / 2 + (2 * Math.PI - Math.PI * 1.62) / 2); cRing.rotateX(Math.PI / 2); // gap at −z (the back)
  const plate = new THREE.CylinderGeometry(1, 1, 0.55, 8, 1, true, 0, 1.0);
  const smRing = new THREE.TorusGeometry(1, 0.06, 5, 20);  smRing.rotateX(Math.PI / 2);
  const rings = [], plates = [], muscles = [];
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = V(), S = V();
  for (const b of branches) {
    const n = Math.floor(b.len / (b.g === 0 ? 3.4 : b.g === 1 ? Math.max(2.2, b.r * 0.55) : b.g <= 3 ? Math.max(1.2, b.r * 0.6) : Math.max(0.8, b.r * 0.9)));
    Q.setFromUnitVectors(Y, b.dir);
    for (let i = 1; i < n; i++) {
      const u = i / n; b.curve.getPointAt(u, P);
      if (b.g <= 1) { // C-rings; in the main bronchi the gap faces the back too
        Q2.copy(Q); if (b.g === 1) { const back = V(0, 0, -1), local = back.applyQuaternion(Q.clone().invert()); Q2.multiply(new THREE.Quaternion().setFromAxisAngle(Y, Math.atan2(local.x, local.z) - Math.PI)); }
        S.set(b.r * 1.05, b.r * (b.g === 0 ? 0.9 : 0.8), b.r * 1.05); M.compose(P, Q2, S); rings.push(M.clone());
      } else if (b.g <= 3) { // irregular plates
        const k = 1 + Math.floor(rand() * 2);
        for (let j = 0; j < k; j++) { Q2.copy(Q).multiply(new THREE.Quaternion().setFromAxisAngle(Y, rand() * Math.PI * 2)); S.set(b.r * 1.05, b.r * (0.8 + rand() * 0.8), b.r * 1.05); M.compose(P.clone().addScaledVector(b.dir, (rand() - 0.5) * b.r * 0.6), Q2, S); plates.push(M.clone()); }
      } else { // smooth muscle bands
        Q2.copy(Q).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), (rand() - 0.5) * 0.35)); S.setScalar(b.r * 1.03); S.y = b.r; M.compose(P, Q2, S); muscles.push(M.clone());
      }
    }
  }
  if (true) { // trachealis: smooth muscle closing the gap at the back of the trachea
    const tm = new THREE.Mesh(new THREE.CylinderGeometry(9.25, 9.25, 54, 10, 1, true, Math.PI - 0.72, 1.44), bioMat({ color: 0xbc6a70, roughness: 0.65, mottle: 0.4, side: THREE.DoubleSide, key: 'aw-trm' }));
    tm.position.set(0, 31, 0); tm.userData.pick = 'trachealis smooth muscle'; G.add(tm);
  }
  const inst = (geo, mat, list, pick) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((x, i) => m.setMatrixAt(i, x)); m.userData.pick = pick; G.add(m); return m; };
  inst(cRing, cartM, rings, 'cartilage rings (C-shaped)');
  inst(plate, cartM, plates, 'cartilage plates');
  inst(smRing, smM, muscles, 'smooth muscle (bronchiole)');

  // ------------------------------------------------------------ alveoli at the ends of the branches
  const alvGeo = blobGeo(1, { seg: low ? 10 : 14, amp: 0.1, seed: 3 });
  const alvList = [];
  const cluster = (b, k, spread) => { for (let i = 0; i < k; i++) { const d = V(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(); P.copy(b.end).addScaledVector(b.dir, b.r * 0.8).addScaledVector(d, spread * (0.6 + rand() * 0.6)); const s = 0.5 + rand() * 0.25; M.compose(P, Q.setFromUnitVectors(Y, d), S.setScalar(Math.max(0.35, s))); alvList.push(M.clone()); } };
  branches.filter(b => b.leaf && !b.path && b.r < 1.8).forEach(b => cluster(b, low ? 5 : 8, b.r * 1.3)); // wider unfollowed branches are drawn with rounded ends: they continue branching (not drawn)
  // the followed path: terminal bronchiole → respiratory bronchiole → alveolar duct lined with alveoli → alveolar sac
  const term = branches.find(b => b.path && b.g === MAXG);
  const ductDir = term.dir.clone(), d0 = term.end.clone(), ductLen = 9;
  const ductC = curve([d0, d0.clone().addScaledVector(ductDir, ductLen * 0.5).addScaledVector(term.plane, 0.6), d0.clone().addScaledVector(ductDir, ductLen)]);
  const duct = new THREE.Mesh(varTubeGeo(ductC, () => term.r * 0.9, { seg: 18, radial: 12 }), wallM.terminal); duct.userData.pick = 'alveolar duct'; G.add(duct);
  for (let i = 0; i < (low ? 26 : 44); i++) {
    const u = Math.min(1, rand() * 1.15), a = rand() * Math.PI * 2; ductC.getPointAt(Math.min(1, u), P);
    const T = ductC.getTangentAt(Math.min(1, u)), N = V().crossVectors(T, term.plane).normalize(), B = V().crossVectors(T, N);
    const off = N.multiplyScalar(Math.cos(a)).add(B.multiplyScalar(Math.sin(a))).multiplyScalar(term.r * 1.35);
    if (u >= 1) off.addScaledVector(T, term.r * (0.5 + rand() * 1.2));
    P.add(off); M.compose(P, Q.setFromUnitVectors(Y, off.normalize()), S.setScalar(term.r * (0.62 + rand() * 0.25))); alvList.push(M.clone());
  }
  const alvM = bioMat({ color: 0xec9ea6, roughness: 0.55, mottle: 0.25, rimStrength: 0.35, key: 'aw-alv' });
  inst(alvGeo, alvM, alvList, 'alveoli');

  // ------------------------------------------------------------ air moving in and out (illustrative symbols)
  const pathBranches = branches.filter(b => b.path);
  const pathPts = []; pathBranches.forEach(b => { for (let i = 0; i < 4; i++) pathPts.push(b.curve.getPointAt(i / 4)); }); pathPts.push(term.end.clone(), ductC.getPointAt(1));
  const pathC = curve(pathPts);
  const airBig = flowAlong(curve([V(0, 66, 0), V(0, 30, 0), V(0, 4, 0)]), { types: [{ id: 'o2', n: low ? 10 : 18, size: 1.6 }, { id: 'n2', n: low ? 30 : 60, size: 1.4 }], radius: 6.5, speed: 0.03, rand });
  const airSmall = flowAlong(pathC, { types: [{ id: 'o2', n: low ? 10 : 20, size: 0.45 }, { id: 'n2', n: low ? 25 : 60, size: 0.4 }], radius: 0.4, speed: 0.012, rand });
  G.add(airBig.group, airSmall.group);
  let t = 0;
  env.updaters.push((dt) => {
    t += dt; const f = Math.sin(t * Math.PI * 2 / 5); // one breath every 5 s: air in, then out
    airBig.speed = 0.045 * f; airSmall.speed = 0.012 * f; airBig.update(dt); airSmall.update(dt);
  });

  // ------------------------------------------------------------ viewpoints and anchors
  const br = (g) => pathBranches.find(b => b.g === g);
  const look = (b, u = 0.5) => b.curve.getPointAt(u);
  const side = (b, d, u = 0.5) => look(b, u).addScaledVector(b.plane, d).addScaledVector(Y, d * 0.25);
  const b1 = br(1), b5 = br(5);
  env.vps = {
    a_trachea: vp([42, 46, -46], [0, 26, 0]),
    a_bronchi: vp([10, 18, 92], [0, -8, 0]),
    a_bronchiole: { pos: side(b5, b5.r * 10), look: look(b5) },
    a_terminal: (() => { const lk = look(term, 0.3).lerp(ductC.getPointAt(1), 0.5); return { pos: lk.clone().addScaledVector(term.plane, 15).addScaledVector(Y, 3), look: lk }; })()
  };
  env.anchors = {
    trachea: V(0, 40, 10), rings: V(9.6, 30, 3), trachealis: V(0, 22, -10), carina: V(0, 3, 4), bronchus: look(b1, 0.6).add(V(0, b1.r * 1.2, 0)),
    plates: look(br(2), 0.5).addScaledVector(br(2).plane, br(2).r * 1.1), bronchiole: look(b5, 0.4).addScaledVector(b5.plane, b5.r * 1.2), muscle: look(b5, 0.7).addScaledVector(b5.plane, b5.r * 1.1),
    terminal: look(term, 0.5).addScaledVector(term.plane, term.r * 1.4), duct: ductC.getPointAt(0.5).addScaledVector(term.plane, term.r * 1.6), alveoli: ductC.getPointAt(1).addScaledVector(term.dir, term.r * 1.5)
  };
  env.hsRange = 260;
  env.stats = { generations: MAXG + 1, branches: branches.length };
  return env;
}
