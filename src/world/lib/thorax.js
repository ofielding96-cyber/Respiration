import * as THREE from 'three';
import { SDFGrid, meshField, meshCones, sampleSparse, smin, smax, sdRoundCone } from './sdf.js';

// Shared asset library — thorax anatomy built from signed distance fields (new in Respiratory Expedition 1.1).
// 1 unit ≈ 10 cm. The body faces +z; the body's right side is at −x.
//
// The lungs are not free-standing shapes: each lung is the part of the thoracic cavity (inside the rib cage, above
// the diaphragm) that is not occupied by the mediastinum and the heart. So the lungs fit the ribs and the diaphragm
// exactly, the medial surface carries the cardiac impression, and the left lung has a real cardiac notch.
// Fissures are thin gaps between separately meshed lobes. One shared deformation field (thoraxDeform) moves lungs,
// heart, vessels and the airway tree with the diaphragm and the ribs, so nothing separates or intersects while breathing.

export const SPINE_Z = -1.25, ANT_Z = 1.05;
export const RIB_A = [1.0, 1.42, 1.72, 1.92, 2.0, 2.02, 2.02, 2.0, 1.95, 1.86, 1.72, 1.58];
export const ribY = (i) => 4.6 - 0.29 * i, ribDrop = (i) => 0.55 + 0.05 * i;
export const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------ diaphragm (two domes, right higher)
export const domeTop = (x) => 2.1 + 0.34 * Math.exp(-(((x + 1.0) / 0.85) ** 2)) + 0.22 * Math.exp(-(((x - 1.0) / 0.85) ** 2)) + 0.06 * Math.exp(-((x / 0.5) ** 2));
/** height of the diaphragm's upper surface at (x, z) when contracted by c (0 relaxed … 1 fully contracted) */
export function diaphragmY(x, z, c = 0) {
  const X = x / 2.0, Z = (z + 0.1) / 1.12, r = Math.hypot(X, Z), s = r > 1e-6 ? Z / r : 0;
  const rim = 1.55 + 0.45 * Math.max(0, s) - 0.25 * Math.max(0, -s); // costal margin: higher at the front
  const top = Math.max(rim + 0.05, domeTop(x) - c * 0.36 * smooth(0, 1, 1 - Math.abs(x) / 2.2)); // contraction flattens and lowers the domes
  return rim + (top - rim) * Math.sqrt(Math.max(0, 1 - Math.min(1, r) ** 2.4));
}

/** GLSL twin of diaphragmY + the rib movements: displacement of a thoracic point for breath state uBreath */
const THORAX_GLSL = `
  uniform float uBreath;
  float thSm(float a, float b, float x){ float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
  float thG(float v){ return exp(-v * v); }
  float thDome(float x){ return 2.1 + 0.34 * thG((x + 1.0) / 0.85) + 0.22 * thG((x - 1.0) / 0.85) + 0.06 * thG(x / 0.5); }
  vec3 thoraxD(vec3 p){
    float c = uBreath, X = p.x / 2.0, Z = (p.z + 0.1) / 1.12, r = length(vec2(X, Z)), s = r > 1e-4 ? Z / r : 0.0;
    float rim = 1.55 + 0.45 * max(0.0, s) - 0.25 * max(0.0, -s), k = sqrt(max(0.0, 1.0 - pow(min(r, 1.0), 2.4)));
    float t0 = max(rim + 0.05, thDome(p.x)), t1 = max(rim + 0.05, thDome(p.x) - c * 0.36 * thSm(0.0, 1.0, 1.0 - abs(p.x) / 2.2));
    float y0 = rim + (t0 - rim) * k, drop = (t0 - t1) * k;
    float w = clamp((4.95 - p.y) / max(0.3, 4.95 - y0), 0.0, 1.0);
    // ribs swing out (bucket handle: +0.1 at the sides) and forward (pump handle: +0.09 at the front)
    return vec3(p.x * 0.05 * c, -drop * w, 0.09 * c * thSm(-1.15, 1.05, p.z));
  }`;
/** the same displacement on the CPU (for camera targets / hotspot anchors) */
export function thoraxD(p, c, out = V()) {
  const X = p.x / 2, Z = (p.z + 0.1) / 1.12, r = Math.hypot(X, Z);
  const y0 = diaphragmY(p.x, p.z, 0), drop = y0 - diaphragmY(p.x, p.z, c);
  const w = Math.max(0, Math.min(1, (4.95 - p.y) / Math.max(0.3, 4.95 - y0)));
  void r; return out.set(p.x * 0.05 * c, -drop * w, 0.09 * c * smooth(-1.15, 1.05, p.z));
}

/** make a material follow the shared breathing deformation (uniforms: { uBreath }) */
export function withThoraxDeform(mat, U) {
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(mat, sh, r);
    sh.uniforms.uBreath = U.uBreath;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + THORAX_GLSL)
      .replace('#include <project_vertex>', `
        vec4 thW = modelMatrix * vec4(transformed, 1.0); thW.xyz += thoraxD(thW.xyz);
        vec4 mvPosition = viewMatrix * thW; gl_Position = projectionMatrix * mvPosition;`);
  };
  mat.customProgramCacheKey = () => key() + '|thx';
  return mat;
}

// ------------------------------------------------------------------ heart (local coordinates of the heart group)
/** heart: ventricles tapering to the apex, two atria and the right auricle; interventricular groove */
export function heartField(x, y, z) {
  const vent = smin(sdRoundCone(x, y, z, HV.a, HV.b, 0.55, 0.1), ellip(x, y, z, 0, 0.05, 0, 0.58, 0.6, 0.5), 0.18);
  let d = smin(vent, Math.hypot(x + 0.3, y - 0.62, z + 0.12) - 0.3, 0.12);
  d = smin(d, Math.hypot(x - 0.28, y - 0.58, z + 0.2) - 0.26, 0.12);
  d = smin(d, ellip(x, y, z, -0.47, 0.5, 0.2, 0.17, 0.12, 0.11), 0.06); // right auricle
  d = smax(d, -sdRoundCone(x, y, z, HV.g1, HV.g2, 0.035, 0.03), 0.04); // anterior interventricular groove
  return d;
}
const HV = { a: V(0, 0.25, 0), b: V(0.02, -0.66, 0.08), g1: V(0.02, 0.38, 0.6), g2: V(0.12, -0.5, 0.25) };
function ellip(x, y, z, cx, cy, cz, rx, ry, rz) {
  const X = (x - cx) / rx, Y = (y - cy) / ry, Z = (z - cz) / rz, k0 = Math.hypot(X, Y, Z), k1 = Math.hypot(X / rx, Y / ry, Z / rz);
  return k1 > 0 ? k0 * (k0 - 1) / k1 : -Math.min(rx, ry, rz);
}
export function heartGeometry(h) {
  const g = new SDFGrid(V(-0.85, -0.85, -0.7), V(0.85, 1.0, 0.85), h);
  sampleSparse(g, heartField);
  const vent = new THREE.Color(0xa62a36), atr = new THREE.Color(0x8c2232), fat = new THREE.Color(0xd8b878), c = new THREE.Color();
  return g.mesh({ smooth: 1, colour: (x, y, z) => {
    c.copy(vent).lerp(atr, smooth(0.32, 0.5, y));
    const gr = sdRoundCone(x, y, z, HV.g1, HV.g2, 0.035, 0.03); c.lerp(fat, 0.55 * (1 - smooth(0.0, 0.07, gr))); // fat along the groove
    const cs = Math.abs(y - 0.36 - 0.05 * x); c.lerp(fat, 0.45 * (1 - smooth(0.02, 0.07, cs))); // coronary groove between atria and ventricles
    return [c.r, c.g, c.b];
  } });
}

// ------------------------------------------------------------------ lungs
/**
 * lateral half-width of the thoracic cavity at height y: a smooth bell that stays just inside the ribs
 * (fitted to the inner surface of ribs 1–8) and closes at the apex, above the first rib
 */
function cavityA(y) {
  if (y < 2.6) return 1.95;
  const u = (y - 2.6) / 2.4; return u >= 1 ? 0 : 1.95 * (1 - u * u);
}
/**
 * signed field of one whole lung (negative inside). sg = −1 right lung, +1 left lung.
 * heartAt(x, y, z) is the heart field in world coordinates.
 */
export function lungField(sg, heartAt) {
  const B0 = (ANT_Z - SPINE_Z) / 2 - 0.07, zc = (ANT_Z + SPINE_Z) / 2;
  return (x, y, z) => {
    const A = cavityA(y) * (1 - 0.1 * smooth(3.1, 1.7, y)); if (A <= 0.05) return 0.5; // lateral border convex, narrowing to the base
    const B = B0 * Math.min(1, 0.42 + 0.58 * A / 1.9);
    const q = Math.hypot(x / A, (z - zc) / B), cav = (q - 1) * Math.min(A, B);
    // mediastinum: trachea, oesophagus and great vessels between the lungs; the spine and (left) the aorta behind
    // (the anterior borders come close to the midline behind the sternum, above the heart)
    const zz = z + 0.95, M = 0.3 + 0.1 * Math.exp(-((zz / 0.35) ** 2)) + (sg > 0 ? 0.1 * Math.exp(-(((z + 0.95) / 0.3) ** 2)) * smooth(4.3, 3.6, y) : 0)
      - 0.15 * smooth(0.05, 0.7, z) * smooth(3.2, 3.8, y);
    const med = M - sg * x;
    let d = smax(cav, med, 0.16 + 0.22 * smooth(3.9, 4.7, y)); // rounder towards the apex
    d = smax(d, diaphragmY(x, z, 0) + 0.03 - y, 0.16); // base sits on the diaphragm (rounded inferior border)
    d = smax(d, -(heartAt(x, y, z) - 0.06), 0.1); // cardiac impression
    if (sg > 0) d = smax(d, -ellip(x, y, z, 0.62, 2.92, 0.82, 0.42, 0.36, 0.42), 0.12); // cardiac notch of the left lung
    return d;
  };
}
const OBL = Math.hypot(1, 0.9);
/** lobe fields: oblique fissure for both lungs; horizontal fissure on the right */
export function lobeFields(sg, lung, gap = 0.022) {
  const obl = (y, z) => ((y - 2.6) + 0.9 * (z - 0.6)) / OBL; // > 0 above/in front of the oblique fissure
  const k = 0.035;
  const upperAll = (x, y, z, d) => smax(d, gap - obl(y, z), k);
  const out = { inferior: (x, y, z, d) => smax(d, obl(y, z) + gap, k) };
  if (sg < 0) {
    const hz = (x, y, z) => y - 3.5 - 0.08 * z - 0.05 * Math.sin(2.2 * x); // horizontal fissure, gently curved
    const g2 = gap * 0.75;
    out.superior = (x, y, z, d) => smax(upperAll(x, y, z, d), g2 - hz(x, y, z), k);
    out.middle = (x, y, z, d) => smax(upperAll(x, y, z, d), hz(x, y, z) + g2, k);
  } else out.superior = upperAll;
  void lung; return out;
}
/** mesh every lobe of one lung. Returns { lobes: {name: geometry}, samples: {name: [Vector3]} } (samples are inside points) */
export function buildLung(sg, heartAt, h, rand) {
  const lung = lungField(sg, heartAt), lobes = lobeFields(sg, lung);
  const lo = V(sg < 0 ? -2.05 : 0.15, 1.45, -1.3), hi = V(sg < 0 ? -0.15 : 2.05, 5.12, 1.05);
  const base = sampleSparse(new SDFGrid(lo, hi, h), lung);
  const outG = {}, samples = {};
  for (const [name, f] of Object.entries(lobes)) {
    const g = new SDFGrid(lo, hi, h); const d = g.d, b = base.d, pts = [];
    let o = 0;
    for (let kk = 0; kk < g.nz; kk++) for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++, o++) {
      const x = lo.x + i * h, y = lo.y + j * h, z = lo.z + kk * h; d[o] = f(x, y, z, b[o]);
      if (d[o] < -0.1 && rand() < 0.03) pts.push(V(x, y, z));
    }
    outG[name] = g.mesh({ smooth: 1 }); samples[name] = pts; outG[name].userData.field = (x, y, z) => f(x, y, z, lung(x, y, z));
  }
  return { lobes: outG, samples, lung };
}

// ------------------------------------------------------------------ airway tree (trachea → bronchi → segmental branches)
/**
 * Branches grow into each lobe by recursive splitting of points sampled inside the lobe (each branch aims at the
 * centre of the lung tissue it supplies, then divides in two), so the tree fills its lobe like a bronchial cast.
 * Radii follow Murray's law (each daughter ≈ 0.79 × parent). Returns a list of [a, b, ra, rb] segments.
 */
export function growTree(start, dir, r, pts, field, depth, maxDepth, out, first = true) {
  if (!pts.length) return;
  const c = pts.reduce((s, p) => s.add(p), V()).multiplyScalar(1 / pts.length);
  const to = c.clone().sub(start); const L = to.length();
  const leaf = depth >= maxDepth || pts.length < 10;
  let end = start.clone().add(to.multiplyScalar(first ? 0.5 : leaf ? 0.92 : 0.72));
  // keep the branch inside its lobe
  for (let i = 0; i < 6 && field(end.x, end.y, end.z) > -r * 1.6; i++) end.lerp(c, 0.35);
  const rb = r * (leaf ? 0.8 : 0.88);
  out.push([start.clone(), end.clone(), r, rb]);
  if (depth >= maxDepth || pts.length < 10 || L < 0.12) return;
  // split along the direction of greatest spread
  const ax = ['x', 'y', 'z'].map(a => { const m = c[a]; return [a, pts.reduce((s, p) => s + (p[a] - m) ** 2, 0)]; }).sort((p, q) => q[1] - p[1])[0][0];
  const sorted = pts.slice().sort((p, q) => p[ax] - q[ax]), half = sorted.length >> 1;
  const rc = Math.max(0.024, r * 0.8);
  growTree(end, dir, rc, sorted.slice(0, half), field, depth + 1, maxDepth, out, false);
  growTree(end, dir, rc, sorted.slice(half), field, depth + 1, maxDepth, out, false);
}
/** mesh a list of [a, b, ra, rb] segments as one smooth airway surface (flared junctions); one geometry per chunk */
export function airwayGeometry(segs, h, lo, hi, k = 0.035) {
  return meshCones(segs, lo, hi, h, { k, chunk: 36 });
}

// ------------------------------------------------------------------ vertebra (one instanced geometry)
export function vertebraGeometry(h) {
  const g = new SDFGrid(V(-0.5, -0.24, -0.82), V(0.5, 0.2, 0.32), h);
  const body = (x, y, z) => { const q = Math.hypot(x / 1.05, z) - 0.27, w = Math.abs(y) - 0.14; return Math.min(Math.max(q, w), 0) + Math.hypot(Math.max(q, 0), Math.max(w, 0)) - 0.03; };
  const segs = [[V(0.14, 0, -0.18), V(0.15, 0, -0.36), 0.05, 0.045], [V(-0.14, 0, -0.18), V(-0.15, 0, -0.36), 0.05, 0.045],
    [V(0.15, 0, -0.36), V(0, 0, -0.46), 0.045, 0.045], [V(-0.15, 0, -0.36), V(0, 0, -0.46), 0.045, 0.045],
    [V(0, 0, -0.46), V(0, -0.17, -0.74), 0.055, 0.03], [V(0.15, 0.01, -0.33), V(0.42, 0.04, -0.42), 0.045, 0.03], [V(-0.15, 0.01, -0.33), V(-0.42, 0.04, -0.42), 0.045, 0.03]];
  sampleSparse(g, (x, y, z) => { let d = body(x, y, z); for (const [a, b, ra, rb] of segs) d = smin(d, sdRoundCone(x, y, z, a, b, ra, rb), 0.04); return d; });
  return g.mesh({ smooth: 1 });
}

// ------------------------------------------------------------------ body outline (head, neck, shoulders, trunk, arms)
export function bodyField() {
  const P = [
    [V(0, 3.1, -0.05), V(0, 4.25, -0.08), 1.55, 1.6], // chest
    [V(0, 0.2, 0), V(0, 2.4, 0), 1.45, 1.55], // abdomen
    [V(0, 5.1, -0.1), V(0, 6.55, 0.02), 0.5, 0.46], // neck
  ];
  const arms = [-1, 1].flatMap(sg => [[V(sg * 0.6, 5.05, -0.12), V(sg * 2.15, 4.85, -0.1), 0.5, 0.52], [V(sg * 2.3, 4.7, -0.08), V(sg * 2.8, 2.4, -0.05), 0.48, 0.4], [V(sg * 2.8, 2.4, -0.05), V(sg * 3.05, -0.4, 0.25), 0.38, 0.3]]);
  return (x, y, z) => {
    // trunk: flattened front-to-back (scale z)
    const zs = 1.55 / 1.08;
    let d = sdRoundCone(x, y, z * zs, P[0][0], P[0][1], P[0][2], P[0][3]) / zs;
    d = smin(d, sdRoundCone(x, y, z * 1.5, P[1][0], P[1][1], P[1][2], P[1][3]) / 1.5, 0.6);
    d = smin(d, sdRoundCone(x, y, z, P[2][0], P[2][1], P[2][2], P[2][3]), 0.35);
    for (const [a, b, ra, rb] of arms) d = smin(d, sdRoundCone(x, y, z, a, b, ra, rb), 0.3);
    d = smin(d, ellip(x, y, z, 0, 7.6, 0.12, 0.88, 1.12, 1.02), 0.3); // cranium
    d = smin(d, ellip(x, y, z, 0, 6.95, 0.45, 0.62, 0.55, 0.62), 0.25); // jaw
    d = smin(d, sdRoundCone(x, y, z, V(0, 7.55, 1.05), V(0, 7.25, 1.3), 0.1, 0.12), 0.12); // nose
    return smax(d, -1.6 - y, 0.2); // cut below the hips
  };
}
export function bodyGeometry(h) {
  return meshField(bodyField(), V(-3.6, -1.8, -1.7), V(3.6, 9.0, 1.8), h, { chunk: 40, smooth: 2 });
}
