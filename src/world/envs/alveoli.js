import * as THREE from 'three';
import { ConvexHull } from 'three/addons/math/ConvexHull.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeEnv, vp } from '../envkit.js';
import { bioMat } from '../materials.js';
import { V, blobGeo, redBloodCellGeo, rng } from '../parts.js';
import { curve, varTubeGeo, randomWalkers, labelSprite } from '../kit.js';
import { SDFGrid, meshField, smin, sdRoundCone, filterTris } from '../lib/sdf.js';
import { alveolarWallMat } from '../lib/tissue.js';
import { flowingRBCs } from '../lib/blood.js';
import { applyLook } from '../lib/lighting.js';

// The respiratory zone (version 1.1, rebuilt). 1 unit = 10 µm: alveoli ≈ 240 µm across, septa ≈ 11 µm thick,
// capillaries 8 µm, red blood cells 7.5 µm (CALIBRATED sizes; the layout of one acinus is simplified).
//
// The tissue is ONE continuous solid built from a signed distance field:
//   * every alveolus is the part of a sphere nearer its own centre than any other (a Voronoi foam), so neighbouring
//     alveoli SHARE a septum – nothing is a separate balloon;
//   * the alveolar duct and the respiratory bronchiole are lumens joined to the alveoli with smooth blends, so each
//     alveolus OPENS into the duct through a rounded mouth, and the bronchiole flares into the duct;
//   * one alveolus ("A", the one the pupil enters) is rebuilt at 2.5× the resolution with a genuinely 3D capillary
//     network: tubes on a Voronoi pattern bulging from the wall, as in scanning electron micrographs of
//     capillary casts. Distant walls carry a shader pattern of the same mesh size, so they read as the same tissue.
// Red blood cells move in single file INSIDE see-through capillaries, brightening as they load oxygen.

const DUCT_R = 6, X0 = -44, X_END = 38, R = 12;

export function buildAlveoli(ctx) {
  const { low } = ctx, rand = rng(42);
  const look = applyLook(new THREE.Group(), 'alveolar');
  const env = makeEnv('alveoli', { unitUm: 10, radius: 200, fog: look.fog, headlamp: look.headlamp, params: { exchange: true } });
  const G = env.group; applyLook(G, 'alveolar', { keyPos: [40, 80, 60] });

  // ---------------------------------------------------------------- alveolar centres: three rings round the duct + the terminal sac
  const C = [];
  [-26, -2, 22].forEach((x, ring) => { for (let i = 0; i < 6; i++) { const a = (i + ring * 0.5) / 6 * Math.PI * 2 + (rand() - 0.5) * 0.2, rr = DUCT_R + 9.5 + rand() * 1.2; C.push(V(x + (rand() - 0.5) * 3, Math.cos(a) * rr, Math.sin(a) * rr)); } });
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3; C.push(V(X_END + 9, Math.cos(a) * 11, Math.sin(a) * 11)); }
  C.push(V(X_END + 21, 0, 0));
  const NC = C.length, cx = new Float32Array(NC), cy = new Float32Array(NC), cz = new Float32Array(NC);
  C.forEach((c, i) => { cx[i] = c.x; cy[i] = c.y; cz[i] = c.z; });
  const L = new Float32Array(NC * NC); for (let i = 0; i < NC; i++) for (let j = 0; j < NC; j++) L[i * NC + j] = C[i].distanceTo(C[j]);
  // featured alveolus A: middle ring, facing the camera side (+z)
  let A = 6; for (let i = 6; i < 12; i++) if (C[i].z > C[A].z) A = i;
  const cA = C[A], out = V(0, cA.y, cA.z).normalize(); // A's direction away from the duct axis

  const T = low ? 1.7 : 1.1, tH = T / 2, TOUT = T; // septum thickness (11 µm at High; thicker at Low so it is resolved)
  // lumen of the respiratory bronchiole → alveolar duct (a polyline of round cones)
  const lumen = [[V(-100, 9, -6), 5.2], [V(-78, 5, -3), 5.4], [V(-58, 1.5, -0.5), 5.7], [V(X0, 0, 0), DUCT_R], [V(X_END + 4, 0, 0), DUCT_R]];
  const ductAir = (x, y, z) => { let d = 1e3; for (let i = 0; i < lumen.length - 1; i++) d = Math.min(d, sdRoundCone(x, y, z, lumen[i][0], lumen[i + 1][0], lumen[i][1], lumen[i + 1][1])); return d; };
  const bronchWall = (x, y, z) => { let d = 1e3; for (let i = 0; i < 3; i++) d = Math.min(d, sdRoundCone(x, y, z, lumen[i][0], lumen[i + 1][0], lumen[i][1] + 1.8, lumen[i + 1][1] + 1.6)); return d; };
  const near = { i1: 0, i2: 0, q1: 0, q2: 0 };
  const nearest2 = (x, y, z) => {
    let q1 = 1e9, q2 = 1e9, i1 = 0, i2 = 0;
    for (let i = 0; i < NC; i++) { const dx = x - cx[i], dy = y - cy[i], dz = z - cz[i], q = dx * dx + dy * dy + dz * dz; if (q < q1) { q2 = q1; i2 = i1; q1 = q; i1 = i; } else if (q < q2) { q2 = q; i2 = i; } }
    near.i1 = i1; near.i2 = i2; near.q1 = q1; near.q2 = q2; return near;
  };
  /** air: negative inside the air spaces (alveoli, duct, bronchiole) */
  const airAt = (x, y, z) => {
    const n = nearest2(x, y, z), d1 = Math.sqrt(n.q1), bis = (n.q2 - n.q1) / (2 * L[n.i1 * NC + n.i2]);
    const rho = Math.hypot(y, z), ring = x > X0 + 2 && x < X_END + 2 ? Math.exp(-((rho - DUCT_R - 0.6) ** 2) / 2.2) : 0; // free edge of each septum: the entrance ring
    return smin(Math.max(d1 - R, tH * (1 + 0.9 * ring) - bis), ductAir(x, y, z) + ring * 0.0, 2.2);
  };
  /** tissue: negative inside the wall material */
  const solidAt = (x, y, z) => {
    const a = airAt(x, y, z), d1 = Math.sqrt(near.q1);
    const envl = smin(d1 - (R + TOUT), Math.min(bronchWall(x, y, z), ductAir(x, y, z) - 1.2), 3);
    return Math.max(envl, -a);
  };

  // ---------------------------------------------------------------- coarse mesh of the whole acinus (chunked)
  const h = low ? 1.0 : 0.64, fb = R + 1.6, fbIn = fb - 0.8;
  const inFine = (x, y, z, m) => Math.abs(x - cA.x) < m && Math.abs(y - cA.y) < m && Math.abs(z - cA.z) < m;
  const coarse = meshField(solidAt, V(-104, -30, -30), V(X_END + 36, 30, 30), h, { chunk: low ? 40 : 48, keep: (x, y, z) => !inFine(x, y, z, fbIn), smooth: 1 });
  const wallM = alveolarWallMat();
  const wallMesh = new THREE.Group(); wallMesh.name = 'alveolar walls';
  coarse.forEach(g => { const m = new THREE.Mesh(g, wallM); m.userData.pick = 'alveolar wall (septum, shared by two alveoli)'; wallMesh.add(m); });
  G.add(wallMesh);

  // ---------------------------------------------------------------- the featured alveolus: a 3D capillary network on its inner surface
  // surface of A along direction d (first point where the air ends), or null if d leaves through the mouth
  const surfaceOf = (d) => {
    let lo = 0, hi = R + 2, P = V();
    if (airAt(cA.x + d.x * hi, cA.y + d.y * hi, cA.z + d.z * hi) < 0) return null;
    for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; P.copy(cA).addScaledVector(d, m); if (airAt(P.x, P.y, P.z) < 0) lo = m; else hi = m; }
    P.copy(cA).addScaledVector(d, hi);
    if (ductAir(P.x, P.y, P.z) < 2.2) return null; // at or near the mouth
    const beyond = P.clone().addScaledVector(d, 0.8); if (solidAt(beyond.x, beyond.y, beyond.z) > 0) return null; // a hole, not a wall
    return P;
  };
  const N = low ? 360 : 640, pts = [];
  for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), ph = i * 2.39996 + rand() * 0.25; pts.push(V(Math.cos(ph) * r, y, Math.sin(ph) * r)); }
  const hull = new ConvexHull().setFromPoints(pts);
  // Voronoi dual of the hull's triangles: nodes at triangle centres, edges between triangles sharing an edge
  const nodes = [], faceNode = new Map(), edgeFaces = new Map();
  hull.faces.forEach((f, fi) => {
    const vs = []; let e = f.edge; do { vs.push(e.head().point); e = e.next; } while (e !== f.edge);
    const d = vs.reduce((s, p) => s.add(p), V()).normalize().add(V(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.02)).normalize();
    const s = surfaceOf(d);
    faceNode.set(fi, s ? nodes.length : -1);
    if (s) nodes.push({ d, s, c: s.clone().addScaledVector(d, -0.04) });
    for (let k = 0; k < vs.length; k++) { const a = pts.indexOf(vs[k]), b = pts.indexOf(vs[(k + 1) % vs.length]), key = a < b ? a + '_' + b : b + '_' + a; (edgeFaces.get(key) || edgeFaces.set(key, []).get(key)).push(fi); }
  });
  const segs = [];
  edgeFaces.forEach(fs => { if (fs.length !== 2) return; const a = faceNode.get(fs[0]), b = faceNode.get(fs[1]); if (a >= 0 && b >= 0 && rand() > 0.08 && nodes[a].c.distanceTo(nodes[b].c) < 4) segs.push([a, b]); });
  const adj = new Map(); segs.forEach(([a, b]) => { (adj.get(a) || adj.set(a, []).get(a)).push(b); (adj.get(b) || adj.set(b, []).get(b)).push(a); });
  // paths followed by red blood cells: across the far wall, from the arteriole side (−x) to the venule side (+x)
  const facing = (j) => nodes[j].d.dot(out) > 0.35;
  const fxs = nodes.map((n, j) => facing(j) ? n.c.x : null).filter(v => v != null), fmin = Math.min(...fxs), fmax = Math.max(...fxs);
  const used = new Set(), paths = [];
  const starts = [...adj.keys()].filter(j => facing(j) && nodes[j].c.x < fmin + 2.5).sort(() => rand() - 0.5).slice(0, low ? 4 : 7);
  starts.forEach(s0 => {
    const path = [s0], seen = new Set([s0]); let cur = s0;
    for (let k = 0; k < 40; k++) {
      const nx = (adj.get(cur) || []).filter(j => !seen.has(j) && facing(j) && nodes[j].c.x > nodes[cur].c.x - 0.4).sort((a, b) => nodes[b].c.x - nodes[a].c.x + (rand() - 0.5) * 2)[0];
      if (nx == null) break; path.push(nx); seen.add(nx); cur = nx; if (nodes[cur].c.x > fmax - 1.5) break;
    }
    if (path.length > 6) { paths.push(curve(path.map(j => nodes[j].c))); for (let q = 1; q < path.length; q++) used.add(Math.min(path[q], path[q - 1]) + '_' + Math.max(path[q], path[q - 1])); }
  });
  const capR = 0.42, hf = low ? 0.36 : 0.235;
  const fine = new SDFGrid(cA.clone().subScalar(fb), cA.clone().addScalar(fb), hf);
  fine.map((v, x, y, z) => solidAt(x, y, z));
  segs.forEach(([a, b]) => { if (!used.has(Math.min(a, b) + '_' + Math.max(a, b))) fine.roundCone(nodes[a].c, nodes[b].c, capR, capR, { k: 0.28 }); });
  // vertex colour: capillary bulges (in front of the plain wall) are red with blood; the gaps between them are pale
  const gapC = new THREE.Color(0xe8b8bc), capC = new THREE.Color(0xc8626e), tmpC = new THREE.Color();
  const fineGeo = filterTris(fine.mesh({ smooth: 1, colour: (x, y, z) => { const a = airAt(x, y, z); const k = Math.min(1, Math.max(0, (-a - 0.03) / 0.2)) ** 0.8; tmpC.copy(gapC).lerp(capC, k); return [tmpC.r, tmpC.g, tmpC.b]; } }), (x, y, z) => inFine(x, y, z, fb));
  // aDet = 1 on A's own inner surface (real 3D capillaries); elsewhere in the fine box the shared wall pattern is used
  { const p = fineGeo.attributes.position.array, det = new Float32Array(p.length / 3);
    for (let v = 0; v < det.length; v++) { const x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2]; nearest2(x, y, z); const d1 = Math.sqrt(near.q1); det[v] = near.i1 === A && d1 < R + 0.3 ? Math.min(1, Math.max(0, (ductAir(x, y, z) - 1.5) / 1.5)) : 0; }
    fineGeo.setAttribute('aDet', new THREE.BufferAttribute(det, 1)); }
  const wallA = new THREE.Mesh(fineGeo, alveolarWallMat({ detail: true }));
  wallA.userData.pick = 'alveolar wall with its capillary network'; G.add(wallA);
  // see-through capillaries along the paths, with red blood cells inside them
  const glassM = bioMat({ color: 0xf2b4ba, roughness: 0.3, mottle: 0.05, rimStrength: 0.9, rim: 0xffffff, opacity: 0.38, side: THREE.DoubleSide, key: 'alv-glass' }); glassM.depthWrite = false;
  const glass = new THREE.Mesh(mergeGeometries(paths.map(pc => { const g = varTubeGeo(pc, () => capR * 1.05, { seg: 60, radial: 10 }); g.deleteAttribute('uv'); return g; })), glassM);
  glass.userData.pick = 'capillary (wall drawn see-through)'; glass.renderOrder = 4; G.add(glass);
  const x0 = fmin, x1 = fmax, satAt = (pc) => (u) => { const p = pc.getPointAt(u); return env.params.exchange ? 0.72 + 0.28 * Math.min(1, ((p.x - x0) / (x1 - x0)) / 0.35) : 0.72; };
  const flows = paths.map(pc => flowingRBCs(pc, { n: Math.max(3, Math.floor(pc.getLength() / 2.6)), size: 0.37, speed: 1.6 / pc.getLength(), squeeze: true, sat: satAt(pc), rand }));
  flows.forEach(f => { f.mesh.userData.pick = 'red blood cell (inside a capillary)'; G.add(f.mesh); });

  // ---------------------------------------------------------------- air in alveolus A (symbols): O2, CO2 and N2 moving at random
  const box = { min: cA.clone().addScalar(-6), max: cA.clone().addScalar(6) };
  const o2 = randomWalkers({ id: 'o2', n: low ? 8 : 14, size: 0.38, clear: 4.5, box, axis: 2, dir: 1, jitter: 2.2, drift: 0, rand });
  const co2 = randomWalkers({ id: 'co2', n: low ? 3 : 6, size: 0.38, clear: 4.5, box, axis: 2, dir: -1, jitter: 2.2, drift: 0, rand });
  const n2 = randomWalkers({ id: 'n2', n: low ? 14 : 28, size: 0.32, clear: 4.5, box, axis: 2, dir: 1, jitter: 2.2, drift: 0, rand });
  [o2, co2, n2].forEach(w => { w.recycle = false; G.add(w.mesh); });

  // ---------------------------------------------------------------- where the magnified section is taken from: a marker on A's wall
  const farWall = surfaceOf(out) || cA.clone().addScaledVector(out, R);
  const tang = V(1, 0, 0), up2 = V().crossVectors(out, tang).normalize();
  const markP = (surfaceOf(out.clone().addScaledVector(tang, 0.45).normalize()) || farWall).clone().addScaledVector(out, -0.35);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.07, 6, 40), new THREE.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: 0.85 }));
  ring.position.copy(markP); ring.lookAt(markP.clone().sub(out)); ring.userData.noPick = true; G.add(ring);
  const ringL = labelSprite('this piece of wall is magnified in the next views', { font: 20, bg: 'rgba(40,24,30,0.7)' }); ringL.position.copy(markP).addScaledVector(out, -1.2).addScaledVector(up2, 2.3); G.add(ringL);

  // ---------------------------------------------------------------- magnified wall section (enrichment), V1.1: an organic septum
  // A piece of the wall between two alveoli, cut across. The septum is one continuous curved sheet: type I cells cover both
  // faces, capillaries run through the middle and bulge it (the thin side of each bulge is where exchange is fastest),
  // interstitium fills the gaps. The cut face at the front shows the layers. Type II cells sit in the corners; a
  // macrophage crawls on the surface. Not to scale beyond the stated magnification.
  const sec = new THREE.Group(); sec.position.set(0, -78, 0); G.add(sec);
  const k = 4, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(), S = V(1, 1, 1);
  const W = 46, D2 = 22, rc = 0.42 * k;
  const caps = [-15, -5, 5, 15].map((x, i) => ({ x, y: (i % 2 ? -1 : 1) * 0.32 * rc })); // alternate sides: thin side faces one alveolus
  const mid = (x, z) => 0.7 * Math.sin(0.16 * x + 0.21 * z) + 0.35 * Math.sin(0.41 * x - 0.13 * z + 1.3);
  const halfT = (x, side) => { let h = 0.32; caps.forEach(c => { const u = (x - c.x) / (rc * 1.35); if (Math.abs(u) < 1) h = Math.max(h, Math.sqrt(1 - u * u) * (rc + 0.32) + side * c.y); }); return h; };
  const surf = (side, off = 0) => {
    const g = new THREE.PlaneGeometry(W, D2, low ? 90 : 180, low ? 22 : 44); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, mid(x, z) + side * (halfT(x, side) + off)); }
    if (side < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } }
    g.computeVertexNormals(); return g;
  };
  const t1M = bioMat({ color: 0xf2b8c0, roughness: 0.5, mottle: 0.25, rimStrength: 0.25, key: 'alv-t1' }), t2M = bioMat({ color: 0xe6c0a0, roughness: 0.55, mottle: 0.3, opacity: 0.7, key: 'alv-t2' });
  [1, -1].forEach(sg => { const m = new THREE.Mesh(surf(sg), t1M); m.userData.pick = 'type I alveolar cell (very thin)'; sec.add(m);
    const f = new THREE.Mesh(surf(sg, 0.14), new THREE.MeshStandardMaterial({ color: 0xfff0a0, transparent: true, opacity: 0.28, roughness: 0.2, depthWrite: false })); f.userData.pick = 'surfactant film (on the moist lining)'; sec.add(f); });
  // the cut face (front edge, z = +D2/2): interstitium between the two sheets, with holes for the capillaries
  const zf = D2 / 2, shape = new THREE.Shape(), NS = 160;
  for (let i = 0; i <= NS; i++) { const x = -W / 2 + W * i / NS; const y = mid(x, zf) + halfT(x, 1); i ? shape.lineTo(x, y) : shape.moveTo(x, y); }
  for (let i = NS; i >= 0; i--) { const x = -W / 2 + W * i / NS; shape.lineTo(x, mid(x, zf) - halfT(x, -1)); }
  caps.forEach(c => { const hole = new THREE.Path(); hole.absarc(c.x, mid(c.x, zf) + c.y, rc, 0, Math.PI * 2, true); shape.holes.push(hole); });
  const face = new THREE.Mesh(new THREE.ShapeGeometry(shape, 4), bioMat({ color: 0xead2d8, roughness: 0.8, mottle: 0.25, key: 'alv-int' })); face.position.z = zf + 0.02; face.userData.pick = 'interstitium (elastic fibres) between the two cell layers'; sec.add(face);
  // thin type I rim on the cut face, so both cell layers read as separate from the interstitium
  [1, -1].forEach(sg => { const pts = []; for (let i = 0; i <= NS; i++) { const x = -W / 2 + W * i / NS; pts.push(V(x, mid(x, zf) + sg * (halfT(x, sg) - 0.1), zf + 0.06)); }
    const rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, 0.12, 5), bioMat({ color: 0xd0707e, roughness: 0.5, key: 'alv-t1rim' })); rim.userData.pick = 'type I alveolar cell (very thin)'; sec.add(rim); });
  // capillaries running through the septum: endothelium tube, lumen, red cells
  const endoM = bioMat({ color: 0xd88890, roughness: 0.5, side: THREE.DoubleSide, key: 'alv-endo' }), lumM = bioMat({ color: 0x8a2a34, roughness: 0.6, side: THREE.BackSide, key: 'alv-lum' });
  const rbcG = redBloodCellGeo(0.34 * k, 24, 10), rbcM = new THREE.MeshStandardMaterial({ color: 0xc8222e, roughness: 0.55 });
  caps.forEach((c, i) => {
    const pts = []; for (let j = 0; j <= 12; j++) { const z = -D2 / 2 + D2 * j / 12; pts.push(V(c.x + 0.4 * Math.sin(z * 0.3 + i), mid(c.x, z) + c.y, z)); }
    const cc = new THREE.CatmullRomCurve3(pts);
    const wall = new THREE.Mesh(new THREE.TubeGeometry(cc, 40, rc, 24, false), endoM); wall.userData.pick = 'capillary (wall one cell thick)'; sec.add(wall);
    const lum = new THREE.Mesh(new THREE.TubeGeometry(cc, 40, rc - 0.16, 24, false), lumM); lum.userData.pick = 'capillary (cut open)'; sec.add(lum);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rc - 0.08, 0.1, 6, 40), bioMat({ color: 0xb85a66, key: 'alv-endor' })); ring.position.copy(cc.getPointAt(1)); ring.userData.pick = 'endothelial cell (capillary wall)'; sec.add(ring);
    const r = new THREE.Mesh(rbcG, rbcM); r.position.copy(cc.getPointAt(0.88)); r.rotation.set(0.3 * i, 0.5 + i, 0.2); r.userData.pick = 'red blood cell'; sec.add(r);
  });
  // type II cell in a corner between capillary bulges on the upper face, with lamellar bodies of surfactant
  const t2x = 0, t2 = new THREE.Group(); t2.position.set(t2x, mid(t2x, 4) + halfT(t2x, 1) + 0.55 * k, 4);
  const t2b = new THREE.Mesh(blobGeo(0.9 * k, { seg: 22, sx: 1.25, sy: 0.75, sz: 1.1, seed: 9, amp: 0.06 }), t2M); t2b.userData.pick = 'type II alveolar cell (makes surfactant)'; t2.add(t2b);
  const lbIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 10, 8), bioMat({ color: 0xfff2b0, roughness: 0.4, key: 'alv-lb' }), 9); lbIM.userData.pick = 'lamellar bodies (stored surfactant)';
  for (let i = 0; i < 9; i++) { { const th = rand() * 6.28, ph = Math.acos(2 * rand() - 1), rr = 0.62 * Math.cbrt(rand()); M.compose(P.set(Math.sin(ph) * Math.cos(th) * 4.5 * rr, Math.cos(ph) * 2.7 * rr, Math.sin(ph) * Math.sin(th) * 3.96 * rr), Q.identity(), S.setScalar(0.8 + rand() * 0.6)); }; lbIM.setMatrixAt(i, M); } t2.add(lbIM); sec.add(t2);
  // nuclei of type I cells: flattened bulges on the thin sheet
  [[-10, 1, -5], [10, -1, -4], [-20, 1, 3]].forEach(([x, sg, z], i) => { const n = new THREE.Mesh(blobGeo(1.3, { seg: 14, sx: 1.7, sy: 0.4, sz: 1.2, seed: 2 + i }), bioMat({ color: 0x9a6aa8, key: 'alv-n' })); n.position.set(x, mid(x, z) + sg * (halfT(x, sg) + 0.15), z); n.userData.pick = 'nucleus of a type I cell'; sec.add(n); });
  const macx = 11, mac = new THREE.Mesh(blobGeo(1.8, { seg: 22, amp: 0.22, freq: 2.4, seed: 12, sy: 0.75 }), bioMat({ color: 0xd8d0e8, roughness: 0.5, key: 'alv-mac' }));
  mac.position.set(macx, mid(macx, -3) + halfT(macx, 1) + 1.1, -3); mac.userData.pick = 'alveolar macrophage (white blood cell)'; sec.add(mac);
  const sl = labelSprite('The ringed piece of alveolar wall, cut across  (magnified ×4 more)', { font: 24 }); sl.position.set(0, 10, 0); sec.add(sl);
  const al1 = labelSprite('air in alveolus', { font: 20, bg: 'rgba(10,20,30,0.55)' }); al1.position.set(-6, 6.5, 9); sec.add(al1);
  const al2 = labelSprite('air in next alveolus', { font: 20, bg: 'rgba(10,20,30,0.55)' }); al2.position.set(-6, -6.5, 9); sec.add(al2);

  // ---------------------------------------------------------------- animation
  env.updaters.push((dt) => { flows.forEach(f => f.update(dt)); o2.update(dt); co2.update(dt); n2.update(dt); });

  // ---------------------------------------------------------------- viewpoints + anchors
  const ringAng = (i) => Math.atan2(C[i].z, C[i].y);
  const nb = [6, 7, 8, 9, 10, 11].filter(i => i !== A).sort((a, b) => Math.abs(ringAng(a) - ringAng(A)) - Math.abs(ringAng(b) - ringAng(A)))[0];
  const sharedDir = C[nb].clone().add(cA).multiplyScalar(0.5); sharedDir.x = cA.x; const sharedP = V(cA.x - 4, 0, 0).addScaledVector(V(0, sharedDir.y, sharedDir.z).normalize(), DUCT_R + 2.2);
  const netP = nodes.filter((n, j) => facing(j)).sort((a, b) => b.d.dot(out) - a.d.dot(out))[3]?.c || farWall;
  const rbcP = paths.length ? paths[0].getPointAt(0.5) : farWall;
  const dG = out.clone().addScaledVector(tang, -0.75).normalize(), sG = surfaceOf(dG) || farWall;
  const camNet = sG.clone().addScaledVector(dG, -3.2).addScaledVector(up2, 0.8);
  env.vps = {
    al_duct: vp([X0 + 4, 1.2, 0.8], [X_END, -0.5, 0]),
    al_inside: { pos: cA.clone().addScaledVector(out, -5.5).add(V(-1.5, 0, 0)), look: cA.clone().addScaledVector(out, 8).add(V(1.5, 0, 0)) },
    al_net: { pos: camNet, look: farWall.clone().addScaledVector(tang, 3).addScaledVector(out, -1.5) },
    al_section: vp([8, -67, 34], [0, -79, 0])
  };
  env.anchors = {
    cluster: V(-6, 2.5, DUCT_R - 1.8), duct: V(X0 + 18, -DUCT_R + 1.6, 1.5), sac: V(X_END + 6, 0.8, 0), shared: sharedP,
    wall: markP.clone().addScaledVector(out, -0.6), moist: farWall.clone().addScaledVector(out, -1.4).addScaledVector(tang, -4).addScaledVector(up2, -2.5),
    capillary: netP.clone().addScaledVector(out, -0.7), rbc: rbcP.clone().addScaledVector(out, -0.6), air: cA.clone(),
    type1: V(-10, -78 + mid(-10, 8) + halfT(-10, 1) + 0.9, 8), type2: V(t2x, -78 + t2.position.y + 3.2, 8), macrophage: V(macx, -78 + mac.position.y + 2.4, -3), seccap: V(caps[2].x, -78 + mid(caps[2].x, zf) + caps[2].y, zf + 1)
  };
  env.onSet.cut = () => {};
  env.hsRange = 120;
  env.alvA = A; env.stats = { paths: paths.length, rbcs: flows.reduce((s, f) => s + f.mesh.count, 0), segments: segs.length, chunks: coarse.length };
  return env;
}
