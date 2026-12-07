import * as THREE from 'three';
import { makeEnv, vp, addLights } from '../envkit.js';
import { bioMat, membraneMat } from '../materials.js';
import { V, rng, mitochondrion, redBloodCellGeo, COL } from '../parts.js';
import { curve, varTubeGeo, randomWalkers, rbcColour, labelSprite } from '../kit.js';
import { striationTexture, tiled } from '../textures.js';

// Skeletal muscle tissue (1 unit = 1 µm; fibre and capillary sizes CALIBRATED to typical values, molecules are
// enlarged SYMBOLS). Muscle fibres (cells) lie side by side; capillaries run in the narrow spaces BETWEEN the fibres
// (never through them), bathed in tissue fluid. Blood enters at −x (oxygenated) and leaves at +x (less oxygenated).
// Exchange at the focus capillary (below it is fibre A):
//   oxygen: released from haemoglobin → plasma → capillary wall → tissue fluid → into the fibre (diffusion)
//   glucose: carried dissolved in the PLASMA (not in red blood cells) → tissue fluid → into the fibre
//   carbon dioxide: made by respiration in the fibre → tissue fluid → into the blood
// Fibre B is cut short so its inside can be seen: myofibrils with many mitochondria packed between them.

export function buildMuscle(ctx) {
  const { low } = ctx, rand = rng(19);
  const env = makeEnv('muscle', { unitUm: 1, radius: 220, fog: { color: 0x1c1418, density: 0.0045 }, params: { gas: 'o2', demand: 'rest' } });
  const G = env.group;
  addLights(G, { sky: 0xfff2ec, ground: 0x3c2a2e, hemi: 1.7, key: 1.6, keyPos: [60, 90, 120] });
  const R = 22, D = 27, L = 180, CR = 3.1;
  const st = striationTexture(256);
  const fibreM = bioMat({ color: 0xe07078, map: tiled(st, 14, 3), roughness: 0.6, mottle: 0.2, opacity: 0.6, side: THREE.DoubleSide, key: 'mu-fibre' });
  fibreM.depthWrite = false;
  // fibre centres in the y–z plane: three around the focus capillary (at the origin) + an outer ring
  const centres = [];
  [-90, 30, 150].forEach(a => centres.push([D * Math.sin(a * Math.PI / 180), D * Math.cos(a * Math.PI / 180)])); // [y, z]
  [[-90, 30], [30, 150], [150, 270]].forEach(([a, b], i) => { const m = (a + b) / 2 * Math.PI / 180; centres.push([2 * D * 0.866 * Math.sin(m), 2 * D * 0.866 * Math.cos(m)]); });
  const fibres = [];
  centres.forEach(([y, z], i) => {
    const isB = i === 1; // fibre B (front-top) is cut short at x = −8 to show its inside
    const x0 = -L / 2, x1 = isB ? -8 : L / 2, len = x1 - x0;
    const g = new THREE.CylinderGeometry(R, R, len, 48, 1, isB); g.rotateZ(Math.PI / 2); g.translate((x0 + x1) / 2, y, z);
    const m = new THREE.Mesh(g, fibreM); m.userData.pick = 'muscle fibre (muscle cell)'; m.renderOrder = 2; G.add(m); fibres.push({ y, z, isB, x1 });
  });
  const A = fibres[0], B = fibres[1];
  // ---------------------------------------------------------------- inside fibre B: myofibrils + mitochondria
  const myoM = bioMat({ color: 0xc04652, map: tiled(st, 30, 1), roughness: 0.6, mottle: 0.1, key: 'mu-myo' }), endM = bioMat({ color: 0x8a2a36, roughness: 0.7, key: 'mu-myoend' });
  const myoG = new THREE.CylinderGeometry(0.55, 0.55, 60, 8, 1); myoG.rotateZ(Math.PI / 2);
  const myo = [], step = low ? 2.4 : 1.55;
  for (let yy = -R; yy <= R; yy += step * 0.866) for (let zz = -R; zz <= R; zz += step) { const z2 = zz + ((Math.round(yy / (step * 0.866)) % 2) ? step / 2 : 0); if (Math.hypot(yy, z2) < R - 1.4) myo.push([yy, z2]); }
  const myoIM = new THREE.InstancedMesh(myoG, [myoM, endM, endM], myo.length); myoIM.userData.pick = 'myofibril (contractile filaments)';
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(), S = V(1, 1, 1);
  myo.forEach(([yy, zz], i) => { M.compose(P.set(B.x1 - 30 - rand() * 0.6, B.y + yy, B.z + zz), Q.identity(), S.set(1, 1, 1)); myoIM.setMatrixAt(i, M); });
  G.add(myoIM);
  const mitoIM = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.45, 1.4, 3, 8), bioMat({ color: COL.mito, roughness: 0.6, key: 'mu-mito' }), low ? 80 : 180); mitoIM.userData.pick = 'mitochondrion (site of aerobic respiration)';
  const zAxis = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2);
  for (let i = 0; i < mitoIM.count; i++) { const a = rand() * 6.28, rr = (R - 1.2) * Math.sqrt(rand()); M.compose(P.set(B.x1 - 1.4 - rand() * 24, B.y + Math.cos(a) * rr, B.z + Math.sin(a) * rr), zAxis, S.setScalar(0.8 + rand() * 0.5)); mitoIM.setMatrixAt(i, M); }
  G.add(mitoIM);
  // a few detailed (cut-open) mitochondria at the cut face
  const detailMito = [];
  for (let i = 0; i < (low ? 2 : 5); i++) { const mm = mitochondrion(2.6, 0.62, 7 + i, { cut: true }); const a = i * 1.3 + 0.5, rr = 6 + i * 2.6; mm.position.set(B.x1 + 0.9, B.y + Math.cos(a) * rr, B.z + Math.sin(a) * rr); mm.rotation.y = 0.3 + i * 0.4; G.add(mm); detailMito.push(mm); }
  const capB = new THREE.Mesh(new THREE.CircleGeometry(R, 48), membraneMat(0xd46a74, 0.25, 0.3, { key: 'mu-cap' })); capB.rotation.y = Math.PI / 2; capB.position.set(B.x1 - 0.05, B.y, B.z); capB.userData.noPick = true; G.add(capB);
  // nuclei pressed against the fibre membrane
  const nucIM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), bioMat({ color: COL.nucleus, roughness: 0.6, key: 'mu-nuc' }), fibres.length * 3); nucIM.userData.pick = 'nucleus (fibres have many)';
  fibres.forEach((f, i) => { for (let k = 0; k < 3; k++) { const a = k * 2.1 + i, x = -70 + k * 55 + i * 5; if (f.isB && x > f.x1 - 4) { M.compose(P.set(0, 0, 0), Q, S.setScalar(0)); nucIM.setMatrixAt(i * 3 + k, M); continue; } const n = V(0, Math.cos(a), Math.sin(a)); Q.setFromUnitVectors(V(0, 1, 0), n); M.compose(P.set(x, f.y + n.y * (R - 0.9), f.z + n.z * (R - 0.9)), Q, S.set(5, 0.9, 2.2)); nucIM.setMatrixAt(i * 3 + k, M); } });
  G.add(nucIM);
  // ---------------------------------------------------------------- capillaries in the gaps between fibres
  const capM = bioMat({ color: 0xd87880, roughness: 0.45, opacity: 0.42, side: THREE.DoubleSide, rimStrength: 0.5, rim: 0xffd8d8, key: 'mu-capw' }); capM.depthWrite = false;
  const gaps = [[0, 0]]; [[1, 2], [0, 1], [2, 0]].forEach(([a, b]) => { const p = centres[a], q = centres[b + 0]; gaps.push([(p[0] + q[0]) * 0.5 * 1.32, (p[1] + q[1]) * 0.5 * 1.32]); });
  const capCurves = gaps.map(([y, z], i) => curve([[-L / 2 - 10, y, z], [-30, y + (i ? 1 : 0.6), z + 0.5], [30, y - 0.5, z - 0.4], [L / 2 + 10, y, z]]));
  capCurves.forEach((c, i) => { const m = new THREE.Mesh(varTubeGeo(c, () => CR, { seg: 60, radial: 18 }), capM); m.userData.pick = i ? 'capillary (between the fibres)' : 'capillary (wall one cell thick)'; m.renderOrder = 3; G.add(m); });
  // red blood cells in single file, colour = oxygenation (falls as they pass the respiring fibres)
  const rbcs = []; capCurves.forEach(c => { for (let i = 0; i < (low ? 10 : 18); i++) rbcs.push({ c, u: i / (low ? 10 : 18) + rand() * 0.02, r: rand() * 6 }); });
  const rbcIM = new THREE.InstancedMesh(redBloodCellGeo(2.7, 20, 8), new THREE.MeshStandardMaterial({ roughness: 0.6, color: 0xffffff }), rbcs.length); rbcIM.userData.pick = 'red blood cell (carries oxygen bound to haemoglobin)'; rbcIM.frustumCulled = false; G.add(rbcIM);
  // tissue fluid: the watery solution round the cells (very faint fill)
  const tf = new THREE.Mesh(new THREE.BoxGeometry(L, 4 * D, 4 * D), new THREE.MeshStandardMaterial({ color: 0x9fd0ee, transparent: true, opacity: 0.05, depthWrite: false, side: THREE.BackSide })); tf.userData.pick = 'tissue fluid'; G.add(tf);
  // ---------------------------------------------------------------- diffusion between the focus capillary and fibre A (below it)
  const gate = A.y + R; // the fibre's membrane (top of fibre A)
  const box = { min: V(-26, A.y + R - 10, -3.5), max: V(26, 0, 3.5) };
  const o2 = randomWalkers({ id: 'o2', n: low ? 22 : 40, size: 1.5, box, axis: 1, dir: -1, jitter: 4, drift: 1.6, gate, rand });
  const gl = randomWalkers({ id: 'glucose', n: low ? 8 : 14, size: 1.5, box, axis: 1, dir: -1, jitter: 3, drift: 1.0, gate, rand });
  const co2 = randomWalkers({ id: 'co2', n: low ? 20 : 34, size: 1.5, box, axis: 1, dir: 1, jitter: 4, drift: 1.6, gate, rand });
  G.add(o2.mesh, gl.mesh, co2.mesh);
  const lab = (t, x, y, z) => { const s = labelSprite(t, { font: 21, bg: 'rgba(10,20,30,0.66)' }); s.position.set(x, y, z); G.add(s); };
  lab('oxygenated blood in →', -70, 9, 4); lab('→ blood out (less oxygen, more CO₂)', 62, 9, 4); lab('symbols enlarged', 0, A.y + R - 13, 8);
  // ---------------------------------------------------------------- animation
  const col = new THREE.Color(), T = V(), E = new THREE.Euler();
  env.updaters.push((dt) => {
    const work = env.params.demand === 'exercise' ? 1.8 : 1;
    const g = env.params.gas; o2.mesh.visible = g !== 'co2'; gl.mesh.visible = g === 'o2' || g === 'glucose' || g === 'all'; co2.mesh.visible = g !== 'o2' && g !== 'glucose';
    o2.drift = 1.6 * work; co2.drift = 1.6 * work; gl.drift = 1.0 * work;
    o2.update(dt); gl.update(dt); co2.update(dt);
    for (let i = 0; i < rbcs.length; i++) {
      const r = rbcs[i]; r.u = (r.u + dt * 0.03 * work) % 1; r.c.getPointAt(r.u, P); r.c.getTangentAt(r.u, T);
      Q.setFromUnitVectors(V(0, 0, 1), T).multiply(new THREE.Quaternion().setFromEuler(E.set(0, 0, r.r)));
      let k2 = 1; const cam = ctx.camera; if (cam) { const d = cam.position.distanceTo(P); k2 = d < 6 ? 0 : d > 9 ? 1 : (d - 6) / 3; }
      M.compose(P, Q, S.set(k2 * 0.9, k2 * 0.9, k2 * 1.25)); rbcIM.setMatrixAt(i, M); // squeezed in the narrow capillary
      const unload = (work > 1 ? 0.45 : 0.25) * Math.max(0, Math.min(1, (P.x + L / 2) / L));
      rbcIM.setColorAt(i, rbcColour(0.98 - unload, col));
    }
    rbcIM.instanceMatrix.needsUpdate = true; if (rbcIM.instanceColor) rbcIM.instanceColor.needsUpdate = true;
  });
  env.counts = () => ({ o2In: o2.forward, o2Back: o2.back, glIn: gl.forward, co2Out: co2.forward, co2Back: co2.back });
  env.onEnterVp = (id) => { env.set('gas', id === 'mu_co2' ? 'co2' : id === 'mu_o2' ? 'o2' : 'all'); };
  env.vps = {
    mu_tissue: vp([70, 40, 95], [0, -4, 0]),
    mu_o2: vp([34, -3.6, 3.2], [0, -5.5, 0]),
    mu_co2: vp([-34, -3.6, 3.2], [0, -5.5, 0]),
    mu_fibre: vp([14, B.y + 10, B.z + 34], [B.x1 - 2, B.y, B.z])
  };
  env.anchors = {
    fibre: V(-40, A.y - R - 2, 10), capillary: V(-30, CR + 1.5, 2), between: V(50, 4, 12), fluid: V(10, -3.2, 6), rbc: V(-12, 4, 3), o2: V(-8, -6, 5), glucose: V(10, -8, 5),
    co2: V(-14, -9, 5), membrane: V(14, gate, 5), myofibril: V(B.x1 + 0.5, B.y - 10, B.z + 4), mito: V(B.x1 + 1.5, B.y + 7, B.z + 3), nucleus: V(-70, A.y - R, 4)
  };
  env.hsRange = 220;
  return env;
}
