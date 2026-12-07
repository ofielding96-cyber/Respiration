import * as THREE from 'three';
import { makeEnv, vp, addLights } from '../envkit.js';
import { bioMat } from '../materials.js';
import { V, blobGeo, redBloodCellGeo, rng } from '../parts.js';
import { curve, varTubeGeo, vesselMat, organMat, subGeo, subMat, rbcColour, labelSprite, arrow } from '../kit.js';
import { striationTexture, tiled } from '../textures.js';
import { endotheliumTexture, flowingRBCs } from '../lib/blood.js';
import { backdrop } from '../lib/lighting.js';

// The double circulation (ILLUSTRATIVE organ-level model, not to scale; 1 unit ≈ 1 cm). Seen from the front, so the
// heart's LEFT side is on the viewer's RIGHT (+x). One closed route is followed by red blood cells:
//   right ventricle → pulmonary artery → lung capillaries (O2 in, CO2 out) → pulmonary vein → left atrium → left ventricle
//   → aorta → artery → capillaries in a leg muscle (O2 + glucose out, CO2 in) → vein → vena cava → right atrium → (repeat)
// Blood colour shows oxygenation: bright red (oxygenated) and dark red (deoxygenated) – never blue.
// Oxygen travels bound to haemoglobin INSIDE red blood cells; glucose travels dissolved in the plasma.

export function buildCirculation(ctx) {
  const { low } = ctx, rand = rng(12);
  const env = makeEnv('circulation', { unitUm: null, radius: 120, fog: { color: 0x2c3440, density: 0.006 }, params: { show: 'o2' } });
  const G = env.group;
  addLights(G, { sky: 0xfff4f0, ground: 0x2a1c24, hemi: 1.3, key: 1.5, keyPos: [30, 50, 60] });
  backdrop(G, { top: 0x56626f, mid: 0x343d49, bottom: 0x1c2229, glow: 0x6a5860, radius: 600 }); // V1.1: soft studio gradient behind the overview
  // ---------------------------------------------------------------- the route (one closed curve)
  const pts = [
    ['RV', [-2.2, -3.2, 1.6]], [null, [-1.2, 1.5, 2.4]], ['PA', [-0.6, 6.5, 1.8]], [null, [-4, 11, 1]], [null, [-9, 15, 0.5]],
    ['LUNGIN', [-12.5, 17.5, 0]], [null, [-15.5, 19.5, 0.6]], [null, [-17, 17, 0.4]], ['LUNGOUT', [-15, 14.5, 0]], [null, [-9, 12, -1.2]],
    ['PV', [-2, 9, -2.2]], [null, [3, 6.5, -2.2]], ['LA', [3.6, 3.6, -1.2]], [null, [3.4, 0.5, 0.2]], ['LV', [2.6, -3.0, 0.8]],
    [null, [1.2, 0.5, 1.6]], ['AO', [0.8, 5.5, 1]], [null, [2, 9, -0.6]], [null, [3.8, 7, -3]], ['DAO', [3.4, -4, -3.2]],
    [null, [3, -14, -2.6]], ['ART', [4, -22, -1]], ['MUSCIN', [5.5, -29, 0.5]], [null, [3.5, -33, 1.5]], [null, [-1.5, -33, 1.5]],
    ['MUSCOUT', [-3.5, -29, 0.5]], ['VEIN', [-4, -22, -1]], [null, [-4.5, -12, -2]], ['VC', [-4.6, -4, -1.6]], ['RA', [-3.8, 2.6, -0.4]],
    [null, [-3.8, 0.2, 0.8]]
  ];
  const route = curve(pts.map(p => p[1]), true);
  const N = 2000, samples = []; for (let i = 0; i < N; i++) samples.push(route.getPointAt(i / N));
  const uOf = (name) => { const t = V(...pts.find(p => p[0] === name)[1]); let b = 0, bd = 1e9; samples.forEach((s, i) => { const d = s.distanceToSquared(t); if (d < bd) { bd = d; b = i; } }); return b / N; };
  const U = {}; pts.filter(p => p[0]).forEach(p => { U[p[0]] = uOf(p[0]); });
  const inRange = (u, a, b) => a <= b ? u >= a && u <= b : u >= a || u <= b;
  // oxygenation along the route: loads in the lung capillaries, unloads in the muscle capillaries
  const sat = (u) => {
    if (inRange(u, U.LUNGIN, U.LUNGOUT)) { const f = ((u - U.LUNGIN + 1) % 1) / ((U.LUNGOUT - U.LUNGIN + 1) % 1); return 0.75 + 0.23 * Math.min(1, f / 0.35); }
    if (inRange(u, U.LUNGOUT, U.MUSCIN)) return 0.98;
    if (inRange(u, U.MUSCIN, U.MUSCOUT)) { const f = ((u - U.MUSCIN + 1) % 1) / ((U.MUSCOUT - U.MUSCIN + 1) % 1); return 0.98 - 0.23 * f; }
    return 0.75;
  };
  // ---------------------------------------------------------------- vessels: tube coloured section by section
  const oxyM = vesselMat(0xc8202c, { opacity: 0.55, side: THREE.DoubleSide, key: 'circ-oxy' }), deoM = vesselMat(0x6a1a2c, { opacity: 0.55, side: THREE.DoubleSide, key: 'circ-deo' });
  [oxyM, deoM].forEach(m => { m.depthWrite = false; });
  const section = (a, b, mat, pick, r = 0.75) => {
    const n = 40, sp = []; let span = ((b - a) + 1) % 1; for (let i = 0; i <= n; i++) sp.push(route.getPointAt((a + span * i / n) % 1));
    const m = new THREE.Mesh(varTubeGeo(curve(sp), () => r, { seg: 80, radial: 14 }), mat); m.userData.pick = pick; m.renderOrder = 3; G.add(m); return m;
  };
  section(U.RV, U.LUNGIN, deoM, 'pulmonary artery (deoxygenated blood to the lungs)');
  section(U.LUNGOUT, U.LA, oxyM, 'pulmonary vein (oxygenated blood to the heart)');
  section(U.LV, U.MUSCIN, oxyM, 'aorta and arteries (oxygenated blood to the body)', 0.85);
  section(U.MUSCOUT, U.RA, deoM, 'veins and vena cava (deoxygenated blood back to the heart)', 0.85);
  section(U.LUNGIN, U.LUNGOUT, vesselMat(0xa03040, { opacity: 0.5, side: THREE.DoubleSide, key: 'circ-lc' }), 'capillaries in the lungs (gas exchange)', 0.4).material.depthWrite = false;
  section(U.MUSCIN, U.MUSCOUT, vesselMat(0xa03040, { opacity: 0.5, side: THREE.DoubleSide, key: 'circ-mc' }), 'capillaries in the muscle', 0.4).material.depthWrite = false;
  // ---------------------------------------------------------------- heart: four chambers seen through translucent muscle
  const heart = new THREE.Group(); G.add(heart);
  const wallM = organMat(0xa8323c, { opacity: 0.38, side: THREE.DoubleSide, key: 'circ-heart' }); wallM.depthWrite = false;
  const ch = (pos, s, mat, pick, seed) => { const m = new THREE.Mesh(blobGeo(1, { seg: 26, amp: 0.06, seed, sx: s[0], sy: s[1], sz: s[2] }), mat); m.position.set(...pos); m.userData.pick = pick; heart.add(m); return m; };
  const bOxy = bioMat({ color: 0xc81e2c, roughness: 0.4, opacity: 0.85, key: 'circ-bo' }), bDeo = bioMat({ color: 0x5e1424, roughness: 0.4, opacity: 0.85, key: 'circ-bd' });
  ch([-3.8, 2.6, -0.2], [2.2, 1.9, 2.0], bDeo, 'right atrium (receives deoxygenated blood from the body)', 1);
  ch([-2.3, -3.0, 1.0], [2.3, 3.2, 2.0], bDeo, 'right ventricle (pumps blood to the lungs)', 2);
  ch([3.6, 3.4, -1.2], [2.0, 1.8, 1.9], bOxy, 'left atrium (receives oxygenated blood from the lungs)', 3);
  ch([2.6, -3.0, 0.6], [2.2, 3.6, 2.1], bOxy, 'left ventricle (pumps blood to the body)', 4);
  const wall = new THREE.Mesh(blobGeo(1, { seg: 32, amp: 0.05, seed: 6, sx: 7.6, sy: 7.4, sz: 4.6 }), wallM); wall.position.set(0.2, -0.6, 0.1); wall.rotation.z = -0.25; wall.userData.pick = 'heart (muscular wall)'; heart.add(wall);
  const sept = new THREE.Mesh(new THREE.BoxGeometry(0.6, 11, 4), organMat(0x8a2830, { key: 'circ-sep' })); sept.position.set(0.1, -0.6, 0.2); sept.rotation.z = -0.12; sept.userData.pick = 'septum (keeps oxygenated and deoxygenated blood apart)'; heart.add(sept);
  // ---------------------------------------------------------------- lungs (both shown; the followed route passes through the right lung)
  const lungM = organMat(0xeaa0a8, { opacity: 0.5, side: THREE.DoubleSide, key: 'circ-lung' }); lungM.depthWrite = false;
  [[-15, 16.5], [15, 16.5]].forEach(([x, y], i) => { const l = new THREE.Mesh(blobGeo(1, { seg: 28, seed: 8 + i, sx: 4.2, sy: 6, sz: 3.6 }), lungM); l.position.set(x, y, 0); l.userData.pick = i ? 'left lung' : 'right lung'; G.add(l); });
  // the left lung's vessels (not followed by the particles)
  [[[-0.6, 6.5, 1.8], [5, 11, 1], [11, 15, 0.5], [13.5, 17.5, 0]], [[14, 14, 0], [9, 11.5, -1.2], [3.5, 8, -2.2], [3.6, 4.6, -1.2]]].forEach((p, i) => { const m = new THREE.Mesh(varTubeGeo(curve(p), () => 0.7, { seg: 40, radial: 12 }), i ? oxyM : deoM); m.userData.pick = i ? 'pulmonary vein (oxygenated blood to the heart)' : 'pulmonary artery (deoxygenated blood to the lungs)'; m.renderOrder = 3; G.add(m); });
  // ---------------------------------------------------------------- muscle (leg) with capillary bed
  const st = striationTexture(256);
  const musM = bioMat({ color: 0xc4505a, map: tiled(st, 1, 6), roughness: 0.6, opacity: 0.55, side: THREE.DoubleSide, key: 'circ-mus' }); musM.depthWrite = false;
  const mus = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 13, 28, 1), musM); mus.rotation.z = Math.PI / 2; mus.position.set(1, -31, 0.4); mus.userData.pick = 'leg muscle (respiring cells)'; G.add(mus);
  // a capillary bed in the muscle: extra small capillaries branching between the artery and the vein
  const bedM = vesselMat(0x9a2c3c, { opacity: 0.6, side: THREE.DoubleSide, key: 'circ-bed' }); bedM.depthWrite = false;
  for (let i = 0; i < 7; i++) { const z = -3 + i; const c = curve([[5, -27.5, z * 0.6], [3 + rand() * 2, -30 - rand() * 2, z], [-1 + rand() * 2, -31 - rand() * 2, z], [-3, -27.5, z * 0.6]]); const m = new THREE.Mesh(varTubeGeo(c, () => 0.22, { seg: 30, radial: 8 }), bedM); m.userData.pick = 'capillaries in the muscle'; G.add(m); }
  // ---------------------------------------------------------------- particles riding along the route
  const items = [];
  const rider = (id, n, size, visible, offset = 0.45) => {
    const geo = id === 'rbc' ? redBloodCellGeo(size, 16, 8) : subGeo(id, size);
    const mat = id === 'rbc' ? new THREE.MeshStandardMaterial({ roughness: 0.6, color: 0xffffff }) : subMat(id);
    const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; im.userData.pick = { rbc: 'red blood cell', o2: 'oxygen (carried on haemoglobin)', co2: 'carbon dioxide (symbol)', glucose: 'glucose (dissolved in plasma)' }[id];
    const ps = []; for (let i = 0; i < n; i++) { const a = rand() * 6.28, r = Math.sqrt(rand()) * offset; ps.push({ u: i / n + rand() * 0.004, ox: Math.cos(a) * r, oy: Math.sin(a) * r, rot: rand() * 6, w: (rand() - 0.5) * 2 }); }
    G.add(im); items.push({ id, im, ps, visible }); return im;
  };
  rider('rbc', low ? 70 : 140, 0.32, () => true, 0.42);
  rider('o2', low ? 30 : 60, 0.34, (u) => inRange(u, (U.LUNGIN + 0.01) % 1, U.MUSCOUT) && env.params.show !== 'co2', 0.3);
  rider('co2', low ? 24 : 44, 0.34, (u) => inRange(u, (U.MUSCIN + 0.012) % 1, U.LUNGOUT) && env.params.show !== 'o2', 0.45);
  rider('glucose', low ? 16 : 30, 0.36, (u) => inRange(u, (U.ART - 0.02 + 1) % 1, (U.MUSCIN + 0.03) % 1) && env.params.show !== 'co2', 0.5);
  const frames = route.computeFrenetFrames(400, true);
  // direction arrows along the vessels
  [0.03, 0.11, 0.2, 0.32, 0.45, 0.55, 0.65, 0.8, 0.9].forEach(u => { const a = route.getPointAt(u), b = route.getPointAt((u + 0.012) % 1); const ar = arrow(a.clone().add(V(0, 0, 1.4)), b.clone().add(V(0, 0, 1.4)), 0xfff0a0, 0.12); G.add(ar); });
  const lab = (t, x, y, z = 3) => { const s = labelSprite(t, { font: 22, bg: 'rgba(10,20,30,0.7)' }); s.position.set(x, y, z); s.material.depthTest = false; s.material.fog = false; s.renderOrder = 20; G.add(s); };
  lab('LUNGS', 0, 24); lab('HEART (front view: its left side is on your right)', 0, -10.5, 5); lab('LEG MUSCLE', 1, -39.5);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(), S = V(), T = V(), col = new THREE.Color(), E = new THREE.Euler();
  let beat = 0;
  env.updaters.push((dt) => {
    beat += dt; const surge = 0.7 + 0.5 * Math.max(0, Math.sin(beat * 7.3)); // pulsatile flow
    heart.scale.setScalar(1 + 0.02 * Math.max(0, Math.sin(beat * 7.3)));
    for (const it of items) {
      for (let i = 0; i < it.ps.length; i++) {
        const p = it.ps[i]; p.u = (p.u + dt * 0.012 * surge) % 1;
        route.getPointAt(p.u, P); const k = Math.min(399, Math.floor(p.u * 400));
        P.addScaledVector(frames.normals[k], p.ox).addScaledVector(frames.binormals[k], p.oy);
        const vis = it.visible(p.u); p.rot += dt * p.w;
        if (it.id === 'rbc') { route.getTangentAt(p.u, T); Q.setFromUnitVectors(V(0, 0, 1), T); it.im.setColorAt(i, rbcColour(sat(p.u), col)); }
        else Q.setFromEuler(E.set(p.rot, p.rot * 0.6, 0));
        let k2 = vis ? 1 : 0; const cam = ctx.camera; if (k2 && cam) { const d = cam.position.distanceTo(P); k2 = d < 1.2 ? 0 : d > 2 ? 1 : (d - 1.2) / 0.8; }
        M.compose(P, Q, S.setScalar(k2)); it.im.setMatrixAt(i, M);
      }
      it.im.instanceMatrix.needsUpdate = true; if (it.im.instanceColor) it.im.instanceColor.needsUpdate = true;
    }
  });
  env.onEnterVp = (id) => env.set('show', id === 'c_right' ? 'co2' : 'o2');

  // ---------------------------------------------------------------- V1.1: inside the vessels (after Bloodstream Expedition)
  // The schematic route above stays as the overview (c_left and the route map); c_body and c_right are now seen from
  // INSIDE an artery and the vena cava: endothelium-lined lumen, biconcave red cells tumbling in plasma, warm haze.
  const endo = endotheliumTexture(512);
  const interior = (ox, ptsL, r, sat0, satCol, pick, extra) => {
    const c = curve(ptsL.map(p => [p[0] + ox, p[1], p[2]]));
    const map = endo.clone(); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(Math.round(c.getLength() / (r * 1.6)), 3); map.needsUpdate = true;
    const wallMat = bioMat({ color: satCol, map, roughness: 0.45, mottle: 0.2, rimStrength: 0.15, side: THREE.BackSide });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(c, 160, r, 40, false), wallMat); tube.userData.pick = pick; G.add(tube);
    // close both ends so the lumen fades into warm haze instead of open space
    [0, 1].forEach(u => { const cap = new THREE.Mesh(new THREE.CircleGeometry(r * 1.05, 32), new THREE.MeshBasicMaterial({ color: 0x4a1418, side: THREE.DoubleSide })); cap.position.copy(c.getPointAt(u)); cap.lookAt(cap.position.clone().add(c.getTangentAt(u))); G.add(cap); });
    const fl = flowingRBCs(c, { n: low ? 90 : 170, r: r * 0.85, size: 0.55, speed: 0.008, radial: low ? 14 : 18, prof: 6, sat: () => sat0, rand }); G.add(fl.mesh);
    const glu = extra ? flowAlongLite(c, extra, r * 0.75) : null;
    return { c, fl, glu };
  };
  // a few dissolved particles (glucose or carbon dioxide symbols) drifting with the plasma
  const flowAlongLite = (c, id, rr) => {
    const n = low ? 14 : 26, im = new THREE.InstancedMesh(subGeo(id, 0.32), subMat(id), n); im.frustumCulled = false; im.userData.pick = { glucose: 'glucose (dissolved in plasma)', co2: 'carbon dioxide (dissolved / as hydrogencarbonate in plasma)' }[id];
    const ps = Array.from({ length: n }, (_, i) => ({ u: i / n, a: rand() * 6.28, r: Math.sqrt(rand()) * rr, s: rand() * 6 })); G.add(im);
    return { update(dt) { ps.forEach((p, i) => { p.u = (p.u + dt * 0.01) % 1; p.s += dt; c.getPointAt(p.u, P); P.x += Math.cos(p.a) * p.r; P.z += Math.sin(p.a) * p.r; M.compose(P, Q.setFromEuler(E.set(p.s, p.s * 0.7, 0)), S.setScalar(1)); im.setMatrixAt(i, M); }); im.instanceMatrix.needsUpdate = true; } };
  };
  const OX = 300;
  const art = interior(OX, [[0, 60, 0], [0.4, 40, -0.3], [0.5, 20, 0.5], [-0.5, 0, 0], [0.8, -20, -0.5], [0.3, -40, 0.4], [0, -60, 0]], 4.5, 0.98, 0xe0a0a0, 'artery wall (endothelium lining the lumen)', 'glucose');
  const vc = interior(OX + 60, [[0, -60, 0], [-0.3, -40, 0.3], [0.6, -20, 0.4], [-0.4, 0, 0], [0.4, 20, -0.4], [-0.3, 40, 0.3], [0, 60, 0]], 6, 0.72, 0xc89098, 'vena cava wall (endothelium lining the lumen)', 'co2');
  lab('Artery → muscle capillaries (away from the heart)', OX, 8, 0);
  lab('Vena cava → right atrium → right ventricle → lungs', OX + 60, 14, 0);
  env.updaters.push((dt) => { art.fl.update(dt); vc.fl.update(dt); art.glu.update(dt); vc.glu.update(dt); });
  // haze: dark overview space for the schematic, warm red lumen haze inside the vessels
  env.live = (cam, fog) => { const inside = cam.x > OX - 30; fog.color.setHex(inside ? 0x4a1418 : 0x2c3440); fog.density = inside ? 0.05 : 0.006; };

  env.vps = {
    c_left: vp([10, 5, 36], [0, 5, 0])
  };
  env.anchors = {
    pv: route.getPointAt((U.PV + 0.005) % 1).add(V(0, 1.2, 1)), la: V(4.5, 5.4, 1.5), lv: V(4.4, -4.5, 2.6), aorta: route.getPointAt(U.AO).add(V(0, 1, 1)), dao: V(4.6, -12, -1),
    muscle: V(7, -27, 4), muscap: route.getPointAt((U.MUSCIN + 0.02) % 1).add(V(0, 0, 1.5)), vc: V(-5.8, -10, 0), ra: V(-5.6, 3.8, 1.5), rv: V(-4.4, -4.5, 2.6),
    pa: route.getPointAt((U.PA + 0.01) % 1).add(V(-1, 0.6, 1)), lungcap: route.getPointAt((U.LUNGIN + U.LUNGOUT) / 2).add(V(0, 0, 2)), septum: V(0.1, -0.6, 2.6)
  };
  // V1.1 interiors (defined above) replace the old schematic close-ups for c_body / c_right
  env.vps.c_body = vp([OX + 0.6, 30, 1.2], [OX, 0, -0.5]);
  env.vps.c_right = vp([OX + 60.6, -30, 1.5], [OX + 60, 0, -0.5]);
  env.anchors.dao = V(OX - 3.6, 12, 2);
  env.anchors.vc = V(OX + 60 + 4.8, -12, 2.5);
  env.anchors.pa = V(OX + 60 - 2, 22, -3);
  env.hsRange = 120;
  return env;
}
