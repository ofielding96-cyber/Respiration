import * as THREE from 'three';
import { makeEnv, vp, addLights, cytosol } from '../envkit.js';
import { bioMat } from '../materials.js';
import { V, rng, mitochondrion } from '../parts.js';
import { curve, flowAlong, labelSprite } from '../kit.js';
import { backdrop } from '../lib/lighting.js';
import { striationTexture } from '../lib/blood.js';
import { tiled } from '../textures.js';

// Inside a muscle fibre, near mitochondria (ILLUSTRATIVE: mitochondrion ≈ 2 µm long drawn ×12; molecules are enlarged
// SYMBOLS on schematic routes). The mitochondrion has a smooth OUTER membrane and an INNER membrane folded into cristae –
// the folds are continuous with the rest of the inner membrane, not separate plates. Between them is the intermembrane
// space; inside the inner membrane is the matrix.
// The first stage of respiration (glycolysis: glucose → 2 pyruvate) happens in the CYTOPLASM, outside the mitochondrion.
// Pyruvate and oxygen enter; carbon dioxide and water leave. ATP (energy carrier, enrichment) is shown leaving to be used
// by the cell, e.g. for muscle contraction.

export function buildMito(ctx) {
  const { q, glow, low } = ctx, rand = rng(5);
  const env = makeEnv('mito', { unitUm: null, radius: 90, fog: { color: 0x6a4a3a, density: 0.0055 }, params: { atp: false, advanced: false } });
  const G = env.group;
  addLights(G, { sky: 0xfff0e0, ground: 0x6a4a3a, hemi: 1.9, key: 1.6, keyPos: [30, 60, 70] });
  // V1.1: soft warm cytoplasm backdrop instead of a near-black void
  backdrop(G, { top: 0x8a6a58, mid: 0x6a4a3a, bottom: 0x4a3024, glow: 0xb08a70, radius: 300 });
  const cyto = cytosol(Math.round(700 * q + 200), () => V((rand() - 0.5) * 140, (rand() - 0.5) * 70, (rand() - 0.5) * 90), 0xffd8b0, 0.3, 0.28, glow, { fade: [3, 10] }); cyto.userData.noPick = true; G.add(cyto);
  // the main mitochondrion, cut open; a whole one behind for comparison
  const S = 7;
  const cutM = mitochondrion(4, 1, 3, { cut: true }); cutM.scale.setScalar(S); G.add(cutM);
  const whole = mitochondrion(4, 1, 8, {}); whole.scale.setScalar(S * 0.9); whole.position.set(-30, 14, -26); whole.rotation.set(0.2, 0.6, 0.15); G.add(whole);
  [[34, 18, -34, 1.2], [-44, -18, -30, -0.6], [40, -20, -20, 0.4]].forEach(([x, y, z, r], i) => { const m = mitochondrion(3.2, 0.9, 11 + i, { detail: !low }); m.scale.setScalar(S * 0.7); m.position.set(x, y, z); m.rotation.set(0.3, r, 0.2); G.add(m); });
  // myofibrils in the background (this is a muscle fibre)
  const myoG = new THREE.CylinderGeometry(2.4, 2.4, 160, 12, 1); myoG.rotateZ(Math.PI / 2);
  // striated like the myofibrils in the muscle stop (UVs swapped so the bands run across)
  { const uv = myoG.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i); uv.setXY(i, uv.getY(i), u); } }
  const myo = new THREE.InstancedMesh(myoG, bioMat({ color: 0xd8909a, map: tiled(striationTexture(256, { nuclei: 0 }), 1.6, 1), roughness: 0.6, mottle: 0.1, key: 'mi-myo' }), 8); myo.userData.pick = 'myofibril (uses ATP to contract)';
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
    glucose: flowAlong(routes.glucose, { types: [{ id: 'glucose', n: low ? 3 : 5, size: 1.7 }], radius: 1.5, speed: 0.06, rand }),
    pyruvate: flowAlong(routes.pyruvate, { types: [{ id: 'pyruvate', n: low ? 6 : 10, size: 1.3 }], radius: 1.2, speed: 0.05, rand }),
    o2: flowAlong(routes.o2, { types: [{ id: 'o2', n: low ? 7 : 12, size: 1.35 }], radius: 2, speed: 0.05, rand }),
    co2: flowAlong(routes.co2, { types: [{ id: 'co2', n: low ? 7 : 12, size: 1.35 }], radius: 2, speed: 0.05, rand }),
    water: flowAlong(routes.water, { types: [{ id: 'water', n: low ? 7 : 12, size: 1.35 }], radius: 2, speed: 0.05, rand }),
    atp: flowAlong(routes.atp, { types: [{ id: 'atp', n: low ? 6 : 10, size: 1.3 }], radius: 2, speed: 0.05, rand })
  };
  Object.values(flows).forEach(f => G.add(f.group));
  // glycolysis marker: a soft glow in the cytoplasm where glucose is split
  const gly = new THREE.Mesh(new THREE.SphereGeometry(3.2, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe080, transparent: true, opacity: 0.25, depthWrite: false })); gly.position.set(-44, -3, 14); gly.userData.pick = 'glycolysis (first stage, in the cytoplasm)'; G.add(gly);
  const lab = (t, p, o = {}) => { const l = labelSprite(t, { font: 22, bg: 'rgba(10,20,30,0.68)', ...o }); l.position.copy(p); G.add(l); return l; };
  lab('glucose (from the blood)', V(-70, 2, 22)); lab('glycolysis (in the cytoplasm): glucose → 2 pyruvate', V(-40, 7, 14));
  lab('oxygen', V(-26, 44, 14)); lab('carbon dioxide → blood', V(44, -40, 16)); lab('water', V(50, 34, 14));
  const atpL = lab('ATP → used for muscle contraction (enrichment)', V(4, -38, -46));
  const eq = labelSprite('Aerobic respiration:  glucose + oxygen → carbon dioxide + water   (energy transferred)', { font: 26, bg: 'rgba(30,20,8,0.82)' }); eq.position.set(0, 34, 0); G.add(eq);
  // ---------------------------------------------------------------- advanced (beyond GCSE, hidden by default): the inner membrane
  // carries the electron transport chain and ATP synthase. Shown as small knobs on the cristae, facing the matrix.
  const adv = new THREE.Group(); adv.visible = false; G.add(adv);
  { cutM.updateMatrixWorld(true); let innerMesh = null; cutM.traverse(o => { if (o.userData.part === 'inner membrane') innerMesh = o; });
    if (innerMesh) {
      const pos = innerMesh.geometry.attributes.position, nor = innerMesh.geometry.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(innerMesh.matrixWorld);
      const n = low ? 60 : 140, knob = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 10, 8), bioMat({ color: 0xf2e6b0, roughness: 0.5, key: 'mi-atps' }), n);
      knob.userData.pick = 'ATP synthase on the inner membrane (beyond GCSE)'; const Mk = new THREE.Matrix4(), Pk = V(), Nk = V(), centre = V();
      cutM.getWorldPosition(centre);
      for (let i = 0; i < n; i++) {
        let j = 0, tries = 0; do { j = Math.floor(rand() * pos.count); Pk.fromBufferAttribute(pos, j).applyMatrix4(innerMesh.matrixWorld); tries++; } while (Pk.z < centre.z - 1 && tries < 20);
        Nk.fromBufferAttribute(nor, j).applyMatrix3(nm).normalize();
        const toAxis = V(centre.x - Pk.x, centre.y - Pk.y, 0); if (Nk.dot(toAxis) < 0) Nk.negate();
        Pk.addScaledVector(Nk, 0.45); Mk.makeTranslation(Pk.x, Pk.y, Pk.z); knob.setMatrixAt(i, Mk);
      }
      adv.add(knob);
    }
    const al = labelSprite('Inner membrane: electron transport chain and ATP synthase (beyond GCSE)', { font: 20, bg: 'rgba(30,20,8,0.8)' }); al.position.set(4, -12, 8); adv.add(al);
  }
  env.updaters.push((dt) => { Object.entries(flows).forEach(([k, f]) => { f.group.visible = k !== 'atp' || env.params.atp; if (f.group.visible) f.update(dt); }); atpL.visible = env.params.atp; adv.visible = !!env.params.advanced; });
  env.vps = {
    mi_outer: vp([-24, 16, 70], [-27, 1, 0]),
    mi_cristae: vp([10, 22, 26], [2, -4, 0])
  };
  env.anchors = {
    outer: V(-30, 24, -22), inner: V(6, 3, 5), cristae: V(-4, -0.5, 5), matrix: V(12, -2, 3), ims: V(-24, 5, 2), glycolysis: V(-44, 2, 14),
    o2: V(-14, 18, 8), co2: V(24, -18, 10), water: V(30, 16, 10), atp: V(12, -18, -10), myofibril: V(20, -24, -48)
  };
  env.hsRange = 120;
  return env;
}
