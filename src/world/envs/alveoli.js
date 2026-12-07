import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeEnv, vp, addLights } from '../envkit.js';
import { bioMat, membraneMat } from '../materials.js';
import { V, blobGeo, redBloodCellGeo, rng } from '../parts.js';
import { curve, varTubeGeo, rbcColour, randomWalkers, labelSprite } from '../kit.js';
import { cellSheetTexture, tiled } from '../textures.js';

// An acinus: alveolar duct with alveoli opening off it, ending in an alveolar sac (1 unit = 10 µm; alveoli ≈ 220 µm
// across, capillaries ≈ 8 µm, red blood cells ≈ 7.5 µm: CALIBRATED sizes, simplified layout).
// Alveoli are PACKED: each is a sphere clipped by the planes half-way to its neighbours (a Voronoi foam), so neighbours
// SHARE walls (the interalveolar septum) – there are no isolated balloons. Every alveolus opens into the duct.
// Every wall carries a dense capillary net (texture); one alveolus ("A") has a real 3D capillary net with red blood
// cells moving in single file INSIDE the capillaries and turning bright red as they load oxygen in the first third of
// the capillary. A separate magnified wall section (enrichment) shows type I and type II alveolar cells.

const DUCT_R = 7, X_END = 56;

function capillaryNetTexture(size = 512, seed = 5) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#f3c6c6'; g.fillRect(0, 0, size, size);
  const n = 70, pts = []; for (let i = 0; i < n; i++) pts.push([r() * size, r() * size]);
  g.lineCap = 'round';
  for (const pass of [[9, '#b8323e'], [5, '#d4505a']]) {
    g.lineWidth = pass[0]; g.strokeStyle = pass[1];
    for (let i = 0; i < n; i++) {
      const [x, y] = pts[i]; const near = pts.map((p, j) => [j, Math.hypot(((p[0] - x + size * 1.5) % size) - size / 2, ((p[1] - y + size * 1.5) % size) - size / 2)]).sort((a, b) => a[1] - b[1]).slice(1, 4);
      for (const [j] of near) { const p = pts[j]; let dx = ((p[0] - x + size * 1.5) % size) - size / 2, dy = ((p[1] - y + size * 1.5) % size) - size / 2; for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + dx / 2 + (r() - 0.5) * 14, y + oy + dy / 2 + (r() - 0.5) * 14, x + ox + dx, y + oy + dy); g.stroke(); } }
    }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function buildAlveoli(ctx) {
  const { low } = ctx, rand = rng(42);
  const env = makeEnv('alveoli', { unitUm: 10, radius: 200, fog: { color: 0x1b1218, density: 0.004 }, params: { exchange: true } });
  const G = env.group;
  addLights(G, { sky: 0xfff2f0, ground: 0x2a1a20, hemi: 1.35, key: 1.4, keyPos: [60, 90, 120] });
  // ---------------------------------------------------------------- centres: rings round the duct + the terminal sac
  const C = [];
  for (let ring = 0; ring < 4; ring++) {
    const x = -36 + ring * 22, k = 6, off = ring * 0.5;
    for (let i = 0; i < k; i++) { const a = (i + off) / k * Math.PI * 2 + (rand() - 0.5) * 0.25, rr = DUCT_R + 11 + rand() * 2; C.push(V(x + (rand() - 0.5) * 4, Math.cos(a) * rr, Math.sin(a) * rr)); }
  }
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; C.push(V(X_END + 6, Math.cos(a) * 12, Math.sin(a) * 12)); }
  C.push(V(X_END + 18, 0, 0));
  const R = 13.5, GAP = 0.18;
  // the alveolus with the 3D capillary net: on the outside of the cluster, facing the camera side (+z)
  let A = 0; C.forEach((c, i) => { if (Math.abs(c.x - 8) < 12 && c.z > C[A].z) A = i; });
  // ---------------------------------------------------------------- build each alveolus (clipped sphere, mouth removed)
  const wallGeos = [], dirs = [], seg = low ? 18 : 30;
  const sph = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.66)); const sp = sph.attributes.position;
  const ductRho = (p) => p.x > X_END + 2 ? 99 : Math.hypot(p.y, p.z); // radial distance from the duct axis
  const surf = []; // per alveolus: function dir -> radius (for placing the capillary net on A)
  C.forEach((c, ai) => {
    const nb = C.map((d, j) => j !== ai && d.distanceTo(c) < 2.2 * R ? { n: d.clone().sub(c).normalize(), h: d.distanceTo(c) / 2 - GAP } : null).filter(Boolean);
    const radius = (dir) => {
      let t = R; for (const q of nb) { const dn = dir.dot(q.n); if (dn > 1e-3) t = Math.min(t, q.h / dn); }
      return t;
    };
    const mouth = (dir, t) => { const P = c.clone().addScaledVector(dir, t); return ductRho(P) < DUCT_R + 0.6; };
    surf[ai] = radius;
    const pos = [], keep = [], D = V();
    for (let i = 0; i < sp.count; i++) {
      D.fromBufferAttribute(sp, i); let t = radius(D);
      // stop at the duct: the wall meets the duct surface here (the alveolus opens into it)
      for (let k = 1; k <= 16; k++) { const tt = t * k / 16; if (ductRho(c.clone().addScaledVector(D, tt)) < DUCT_R) { t = tt; break; } }
      pos.push(c.x + D.x * t, c.y + D.y * t, c.z + D.z * t); keep.push(!mouth(D, t * 0.999));
    }
    const idx = [], src = sph.index.array;
    for (let i = 0; i < src.length; i += 3) if (keep[src[i]] || keep[src[i + 1]] || keep[src[i + 2]]) { if (!(keep[src[i]] && keep[src[i + 1]] && keep[src[i + 2]])) continue; idx.push(src[i], src[i + 1], src[i + 2]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', sph.attributes.uv.clone()); g.setIndex(idx); g.computeVertexNormals();
    wallGeos.push(g);
  });
  // capillary net on every wall: capillaries (red) so close together that only small gaps (pale) remain between them
  const net = cellSheetTexture({ base: '#f6d0d0', edge: '#b42c3a', nucleus: '#b42c3a', cells: 16, nuclei: false, seed: 21, edgeW: 0.32, tone: 0.08, size: low ? 256 : 512 });
  const cut = new THREE.Plane(V(0, 0, -1), 1000); // cut-away (al_duct): removes the front half of the acinus
  const wallM = bioMat({ color: 0xffffff, map: tiled(net.map, 3, 2), bumpMap: tiled(net.bump, 3, 2), bumpScale: 0.6, roughness: 0.55, mottle: 0.12, side: THREE.DoubleSide, rimStrength: 0.3, rim: 0xffd8d8, clip: [cut], key: 'alv-wall' });
  const others = wallGeos.filter((_, i) => i !== A);
  const walls = new THREE.Mesh(mergeGeometries(others), wallM); walls.userData.pick = 'alveolus wall (with capillary network)'; G.add(walls);
  const wallAM = bioMat({ color: 0xf6c8c8, roughness: 0.5, mottle: 0.15, opacity: 0.42, side: THREE.DoubleSide, rimStrength: 0.4, rim: 0xffe0e0, clip: [cut], key: 'alv-wallA' }); wallAM.depthWrite = false;
  const wallA = new THREE.Mesh(wallGeos[A], wallAM); wallA.userData.pick = 'alveolus wall (one cell thick)'; wallA.renderOrder = 3; G.add(wallA);
  // ---------------------------------------------------------------- the duct (walls are the rims of the alveolar mouths) + respiratory bronchiole
  const rimM = bioMat({ color: 0xe8a0a8, roughness: 0.55, mottle: 0.2, clip: [cut], key: 'alv-rim' });
  const rimG = new THREE.TorusGeometry(DUCT_R + 0.3, 0.45, 6, 40); rimG.rotateY(Math.PI / 2);
  const rimIM = new THREE.InstancedMesh(rimG, rimM, 6); rimIM.userData.pick = 'alveolar duct (rings of smooth muscle and elastic fibres)';
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(), S = V(1, 1, 1);
  for (let i = 0; i < 6; i++) { M.compose(P.set(-47 + i * 22 * 0.97, 0, 0), Q.identity(), S.set(1, 1, 1)); rimIM.setMatrixAt(i, M); } G.add(rimIM);
  const rb = new THREE.Mesh(varTubeGeo(curve([[-95, 8, -6], [-75, 3, -2], [-50, 0, 0]]), (u) => 6.5 + 1 * u, { seg: 24, radial: 24 }), bioMat({ color: 0xdc969a, roughness: 0.6, mottle: 0.3, side: THREE.DoubleSide, key: 'alv-rb' }));
  rb.userData.pick = 'respiratory bronchiole'; G.add(rb);
  // ---------------------------------------------------------------- 3D capillary net on alveolus A (outer side) with red blood cells
  const cA = C[A], ico = new THREE.IcosahedronGeometry(1, low ? 5 : 8), ip = ico.attributes.position;
  const nodes = [], key = (x, y, z) => `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`, map = new Map(), edges = new Set();
  const nodeOf = (i) => { const d0 = V().fromBufferAttribute(ip, i).normalize(), k = key(d0.x, d0.y, d0.z); if (!map.has(k)) { const d = d0.clone().add(V(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.035)).normalize(); const t = surf[A](d); const p = cA.clone().addScaledVector(d, t + 0.55); map.set(k, nodes.length); nodes.push({ p, d, ok: ductRho(p) > DUCT_R + 1.2 && d.z > -0.35 }); } return map.get(k); };
  for (let i = 0; i < ip.count; i += 3) { const a = nodeOf(i), b = nodeOf(i + 1), c = nodeOf(i + 2); [[a, b], [b, c], [c, a]].forEach(([x, y]) => edges.add(x < y ? x + '_' + y : y + '_' + x)); }
  const segs = [...edges].map(e => e.split('_').map(Number)).filter(([a, b]) => nodes[a].ok && nodes[b].ok && rand() < 0.74);
  // paths across the net from the arteriole side (low x, deoxygenated blood) to the venule side (high x)
  const outward = V(cA.x, cA.y, cA.z).sub(V(cA.x, 0, 0)).normalize(), facing = (j) => nodes[j].d.dot(outward) > 0.25;
  const used = new Set(), xs0 = nodes.filter(n => n.ok).map(n => n.p.x), xmin = Math.min(...xs0), xmax = Math.max(...xs0);
  const adj = new Map(); segs.forEach(([a, b]) => { (adj.get(a) || adj.set(a, []).get(a)).push(b); (adj.get(b) || adj.set(b, []).get(b)).push(a); });
  const fx = [...adj.keys()].filter(facing).map(i => nodes[i].p.x), fmin = Math.min(...fx), fmax = Math.max(...fx);
  const starts = [...adj.keys()].filter(i => facing(i) && nodes[i].p.x < fmin + 3).sort(() => rand() - 0.5).slice(0, low ? 5 : 9);
  const paths = [];
  starts.forEach(s0 => { const path = [s0]; let cur = s0; const seen = new Set([s0]); for (let k = 0; k < 60; k++) { const nx = (adj.get(cur) || []).filter(j => !seen.has(j) && facing(j) && nodes[j].p.x > nodes[cur].p.x - 0.6).sort((a, b) => nodes[b].p.x - nodes[a].p.x + (rand() - 0.5) * 3)[0]; if (nx == null) break; path.push(nx); seen.add(nx); cur = nx; if (nodes[cur].p.x > fmax - 2) break; } if (path.length > 6) { paths.push(curve(path.map(i => nodes[i].p))); for (let q = 1; q < path.length; q++) used.add(Math.min(path[q], path[q - 1]) + '_' + Math.max(path[q], path[q - 1])); } });
  const capR = 0.4, cyl = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
  const netSegs = segs.filter(([a, b]) => !used.has(Math.min(a, b) + '_' + Math.max(a, b)));
  const capIM = new THREE.InstancedMesh(cyl, vesselLike(), netSegs.length); capIM.userData.pick = 'capillary';
  const jointIM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), capIM.material, nodes.length); jointIM.userData.pick = 'capillary';
    const colAt = (x) => rbcColour(Math.min(1, 0.72 + 0.28 * Math.min(1, ((x - xmin) / (xmax - xmin)) / 0.35)));
  netSegs.forEach(([a, b], i) => { const pa = nodes[a].p, pb = nodes[b].p, d = pb.clone().sub(pa), L = d.length(); Q.setFromUnitVectors(V(0, 1, 0), d.normalize()); M.compose(pa.clone().lerp(pb, 0.5), Q, S.set(capR, L, capR)); capIM.setMatrixAt(i, M); capIM.setColorAt(i, colAt((pa.x + pb.x) / 2).lerp(new THREE.Color(0xf4c8c8), 0.2)); });
  nodes.forEach((n, i) => { M.compose(n.p, Q.identity(), S.setScalar(n.ok ? capR * 1.02 : 0)); jointIM.setMatrixAt(i, M); jointIM.setColorAt(i, colAt(n.p.x).lerp(new THREE.Color(0xf4c8c8), 0.2)); });
  G.add(capIM, jointIM);
  // the capillaries the red blood cells are followed along are drawn see-through
  const glassM = bioMat({ color: 0xf0b8bc, roughness: 0.3, mottle: 0.05, rimStrength: 0.9, rim: 0xffffff, opacity: 0.4, side: THREE.DoubleSide, key: 'alv-glass' }); glassM.depthWrite = false;
  const glass = new THREE.Mesh(mergeGeometries(paths.map(pc => { const g = varTubeGeo(pc, () => capR * 1.05, { seg: 60, radial: 10 }); g.deleteAttribute('uv'); return g; })), glassM); glass.userData.pick = 'capillary (wall drawn see-through)'; glass.renderOrder = 4; G.add(glass);
  const rbcs = [];
  paths.forEach((pc, k) => { const L = pc.getLength(), n = Math.max(2, Math.floor(L / 3.2)); for (let i = 0; i < n; i++) rbcs.push({ pc, u: i / n + rand() * 0.05, L, rot: rand() * 6 }); });
  const rbcIM = new THREE.InstancedMesh(redBloodCellGeo(0.36, 16, 8), new THREE.MeshStandardMaterial({ roughness: 0.6, color: 0xffffff }), rbcs.length); rbcIM.userData.pick = 'red blood cell (inside a capillary)'; rbcIM.frustumCulled = false; 
  G.add(rbcIM);
  // ---------------------------------------------------------------- air in alveolus A (symbols): O2, CO2 and N2 moving at random
  const box = { min: cA.clone().addScalar(-6), max: cA.clone().addScalar(6) };
  const o2 = randomWalkers({ id: 'o2', n: low ? 10 : 18, size: 0.6, box, axis: 2, dir: 1, jitter: 2.2, drift: 0, rand });
  const co2 = randomWalkers({ id: 'co2', n: low ? 4 : 7, size: 0.6, box, axis: 2, dir: -1, jitter: 2.2, drift: 0, rand });
  const n2 = randomWalkers({ id: 'n2', n: low ? 20 : 40, size: 0.5, box, axis: 2, dir: 1, jitter: 2.2, drift: 0, rand });
  [o2, co2, n2].forEach(w => { w.recycle = false; G.add(w.mesh); });

  // ---------------------------------------------------------------- magnified wall section (enrichment): type I + type II cells
  const sec = new THREE.Group(); sec.position.set(0, -78, 0); G.add(sec);
  const k = 4; // section drawn ×4 compared with the acinus (labelled)
  const t1M = bioMat({ color: 0xf2b8c0, roughness: 0.5, mottle: 0.2, key: 'alv-t1' }), t2M = bioMat({ color: 0xe6c0a0, roughness: 0.55, mottle: 0.3, key: 'alv-t2' });
  const W = 46, D2 = 22;
  [1, -1].forEach(sg => { // type I cells: very thin, flat, covering ≈ 95 % of the surface (each wall face)
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12 * k, D2), t1M); sheet.position.y = sg * 1.05 * k; sheet.userData.pick = 'type I alveolar cell (very thin)'; sec.add(sheet);
    const nuc = new THREE.Mesh(blobGeo(1.3, { seg: 14, sx: 1.6, sy: 0.45, sz: 1.2, seed: 2 + sg }), bioMat({ color: 0x8a5aa0, key: 'alv-n' })); nuc.position.set(-12 * sg, sg * 1.25 * k, -4); nuc.userData.pick = 'nucleus of a type I cell'; sec.add(nuc);
  });
  const bmSlab = new THREE.Mesh(new THREE.BoxGeometry(W, 1.6 * k, D2), bioMat({ color: 0xead6dc, roughness: 0.75, opacity: 0.55, side: THREE.DoubleSide, key: 'alv-int' })); bmSlab.userData.pick = 'interstitium (elastic fibres)'; bmSlab.material.depthWrite = false; sec.add(bmSlab);
  const capS = new THREE.Mesh(new THREE.CylinderGeometry(0.42 * k, 0.42 * k, D2 + 0.2, 20, 1, true), bioMat({ color: 0xc84a56, roughness: 0.5, side: THREE.DoubleSide, opacity: 0.7, key: 'alv-capS' })); capS.rotation.x = Math.PI / 2; capS.position.set(6, 0, 0); capS.userData.pick = 'capillary (cut open)'; sec.add(capS);
  const rS = new THREE.Mesh(redBloodCellGeo(0.36 * k, 24, 10), new THREE.MeshStandardMaterial({ color: 0xc8222e, roughness: 0.6 })); rS.position.set(6, 0, 3); rS.rotation.y = 0.4; rS.userData.pick = 'red blood cell'; sec.add(rS);
  const t2 = new THREE.Group(); t2.position.set(-6, 1.05 * k + 0.24 * k * 3.5, 4);
  const t2b = new THREE.Mesh(blobGeo(0.9 * k, { seg: 22, sx: 1.25, sy: 0.85, sz: 1.1, seed: 9, amp: 0.06 }), t2M); t2b.userData.pick = 'type II alveolar cell (makes surfactant)'; t2.add(t2b);
  const lbIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 10, 8), bioMat({ color: 0xfff2b0, roughness: 0.4, key: 'alv-lb' }), 9); lbIM.userData.pick = 'lamellar bodies (stored surfactant)';
  for (let i = 0; i < 9; i++) { M.compose(P.set((rand() - 0.5) * 4.5, (rand() - 0.2) * 2.2, (rand() - 0.5) * 3.5), Q.identity(), S.setScalar(0.8 + rand() * 0.6)); lbIM.setMatrixAt(i, M); } t2.add(lbIM); sec.add(t2);
  const surf2 = new THREE.Mesh(new THREE.BoxGeometry(W, 0.08 * k, D2), new THREE.MeshStandardMaterial({ color: 0xfff0a0, transparent: true, opacity: 0.45, roughness: 0.2 })); surf2.position.y = 1.05 * k + 0.12 * k; surf2.userData.pick = 'surfactant film (on the moist lining)'; sec.add(surf2);
  const mac = new THREE.Mesh(blobGeo(1.8, { seg: 20, amp: 0.18, freq: 2, seed: 12 }), bioMat({ color: 0xd8d0e8, roughness: 0.5, key: 'alv-mac' })); mac.position.set(14, 1.05 * k + 1.9, -3); mac.userData.pick = 'alveolar macrophage (white blood cell)'; sec.add(mac);
  const sl = labelSprite('Alveolar wall in section  (magnified ×4 more)', { font: 24 }); sl.position.set(0, 12, 0); sec.add(sl);
  const al1 = labelSprite('air in alveolus', { font: 20, bg: 'rgba(10,20,30,0.55)' }); al1.position.set(-18, 8, 6); sec.add(al1);
  const al2 = labelSprite('air in next alveolus', { font: 20, bg: 'rgba(10,20,30,0.55)' }); al2.position.set(-18, -8, 6); sec.add(al2);
  // ---------------------------------------------------------------- animation
  const Mx = new THREE.Matrix4(), T = V(), col = new THREE.Color(), E = new THREE.Euler();
  env.updaters.push((dt) => {
    for (let i = 0; i < rbcs.length; i++) {
      const r = rbcs[i]; r.u = (r.u + dt * 1.8 / r.L) % 1; r.pc.getPointAt(r.u, P); r.pc.getTangentAt(r.u, T);
      Q.setFromUnitVectors(V(0, 0, 1), T); Q.multiply(new THREE.Quaternion().setFromEuler(E.set(0, 0, r.rot)));
      let k2 = 1; const cam = ctx.camera; if (cam) { const d = cam.position.distanceTo(P); k2 = d < 1.2 ? 0 : d > 2 ? 1 : (d - 1.2) / 0.8; }
      Mx.compose(P, Q, S.setScalar(k2)); rbcIM.setMatrixAt(i, Mx);
      // saturation rises from ≈ 75 % to ≈ 98 % in the first third of the capillary, then stays (equilibrium)
      rbcIM.setColorAt(i, rbcColour(env.params.exchange ? 0.72 + 0.28 * Math.min(1, ((P.x - xmin) / (xmax - xmin)) / 0.35) : 0.72, col));
    }
    rbcIM.instanceMatrix.needsUpdate = true; if (rbcIM.instanceColor) rbcIM.instanceColor.needsUpdate = true;
    o2.update(dt); co2.update(dt); n2.update(dt);
  });
  // ---------------------------------------------------------------- viewpoints + anchors
  env.vps = {
    al_duct: vp([-40, 30, 92], [6, -2, 0]),
    al_inside: { pos: cA.clone().addScaledVector(outward, -4).add(V(-3, 0, 0)), look: cA.clone().addScaledVector(outward, 10).add(V(2, 0, 0)) },
    al_net: { pos: cA.clone().addScaledVector(outward, 25).add(V(0, 3, 0)), look: cA.clone().addScaledVector(outward, 10) },
    al_section: vp([8, -67, 34], [0, -79, 0])
  };
  env.anchors = {
    cluster: V(-14, 24, 22), duct: V(-46, 9, 3), sac: V(X_END + 18, 10, 8), shared: C[(A + 1) % C.length].clone().lerp(cA, 0.5),
    wall: cA.clone().addScaledVector(outward, 11), moist: cA.clone().addScaledVector(outward, 6).add(V(4, 4, 0)), capillary: nodes.find(n => n.ok && n.d.dot(outward) > 0.85)?.p.clone() || cA.clone(),
    rbc: cA.clone().addScaledVector(outward, 13).add(V(5, -3, 0)), air: cA.clone().add(V(0, 3, 0)),
    type1: V(-14, -78 + 1.05 * k + 0.8, 8), type2: V(-6, -78 + 1.05 * k + 4.5, 8), macrophage: V(14, -78 + 1.05 * k + 4, -3), seccap: V(6, -78, 11)
  };
  env.onSet.cut = (on) => { cut.constant = on ? 2 : 1000; capIM.visible = jointIM.visible = rbcIM.visible = glass.visible = !on; [o2, co2, n2].forEach(w => { w.mesh.visible = !on; }); };
  env.onEnterVp = (id) => env.set('cut', id === 'al_duct');
  env.hsRange = 200;
  env.alvA = A; env.stats = { paths: paths.length, rbcs: rbcs.length, segments: segs.length };
  return env;
}

// capillary walls are drawn see-through so the red blood cells inside them can be followed
function vesselLike() { return bioMat({ color: 0xffffff, roughness: 0.45, mottle: 0.12, rimStrength: 0.3, rim: 0xffe4e4, key: 'alv-cap' }); }
void capillaryNetTexture;
