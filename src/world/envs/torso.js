import * as THREE from 'three';
import { makeEnv, vp } from '../envkit.js';
import { bioMat } from '../materials.js';
import { V, blobGeo, tagPick, rng } from '../parts.js';
import { curve, flowAlong, organMat, vesselMat, varTubeGeo } from '../kit.js';
import { SPINE_Z, ANT_Z, RIB_A, ribY, ribDrop, smooth as smoothT, diaphragmY, withThoraxDeform, heartField, heartGeometry, buildLung, growTree, airwayGeometry, vertebraGeometry, bodyGeometry, thoraxD } from '../lib/thorax.js';
import { ghostMat, lungSurfaceMat } from '../lib/tissue.js';
import { applyLook, backdrop } from '../lib/lighting.js';
import { ventilationSim } from '../../sim/respiration.js';

// Upper body: a representative anatomical model (proportions simplified; 1 unit ≈ 10 cm; ILLUSTRATIVE).
// Version 1.1: lungs, heart, airway tree, vertebrae and body outline are built from signed distance fields
// (lib/thorax.js). Each lung fills the thoracic cavity – the space inside the ribs, above the diaphragm and beside
// the mediastinum – so it fits the rib cage, rests on the diaphragm and carries the cardiac impression; the left lung
// has a cardiac notch. Lobes are separate meshes divided by thin fissures (right lung: horizontal + oblique fissures,
// three lobes; left lung: oblique fissure, two lobes). The body faces +z, so the body's RIGHT side is on the viewer's
// left (−x). Breathing mode (Checkpoint 2): ribs, intercostal muscles, diaphragm, lungs, heart and airways are driven
// together by the shared ventilation model (sim/respiration.js) through one deformation field; the lungs follow the
// thorax – they never inflate on their own.

/** a point on rib i (0 = first rib) on side sg at angle θ (0 = spine, π = sternum), with the thorax raised by c (0–1) */
function ribPt(i, sg, th, c, out = V()) {
  const zc = (SPINE_Z + ANT_Z) / 2, b = (ANT_Z - SPINE_Z) / 2, a = RIB_A[i], k = (1 - Math.cos(th)) / 2;
  out.set(sg * a * Math.sin(th), ribY(i) - ribDrop(i) * k, zc - b * Math.cos(th));
  // pump handle (front end rises and moves forward) + bucket handle (sides swing up and out)
  out.y += c * (0.17 * k + 0.05 * Math.sin(th)); out.z += c * 0.09 * k; out.x += sg * c * 0.1 * Math.sin(th);
  return out;
}
/** tube along a list of points, written into a reusable geometry (so animated ribs cost no allocation). Ribs are flattened. */
function sweepInto(geo, pts, r, radial = 8) {
  const n = pts.length, pos = geo.attributes.position, T = V(), N = V(), B = V(), up = V(0, 1, 0);
  for (let i = 0; i < n; i++) {
    T.copy(pts[Math.min(n - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
    N.crossVectors(T, up); if (N.lengthSq() < 1e-6) N.set(1, 0, 0); N.normalize(); B.crossVectors(T, N);
    const taper = Math.min(1, 0.55 + 4 * Math.min(i, n - 1 - i) / n);
    for (let j = 0; j <= radial; j++) { const a = j / radial * Math.PI * 2, cs = Math.cos(a) * r * 0.62 * taper, sn = Math.sin(a) * r * 1.25 * taper; pos.setXYZ(i * (radial + 1) + j, pts[i].x + N.x * cs + B.x * sn, pts[i].y + N.y * cs + B.y * sn, pts[i].z + N.z * cs + B.z * sn); }
  }
  pos.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
}
function sweepGeo(n, radial = 8) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * (radial + 1) * 3), 3));
  const idx = []; for (let i = 0; i < n - 1; i++) for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j, b2 = a + radial + 1; idx.push(a, b2, a + 1, b2, b2 + 1, a + 1); }
  g.setIndex(idx); return g;
}

export function buildTorso(ctx) {
  const { low } = ctx, rand = rng(31);
  const env = makeEnv('torso', { unitUm: null, radius: 22, fog: { color: 0x2a3039, density: 0.004 }, params: { view: 'all', breath: 'quiet', mech: false } });
  const G = env.group;
  const look = applyLook(G, 'anatomy', { keyPos: [8, 16, 18] }); env.headlamp = look.headlamp; backdrop(G);
  const U = { uBreath: { value: 0 } }; // shared breathing deformation (lungs, heart, vessels, airway tree)
  const thx = (m) => withThoraxDeform(m, U);
  // selective isolation: each part lists the views it belongs to (a = whole body, r = lungs and heart, t = airway tree,
  // m = breathing muscles). Parts outside the view are hidden, not made transparent.
  const inView = [];
  const show = (o, views) => { o.userData.views = views; inView.push(o); return o; };

  // ---------------------------------------------------------------- body outline (glass: visible at the silhouette only)
  const skinMat = ghostMat(0xf0c8a8, { face: 0.025, edge: 0.42 });
  const bodyG = new THREE.Group(); bodyG.renderOrder = 6;
  bodyGeometry(low ? 0.13 : 0.085).forEach(g => { const m = new THREE.Mesh(g, skinMat); m.renderOrder = 6; m.userData.pick = 'skin'; bodyG.add(m); });
  G.add(show(bodyG, 'a'));
  // ---------------------------------------------------------------- spine (SDF vertebrae)
  const spineC = curve([[0, -1.6, -1.12], [0, 1.6, -1.32], [0, 3.6, -1.42], [0, 5.2, -1.12], [0, 6.5, -0.78]]);
  const NV = 22, boneM = bioMat({ color: 0xe8dcc0, roughness: 0.82, mottle: 0.25, key: 'bone-t' }), discM = bioMat({ color: 0xb8c8d0, roughness: 0.6, key: 'disc-t' });
  const vb = new THREE.InstancedMesh(vertebraGeometry(low ? 0.05 : 0.038), boneM, NV), dc = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 18), discM, NV - 1);
  const Mv = new THREE.Matrix4(), Qv = new THREE.Quaternion(), Tv = V();
  for (let i = 0; i < NV; i++) {
    const u = 0.02 + 0.96 * i / (NV - 1), pnt = spineC.getPointAt(u); spineC.getTangentAt(u, Tv); Qv.setFromUnitVectors(V(0, 1, 0), Tv);
    const sc = 0.78 + 0.3 * (1 - i / NV); Mv.compose(pnt, Qv, V(sc, 1, sc)); vb.setMatrixAt(i, Mv);
    if (i < NV - 1) { Mv.compose(spineC.getPointAt(0.02 + 0.96 * (i + 0.5) / (NV - 1)), Qv, V(0.26 * sc, 0.075, 0.25 * sc)); dc.setMatrixAt(i, Mv); }
  }
  [vb, dc].forEach(m => { m.userData.pick = 'spine (vertebrae)'; G.add(show(m, 'am')); });

  // ---------------------------------------------------------------- head: nasal cavity, mouth, pharynx, larynx
  const airM = bioMat({ color: 0xe6a99a, roughness: 0.6, rimStrength: 0.25, key: 'airway-t' });
  const headG = new THREE.Group(); G.add(show(headG, 'atm'));
  const nasal = new THREE.Mesh(varTubeGeo(curve([[0, 7.55, 1.18], [0, 7.72, 0.75], [0, 7.8, 0.25], [0, 7.72, -0.22], [0, 7.45, -0.42]]), (u) => 0.07 + 0.06 * Math.sin(Math.PI * Math.min(1, u * 1.2)), { seg: 32, radial: 14, sz: 2.0 }), airM);
  nasal.userData.pick = 'nasal cavity'; headG.add(nasal);
  const mouth = new THREE.Mesh(varTubeGeo(curve([[0, 7.0, 1.12], [0, 7.05, 0.6], [0, 7.1, 0.05], [0, 7.0, -0.35]]), (u) => 0.06 + 0.04 * Math.sin(Math.PI * u), { seg: 24, radial: 14, sz: 2.2 }), airM);
  mouth.userData.pick = 'mouth (oral cavity)'; headG.add(mouth);
  const tongue = new THREE.Mesh(blobGeo(0.2, { seg: 20, sx: 0.8, sy: 0.35, sz: 1.6, seed: 4 }), organMat(0xc8606a, { key: 'tongue' })); tongue.position.set(0, 6.93, 0.45); tongue.userData.pick = 'tongue'; headG.add(tongue);
  const pharynxC = curve([[0, 7.45, -0.42], [0, 7.0, -0.42], [0, 6.55, -0.38], [0, 6.25, -0.3]]);
  const pharynx = new THREE.Mesh(varTubeGeo(pharynxC, () => 0.12, { seg: 24, radial: 14, sz: 1.3 }), airM); pharynx.userData.pick = 'pharynx (throat)'; headG.add(pharynx);
  const larynx = new THREE.Group(); larynx.position.set(0, 6.0, 0.2); G.add(show(larynx, 'artm'));
  const cartM = bioMat({ color: 0xd8e4ec, roughness: 0.5, key: 'cart-t' });
  const thy = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.34, 18, 1, true, -1.9, 3.8), new THREE.MeshStandardMaterial({ color: 0xd8e4ec, roughness: 0.5, side: THREE.DoubleSide })); larynx.add(thy);
  const epi = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI), cartM); epi.position.set(0, 0.32, -0.12); epi.rotation.x = -0.9; epi.scale.set(1, 1.4, 0.4); larynx.add(epi);
  tagPick(larynx, 'larynx (voice box)');
  // ---------------------------------------------------------------- oesophagus (behind the trachea)
  const oesM = organMat(0xc77a72, { key: 'oes' });
  const oesC = curve([[0, 6.25, -0.32], [0, 5.5, -0.55], [0, 4.2, -0.78], [0.05, 3.0, -0.82], [0.25, 2.05, -0.6], [0.7, 1.55, -0.2]]);
  const oes = new THREE.Mesh(varTubeGeo(oesC, () => 0.11, { seg: 48, radial: 12, sz: 0.75 }), oesM); oes.userData.pick = 'oesophagus (food pipe)'; G.add(show(oes, 'a'));

  // ---------------------------------------------------------------- heart (SDF) and great vessels
  const heart = new THREE.Group(); heart.position.set(0.26, 2.96, 0.3); heart.rotation.set(0.25, 0, 0.55); heart.scale.setScalar(0.86); heart.updateMatrix();
  const hInv = heart.matrix.clone().invert(), hp = V();
  const heartAt = (x, y, z) => { hp.set(x, y, z).applyMatrix4(hInv); return heartField(hp.x, hp.y, hp.z) * 0.86; };
  const hMat = thx(bioMat({ color: 0xffffff, vertexColors: true, roughness: 0.5, mottle: 0.25, mottleScale: 0.6, rimStrength: 0.2 }));
  const heartMesh = new THREE.Mesh(heartGeometry(low ? 0.04 : 0.024), hMat); heart.add(heartMesh);
  tagPick(heart, 'heart'); G.add(show(heart, 'arm'));
  const oxyM = thx(vesselMat(0xc8202c)), deoM = thx(vesselMat(0x6a2440));
  const vessels = new THREE.Group(); G.add(show(vessels, 'arm'));
  const aorta = new THREE.Mesh(varTubeGeo(curve([[0.18, 3.5, 0.22], [0.15, 4.05, 0.1], [0.3, 4.2, -0.45], [0.42, 3.9, -0.95], [0.32, 3.0, -1.0], [0.2, 1.8, -0.95]]), () => 0.13, { seg: 48, radial: 14 }), oxyM); aorta.userData.pick = 'aorta'; vessels.add(aorta);
  const pa = new THREE.Mesh(varTubeGeo(curve([[-0.02, 3.4, 0.45], [-0.05, 3.85, 0.25], [0.0, 3.95, -0.2]]), () => 0.12, { seg: 16, radial: 12 }), deoM); pa.userData.pick = 'pulmonary artery (to the lungs)'; vessels.add(pa);
  [[-1, [-0.82, 3.72, -0.28]], [1, [0.86, 3.78, -0.28]]].forEach(([sg, end]) => { const m = new THREE.Mesh(varTubeGeo(curve([[0.0, 3.95, -0.2], [sg * 0.45, 3.9, -0.22], end]), () => 0.075, { seg: 14, radial: 10 }), deoM); m.userData.pick = 'pulmonary artery (to the lungs)'; vessels.add(m);
    [3.45, 3.25].forEach((y, k) => { const v2 = new THREE.Mesh(varTubeGeo(curve([[sg * 0.8, y + 0.05 * k, -0.3], [sg * 0.55, y - 0.1, -0.28], [0.15, 3.2, -0.12]]), () => 0.06, { seg: 12, radial: 8 }), oxyM); v2.userData.pick = 'pulmonary vein (to the heart)'; vessels.add(v2); }); });

  // ---------------------------------------------------------------- lungs (SDF lobes)
  const lungsG = new THREE.Group(); G.add(show(lungsG, 'arm'));
  const ghostLungs = new THREE.Group(); G.add(show(ghostLungs, 't'));
  const lobeCol = { superior: 0xeaa4a6, middle: 0xe2979f, inferior: 0xd98d96 };
  const lobeNames = { '-1': { superior: 'right lung – superior (upper) lobe', middle: 'right lung – middle lobe', inferior: 'right lung – inferior (lower) lobe' }, '1': { superior: 'left lung – superior (upper) lobe', inferior: 'left lung – inferior (lower) lobe' } };
  const lungGhostMat = thx(ghostMat(0xf2b0b4, { face: 0.04, edge: 0.55 }));
  const lungData = {};
  [-1, 1].forEach(sg => {
    const L = buildLung(sg, heartAt, low ? 0.05 : 0.034, rand); lungData[sg] = L;
    Object.entries(L.lobes).forEach(([k, lg]) => {
      const m = new THREE.Mesh(lg, thx(lungSurfaceMat(lobeCol[k]))); m.userData.pick = lobeNames[sg][k]; lungsG.add(m);
      const gm = new THREE.Mesh(lg, lungGhostMat); gm.userData.noPick = true; gm.renderOrder = 5; ghostLungs.add(gm);
    });
  });

  // ---------------------------------------------------------------- airway tree: trachea → main bronchi → lobar → segmental → smaller
  const trachP = [V(0, 6.2, 0.18), V(0, 5.5, 0.05), V(0, 4.85, -0.12), V(0, 4.3, -0.27)];
  const carina = V(0, 4.25, -0.28);
  const mainR = [V(0, 4.27, -0.28), V(-0.32, 4.02, -0.33), V(-0.62, 3.84, -0.36), V(-0.85, 3.66, -0.36)];
  const mainL = [V(0, 4.27, -0.28), V(0.4, 4.1, -0.33), V(0.75, 3.88, -0.36), V(0.95, 3.72, -0.36)];
  const segs = [];
  for (let i = 0; i < 3; i++) segs.push([trachP[i], trachP[i + 1], 0.15, 0.15]);
  segs.push([trachP[3], carina, 0.15, 0.13]);
  [[mainR, 0.115, 0.1], [mainL, 0.1, 0.085]].forEach(([pts, r0, r1]) => { for (let i = 0; i < 3; i++) segs.push([pts[i], pts[i + 1], r0 + (r1 - r0) * i / 3, r0 + (r1 - r0) * (i + 1) / 3]); });
  const depth = low ? 4 : 5;
  const lobeRoot = { '-1': { superior: [mainR[1].clone().lerp(mainR[2], 0.5), 0.07], middle: [mainR[3], 0.06], inferior: [mainR[3], 0.078] }, '1': { superior: [mainL[3], 0.075], inferior: [mainL[3], 0.075] } };
  [-1, 1].forEach(sg => Object.entries(lungData[sg].lobes).forEach(([k, lg]) => {
    const [st, r] = lobeRoot[sg][k]; growTree(st, null, r, lungData[sg].samples[k], lg.userData.field, 0, depth, segs);
  }));
  const trM = thx(bioMat({ color: 0xead2c4, roughness: 0.55, rimStrength: 0.22, mottle: 0.2 }));
  const tree = new THREE.Group(); G.add(tree);
  airwayGeometry(segs, low ? 0.03 : 0.019, V(-2.0, 1.6, -1.3), V(2.0, 6.3, 1.0)).forEach(g => tree.add(new THREE.Mesh(g, trM)));
  tagPick(tree, 'airways (trachea and bronchi)');
  const ringG = new THREE.TorusGeometry(0.158, 0.022, 6, 20, Math.PI * 1.6); ringG.rotateZ(Math.PI * 0.7); ringG.rotateX(Math.PI / 2); // C-shaped: open at the back
  const trachC = curve(trachP.map(p => p.toArray()));
  const rings = new THREE.InstancedMesh(ringG, thx(bioMat({ color: 0xdfe8ee, roughness: 0.5 })), 14); rings.userData.pick = 'cartilage rings (C-shaped)';
  for (let i = 0; i < 14; i++) { const u = 0.03 + i / 14 * 0.92; trachC.getTangentAt(u, Tv); Qv.setFromUnitVectors(V(0, 1, 0), Tv); Mv.compose(trachC.getPointAt(u), Qv, V(1, 1, 1)); rings.setMatrixAt(i, Mv); }
  G.add(rings);
  env.stats = { airwaySegments: segs.length };

  // ---------------------------------------------------------------- abdomen (context)
  const shaped = (r, seg, f) => { const g = new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)); const pp = g.attributes.position; for (let i = 0; i < pp.count; i++) { const [x, y, z] = f(pp.getX(i) / r, pp.getY(i) / r, pp.getZ(i) / r); pp.setXYZ(i, x * r, y * r, z * r); } g.computeVertexNormals(); return g; };
  const liver = new THREE.Mesh(shaped(1, low ? 22 : 34, (x, y, z) => { const t = (x + 1) / 2, th = 1 - 0.7 * t; return [x * 1.45, y * th * 0.6, z * (0.9 - 0.3 * t)]; }), organMat(0x7a2e24, { key: 'liver-t', roughness: 0.55 })); liver.position.set(-0.55, 1.42, 0.2); liver.userData.pick = 'liver'; G.add(show(liver, 'a'));
  const stomach = new THREE.Mesh(blobGeo(0.5, { seg: 22, sx: 1.2, sy: 0.9, sz: 0.8, seed: 8 }), organMat(0xd08a7a, { key: 'stom-t' })); stomach.position.set(1.0, 1.35, 0.1); stomach.userData.pick = 'stomach'; G.add(show(stomach, 'a'));

  // ---------------------------------------------------------------- diaphragm: muscular rim, pale central tendon under the heart
  const DA = 48, DR = 18, dGeo = new THREE.BufferGeometry(), dPos = new Float32Array((DA + 1) * (DR + 1) * 3), dCol = new Float32Array(dPos.length), dIdx = [];
  for (let i = 0; i < DR; i++) for (let j = 0; j < DA; j++) { const a = i * (DA + 1) + j, b2 = a + DA + 1; dIdx.push(a, b2, a + 1, b2, b2 + 1, a + 1); }
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3)); dGeo.setAttribute('color', new THREE.BufferAttribute(dCol, 3)); dGeo.setIndex(dIdx);
  { const mus = new THREE.Color(0xb24e48), ten = new THREE.Color(0xe6dccd), cc = new THREE.Color(); let k = 0;
    for (let i = 0; i <= DR; i++) for (let j = 0; j <= DA; j++) { const ph = j / DA * Math.PI * 2, x = Math.cos(ph) * 2 * i / DR, z = -0.1 + Math.sin(ph) * 1.12 * i / DR;
      const t = Math.exp(-(((x - 0.1) / 0.75) ** 2) - (((z - 0.15) / 0.45) ** 2)) + 0.6 * Math.exp(-(((x + 0.7) / 0.35) ** 2) - (((z + 0.1) / 0.35) ** 2)) + 0.6 * Math.exp(-(((x - 0.8) / 0.32) ** 2) - (((z + 0.1) / 0.32) ** 2));
      cc.copy(mus).lerp(ten, Math.min(1, t * 1.4)); dCol[k++] = cc.r; dCol[k++] = cc.g; dCol[k++] = cc.b; } }
  const dMat = bioMat({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, roughness: 0.7, mottle: 0.35 });
  const diaphragm = new THREE.Mesh(dGeo, dMat); diaphragm.userData.pick = 'diaphragm'; G.add(show(diaphragm, 'am'));
  function setDiaphragm(c) {
    let k = 0;
    for (let i = 0; i <= DR; i++) { const r = i / DR; for (let j = 0; j <= DA; j++) {
      const ph = j / DA * Math.PI * 2, x = Math.cos(ph) * 1.94 * r, z = -0.1 + Math.sin(ph) * 1.08 * r;
      dPos[k++] = x; dPos[k++] = diaphragmY(x, z, c) - 0.012; dPos[k++] = z; } }
    dGeo.attributes.position.needsUpdate = true; dGeo.computeVertexNormals(); dGeo.computeBoundingSphere();
  }
  setDiaphragm(0);
  // ---------------------------------------------------------------- ribs, costal cartilage, sternum, intercostal muscles
  const ribM = bioMat({ color: 0xece4d0, roughness: 0.75, key: 'rib-t' }), cosM = bioMat({ color: 0xc8dde6, roughness: 0.5, key: 'costal-t' });
  const NS = 22, ribs = [], ribG = new THREE.Group(); G.add(show(ribG, 'am'));
  for (let i = 0; i < 12; i++) [-1, 1].forEach(sg => {
    const floating = i >= 10, end = floating ? 0.56 * Math.PI : 0.7 * Math.PI;
    const bone = new THREE.Mesh(sweepGeo(NS), ribM); bone.userData.pick = floating ? 'rib (floating rib)' : 'rib'; ribG.add(bone);
    const cart = floating ? null : new THREE.Mesh(sweepGeo(8), cosM); if (cart) { cart.userData.pick = 'costal cartilage'; ribG.add(cart); }
    ribs.push({ i, sg, bone, cart, end });
  });
  const icMat = bioMat({ color: 0xb02a36, roughness: 0.7, opacity: 0.42, side: THREE.DoubleSide, mottle: 0.4 });
  const IC = 16, icGeos = [];
  for (let i = 0; i < 9; i++) [-1, 1].forEach(sg => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((IC + 1) * 2 * 3), 3));
    const idx = []; for (let k = 0; k < IC; k++) idx.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); g.setIndex(idx);
    const m = new THREE.Mesh(g, icMat); m.userData.pick = 'intercostal muscles'; ribG.add(m); icGeos.push({ g, i, sg });
  });
  const stG = new THREE.CapsuleGeometry(0.12, 1.6, 6, 14); stG.scale(1, 1, 0.4);
  { const sp = stG.attributes.position; for (let i = 0; i < sp.count; i++) { const y = sp.getY(i); sp.setX(i, sp.getX(i) * (1.1 + 0.55 * smoothT(0.45, 0.85, y))); } stG.computeVertexNormals(); } // wider manubrium at the top
  const sternum = new THREE.Mesh(stG, bioMat({ color: 0xe0d6bc, roughness: 0.8, key: 'sternum' })); sternum.userData.pick = 'sternum (breastbone)'; ribG.add(sternum);
  const P = V(), P2 = V();
  function setRibs(c) {
    ribs.forEach(r => {
      const pts = []; for (let k = 0; k < NS; k++) pts.push(ribPt(r.i, r.sg, 0.07 * Math.PI + (r.end - 0.07 * Math.PI) * k / (NS - 1), c, V()));
      sweepInto(r.bone.geometry, pts, 0.048 - 0.0015 * r.i);
      if (r.cart) { const cp = []; const toY = r.i < 7 ? null : ribY(6) - ribDrop(6) * 0.97 + 0.05; for (let k = 0; k < 8; k++) { const th = r.end + (0.98 * Math.PI - r.end) * k / 7; const q = ribPt(r.i, r.sg, th, c, V()); if (toY != null) q.y += (toY + c * 0.17 - q.y) * (k / 7) ** 1.5 * 0.9; cp.push(q); } sweepInto(r.cart.geometry, cp, 0.036); }
    });
    icGeos.forEach(({ g, i, sg }) => { const pos = g.attributes.position; for (let k = 0; k <= IC; k++) { const th = 0.12 * Math.PI + 0.56 * Math.PI * k / IC; ribPt(i, sg, th, c, P); ribPt(i + 1, sg, th, c, P2); pos.setXYZ(k * 2, P.x, P.y - 0.035, P.z); pos.setXYZ(k * 2 + 1, P2.x, P2.y + 0.035, P2.z); } pos.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); });
    sternum.position.set(0, 3.3 + c * 0.17, ANT_Z + 0.03 + c * 0.09);
  }
  setRibs(0);

  // ---------------------------------------------------------------- air flowing in the airways (illustrative; air is mostly nitrogen)
  const airPath = curve([[0, 7.55, 1.3], [0, 7.75, 0.6], [0, 7.75, -0.2], [0, 7.35, -0.42], [0, 6.7, -0.4], [0, 6.2, 0.12], [0, 5.5, 0.05], [0, 4.85, -0.12], [0, 4.3, -0.28], [-0.5, 3.95, -0.36], [-0.85, 3.66, -0.36]]);
  const air = flowAlong(airPath, { types: [{ id: 'o2', n: low ? 6 : 10, size: 0.09 }, { id: 'n2', n: low ? 20 : 36, size: 0.08 }], radius: 0.07, speed: 0.06, rand });
  G.add(show(air.group, 'at'));

  // ---------------------------------------------------------------- isolation / views / breathing
  const VIEW_KEY = { all: 'a', respiratory: 'r', airways: 't', mechanics: 'm' };
  env.onSet.view = (v) => { const k = VIEW_KEY[v] || 'a'; inView.forEach(o => { o.visible = o.userData.views.includes(k); }); };
  const sim = { quiet: ventilationSim({ mode: 'quiet' }), exercise: ventilationSim({ mode: 'exercise' }) };
  env.vent = sim.quiet; env.ventState = sim.quiet.s;
  env.onSet.breath = (v) => { env.vent = sim[v === 'exercise' ? 'exercise' : 'quiet']; env.ventState = env.vent.s; };
  env.onSet.hold = () => {};
  let c = 0, tone = 0;
  dMat.emissive.setHex(0x801818); icMat.emissive.setHex(0x801818);
  env.thorax = { get c() { return c; } };
  env.updaters.push((dt) => {
    const st = env.vent.step(dt);
    // c = how far the thorax is expanded (0 = end of a quiet exhalation). Exaggerated in the mechanics stops so the
    // movement is easy to see; outside them breathing is gentle background motion.
    const ex = env.vent === sim.exercise, amp = env.params.mech ? (ex ? 1 : 0.6) : 0.25;
    const target = env.params.hold != null ? env.params.hold : st.frac * amp;
    if (Number.isFinite(target)) c += (target - c) * Math.min(1, dt * 12);
    setDiaphragm(c); setRibs(c); U.uBreath.value = c;
    // contracting muscle glows slightly brighter: contracted while breathing in and whenever the breath is held in
    const act = env.params.hold != null ? (env.params.hold > 0.02 ? 1 : 0) : st.muscle;
    tone += (act - tone) * Math.min(1, dt * 6);
    dMat.emissiveIntensity = icMat.emissiveIntensity = 0.35 * tone;
    air.speed = Math.max(-0.25, Math.min(0.25, st.flow * (ex ? 0.08 : 0.4)));
    air.update(dt);
    heartMesh.scale.setScalar(1 + 0.02 * Math.max(0, Math.sin(performance.now() / 1000 * 7)));
  });
  env.onEnterVp = (id) => {
    const mech = id.startsWith('m_');
    env.params.mech = mech; env.params.hold = null;
    env.set('breath', id === 'm_exercise' ? 'exercise' : 'quiet');
    env.set('view', id === 't_lungs' ? 'respiratory' : mech ? 'mechanics' : 'all');
  };

  env.vps = {
    t_body: vp([0, 4.6, 11.2], [0, 4.1, 0]),
    t_head: vp([-4.9, 7.0, 1.3], [0, 6.75, 0.1]),
    t_lungs: vp([0.15, 3.75, 7.0], [0, 3.55, 0]),
    t_three: vp([2.6, 4.4, 9.2], [0, 3.9, 0]),
    m_inhale: vp([-4.4, 3.7, 4.7], [0, 3.1, 0]),
    m_exhale: vp([4.4, 3.6, 4.8], [0, 3.1, 0]),
    m_exercise: vp([0, 3.5, 6.4], [0, 3.2, 0])
  };
  env.anchors = {
    lungs: V(-1.6, 4.1, 0.8), trachea: V(0.25, 5.3, 0.25), carina: V(0.15, 4.25, -0.1), nose: V(0, 7.75, 1.3), mouth: V(0, 7.0, 1.25), oesophagus: V(0, 5.7, -0.7),
    larynx: V(0.3, 6.1, 0.4), lobes: V(-1.55, 3.55, 0.85), notch: V(0.72, 2.9, 0.98), heart: V(0.45, 2.75, 0.95), diaphragm: V(-1.3, 2.05, 1.05), ribs: V(2.1, 3.6, 0.6),
    intercostal: V(-2.05, 3.0, 0.4), cells: V(1.55, 3.9, 0.9), air: V(0, 7.3, 1.4)
  };
  // put surface anchors on the surfaces they label (looking from the front)
  const snapZ = (p, f, off = 0.05) => { for (let z = 2.2; z > -1.2; z -= 0.01) if (f(p.x, p.y, z) < 0) { p.z = z + off; return p; } return p; };
  [['lungs', -1], ['lobes', -1], ['notch', 1], ['cells', 1]].forEach(([k, sg]) => snapZ(env.anchors[k], lungData[sg].lung, 0.06));
  snapZ(env.anchors.heart, heartAt, 0.06);
  env.anchors.diaphragm.y = diaphragmY(env.anchors.diaphragm.x, env.anchors.diaphragm.z * 0.9, 0) + 0.04; env.anchors.diaphragm.z *= 0.9;
  env.views = { front: 't_body', side: vp([-7.8, 4.4, 0.6], [0, 4.2, 0]), back: vp([0.4, 4.3, -10], [0, 4.0, 0]) };
  env.cut = { setDiaphragm, setRibs, thoraxD };
  env.onSet.view('all');
  return env;
}
