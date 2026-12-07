import * as THREE from 'three';
import { makeEnv, vp, addLights } from '../envkit.js';
import { bioMat, membraneMat } from '../materials.js';
import { V, blobGeo, tagPick, rng } from '../parts.js';
import { curve, tubeMesh, flowAlong, organMat, vesselMat, varTubeGeo } from '../kit.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { ventilationSim } from '../../sim/respiration.js';

// Upper body: a representative anatomical model (proportions simplified; 1 unit ≈ 10 cm; ILLUSTRATIVE).
// The skin shell and spine are adapted from Renal Expedition's body model. The body faces +z, so the body's RIGHT
// side is on the viewer's left (−x). Right lung: 3 lobes (horizontal + oblique fissures). Left lung: 2 lobes and a
// cardiac notch. Heart between the lungs on the diaphragm; trachea in front of the oesophagus.
// Breathing mode (Checkpoint 2): ribs, intercostal muscles, diaphragm and lungs are driven together by the shared
// ventilation model (sim/respiration.js); the lungs follow the thorax – they never inflate on their own.

const SPINE_Z = -1.25, ANT_Z = 1.05;
const RIB_A = [1.0, 1.42, 1.72, 1.92, 2.0, 2.02, 2.02, 2.0, 1.95, 1.86, 1.72, 1.58];
const ribY = (i) => 4.6 - 0.29 * i, ribDrop = (i) => 0.55 + 0.05 * i;
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** a point on rib i (0 = first rib) on side sg at angle θ (0 = spine, π = sternum), with the thorax raised by c (0–1) */
function ribPt(i, sg, th, c, out = V()) {
  const zc = (SPINE_Z + ANT_Z) / 2, b = (ANT_Z - SPINE_Z) / 2, a = RIB_A[i], k = (1 - Math.cos(th)) / 2;
  out.set(sg * a * Math.sin(th), ribY(i) - ribDrop(i) * k, zc - b * Math.cos(th));
  // pump handle (front end rises and moves forward) + bucket handle (sides swing up and out)
  out.y += c * (0.17 * k + 0.05 * Math.sin(th)); out.z += c * 0.09 * k; out.x += sg * c * 0.1 * Math.sin(th);
  return out;
}
/** tube along a list of points, written into a reusable geometry (so animated ribs cost no allocation) */
function sweepInto(geo, pts, r, radial = 6) {
  const n = pts.length, pos = geo.attributes.position, T = V(), N = V(), B = V(), up = V(0, 1, 0);
  for (let i = 0; i < n; i++) {
    T.copy(pts[Math.min(n - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
    N.crossVectors(T, up); if (N.lengthSq() < 1e-6) N.set(1, 0, 0); N.normalize(); B.crossVectors(T, N);
    for (let j = 0; j <= radial; j++) { const a = j / radial * Math.PI * 2, cs = Math.cos(a) * r, sn = Math.sin(a) * r * 0.7; pos.setXYZ(i * (radial + 1) + j, pts[i].x + N.x * cs + B.x * sn, pts[i].y + N.y * cs + B.y * sn, pts[i].z + N.z * cs + B.z * sn); }
  }
  pos.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
}
function sweepGeo(n, radial = 6) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * (radial + 1) * 3), 3));
  const idx = []; for (let i = 0; i < n - 1; i++) for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j, b2 = a + radial + 1; idx.push(a, b2, a + 1, b2, b2 + 1, a + 1); }
  g.setIndex(idx); return g;
}

/** one lung as separate lobe meshes (world coordinates). side −1 = right lung (viewer's left), +1 = left lung.
 * Built as a lathe-like surface from a profile (concave base on the diaphragm → rounded apex) with different half-widths
 * laterally, medially (flat mediastinal face), in front and behind (deeper posteriorly). */
function lungLobes(sg, seg, baseY, apexY) {
  // profile: [r (0–1), h (0 base … 1 apex)] from the centre of the concave base, out to the rim and up to the apex
  const prof = [[0, 0.13], [0.35, 0.11], [0.7, 0.06], [0.92, 0.015], [1.0, 0.03], [1.03, 0.12], [1.02, 0.28], [0.97, 0.45], [0.88, 0.62], [0.74, 0.77], [0.55, 0.89], [0.32, 0.97], [0, 1]];
  const pc = new THREE.CatmullRomCurve3(prof.map(([r, hh]) => V(r, hh, 0)), false, 'centripetal');
  const NR = Math.round(seg * 0.6), NA = seg, pos = [], H = apexY - baseY, cx = sg * 1.06, zc = -0.1;
  const P0 = V();
  for (let i = 0; i <= NR; i++) {
    pc.getPoint(i / NR, P0); const r = P0.x, hh = P0.y;
    for (let j = 0; j <= NA; j++) {
      const ph = j / NA * Math.PI * 2, ca = Math.cos(ph), sa = Math.sin(ph); // ca > 0 lateral, sa > 0 anterior
      const lat = ca > 0 ? 0.84 : 0.58, dep = sa > 0 ? 0.88 : 1.02;
      let X = r * lat * ca, Z = r * dep * sa;
      let y = baseY + hh * H;
      if (Z < 0 && hh < 0.3) y -= 0.28 * smooth(0, -1.0, Z) * (1 - hh / 0.3) * Math.min(1, r * 1.2); // costodiaphragmatic recess dips lower behind
      if (sg > 0 && X < -0.1 && Z > 0.2) X += 0.34 * Math.exp(-(((hh - 0.22) / 0.16) ** 2)) * smooth(0.2, 0.75, Z); // cardiac notch
      pos.push(V(cx + sg * X, y, zc + Z));
    }
  }
  const tris = []; for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b2 = a + NA + 1; tris.push([a, b2, a + 1], [b2, b2 + 1, a + 1]); }
  // classify triangles into lobes by their centroid
  const obl = (y, z) => (y - 2.6) + 0.9 * (z - 0.6); // oblique fissure: high at the back, low at the front
  const lobes = sg < 0 ? { superior: [], middle: [], inferior: [] } : { superior: [], inferior: [] };
  for (const t of tris) {
    const A = pos[t[0]], B = pos[t[1]], C = pos[t[2]], my = (A.y + B.y + C.y) / 3, mz = (A.z + B.z + C.z) / 3;
    const key = obl(my, mz) < 0 ? 'inferior' : (sg < 0 && my < 3.55 ? 'middle' : 'superior');
    const arr = lobes[key]; (sg < 0 ? [A, C, B] : [A, B, C]).forEach(q => arr.push(q.x, q.y, q.z));
  }
  const out = {}, A = V();
  for (const [k, arr] of Object.entries(lobes)) {
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); lg.computeBoundingBox();
    const c0 = lg.boundingBox.getCenter(V()), pp = lg.attributes.position;
    for (let i = 0; i < pp.count; i++) { A.fromBufferAttribute(pp, i).sub(c0).multiplyScalar(0.985).add(c0); pp.setXYZ(i, A.x, A.y, A.z); } // open a thin fissure
    out[k] = mergeVertices(lg, 1e-4); out[k].computeVertexNormals();
  }
  return out;
}

export function buildTorso(ctx) {
  const { low } = ctx, rand = rng(31);
  const env = makeEnv('torso', { unitUm: null, radius: 22, fog: { color: 0x0e1824, density: 0.01 }, params: { view: 'all', breath: 'quiet', mech: false } });
  const G = env.group;
  addLights(G, { sky: 0xf6f2ff, ground: 0x2a1c22, hemi: 1.3, key: 1.55, keyPos: [10, 20, 18] });
  const fade = []; // materials faded in isolation mode: [mat, normalOpacity]
  const fadeable = (m, o = m.opacity) => { m.userData.o = o; m.userData.t = m.transparent; fade.push(m); return m; };

  // ---------------------------------------------------------------- skin, arms, head (from Renal Expedition)
  const prof = [[-1.6, 1.72, 1.04], [-1.0, 1.7, 1.02], [0.4, 1.8, 1.06], [2.0, 1.98, 1.16], [3.4, 2.12, 1.24], [4.3, 2.28, 1.2], [4.9, 2.2, 1.0], [5.35, 1.45, 0.78], [5.6, 0.62, 0.6], [6.2, 0.6, 0.6], [6.55, 0.98, 1.08], [7.3, 1.16, 1.32], [8.2, 1.1, 1.26], [8.85, 0.72, 0.86], [9.15, 0.02, 0.02]];
  const pc = new THREE.CatmullRomCurve3(prof.map(([y, rx, rz]) => V(rx, y, rz)), false, 'centripetal');
  const NR = low ? 50 : 100, NA = low ? 32 : 56, sp = [], si = [];
  for (let i = 0; i <= NR; i++) { const r = pc.getPoint(i / NR); for (let j = 0; j <= NA; j++) { const a = j / NA * Math.PI * 2, f = (v) => Math.sign(v) * Math.abs(v) ** (2 / 2.6); sp.push(r.x * f(Math.sin(a)), r.y, r.z * f(Math.cos(a))); } }
  for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, bb = a + NA + 1; si.push(a, a + 1, bb, bb, a + 1, bb + 1); }
  const shellG = new THREE.BufferGeometry(); shellG.setIndex(si); shellG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); shellG.computeVertexNormals();
  const skinMat = fadeable(membraneMat(0xf0c8a8, 0.13, 0.55, { key: 'skin-r', side: THREE.FrontSide }));
  const skin = new THREE.Mesh(shellG, skinMat); skin.userData.pick = 'skin'; skin.renderOrder = 6; G.add(skin);
  [-1, 1].forEach(sg => {
    const armC = curve([[sg * 2.05, 4.85, 0], [sg * 2.55, 4.2, 0.02], [sg * 2.85, 2.3, -0.05], [sg * 2.98, 1.2, 0.05], [sg * 3.12, -0.6, 0.3]]);
    const arm = new THREE.Mesh(varTubeGeo(armC, (u) => 0.5 - 0.18 * u, { seg: low ? 30 : 60, radial: low ? 12 : 18, capEnd: true, sz: 0.9 }), skinMat); arm.userData.noPick = true; arm.renderOrder = 6; G.add(arm);
  });
  // ---------------------------------------------------------------- spine
  const spineC = curve([[0, -1.6, -1.12], [0, 1.6, -1.32], [0, 3.6, -1.42], [0, 5.2, -1.12], [0, 6.4, -0.82]]);
  const NV = 18, boneM = fadeable(bioMat({ color: 0xe8dcc0, roughness: 0.82, mottle: 0.25, key: 'bone-t' })), discM = fadeable(bioMat({ color: 0xb8c8d0, roughness: 0.6, key: 'disc-t' }));
  const vb = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 16), boneM, NV), dc = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 16), discM, NV - 1);
  const spG = new THREE.BoxGeometry(0.1, 0.12, 0.42); spG.translate(0, -0.05, -0.36); const spn = new THREE.InstancedMesh(spG, boneM, NV);
  const Mv = new THREE.Matrix4(), Qv = new THREE.Quaternion(), Tv = V();
  for (let i = 0; i < NV; i++) {
    const u = 0.02 + 0.96 * i / (NV - 1), pnt = spineC.getPointAt(u); spineC.getTangentAt(u, Tv); Qv.setFromUnitVectors(V(0, 1, 0), Tv);
    Mv.compose(pnt, Qv, V(0.3, 0.24, 0.26)); vb.setMatrixAt(i, Mv); Mv.compose(pnt, Qv, V(1, 1, 1)); spn.setMatrixAt(i, Mv);
    if (i < NV - 1) { Mv.compose(spineC.getPointAt(0.02 + 0.96 * (i + 0.5) / (NV - 1)), Qv, V(0.28, 0.07, 0.24)); dc.setMatrixAt(i, Mv); }
  }
  [vb, dc, spn].forEach(m => { m.userData.pick = 'spine (vertebrae)'; G.add(m); });

  // ---------------------------------------------------------------- head: nasal cavity, mouth, pharynx, larynx
  const airM = bioMat({ color: 0xe6a99a, roughness: 0.6, rimStrength: 0.25, key: 'airway-t' });
  const nasal = new THREE.Mesh(varTubeGeo(curve([[0, 7.55, 1.18], [0, 7.72, 0.75], [0, 7.8, 0.25], [0, 7.72, -0.22], [0, 7.45, -0.42]]), (u) => 0.07 + 0.06 * Math.sin(Math.PI * Math.min(1, u * 1.2)), { seg: 32, radial: 14, sz: 2.0 }), airM);
  nasal.userData.pick = 'nasal cavity'; G.add(nasal);
  const mouth = new THREE.Mesh(varTubeGeo(curve([[0, 7.0, 1.12], [0, 7.05, 0.6], [0, 7.1, 0.05], [0, 7.0, -0.35]]), (u) => 0.06 + 0.04 * Math.sin(Math.PI * u), { seg: 24, radial: 14, sz: 2.2 }), airM);
  mouth.userData.pick = 'mouth (oral cavity)'; G.add(mouth);
  const tongue = new THREE.Mesh(blobGeo(0.2, { seg: 20, sx: 0.8, sy: 0.35, sz: 1.6, seed: 4 }), organMat(0xc8606a, { key: 'tongue' })); tongue.position.set(0, 6.93, 0.45); tongue.userData.pick = 'tongue'; G.add(tongue);
  const pharynxC = curve([[0, 7.45, -0.42], [0, 7.0, -0.42], [0, 6.55, -0.38], [0, 6.25, -0.3]]);
  const pharynx = new THREE.Mesh(varTubeGeo(pharynxC, () => 0.12, { seg: 24, radial: 14, sz: 1.3 }), airM); pharynx.userData.pick = 'pharynx (throat)'; G.add(pharynx);
  const larynx = new THREE.Group(); larynx.position.set(0, 6.0, 0.2); G.add(larynx);
  const cartM = bioMat({ color: 0xd8e4ec, roughness: 0.5, key: 'cart-t' });
  const thy = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.34, 18, 1, true, -1.9, 3.8), new THREE.MeshStandardMaterial({ color: 0xd8e4ec, roughness: 0.5, side: THREE.DoubleSide })); larynx.add(thy);
  const epi = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI), cartM); epi.position.set(0, 0.32, -0.12); epi.rotation.x = -0.9; epi.scale.set(1, 1.4, 0.4); larynx.add(epi);
  tagPick(larynx, 'larynx (voice box)');
  // ---------------------------------------------------------------- trachea (in front) and oesophagus (behind)
  const trachC = curve([[0, 6.15, 0.18], [0, 5.5, 0.05], [0, 4.85, -0.12], [0, 4.25, -0.28]]);
  const trM = bioMat({ color: 0xead6c8, roughness: 0.55, rimStrength: 0.2, key: 'trach-t' });
  const trachea = new THREE.Mesh(varTubeGeo(trachC, () => 0.15, { seg: 40, radial: 16 }), trM); trachea.userData.pick = 'trachea (windpipe)'; G.add(trachea);
  const ringG = new THREE.TorusGeometry(0.158, 0.022, 5, 18, Math.PI * 1.6); ringG.rotateZ(Math.PI * 0.7); ringG.rotateX(Math.PI / 2); // C-shaped: open at the back
  const rings = new THREE.InstancedMesh(ringG, cartM, 14); rings.userData.pick = 'cartilage rings (C-shaped)';
  for (let i = 0; i < 14; i++) { const u = 0.04 + i / 14 * 0.92; trachC.getTangentAt(u, Tv); Qv.setFromUnitVectors(V(0, 1, 0), Tv); Mv.compose(trachC.getPointAt(u), Qv, V(1, 1, 1)); rings.setMatrixAt(i, Mv); }
  G.add(rings);
  const oesM = fadeable(organMat(0xc77a72, { key: 'oes' }));
  const oesC = curve([[0, 6.25, -0.32], [0, 5.5, -0.55], [0, 4.2, -0.78], [0.05, 3.0, -0.82], [0.25, 2.05, -0.6], [0.7, 1.55, -0.2]]);
  const oes = new THREE.Mesh(varTubeGeo(oesC, () => 0.11, { seg: 48, radial: 12, sz: 0.75 }), oesM); oes.userData.pick = 'oesophagus (food pipe)'; G.add(oes);
  const carina = V(0, 4.25, -0.28);
  const bronchi = [[-1, [[0, 4.25, -0.28], [-0.32, 4.02, -0.34], [-0.7, 3.78, -0.38], [-0.95, 3.62, -0.36]], 0.11], [1, [[0, 4.25, -0.28], [0.4, 4.1, -0.34], [0.8, 3.86, -0.38], [1.05, 3.7, -0.36]], 0.095]];
  const bronchiG = new THREE.Group();
  bronchi.forEach(([sg, pts, r]) => { const c = curve(pts); const b = new THREE.Mesh(varTubeGeo(c, (u) => r * (1 - 0.25 * u), { seg: 20, radial: 12 }), trM); bronchiG.add(b);
    // a few lobar branches entering the lung
    const end = c.getPointAt(1); [[0.0, 0.5, 0.15], [0.2, -0.45, 0.2], [0.35, -0.2, -0.3]].forEach(([dx, dy, dz], k) => { if (sg > 0 && k === 1) return; const e2 = end.clone().add(V(sg * (0.25 + dx), dy, dz)); bronchiG.add(new THREE.Mesh(varTubeGeo(curve([end, end.clone().lerp(e2, 0.5).add(V(0, 0.05, 0)), e2]), (u) => r * 0.7 * (1 - 0.5 * u), { seg: 10, radial: 8 }), trM)); }); });
  tagPick(bronchiG, 'bronchus (bronchi)'); G.add(bronchiG);

  // ---------------------------------------------------------------- lungs (lobes)
  const lungsG = new THREE.Group(); lungsG.position.y = 4.95; G.add(lungsG);
  const lungMats = { superior: organMat(0xeba8ac, { opacity: 0.93, key: 'lobe-s', side: THREE.DoubleSide }), middle: organMat(0xd68aa0, { opacity: 0.93, key: 'lobe-m', side: THREE.DoubleSide }), inferior: organMat(0xc77882, { opacity: 0.93, key: 'lobe-i', side: THREE.DoubleSide }) };
  Object.values(lungMats).forEach(m => { m.transparent = true; m.depthWrite = true; });
  const lobeNames = { '-1': { superior: 'right lung – superior (upper) lobe', middle: 'right lung – middle lobe', inferior: 'right lung – inferior (lower) lobe' }, '1': { superior: 'left lung – superior (upper) lobe', inferior: 'left lung – inferior (lower) lobe' } };
  [[-1, 2.1], [1, 2.0]].forEach(([sg, base]) => {
    const lobes = lungLobes(sg, low ? 40 : 72, base, 4.95);
    Object.entries(lobes).forEach(([k, lg]) => { lg.translate(0, -4.95, 0); const m = new THREE.Mesh(lg, lungMats[k]); m.userData.pick = lobeNames[sg][k]; lungsG.add(m); });
  });
  // ---------------------------------------------------------------- heart and great vessels (adapted from Renal Expedition)
  const shaped = (r, seg, f) => { const g = new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)); const pp = g.attributes.position; for (let i = 0; i < pp.count; i++) { const [x, y, z] = f(pp.getX(i) / r, pp.getY(i) / r, pp.getZ(i) / r); pp.setXYZ(i, x * r, y * r, z * r); } g.computeVertexNormals(); return g; };
  const heart = new THREE.Group(); heart.position.set(0.28, 2.98, 0.32); heart.rotation.set(0.25, 0, 0.55); G.add(heart);
  const hMat = fadeable(organMat(0xa82838, { key: 'heart-t' })), aMat = fadeable(organMat(0x9a2a3a, { key: 'atrium-t' }));
  heart.add(new THREE.Mesh(shaped(0.6, low ? 28 : 40, (x, y, z) => { const t = (1 - y) / 2, k = 1 - 0.55 * t * t; return [x * k, y * 1.12 - 0.1, z * k * 0.88]; }), hMat));
  [[-0.3, 0.66, -0.12, 0.29], [0.28, 0.6, -0.2, 0.25]].forEach(([x, y, z, r]) => { const at = new THREE.Mesh(blobGeo(r, { seg: 20, amp: 0.08, seed: 5 + x * 10, sx: 1.1, sy: 0.8 }), aMat); at.position.set(x, y, z); heart.add(at); });
  tagPick(heart, 'heart');
  const oxyM = fadeable(vesselMat(0xc8202c, { key: 'oxyv' })), deoM = fadeable(vesselMat(0x6a2440, { key: 'deov' }));
  const vessels = new THREE.Group(); G.add(vessels);
  const aorta = new THREE.Mesh(varTubeGeo(curve([[0.2, 3.55, 0.25], [0.15, 4.05, 0.1], [0.3, 4.2, -0.45], [0.42, 3.9, -0.95], [0.32, 3.0, -1.0], [0.2, 1.8, -0.95]]), () => 0.13, { seg: 48, radial: 12 }), oxyM); aorta.userData.pick = 'aorta'; vessels.add(aorta);
  const pa = new THREE.Mesh(varTubeGeo(curve([[0.0, 3.45, 0.45], [-0.05, 3.85, 0.25], [0.0, 3.95, -0.2]]), () => 0.12, { seg: 16, radial: 12 }), deoM); pa.userData.pick = 'pulmonary artery (to the lungs)'; vessels.add(pa);
  [[-1, [-0.95, 3.75, -0.25]], [1, [1.0, 3.8, -0.25]]].forEach(([sg, end]) => { const m = new THREE.Mesh(varTubeGeo(curve([[0.0, 3.95, -0.2], [sg * 0.45, 3.9, -0.22], end]), () => 0.075, { seg: 14, radial: 8 }), deoM); m.userData.pick = 'pulmonary artery (to the lungs)'; vessels.add(m);
    [3.45, 3.25].forEach((y, k) => { const v2 = new THREE.Mesh(varTubeGeo(curve([[sg * 0.95, y + 0.05 * k, -0.35], [sg * 0.55, y - 0.1, -0.3], [0.25, 3.2, -0.12]]), () => 0.06, { seg: 12, radial: 8 }), oxyM); v2.userData.pick = 'pulmonary vein (to the heart)'; vessels.add(v2); }); });
  // ---------------------------------------------------------------- abdomen (context)
  const liver = new THREE.Mesh(shaped(1, low ? 22 : 34, (x, y, z) => { const t = (x + 1) / 2, th = 1 - 0.7 * t; return [x * 1.45, y * th * 0.6, z * (0.9 - 0.3 * t)]; }), fadeable(organMat(0x7a2e24, { key: 'liver-t', roughness: 0.55 }))); liver.position.set(-0.55, 1.55, 0.2); liver.userData.pick = 'liver'; G.add(liver);
  const stomach = new THREE.Mesh(blobGeo(0.5, { seg: 22, sx: 1.2, sy: 0.9, sz: 0.8, seed: 8 }), fadeable(organMat(0xd08a7a, { key: 'stom-t' }))); stomach.position.set(1.0, 1.45, 0.1); stomach.userData.pick = 'stomach'; G.add(stomach);

  // ---------------------------------------------------------------- diaphragm (two domes, right higher; central tendon under the heart)
  const DA = 36, DR = 14, dGeo = new THREE.BufferGeometry(), dPos = new Float32Array((DA + 1) * (DR + 1) * 3), dIdx = [];
  for (let i = 0; i < DR; i++) for (let j = 0; j < DA; j++) { const a = i * (DA + 1) + j, b2 = a + DA + 1; dIdx.push(a, b2, a + 1, b2, b2 + 1, a + 1); }
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3)); dGeo.setIndex(dIdx);
  const dMat = organMat(0xb8574e, { key: 'diaphragm', side: THREE.DoubleSide, roughness: 0.7 });
  const diaphragm = new THREE.Mesh(dGeo, dMat); diaphragm.userData.pick = 'diaphragm'; G.add(diaphragm);
  const domeTop = (x) => 2.1 + 0.34 * Math.exp(-(((x + 1.0) / 0.85) ** 2)) + 0.22 * Math.exp(-(((x - 1.0) / 0.85) ** 2)) + 0.06 * Math.exp(-((x / 0.5) ** 2)); // right dome higher (liver below)
  function setDiaphragm(c) {
    let k = 0;
    for (let i = 0; i <= DR; i++) { const r = i / DR; for (let j = 0; j <= DA; j++) {
      const ph = j / DA * Math.PI * 2, x = Math.cos(ph) * 2.0 * r, z = -0.1 + Math.sin(ph) * 1.12 * r;
      const rim = 1.55 + 0.45 * Math.max(0, Math.sin(ph)) - 0.25 * Math.max(0, -Math.sin(ph)); // costal margin: higher at the front
      const top = Math.max(rim + 0.05, domeTop(x) - c * 0.36 * smooth(0, 1, 1 - Math.abs(x) / 2.2)); // contraction flattens and lowers the domes
      const y = rim + (top - rim) * Math.sqrt(Math.max(0, 1 - r ** 2.4));
      dPos[k++] = x; dPos[k++] = y; dPos[k++] = z; } }
    dGeo.attributes.position.needsUpdate = true; dGeo.computeVertexNormals(); dGeo.computeBoundingSphere();
  }
  setDiaphragm(0);
  // ---------------------------------------------------------------- ribs, costal cartilage, sternum, intercostal muscles
  const ribM = bioMat({ color: 0xece4d0, roughness: 0.75, key: 'rib-t' }), cosM = bioMat({ color: 0xc8dde6, roughness: 0.5, key: 'costal-t' });
  const thorax = [ribM, cosM]; // faded only in the lungs-isolation view, never in the mechanics stops
  const NS = 18, ribs = [];
  for (let i = 0; i < 12; i++) [-1, 1].forEach(sg => {
    const floating = i >= 10, end = floating ? 0.56 * Math.PI : 0.7 * Math.PI;
    const bone = new THREE.Mesh(sweepGeo(NS), ribM); bone.userData.pick = floating ? 'rib (floating rib)' : 'rib'; G.add(bone);
    const cart = floating ? null : new THREE.Mesh(sweepGeo(8), cosM); if (cart) { cart.userData.pick = 'costal cartilage'; G.add(cart); }
    ribs.push({ i, sg, bone, cart, end });
  });
  const icMat = bioMat({ color: 0xb02a36, roughness: 0.7, opacity: 0.8, side: THREE.DoubleSide, mottle: 0.4, key: 'intercostal' }); thorax.push(icMat);
  const IC = 14, icGeos = [];
  for (let i = 0; i < 9; i++) [-1, 1].forEach(sg => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((IC + 1) * 2 * 3), 3));
    const idx = []; for (let k = 0; k < IC; k++) idx.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); g.setIndex(idx);
    const m = new THREE.Mesh(g, icMat); m.userData.pick = 'intercostal muscles'; G.add(m); icGeos.push({ g, i, sg });
  });
  const sternum = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.85, 0.09), bioMat({ color: 0xe0d6bc, roughness: 0.8, key: 'sternum' })); sternum.userData.pick = 'sternum (breastbone)'; G.add(sternum); thorax.push(sternum.material);
  const P = V(), P2 = V();
  function setRibs(c) {
    ribs.forEach(r => {
      const pts = []; for (let k = 0; k < NS; k++) pts.push(ribPt(r.i, r.sg, 0.07 * Math.PI + (r.end - 0.07 * Math.PI) * k / (NS - 1), c, V()));
      sweepInto(r.bone.geometry, pts, 0.045 - 0.0015 * r.i);
      if (r.cart) { const cp = []; const toY = r.i < 7 ? null : ribY(6) - ribDrop(6) * 0.97 + 0.05; for (let k = 0; k < 8; k++) { const th = r.end + (0.98 * Math.PI - r.end) * k / 7; const q = ribPt(r.i, r.sg, th, c, V()); if (toY != null) q.y += (toY + c * 0.17 - q.y) * (k / 7) ** 1.5 * 0.9; cp.push(q); } sweepInto(r.cart.geometry, cp, 0.035); }
    });
    icGeos.forEach(({ g, i, sg }) => { const pos = g.attributes.position; for (let k = 0; k <= IC; k++) { const th = 0.14 * Math.PI + 0.52 * Math.PI * k / IC; ribPt(i, sg, th, c, P); ribPt(i + 1, sg, th, c, P2); pos.setXYZ(k * 2, P.x, P.y - 0.04, P.z); pos.setXYZ(k * 2 + 1, P2.x, P2.y + 0.04, P2.z); } pos.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); });
    sternum.position.set(0, 3.25 + c * 0.17, ANT_Z + 0.02 + c * 0.09);
  }
  setRibs(0);

  // ---------------------------------------------------------------- air flowing in the airways (illustrative; air is mostly nitrogen)
  const airPath = curve([[0, 7.55, 1.3], [0, 7.75, 0.6], [0, 7.75, -0.2], [0, 7.35, -0.42], [0, 6.7, -0.4], [0, 6.2, 0.12], [0, 5.5, 0.05], [0, 4.85, -0.12], [0, 4.3, -0.28], [-0.5, 3.95, -0.36], [-0.95, 3.62, -0.36]]);
  const air = flowAlong(airPath, { types: [{ id: 'o2', n: low ? 6 : 10, size: 0.09 }, { id: 'n2', n: low ? 20 : 36, size: 0.08 }], radius: 0.07, speed: 0.06, rand });
  G.add(air.group);

  // ---------------------------------------------------------------- isolation / views / breathing
  const fadeTo = (m, on, k = 0.1) => { if (m.userData.o == null) { m.userData.o = m.opacity; m.userData.t = m.transparent; } m.transparent = on || m.userData.t; m.opacity = on ? Math.min(m.userData.o, k) : m.userData.o; m.depthWrite = !m.transparent; m.needsUpdate = true; };
  // 'respiratory' = isolation mode (everything but the respiratory system faded); 'mechanics' keeps ribs, intercostals and diaphragm
  env.onSet.view = (v) => { fade.forEach(m => fadeTo(m, v !== 'all')); thorax.forEach(m => fadeTo(m, v === 'respiratory', 0.12)); };
  const sim = { quiet: ventilationSim({ mode: 'quiet' }), exercise: ventilationSim({ mode: 'exercise' }) };
  env.vent = sim.quiet; env.ventState = sim.quiet.s;
  env.onSet.breath = (v) => { env.vent = sim[v === 'exercise' ? 'exercise' : 'quiet']; env.ventState = env.vent.s; };
  env.onSet.hold = () => {};
  let c = 0;
  env.updaters.push((dt) => {
    const st = env.vent.step(dt);
    // c = how far the thorax is expanded (0 = end of a quiet exhalation). Exaggerated ×1.6 in the mechanics stops so the
    // movement is easy to see; outside them breathing is gentle background motion.
    const ex = env.vent === sim.exercise, amp = env.params.mech ? (ex ? 1 : 0.6) : 0.25;
    const target = env.params.hold != null ? env.params.hold : st.frac * amp;
    if (Number.isFinite(target)) c += (target - c) * Math.min(1, dt * 12);
    setDiaphragm(c); setRibs(c);
    lungsG.scale.set(1 + 0.035 * c, 1 + 0.13 * c, 1 + 0.045 * c);
    air.speed = Math.max(-0.25, Math.min(0.25, st.flow * (env.vent === sim.exercise ? 0.08 : 0.4)));
    air.update(dt);
    heart.scale.setScalar(1 + 0.025 * Math.max(0, Math.sin(performance.now() / 1000 * 7)));
  });
  env.onEnterVp = (id) => {
    const mech = id.startsWith('m_');
    env.params.mech = mech; env.params.hold = null;
    env.set('breath', id === 'm_exercise' ? 'exercise' : 'quiet');
    env.set('view', id === 't_lungs' ? 'respiratory' : mech ? 'mechanics' : 'all');
  };

  env.vps = {
    t_body: vp([0, 4.3, 10.5], [0, 4.0, 0]),
    t_head: vp([-4.9, 7.0, 1.3], [0, 6.75, 0.1]),
    t_lungs: vp([0.2, 3.7, 7.4], [0, 3.6, 0]),
    t_three: vp([2.6, 4.4, 9.2], [0, 3.9, 0]),
    m_inhale: vp([-4.4, 3.7, 4.7], [0, 3.1, 0]),
    m_exhale: vp([4.4, 3.6, 4.8], [0, 3.1, 0]),
    m_exercise: vp([0, 3.5, 6.4], [0, 3.2, 0])
  };
  env.anchors = {
    lungs: V(-1.85, 4.1, 0.75), trachea: V(0.25, 5.3, 0.25), carina: V(0.15, 4.25, -0.1), nose: V(0, 7.75, 1.25), mouth: V(0, 7.0, 1.25), oesophagus: V(0, 5.7, -0.7),
    larynx: V(0.3, 6.1, 0.4), lobes: V(-1.95, 3.5, 0.8), notch: V(0.75, 2.85, 1.0), heart: V(0.6, 2.7, 0.95), diaphragm: V(-1.3, 2.1, 1.05), ribs: V(2.1, 3.6, 0.6),
    intercostal: V(-2.05, 3.0, 0.4), cells: V(1.75, 3.9, 0.9), air: V(0, 7.3, 1.4)
  };
  env.views = { front: 't_body', side: vp([-7.8, 4.4, 0.6], [0, 4.2, 0]), back: vp([0.4, 4.3, -10], [0, 4.0, 0]) };
  env.cut = { setDiaphragm, setRibs };
  return env;
}
