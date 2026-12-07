import * as THREE from 'three';
import { makeEnv, vp } from '../envkit.js';
import { bioMat } from '../materials.js';
import { V, rng } from '../parts.js';
import { floorTexture, wallTexture, signTexture } from '../textures.js';
import { labReading, INTENSITIES } from '../../sim/respiration.js';

// A school exercise-physiology lab (room scale: 1 unit = 1 m). A fictional volunteer pedals an exercise bike while a
// heart-rate strap and a mouthpiece connected to a gas analyser record heart rate, breathing rate and breath volume.
// ALL DATA ARE SIMULATED by the shared model (sim/respiration.js) for a fictional participant – not real measurements
// and not for medical use. The monitor shows the values the model gives after settling at the chosen intensity.

function screenTexture() { const c = document.createElement('canvas'); c.width = 1024; c.height = 640; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, t }; }
function drawScreen({ c, t }, id, r, trace) {
  const x = c.getContext('2d'); x.fillStyle = '#08131d'; x.fillRect(0, 0, 1024, 640);
  x.fillStyle = '#ffd166'; x.font = 'bold 34px "Segoe UI", Arial, sans-serif'; x.fillText('SIMULATED DATA · fictional participant', 30, 52);
  x.fillStyle = '#9fb4c6'; x.font = '30px "Segoe UI", Arial, sans-serif'; x.fillText('Stage: ' + INTENSITIES[id].name, 30, 98);
  const tile = (i, label, val, unit, col) => { const tx = 30 + (i % 3) * 330, ty = 130 + Math.floor(i / 3) * 170; x.fillStyle = '#11222f'; x.fillRect(tx, ty, 310, 150); x.fillStyle = '#9fb4c6'; x.font = '26px "Segoe UI", Arial'; x.fillText(label, tx + 16, ty + 38); x.fillStyle = col; x.font = 'bold 64px "Segoe UI", Arial'; x.fillText(val, tx + 16, ty + 108); x.fillStyle = '#9fb4c6'; x.font = '24px "Segoe UI", Arial'; x.fillText(unit, tx + 16, ty + 138); };
  tile(0, 'Heart rate', Math.round(r.hr), 'beats per minute', '#ff6b6b'); tile(1, 'Breathing rate', Math.round(r.br), 'breaths per minute', '#4fc3f7'); tile(2, 'Breath volume', r.tv.toFixed(1), 'dm³ per breath', '#4fc3f7');
  tile(3, 'Air breathed per minute', r.ve.toFixed(0), 'dm³ per minute', '#8ecae6'); tile(4, 'Oxygen used', r.vo2.toFixed(2), 'dm³ per minute', '#90e0a0'); tile(5, 'Blood lactic acid', r.lactate.toFixed(1), 'mmol per dm³', '#e05a8a');
  x.fillStyle = '#9fb4c6'; x.font = '24px "Segoe UI", Arial'; x.fillText('Values from a model of a typical healthy adult · not real measurements · not for medical use', 30, 615);
  t.needsUpdate = true;
}

export function buildLab(ctx) {
  const { q } = ctx, rand = rng(4);
  const env = makeEnv('lab', { unitUm: null, radius: 12, fog: { color: 0xc8d2da, density: 0.012 }, params: { intensity: 'rest' } });
  const G = env.group;
  G.add(new THREE.HemisphereLight(0xeef6ff, 0x6a7078, 1.6));
  const sun = new THREE.DirectionalLight(0xfff4e0, 1.3); sun.position.set(-3, 7, 5); G.add(sun);
  const W = 5, D = 4, H = 3;
  const ft = floorTexture(q >= 1 ? 512 : 256); ft.repeat.set(W, D);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, D * 2), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.8, color: 0xd8e4ea })); floor.rotation.x = -Math.PI / 2; floor.userData.noPick = true; G.add(floor);
  const wt = wallTexture(); wt.repeat.set(4, 1);
  const wm = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.9, color: 0xdfe9ee, emissive: 0x3a4652, emissiveIntensity: 0.4 });
  [[0, H / 2, -D, 0, W * 2], [-W, H / 2, 0, Math.PI / 2, D * 2], [W, H / 2, 0, -Math.PI / 2, D * 2]].forEach(([x, y, z, r, w]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), wm); m.position.set(x, y, z); m.rotation.y = r; m.userData.noPick = true; G.add(m); });
  // V1.1: a pale ceiling with light panels (the room was open to a dark void above the walls)
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, D * 2), new THREE.MeshStandardMaterial({ color: 0xeef2f4, roughness: 0.95, emissive: 0x8a96a0, emissiveIntensity: 0.35 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; ceil.userData.noPick = true; G.add(ceil);
  [-2.4, 0, 2.4].forEach(x => { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({ color: 0xe6ecf2 })); p.rotation.x = Math.PI / 2; p.position.set(x, H - 0.01, -1); p.userData.noPick = true; G.add(p); });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.8), new THREE.MeshBasicMaterial({ map: signTexture('Exercise physiology lab', 'School science lab · simulated data'), toneMapped: false })); sign.position.set(0, 2.55, -D + 0.02); sign.userData.noPick = true; G.add(sign);
  // ---------------------------------------------------------------- exercise bike
  const metal = new THREE.MeshStandardMaterial({ color: 0x5a6a78, roughness: 0.4, metalness: 0.4 }), dark = new THREE.MeshStandardMaterial({ color: 0x22282e, roughness: 0.6 });
  const bike = new THREE.Group(); bike.position.set(-0.6, 0, -1.2); G.add(bike);
  const bx = (w, h, d, m, p, r = [0, 0, 0]) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(...p); o.rotation.set(...r); bike.add(o); return o; };
  bx(0.9, 0.06, 0.35, dark, [0, 0.03, 0]); bx(0.06, 0.8, 0.06, metal, [-0.25, 0.45, 0], [0, 0, 0.25]); bx(0.06, 0.95, 0.06, metal, [0.3, 0.5, 0], [0, 0, -0.2]);
  bx(0.28, 0.06, 0.22, dark, [-0.33, 0.86, 0]); bx(0.5, 0.04, 0.04, metal, [0.42, 1.0, 0], [0, 0, 0]); bx(0.04, 0.04, 0.5, dark, [0.62, 1.0, 0]);
  const fly = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 32), metal); fly.rotation.x = Math.PI / 2; fly.position.set(0.2, 0.32, 0); bike.add(fly);
  const crank = new THREE.Group(); crank.position.set(-0.05, 0.36, 0); bike.add(crank);
  bike.traverse(o => { if (o.isMesh) o.userData.pick = 'exercise bike (sets the workload)'; });
  // ---------------------------------------------------------------- participant (stylised figure) pedalling
  const skin = bioMat({ color: 0xc89878, roughness: 0.7, key: 'lab-skin' }), shirt = new THREE.MeshStandardMaterial({ color: 0x3a8a6a, roughness: 0.8 }), shorts = new THREE.MeshStandardMaterial({ color: 0x2a3a5a, roughness: 0.8 });
  const fig = new THREE.Group(); fig.position.set(-0.6, 0, -1.2); G.add(fig);
  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.42, 6, 14), shirt); chest.position.set(-0.18, 1.28, 0); chest.rotation.z = -0.55; fig.add(chest);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 14), skin); head.position.set(0.08, 1.66, 0); fig.add(head);
  [-1, 1].forEach(sg => { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.48, 4, 8), skin); arm.position.set(0.25, 1.24, sg * 0.18); arm.rotation.z = -1.0; fig.add(arm); });
  const legs = [-1, 1].map(sg => { const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.36, 4, 8), shorts); const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.36, 4, 8), skin); fig.add(thigh, shin); return { sg, thigh, shin }; });
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.015, 6, 24), new THREE.MeshStandardMaterial({ color: 0x111111 })); strap.rotation.set(Math.PI / 2, 0.55, 0); strap.position.set(-0.12, 1.2, 0); strap.userData.pick = 'heart-rate chest strap'; fig.add(strap);
  const mask = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.08, 14), new THREE.MeshStandardMaterial({ color: 0x2a6aa8, roughness: 0.4 })); mask.rotation.z = Math.PI / 2; mask.position.set(0.22, 1.6, 0); mask.userData.pick = 'mouthpiece (measures breath volume and gases)'; fig.add(mask);
  const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.26, 1.6, 0), V(0.6, 1.4, 0.3), V(1.1, 1.1, 0.6), V(1.5, 1.0, 0.4)].map(v => v.add(V(-0.6, 0, -1.2)))), 40, 0.025, 8), new THREE.MeshStandardMaterial({ color: 0x8ab4d8, roughness: 0.5 })); hose.userData.pick = 'tube to the gas analyser'; G.add(hose);
  [chest, head, ...fig.children.filter(o => o.geometry && o.geometry.type === 'CapsuleGeometry' && o !== chest)].forEach(o => { if (!o.userData.pick) o.userData.pick = 'participant (fictional volunteer)'; });
  // ---------------------------------------------------------------- monitor trolley
  const trolley = new THREE.Group(); trolley.position.set(1.1, 0, -1.6); G.add(trolley);
  const tb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.9, 0.45), new THREE.MeshStandardMaterial({ color: 0xe8eef2, roughness: 0.45 })); tb.position.y = 0.45; trolley.add(tb);
  const scr = screenTexture();
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.72), new THREE.MeshBasicMaterial({ map: scr.t, toneMapped: false })); screen.position.set(0, 1.42, 0.05); screen.rotation.y = -0.35; trolley.add(screen);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.79, 0.04), dark); frame.position.set(0, 1.42, 0.02); frame.rotation.y = -0.35; trolley.add(frame);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 10), metal); pole.position.set(0, 1.0, 0); trolley.add(pole);
  trolley.traverse(o => { if (o.isMesh) o.userData.pick = 'monitor (simulated readings)'; });
  // a bench with a stopwatch and a results sheet
  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.7), new THREE.MeshStandardMaterial({ color: 0xb8a078, roughness: 0.7 })); bench.position.set(-3.2, 0.9, -3.2); bench.userData.pick = 'lab bench'; G.add(bench);
  // ---------------------------------------------------------------- state
  let reading = labReading('rest');
  const setIntensity = (id) => { reading = labReading(id); drawScreen(scr, id, reading, reading.series); env.reading = reading; };
  env.onSet.intensity = setIntensity; setIntensity('rest');
  let t = 0, ph = 0;
  env.updaters.push((dt) => {
    t += dt; const id = env.params.intensity, w = INTENSITIES[id].w;
    const cad = w > 0 ? 0.9 + w * 0.8 : 0; ph += dt * cad * Math.PI * 2;
    crank.rotation.z = -ph;
    legs.forEach(({ sg, thigh, shin }) => {
      const a = ph + (sg > 0 ? Math.PI : 0), pedal = V(-0.05 + Math.cos(a) * 0.17, 0.36 + Math.sin(a) * 0.17, sg * 0.12), hip = V(-0.33, 0.95, sg * 0.1);
      const knee = hip.clone().lerp(pedal, 0.5).add(V(0.22, 0.12, 0));
      const place = (m, a2, b2) => { m.position.copy(a2).lerp(b2, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b2.clone().sub(a2).normalize()); };
      place(thigh, hip, knee); place(shin, knee, pedal);
    });
    // breathing: faster and deeper with exercise
    const br = reading.br / 60, tv = reading.tv;
    chest.scale.set(1 + 0.03 * tv * Math.max(0, Math.sin(t * br * Math.PI * 2)), 1, 1 + 0.05 * tv * Math.max(0, Math.sin(t * br * Math.PI * 2)));
  });
  env.onEnterVp = (id) => env.set('intensity', id === 'lab_bike' ? 'vigorous' : id === 'lab_recover' ? 'recovery' : 'rest');
  env.vps = {
    lab_room: vp([2.6, 1.7, 2.4], [-0.2, 1.1, -1.4]),
    lab_bike: vp([1.9, 1.5, 0.9], [0.2, 1.15, -1.5]),
    lab_recover: vp([2.4, 1.6, 0.4], [0.9, 1.35, -1.6])
  };
  env.anchors = { participant: V(-0.7, 1.95, -1.2), screen: V(1.78, 1.55, -1.45), bike: V(-0.6, 0.55, -0.9), mask: V(-0.3, 1.62, -1.0), strap: V(-0.75, 1.3, -1.0), legs: V(-0.75, 0.75, -0.9), bench: V(-3.2, 1.1, -3.0) };
  env.hsRange = 12;
  return env;
}
