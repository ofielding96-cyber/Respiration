import * as THREE from 'three';
import { makeEnv, vp, addLights, cytosol } from '../envkit.js';
import { bioMat, membraneMat } from '../materials.js';
import { V, rng, blobGeo, mitochondrion, COL } from '../parts.js';
import { subGeo, subMat, PICK, labelSprite } from '../kit.js';
import { backdrop } from '../lib/lighting.js';
import { striationTexture } from '../lib/blood.js';
import { tiled } from '../textures.js';

// Anaerobic respiration (ILLUSTRATIVE; molecules are enlarged SYMBOLS).
// Left (x < 0): inside a muscle fibre during vigorous exercise. Glucose is only partly broken down, in the CYTOPLASM:
//   glucose → lactic acid   (no carbon dioxide; much less energy transferred per glucose than aerobic respiration)
// Aerobic respiration continues in the mitochondria at its maximum rate; anaerobic respiration is ADDED to it.
// Right (x > 0): yeast cells in a sugar solution (fermentation):
//   glucose → ethanol + carbon dioxide
// The CO2 forms bubbles (it makes bread dough rise); ethanol is used in brewing and wine-making.

/** a stream of reactions: each input particle travels to the reaction point, then becomes the product particles */
function reactionStream(G, { input, outputs, src, R, out, n, size, rand, period = 6 }) {
  const mk = (id, count) => { const m = new THREE.InstancedMesh(subGeo(id, size), subMat(id), count); m.userData.pick = PICK[id] || id; m.frustumCulled = false; G.add(m); return m; };
  const inM = mk(input, n), outM = outputs.map(([id, k]) => mk(id, n * k));
  const rx = []; for (let i = 0; i < n; i++) rx.push({ ph: i / n, s: src(rand), r: R.clone().add(V((rand() - 0.5) * 1.5, (rand() - 0.5) * 1.5, (rand() - 0.5) * 1.5)), e: outputs.map(([, k]) => Array.from({ length: k }, () => out(rand))), rot: rand() * 6 });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(), S = V(), E = new THREE.Euler();
  const ease = (t) => t * t * (3 - 2 * t);
  return {
    meshes: [inM, ...outM], rate: 1,
    update(dt) {
      for (let i = 0; i < n; i++) {
        const r = rx[i]; r.ph = (r.ph + dt * this.rate / period) % 1; r.rot += dt; Q.setFromEuler(E.set(r.rot, r.rot * 0.7, 0));
        const t = r.ph;
        if (t < 0.45) { P.copy(r.s).lerp(r.r, ease(t / 0.45)); S.setScalar(1); } else S.setScalar(0);
        M.compose(P, Q, S); inM.setMatrixAt(i, M);
        outputs.forEach(([, k], j) => { for (let q = 0; q < k; q++) {
          if (t >= 0.5) { const f = ease((t - 0.5) / 0.5); P.copy(r.r).lerp(r.e[j][q], f); S.setScalar(t > 0.94 ? (1 - t) / 0.06 : 1); } else S.setScalar(0);
          M.compose(P, Q, S); outM[j].setMatrixAt(i * k + q, M); } });
      }
      [inM, ...outM].forEach(m => { m.instanceMatrix.needsUpdate = true; });
    }
  };
}

export function buildAnaerobic(ctx) {
  const { q, glow, low } = ctx, rand = rng(9);
  const env = makeEnv('anaerobic', { unitUm: null, radius: 160, fog: { color: 0x5a4636, density: 0.005 }, params: { rate: 'high' } });
  const G = env.group;
  addLights(G, { sky: 0xfff4e6, ground: 0x5a4636, hemi: 1.6, key: 1.5, keyPos: [20, 60, 60] });
  backdrop(G, { top: 0x84705e, mid: 0x5a4636, bottom: 0x3a2a20, glow: 0xa88c74, radius: 400 }); // V1.1: warm cytoplasm, not a dark void
  const lab = (t, p, o = {}) => { const l = labelSprite(t, { font: 22, bg: 'rgba(10,20,30,0.72)', ...o }); l.position.copy(p); G.add(l); return l; };
  // ================================================================ muscle (centre −45, 0, 0)
  const MC = V(-45, 0, 0);
  const cyto = cytosol(Math.round(500 * q + 150), () => V(MC.x + (rand() - 0.5) * 60, (rand() - 0.5) * 40, (rand() - 0.5) * 40), 0xffd0c0, 0.25, 0.25, glow, { fade: [3, 9] }); cyto.userData.noPick = true; G.add(cyto);
  const myoG = new THREE.CylinderGeometry(2.6, 2.6, 70, 16, 1); { const uv = myoG.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i); uv.setXY(i, uv.getY(i), u); } } myoG.rotateZ(Math.PI / 2);
  const myo = new THREE.InstancedMesh(myoG, bioMat({ color: 0xd8909a, map: tiled(striationTexture(256, { nuclei: 0 }), 0.9, 1), roughness: 0.6, mottle: 0.1, key: 'an-myo' }), 10); myo.userData.pick = 'myofibril (contracting hard)';
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(), S = V(1, 1, 1);
  for (let i = 0; i < 10; i++) { M.compose(P.set(MC.x, -16 + (i % 5) * 7, -16 - Math.floor(i / 5) * 7), Q.identity(), S.set(1, 1, 1)); myo.setMatrixAt(i, M); } G.add(myo);
  [[-60, 10, -6], [-30, -12, -8]].forEach(([x, y, z], i) => { const m = mitochondrion(3.5, 1, 20 + i, {}); m.scale.setScalar(4); m.position.set(x, y, z); m.rotation.set(0.2, 0.5 + i, 0.1); G.add(m); });
  const musRx = reactionStream(G, { input: 'glucose', outputs: [['lactic', 2]], src: (r) => V(MC.x - 26 + r() * 6, 10 + r() * 10, 4 + r() * 6), R: V(MC.x - 2, 1, 4), out: (r) => V(MC.x + 14 + r() * 14, -12 + r() * 20, r() * 10), n: low ? 5 : 8, size: 2.2, rand });
  lab('Anaerobic respiration in MUSCLE (in the cytoplasm)', V(MC.x, 22, 4), { font: 24 });
  lab('glucose  →  lactic acid', V(MC.x, 17.5, 4), { font: 26, bg: 'rgba(60,10,30,0.85)' });
  lab('no carbon dioxide · much less energy per glucose', V(MC.x, -19, 6));
  lab('aerobic respiration continues here too (mitochondria)', V(-30, -20, -8), { font: 18, bg: 'rgba(10,20,30,0.55)' });
  // ================================================================ yeast (centre +45, 0, 0)
  const YC = V(70, 0, 0);
  const liquid = new THREE.Mesh(new THREE.BoxGeometry(64, 46, 40), new THREE.MeshStandardMaterial({ color: 0xf0e0a0, transparent: true, opacity: 0.025, depthWrite: false, side: THREE.BackSide })); liquid.position.copy(YC); liquid.userData.pick = 'sugar solution'; G.add(liquid);
  const wallM = membraneMat(0xe8d6a0, 0.38, 0.4, { key: 'yeast-wall' }), vacM = bioMat({ color: 0xbfd8f0, opacity: 0.55, roughness: 0.3, key: 'yeast-vac' }), nucM = bioMat({ color: COL.nucleus, key: 'yeast-nuc' });
  const yeasts = [];
  const yeast = (p, s, bud) => {
    const g = new THREE.Group(); g.position.copy(p); g.scale.setScalar(s);
    const w = new THREE.Mesh(blobGeo(1, { seg: 26, amp: 0.04, seed: p.x, sx: 4, sy: 5, sz: 4 }), wallM); w.userData.pick = 'yeast cell (single-celled fungus)'; g.add(w);
    const v = new THREE.Mesh(blobGeo(1.6, { seg: 16, seed: 3 }), vacM); v.position.set(0.6, 0.8, 0); v.userData.pick = 'vacuole'; g.add(v);
    const n = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), nucM); n.position.set(-1.2, -1.2, 0.5); n.userData.pick = 'nucleus'; g.add(n);
    if (bud) { const b = new THREE.Mesh(blobGeo(1, { seg: 20, seed: 7, sx: 2.2, sy: 2.4, sz: 2.2 }), wallM); b.position.set(2.2, 5.6, 0); b.rotation.z = -0.4; b.userData.pick = 'bud (yeast reproduces by budding)'; g.add(b); }
    G.add(g); yeasts.push(g); return g;
  };
  const main = yeast(V(YC.x - 4, -2, 2), 1.6, true);
  [[-19, 14, -12, 0.9, false], [17, 12, -10, 1.0, true], [15, -14, -6, 0.85, false], [-15, -16, -14, 0.8, true], [3, 18, -18, 0.75, false]].forEach(([x, y, z, s, b]) => yeast(V(YC.x + x, y, z), s, b));
  const yR = main.position.clone().add(V(0, 0, 3));
  const yRx = reactionStream(G, { input: 'glucose', outputs: [['ethanol', 2], ['co2', 2]], src: (r) => V(YC.x - 28 + r() * 6, -6 + r() * 14, 6 + r() * 6), R: yR, out: (r) => V(YC.x + 10 + r() * 14, -8 + r() * 22, 4 + r() * 8), n: low ? 5 : 8, size: 2.0, rand });
  // CO2 bubbles rising to the surface
  const NB = low ? 18 : 36, bub = [];
  const bubIM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x8090a0, emissiveIntensity: 0.6, transparent: true, opacity: 0.4, roughness: 0.1, depthWrite: false }), NB); bubIM.userData.pick = 'bubble of carbon dioxide gas';
  for (let i = 0; i < NB; i++) bub.push({ x: YC.x + 8 + rand() * 22, y: -22 + rand() * 44, z: rand() * 14 - 4, s: 0.4 + rand() * 1.2, v: 3 + rand() * 4 });
  G.add(bubIM);
  lab('FERMENTATION in YEAST (anaerobic)', V(YC.x, 22, 4), { font: 24 });
  lab('glucose  →  ethanol  +  carbon dioxide', V(YC.x, 17.5, 4), { font: 26, bg: 'rgba(20,50,10,0.85)' });
  lab('CO₂ makes bread rise · ethanol in brewing and wine-making', V(YC.x, -24, 6));
  // ================================================================ animation
  env.updaters.push((dt) => {
    const k = env.params.rate === 'low' ? 0.4 : 1; musRx.rate = k; yRx.rate = k;
    musRx.update(dt); yRx.update(dt);
    for (let i = 0; i < NB; i++) { const b = bub[i]; b.y += b.v * dt * k; b.x += Math.sin(b.y * 0.3 + i) * dt * 0.5; if (b.y > 22) { b.y = -18 + rand() * 6; } M.compose(P.set(b.x, b.y, b.z), Q.identity(), S.setScalar(b.s * (0.9 + 0.2 * Math.min(1, (b.y + 22) / 40)))); bubIM.setMatrixAt(i, M); }
    bubIM.instanceMatrix.needsUpdate = true;
    yeasts.forEach((y, i) => { y.rotation.y += dt * 0.05 * (i % 2 ? 1 : -1); });
  });
  env.vps = {
    cy_muscle: vp([MC.x + 4, 3, 46], [MC.x, 0, 0]),
    cy_yeast: vp([YC.x - 2, 3, 48], [YC.x, 0, 0])
  };
  env.anchors = {
    m_glucose: V(MC.x - 22, 15, 8), m_lactic: V(MC.x + 20, -4, 8), m_reaction: V(MC.x - 2, 4, 6), m_mito: V(-30, -14, -4), m_myo: V(MC.x + 20, -16, -14),
    y_cell: main.position.clone().add(V(-5, 7, 4)), y_bud: main.position.clone().add(V(4, 12, 2)), y_ethanol: V(YC.x + 18, 6, 10), y_co2: V(YC.x + 22, -2, 10), y_bubbles: V(YC.x + 20, 14, 6), y_glucose: V(YC.x - 22, 6, 10)
  };
  env.hsRange = 140;
  return env;
}
