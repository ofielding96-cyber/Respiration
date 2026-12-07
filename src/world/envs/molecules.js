import * as THREE from 'three';
import { makeEnv, vp, addLights } from '../envkit.js';
import { V } from '../parts.js';
import { labelSprite, arrow } from '../kit.js';
import { backdrop } from '../lib/lighting.js';
import { atomCount, REACTIONS } from '../../sim/respiration.js';

// The balanced symbol equation for aerobic respiration as ball-and-stick models (1 unit = 1 Å = 0.1 nm; atoms drawn
// smaller than their real size so bonds are visible; CPK colours: carbon dark grey, hydrogen white, oxygen red).
//   C6H12O6 + 6 O2 → 6 CO2 + 6 H2O
// Geometry: glucose as β-D-glucopyranose in the chair form (ring of five carbons and one oxygen); O2 has a double bond
// (1.21 Å); CO2 is LINEAR with two C=O double bonds (1.16 Å); H2O is BENT (104.5°, O–H 0.96 Å).
// Atoms are rearranged, not created or destroyed: 6 C, 12 H and 18 O on each side. The oxygen atoms from O2 end up in
// the water (and the carbon in CO2 comes from glucose) – shown by the optional atom tracking colours (enrichment).

const EL = { C: [0x404040, 0.42], O: [0xe03a3a, 0.4], H: [0xf2f2f2, 0.25] };
const mats = {}; const mat = (e, tint) => { const k = e + (tint || ''); return mats[k] || (mats[k] = new THREE.MeshStandardMaterial({ color: tint || EL[e][0], roughness: 0.35, metalness: 0.05 })); };
const bondMat = new THREE.MeshStandardMaterial({ color: 0xcfcfcf, roughness: 0.5 });
const sphere = {};
function atomMesh(e, p, tint) { const g = sphere[e] || (sphere[e] = new THREE.SphereGeometry(EL[e][1], 20, 14)); const m = new THREE.Mesh(g, mat(e, tint)); m.position.copy(p); m.userData.el = e; return m; }
function bondMesh(a, b, order = 1) {
  const g = new THREE.Group(), d = b.clone().sub(a), L = d.length(), dn = d.clone().normalize();
  const side = Math.abs(dn.z) < 0.9 ? V(0, 0, 1).cross(dn).normalize() : V(1, 0, 0).cross(dn).normalize();
  for (let k = 0; k < order; k++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, L, 8), bondMat);
    c.position.copy(a).add(b).multiplyScalar(0.5).addScaledVector(side, (k - (order - 1) / 2) * 0.2);
    c.quaternion.setFromUnitVectors(V(0, 1, 0), dn); g.add(c);
  }
  return g;
}
function molecule(atoms, bonds, pick) {
  const g = new THREE.Group(), P = atoms.map(a => V(a[1], a[2], a[3]));
  atoms.forEach((a, i) => g.add(atomMesh(a[0], P[i], a[4])));
  bonds.forEach(([i, j, o = 1]) => g.add(bondMesh(P[i], P[j], o)));
  g.traverse(o => { if (o.isMesh) o.userData.pick = pick; });
  g.userData.atoms = atoms.map(a => a[0]);
  return g;
}
/** β-D-glucopyranose (chair). Returns [atoms, bonds] */
export function glucoseModel() {
  const atoms = [], bonds = [];
  const add = (e, p) => { atoms.push([e, p.x, p.y, p.z]); return atoms.length - 1; };
  const ring = [];
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, up = k % 2 ? -1 : 1; ring.push({ p: V(Math.cos(a) * 1.45, Math.sin(a) * 1.45, 0.25 * up), a, up }); }
  // ring order: C1..C5, O5
  const idx = ring.map((r, k) => add(k === 5 ? 'O' : 'C', r.p));
  for (let k = 0; k < 6; k++) bonds.push([idx[k], idx[(k + 1) % 6]]);
  const eqDir = (r) => V(Math.cos(r.a), Math.sin(r.a), -0.33 * r.up).normalize();
  for (let k = 0; k < 5; k++) {
    const r = ring[k];
    const h = add('H', r.p.clone().add(V(0, 0, 1.0 * r.up))); bonds.push([idx[k], h]); // axial H
    if (k < 4) { // equatorial OH
      const o = add('O', r.p.clone().addScaledVector(eqDir(r), 1.43)); bonds.push([idx[k], o]);
      const hp = atoms[o]; const oh = add('H', V(hp[1], hp[2], hp[3]).add(V(-Math.sin(r.a) * 0.55, Math.cos(r.a) * 0.55, 0.75 * r.up))); bonds.push([o, oh]);
    } else { // C5: equatorial CH2OH (C6)
      const c6 = add('C', r.p.clone().addScaledVector(eqDir(r), 1.53)); bonds.push([idx[k], c6]);
      const c6p = V(atoms[c6][1], atoms[c6][2], atoms[c6][3]), out = eqDir(r);
      const o6 = add('O', c6p.clone().addScaledVector(out, 0.8).add(V(0, 0, 1.2))); bonds.push([c6, o6]);
      const o6p = V(atoms[o6][1], atoms[o6][2], atoms[o6][3]); const h6 = add('H', o6p.clone().addScaledVector(out, 0.9).add(V(0, 0, 0.3))); bonds.push([o6, h6]);
      const perp = V(-Math.sin(r.a), Math.cos(r.a), 0);
      const ha = add('H', c6p.clone().addScaledVector(perp, 0.9).add(V(0, 0, -0.5))); const hb = add('H', c6p.clone().addScaledVector(perp, -0.9).add(V(0, 0, -0.5))); bonds.push([c6, ha], [c6, hb]);
    }
  }
  return { atoms, bonds };
}
export const MODELS = {
  glucose: glucoseModel,
  o2: () => ({ atoms: [['O', -0.605, 0, 0], ['O', 0.605, 0, 0]], bonds: [[0, 1, 2]] }),
  co2: () => ({ atoms: [['C', 0, 0, 0], ['O', 1.16, 0, 0], ['O', -1.16, 0, 0]], bonds: [[0, 1, 2], [0, 2, 2]] }),
  water: () => { const h = 104.5 / 2 * Math.PI / 180; return { atoms: [['O', 0, 0, 0], ['H', 0.96 * Math.sin(h), -0.96 * Math.cos(h), 0], ['H', -0.96 * Math.sin(h), -0.96 * Math.cos(h), 0]], bonds: [[0, 1], [0, 2]] }; }
};
const NAMES = { glucose: 'glucose (C₆H₁₂O₆)', o2: 'oxygen (O₂)', co2: 'carbon dioxide (CO₂)', water: 'water (H₂O)' };

export function buildMolecules(ctx) {
  const env = makeEnv('molecules', { unitUm: null, radius: 60, fog: { color: 0x3c4654, density: 0.006 }, params: { track: false } });
  const G = env.group;
  addLights(G, { sky: 0xf4f6ff, ground: 0x3a3a44, hemi: 1.4, key: 1.5, keyPos: [10, 20, 30] });
  backdrop(G, { top: 0x6a7a8c, mid: 0x46525f, bottom: 0x262d36, glow: 0x8a96a6, radius: 200 }); // V1.1: soft studio gradient, no black void
  const all = [];
  const place = (id, p, rot = [0, 0, 0], tint = null) => { const m = MODELS[id](); if (tint) m.atoms.forEach(a => { if (tint[a[0]]) a[4] = tint[a[0]]; }); const g = molecule(m.atoms, m.bonds, NAMES[id]); g.position.copy(p); g.rotation.set(...rot); G.add(g); all.push({ g, id, w: 0.15 + Math.random() * 0.1 }); return g; };
  place('glucose', V(-15, 0, 0), [0.9, 0.3, 0]);
  for (let i = 0; i < 6; i++) place('o2', V(-6.2 + (i % 2) * 2.6, 3.6 - Math.floor(i / 2) * 3.6, 0), [0, 0, 0.6 * i]);
  for (let i = 0; i < 6; i++) place('co2', V(5.2 + (i % 2) * 3.4, 3.6 - Math.floor(i / 2) * 3.6, 0), [0, 0.5 * i, 0.3]);
  for (let i = 0; i < 6; i++) place('water', V(12.8 + (i % 2) * 2.6, 3.6 - Math.floor(i / 2) * 3.6, 0), [0, 0.6 * i, 0]);
  G.add(arrow(V(-1.4, 0, 0), V(2.4, 0, 0), 0xfff0a0, 0.1));
  const lab = (t, x, y, o = {}) => { const l = labelSprite(t, { font: 24, bg: 'rgba(10,20,30,0.72)', ...o }); l.position.set(x, y, 0); G.add(l); return l; };
  lab('1 glucose  C₆H₁₂O₆', -15, -4.6); lab('+  oxygen  6 O₂', -4.9, -6.2); lab('carbon dioxide  6 CO₂', 6.6, -6.2); lab('+  water  6 H₂O', 14.8, -6.2);
  const r = REACTIONS.aerobic, L = atomCount(r.react), R = atomCount(r.prod);
  lab(`Atoms before → after:  C ${L.C} → ${R.C}   ·   H ${L.H} → ${R.H}   ·   O ${L.O} → ${R.O}   (balanced: atoms are rearranged, not made or destroyed)`, 0, -9, { font: 22, bg: 'rgba(30,24,8,0.85)' });
  lab('Energy is TRANSFERRED from glucose (not created) – some to the surroundings by heating', 0, 8.4, { font: 22 });
  // CPK legend
  [['carbon', '#404040'], ['oxygen', '#e03a3a'], ['hydrogen', '#f2f2f2', '#202020']].forEach(([t, bg, c = '#ffffff'], i) => { const l = labelSprite(t, { bg, color: c, px: 0.03 }); l.position.set(-19 + i * 4.4, -11.5, 0); l.center.set(0.5, 0.5); G.add(l); });
  env.updaters.push((dt) => { all.forEach(m => { m.g.rotation.y += dt * m.w; }); });
  env.vps = { mo_equation: vp([0, 0.2, 33], [0, -1.2, 0]) };
  env.anchors = { glucose: V(-15, 2.6, 1), o2: V(-4.9, 5.3, 1), co2: V(6.9, 5.3, 1), water: V(14.1, 5.3, 1), arrow: V(0.5, 1, 1), atoms: V(0, -10.6, 1) };
  env.hsRange = 60;
  env.models = MODELS;
  return env;
}
