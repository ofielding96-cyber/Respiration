import * as THREE from 'three';
import { makeEnv, vp, addLights, cytosol } from '../envkit.js';
import { bioMat } from '../materials.js';
import { V, rng, mitochondrion } from '../parts.js';
import { curve, flowAlong, labelSprite } from '../kit.js';

// Inside a muscle fibre, near mitochondria (ILLUSTRATIVE: mitochondrion ≈ 2 µm long drawn ×12; molecules are enlarged
// SYMBOLS on schematic routes). The mitochondrion has a smooth OUTER membrane and an INNER membrane folded into cristae –
// the folds are continuous with the rest of the inner membrane, not separate plates. Between them is the intermembrane
// space; inside the inner membrane is the matrix.
// The first stage of respiration (glycolysis: glucose → 2 pyruvate) happens in the CYTOPLASM, outside the mitochondrion.
// Pyruvate and oxygen enter; carbon dioxide and water leave. ATP (energy carrier, enrichment) is shown leaving to be used
// by the cell, e.g. for muscle contraction.

export function buildMito(ctx) {
  const { q, glow, low } = ctx, rand = rng(5);
  const env = makeEnv('mito', { unitUm: null, radius: 90, fog: { color: 0x2a1c14, density: 0.006 }, params: { atp: true } });
  const G = env.group;
  addLights(G, { sky: 0xfff0e0, ground: 0x4a3428, hemi: 1.9, key: 1.7, keyPos: [30, 60, 70] });
  const cyto = cytosol(Math.round(700 * q + 200), () => V((rand() - 0.5) * 140, (rand() - 0.5) * 70, (rand() - 0.5) * 90), 0xffd8b0, 0.3, 0.28, glow, { fade: [3, 10] }); cyto.userData.noPick = true; G.add(cyto);
  // the main mitochondrion, cut open; a whole one behind for comparison
  const S = 7;
  const cutM = mitochondrion(4, 1, 3, { cut: true }); cutM.scale.setScalar(S); G.add(cutM);
  const whole = mitochondrion(4, 1, 8, {}); whole.scale.setScalar(S * 0.9); whole.position.set(-30, 14, -26); whole.rotation.set(0.2, 0.6, 0.15); G.add(whole);
  [[34, 18, -34, 1.2], [-44, -18, -30, -0.6], [40, -20, -20, 0.4]].forEach(([x, y, z, r], i) => { const m = mitochondrion(3.2, 0.9, 11 + i, { detail: !low }); m.scale.setScalar(S * 0.7); m.position.set(x, y, z); m.rotation.set(0.3, r, 0.2); G.add(m); });
  // myofibrils in the background (this is a muscle fibre)
  const myoG = new THREE.CylinderGeometry(2.4, 2.4, 160, 12, 1); myoG.rotateZ(Math.PI / 2);
  const myo = new THREE.InstancedMesh(myoG, bioMat({ color: 0x9a3a44, roughness: 0.65, mottle: 0.3, key: 'mi-myo' }), 8); myo.userData.pick = 'myofibril (uses ATP to contract)';
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(), Sc = V(1, 1, 1);
  for (let i = 0; i < 8; i++) { M.compose(P.set(0, -36 + (i % 4) * 8, -52 + Math.floor(i / 4) * 9), Q.identity(), Sc.set(1, 1, 1)); myo.setMatrixAt(i, M); } G.add(myo);
  // ---------------------------------------------------------------- schematic routes (symbols)
  const matrix = V(4, -1.5, 0);
  const routes = {
    glucose: curve([[-80, -6, 22], [-60, -4, 18], [-44, -3, 14]]), // glucose arrives from the blood
    pyruvate: curve([[-44, -3, 14], [-30, -2, 8], [-14, -1, 3], matrix.toArray()]), // after glycolysis in the cytoplasm
    o2: curve([[-30, 40, 14], [-14, 18, 8], [-2, 4, 2], matrix.toArray()]),
    co2: curve([matrix.toArray(), [10, -6, 4], [24, -18, 10], [44, -36, 16]]),
    water: curve([matrix.toArray(), [14, 4, 4], [30, 16, 10], [50, 30, 14]]),
    atp: curve([[8, -3, 2], [14, -14, -8], [10, -28, -30], [2, -34, -46]])
  };
  const flows = {
    glucose: flowAlong(routes.glucose, { types: [{ id: 'glucose', n: low ? 4 : 7, size: 2.2 }], radius: 1.5, speed: 0.06, rand }),
    pyruvate: flowAlong(routes.pyruvate, { types: [{ id: 'pyruvate', n: low ? 8 : 14, size: 1.6 }], radius: 1.2, speed: 0.05, rand }),
    o2: flowAlong(routes.o2, { types: [{ id: 'o2', n: low ? 10 : 18, size: 1.8 }], radius: 2, speed: 0.05, rand }),
    co2: flowAlong(routes.co2, { types: [{ id: 'co2', n: low ? 10 : 18, size: 1.8 }], radius: 2, speed: 0.05, rand }),
    water: flowAlong(routes.water, { types: [{ id: 'water', n: low ? 10 : 18, size: 1.8 }], radius: 2, speed: 0.05, rand }),
    atp: flowAlong(routes.atp, { types: [{ id: 'atp', n: low ? 8 : 14, size: 1.6 }], radius: 2, speed: 0.05, rand })
  };
  Object.values(flows).forEach(f => G.add(f.group));
  // glycolysis marker: a soft glow in the cytoplasm where glucose is split
  const gly = new THREE.Mesh(new THREE.SphereGeometry(3.2, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe080, transparent: true, opacity: 0.25, depthWrite: false })); gly.position.set(-44, -3, 14); gly.userData.pick = 'glycolysis (first stage, in the cytoplasm)'; G.add(gly);
  const lab = (t, p, o = {}) => { const l = labelSprite(t, { font: 22, bg: 'rgba(10,20,30,0.68)', ...o }); l.position.copy(p); G.add(l); return l; };
  lab('glucose (from the blood)', V(-70, 2, 22)); lab('glycolysis – in the cytoplasm: glucose → 2 pyruvate', V(-44, 4, 14));
  lab('oxygen', V(-26, 44, 14)); lab('carbon dioxide → blood', V(44, -40, 16)); lab('water', V(50, 34, 14));
  const atpL = lab('ATP → used for muscle contraction (enrichment)', V(4, -38, -46));
  const eq = labelSprite('Aerobic respiration:  glucose + oxygen → carbon dioxide + water   (energy transferred)', { font: 26, bg: 'rgba(30,20,8,0.82)' }); eq.position.set(0, 34, 0); G.add(eq);
  env.updaters.push((dt) => { Object.entries(flows).forEach(([k, f]) => { f.group.visible = k !== 'atp' || env.params.atp; if (f.group.visible) f.update(dt); }); atpL.visible = env.params.atp; });
  env.vps = {
    mi_outer: vp([-26, 24, 44], [-18, 6, -10]),
    mi_cristae: vp([10, 22, 26], [2, -4, 0])
  };
  env.anchors = {
    outer: V(-30, 24, -22), inner: V(6, 3, 5), cristae: V(-4, -0.5, 5), matrix: V(12, -2, 3), ims: V(-24, 5, 2), glycolysis: V(-44, 2, 14),
    o2: V(-14, 18, 8), co2: V(24, -18, 10), water: V(30, 16, 10), atp: V(12, -18, -10), myofibril: V(20, -24, -48)
  };
  env.hsRange = 120;
  return env;
}
