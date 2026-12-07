// The ONE shared model of Respiratory Expedition. Every number the app displays – the tracker, the controls panels,
// the investigations, the graphs and the calculation questions – comes from this module, so they cannot contradict each
// other. Values are rounded textbook figures for a healthy young adult (see docs/SCIENTIFIC_DESIGN.md). They are
// SIMULATED EDUCATIONAL DATA, not clinical measurements.

// ------------------------------------------------------------------------------------------------ substances
// Symbol shapes are shared by the 3D particles, the tracker and every legend (colour is never the only cue).
export const SUBSTANCES = [
  { id: 'o2', name: 'Oxygen', formula: 'O₂', color: '#4fc3f7', shape: 'twin spheres' },
  { id: 'co2', name: 'Carbon dioxide', formula: 'CO₂', color: '#ffa94d', shape: 'three in a line' },
  { id: 'glucose', name: 'Glucose', formula: 'C₆H₁₂O₆', color: '#f2d43d', shape: 'hexagon' },
  { id: 'water', name: 'Water', formula: 'H₂O', color: '#8ab4ff', shape: 'drop' },
  { id: 'lactic', name: 'Lactic acid', formula: 'C₃H₆O₃', color: '#e05a8a', shape: 'diamond' },
  { id: 'ethanol', name: 'Ethanol', formula: 'C₂H₅OH', color: '#9ccc65', shape: 'cross' },
  { id: 'energy', name: 'Energy transferred', formula: '', color: '#ffd166', shape: 'spark' }
];
export const SUB = Object.fromEntries(SUBSTANCES.map(s => [s.id, s]));

// ------------------------------------------------------------------------------------------------ chemistry
// Atom counts per molecule, for conservation checks.
export const FORMULA = {
  glucose: { C: 6, H: 12, O: 6 }, o2: { O: 2 }, co2: { C: 1, O: 2 }, water: { H: 2, O: 1 },
  lactic: { C: 3, H: 6, O: 3 }, ethanol: { C: 2, H: 6, O: 1 }
};
export const REACTIONS = {
  aerobic: { name: 'Aerobic respiration', word: 'glucose + oxygen → carbon dioxide + water', symbol: 'C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O',
    react: { glucose: 1, o2: 6 }, prod: { co2: 6, water: 6 }, where: 'mostly in mitochondria (first stage in the cytoplasm)', atp: 32, kJ: 2800 },
  lactic: { name: 'Anaerobic respiration in muscle', word: 'glucose → lactic acid', symbol: 'C₆H₁₂O₆ → 2C₃H₆O₃',
    react: { glucose: 1 }, prod: { lactic: 2 }, where: 'cytoplasm', atp: 2, kJ: 120 },
  ferment: { name: 'Anaerobic respiration in yeast and plant cells (fermentation)', word: 'glucose → ethanol + carbon dioxide', symbol: 'C₆H₁₂O₆ → 2C₂H₅OH + 2CO₂',
    react: { glucose: 1 }, prod: { ethanol: 2, co2: 2 }, where: 'cytoplasm', atp: 2, kJ: 230 }
};
export function atomCount(side) {
  const n = {};
  for (const [m, k] of Object.entries(side)) for (const [el, c] of Object.entries(FORMULA[m])) n[el] = (n[el] || 0) + c * k;
  return n;
}
/** true when every element balances */
export function balanced(r) { const a = atomCount(r.react), b = atomCount(r.prod); return [...new Set([...Object.keys(a), ...Object.keys(b)])].every(el => a[el] === b[el]); }
/** ratio of ATP made per glucose, aerobic : anaerobic (muscle). ATP is an energy carrier, so this is an approximate
 *  indicator of how much more energy aerobic respiration transfers, not an exact energy measure. */
export const ENERGY_RATIO = REACTIONS.aerobic.atp / REACTIONS.lactic.atp; // 16

// ------------------------------------------------------------------------------------------------ air composition
export const AIR = {
  inhaled: { o2: 21, co2: 0.04, n2: 78.96, label: 'Inhaled air' },
  exhaled: { o2: 16, co2: 4, n2: 80, label: 'Exhaled air' },
  alveolar: { o2: 14, co2: 5.3, n2: 80.7, label: 'Alveolar air' }
};

// ------------------------------------------------------------------------------------------------ ventilation mechanics
export const MECH = { FRC: 2.4, TV: 0.5, BR: 12, R: 0.15 };
/**
 * Boyle's-law lung. Thoracic volume is set by the breathing muscles; the lungs follow the thorax (pleural coupling).
 * Air moves only because of the pressure difference between the atmosphere and the alveoli:
 *   P_alv = P_atm × n / V   and   flow = (P_atm − P_alv) / R
 * The amount of air n relaxes towards the volume with time constant τ = R·V / P_atm (integrated exactly, so it is stable).
 * R = airway resistance, kPa s dm⁻³. mode: 'quiet' | 'exercise'.
 */
export function ventilationSim({ mode = 'quiet', R = MECH.R } = {}) {
  const tv = mode === 'exercise' ? 1.8 : MECH.TV, br = mode === 'exercise' ? 30 : MECH.BR;
  const Patm = 101.3; // kPa
  const s = { t: 0, n: MECH.FRC, V: MECH.FRC, P: Patm, dP: 0, flow: 0, phase: 'in', muscle: 0, diaphragm: 0, frac: 0, forced: false };
  const period = 60 / br;
  return {
    s, tv, br, period, mode,
    /** thoracic volume target and muscle state at time t (inspiration = 40 % of the cycle) */
    drive(t) {
      const ph = (t % period) / period, ins = 0.4;
      let f; // 0..1 fraction of tidal volume
      if (ph < ins) { f = 0.5 - 0.5 * Math.cos(Math.PI * ph / ins); s.phase = 'in'; }
      else { const u = (ph - ins) / (1 - ins); f = 0.5 + 0.5 * Math.cos(Math.PI * u); s.phase = 'out'; }
      s.muscle = s.phase === 'in' ? Math.sin(Math.PI * Math.min(1, ph / ins)) : 0; // contraction strength of diaphragm + external intercostals
      s.forced = mode === 'exercise' && s.phase === 'out' && (ph - ins) / (1 - ins) < 0.5;
      s.diaphragm = f; // 0 = domed (relaxed), 1 = flattened (contracted)
      s.frac = f;
      return MECH.FRC + f * tv;
    },
    step(dt) {
      if (!(dt > 0)) return s; // a zero-length frame (e.g. paused biology) changes nothing and must not divide by zero
      const sub = Math.max(1, Math.ceil(dt / 0.01)), h = dt / sub;
      for (let i = 0; i < sub; i++) {
        s.t += h; s.V = this.drive(s.t);
        const tau = R * s.V / Patm;
        const n0 = s.n; s.n = s.V + (s.n - s.V) * Math.exp(-h / tau);
        s.flow = (s.n - n0) / h; // dm³ per s (positive = air moving in)
      }
      // flow = (P_atm − P_alv) / R, so the alveolar pressure that drives this flow is P_atm − R × flow
      s.dP = -R * s.flow; s.P = Patm + s.dP; // relative pressure, kPa (negative = below atmospheric)
      return s;
    }
  };
}
/** quasi-static pressure for a single, closed change of volume (Investigation 1 – syringe / bell jar with outlet closed) */
export const boylePressure = (V0, V1, P0 = 101.3) => P0 * V0 / V1;

// ------------------------------------------------------------------------------------------------ diffusion
export const NORMAL_EXCHANGE = { area: 1, distance: 1, gradient: 1 };
/** simplified Fick relationship: rate ∝ area × concentration difference ÷ distance (relative units, normal = 1) */
export const diffusionRate = ({ area = 1, distance = 1, gradient = 1 } = {}) => (area * gradient) / distance;

// ------------------------------------------------------------------------------------------------ blood gases (advanced)
export const P50 = 3.5, HILL = 2.7;
export const hbSaturation = (pO2) => pO2 <= 0 ? 0 : (pO2 ** HILL) / (pO2 ** HILL + P50 ** HILL);
export const CO2_TRANSPORT = { bicarbonate: 70, protein: 22, dissolved: 8 };
// partial pressures (kPa) along the pathway at rest; muscle values fall with exercise intensity
export function bloodGas(w = 0) {
  const tissueO2 = 5.3 - 2.6 * w, tissueCO2 = 6.1 + 1.0 * w;
  return {
    atmosphere: { o2: 21.2, co2: 0.04 }, airways: { o2: 19.9, co2: 0.04 }, alveoli: { o2: 13.3, co2: 5.3 },
    pulmcap: { o2: 13.0, co2: 5.3 }, arterial: { o2: 13.0, co2: 5.3 }, musclecap: { o2: tissueO2, co2: tissueCO2 },
    tissuefluid: { o2: tissueO2 - 1.0, co2: tissueCO2 + 0.3 }, cell: { o2: Math.max(0.5, tissueO2 - 2.0), co2: tissueCO2 + 0.6 }, mito: { o2: Math.max(0.2, tissueO2 - 3.0), co2: tissueCO2 + 0.8 },
    venous: { o2: tissueO2, co2: tissueCO2 }
  };
}

// ------------------------------------------------------------------------------------------------ exercise physiology
export const INTENSITIES = {
  rest: { id: 'rest', name: 'Rest', w: 0 },
  light: { id: 'light', name: 'Light exercise', w: 0.3 },
  moderate: { id: 'moderate', name: 'Moderate exercise', w: 0.55 },
  vigorous: { id: 'vigorous', name: 'Vigorous exercise', w: 0.85 },
  recovery: { id: 'recovery', name: 'Recovery', w: 0 }
};
export const INTENSITY_IDS = ['rest', 'light', 'moderate', 'vigorous', 'recovery'];
const lerpTable = (w, pts) => { for (let i = 1; i < pts.length; i++) if (w <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return va + (vb - va) * (w - a) / (b - a); } return pts[pts.length - 1][1]; };
export const VO2_MAX = 2.7; // dm³ per minute, fictional participant
/** steady-state targets for a work intensity w (0–1) */
export function steady(w) {
  const hr = lerpTable(w, [[0, 70], [0.3, 105], [0.55, 135], [0.85, 175], [1, 190]]);
  const br = lerpTable(w, [[0, 12], [0.3, 18], [0.55, 26], [0.85, 40], [1, 46]]);
  const tv = lerpTable(w, [[0, 0.5], [0.3, 1.1], [0.55, 1.7], [0.85, 2.4], [1, 2.6]]);
  const demand = lerpTable(w, [[0, 0.3], [0.3, 1.05], [0.55, 1.8], [0.85, 3.0], [1, 3.6]]); // O2 demand, dm³/min
  return { hr, br, tv, ve: br * tv, demand, vo2: Math.min(demand, VO2_MAX) };
}
/**
 * Time-course simulation of a session. schedule: [{ w, min }] blocks; returns samples every dt minutes.
 * Each sample: t, hr, br, tv, ve, vo2, vco2 (= vo2, glucose-only fuel), lactate, deficit (anaerobic share), epoc parts.
 */
export function simulateSession(schedule, { dt = 0.25 } = {}) {
  const rest = steady(0);
  const st = { hr: rest.hr, br: rest.br, tv: rest.tv, vo2: rest.vo2, lac: 1.0, fastDebt: 0 };
  const out = []; let t = 0;
  let lastW = 0;
  for (const blk of schedule) {
    const target = steady(blk.w), n = Math.round(blk.min / dt);
    for (let i = 0; i < n; i++) {
      const up = blk.w >= lastW;
      const tauFast = up ? 0.6 : 1.0;
      const k = 1 - Math.exp(-dt / tauFast);
      // anaerobic contribution: demand not met by O2 uptake (also during the on-transient)
      const unmet = Math.max(0, target.demand - st.vo2);
      // lactate: produced in proportion to unmet demand, removed (liver etc.) slowly towards 1 mmol/dm³
      st.lac += dt * (1.6 * unmet - (st.lac - 1.0) / 8);
      // the slow component of extra O2 uptake follows lactate above baseline
      const slow = 0.06 * Math.max(0, st.lac - 1.0);
      st.hr += (target.hr + 4 * Math.max(0, st.lac - 1) - st.hr) * k;
      st.br += (target.br + 0.6 * Math.max(0, st.lac - 1) - st.br) * k;
      st.tv += (target.tv - st.tv) * k;
      st.vo2 += (Math.min(VO2_MAX, target.vo2 + (blk.w === 0 ? slow : 0)) - st.vo2) * k;
      t += dt;
      out.push({ t: +t.toFixed(2), w: blk.w, hr: st.hr, br: st.br, tv: st.tv, ve: st.br * st.tv, vo2: st.vo2, vco2: st.vo2, lactate: st.lac, unmet,
        excess: blk.w === 0 ? Math.max(0, st.vo2 - rest.vo2) : 0, slow: blk.w === 0 ? Math.min(Math.max(0, st.vo2 - rest.vo2), slow) : 0 });
    }
    lastW = blk.w;
  }
  return out;
}
/** oxygen debt (EPOC) = area of extra O2 uptake above resting during recovery (dm³), split into fast and slow parts */
export function oxygenDebt(samples, dt = 0.25) {
  let total = 0, slow = 0;
  samples.forEach(s => { total += s.excess * dt; slow += s.slow * dt; });
  return { total, slow, fast: total - slow };
}
/** minutes until heart rate is back within 5 bpm of resting after exercise ends */
export function recoveryTime(samples, restHr = steady(0).hr) {
  const endEx = samples.findLastIndex(s => s.w > 0); if (endEx < 0) return 0;
  const after = samples.slice(endEx + 1); const i = after.findIndex(s => s.hr <= restHr + 5);
  return i < 0 ? null : after[i].t - samples[endEx].t;
}
/** the lab presets: what the monitors show after settling at each intensity (and for recovery: 3 min after vigorous) */
export const LAB_SCHEDULE = {
  rest: [{ w: 0, min: 4 }], light: [{ w: 0, min: 1 }, { w: 0.3, min: 5 }], moderate: [{ w: 0, min: 1 }, { w: 0.55, min: 5 }],
  vigorous: [{ w: 0, min: 1 }, { w: 0.85, min: 5 }], recovery: [{ w: 0, min: 1 }, { w: 0.85, min: 5 }, { w: 0, min: 3 }]
};
export function labReading(id) {
  const s = simulateSession(LAB_SCHEDULE[id]); const last = s[s.length - 1];
  return { ...last, series: s, debt: id === 'recovery' ? oxygenDebt(simulateSession([{ w: 0, min: 1 }, { w: 0.85, min: 5 }, { w: 0, min: 25 }])) : null };
}

// ------------------------------------------------------------------------------------------------ the tracker
// One minute of the body's gas exchange, followed along the pathway. Amounts in mmol per minute (24 dm³ per mol).
// Steady state: O2 absorbed in the lungs = O2 delivered = O2 used in mitochondria; CO2 made = CO2 exhaled.
export const MOLAR_VOLUME = 24;
export const STAGES = [
  { id: 'atmosphere', name: 'Atmosphere', short: 'Air' },
  { id: 'airways', name: 'Airways (nose → trachea → bronchi → bronchioles)', short: 'Airways' },
  { id: 'alveoli', name: 'Alveoli', short: 'Alveoli' },
  { id: 'pulmcap', name: 'Pulmonary capillaries', short: 'Lung capillary' },
  { id: 'arterial', name: 'Pulmonary vein → left heart → aorta → arteries', short: 'Arteries' },
  { id: 'musclecap', name: 'Capillaries in the muscle', short: 'Muscle capillary' },
  { id: 'tissuefluid', name: 'Tissue fluid', short: 'Tissue fluid' },
  { id: 'cell', name: 'Muscle cell cytoplasm', short: 'Cytoplasm' },
  { id: 'mito', name: 'Mitochondria', short: 'Mitochondrion' }
];
const NEXT_O2 = { atmosphere: 'airways', airways: 'alveoli', alveoli: 'pulmcap', pulmcap: 'arterial', arterial: 'musclecap', musclecap: 'tissuefluid', tissuefluid: 'cell', cell: 'mito', mito: null };
const NEXT_CO2 = { mito: 'cell', cell: 'tissuefluid', tissuefluid: 'musclecap', musclecap: 'venous return (veins → right heart → pulmonary artery)', arterial: 'pulmcap', pulmcap: 'alveoli', alveoli: 'airways', airways: 'atmosphere', atmosphere: null };

/** the body's exchange in one minute at work intensity w; anaerobic share added when demand exceeds supply */
export function bodyMinute(w = 0) {
  const s = steady(w);
  const o2used = s.vo2 / MOLAR_VOLUME * 1000; // mmol/min
  const glucoseAer = o2used / 6, co2Aer = o2used, waterAer = o2used;
  const unmet = Math.max(0, s.demand - s.vo2) / MOLAR_VOLUME * 1000; // O2-equivalent demand not met (mmol O2/min)
  // energy that would need unmet O2 is supplied anaerobically: per glucose 2 ATP instead of 32
  const atpAer = glucoseAer * REACTIONS.aerobic.atp, atpNeededAnaer = unmet / 6 * REACTIONS.aerobic.atp;
  const glucoseAnaer = atpNeededAnaer / REACTIONS.lactic.atp, lactic = glucoseAnaer * 2;
  const inhaledO2 = s.ve / MOLAR_VOLUME * 1000 * AIR.inhaled.o2 / 100;
  const inhaledCO2 = s.ve / MOLAR_VOLUME * 1000 * AIR.inhaled.co2 / 100;
  return {
    w, ...s, o2: { inhaled: inhaledO2, absorbed: o2used, exhaled: inhaledO2 - o2used, used: o2used },
    co2: { made: co2Aer, inhaled: inhaledCO2, exhaled: inhaledCO2 + co2Aer },
    glucose: { aerobic: glucoseAer, anaerobic: glucoseAnaer, total: glucoseAer + glucoseAnaer },
    water: { made: waterAer }, lactic: { made: lactic },
    energy: { aerobicAtp: atpAer, anaerobicAtp: glucoseAnaer * REACTIONS.lactic.atp }
  };
}
/** conservation: O2 in = O2 out + O2 used; atoms balanced in the respiration that the minute contains */
export function minuteConserved(m) {
  const o2 = Math.abs(m.o2.inhaled - (m.o2.exhaled + m.o2.used)) < 1e-9;
  const co2 = Math.abs(m.co2.exhaled - (m.co2.inhaled + m.co2.made)) < 1e-9;
  // carbon: glucose C in = CO2 C out + lactic C
  const c = Math.abs(m.glucose.aerobic * 6 - m.co2.made) < 1e-9 && Math.abs(m.glucose.anaerobic * 6 - m.lactic.made * 3) < 1e-9;
  return o2 && co2 && c;
}
/** what the tracker shows at a stage: concentration (kPa), destination and net direction for O2 and CO2 */
export function trackerAt(stageId, w = 0) {
  const g = bloodGas(w), m = bodyMinute(w), here = g[stageId] || g.arterial;
  const o2Down = NEXT_O2[stageId], co2Next = NEXT_CO2[stageId];
  const rel = (x) => x; // relative rate (normal rest = 1)
  const rate = rel(m.vo2 / steady(0).vo2);
  const satur = ['pulmcap', 'arterial', 'musclecap'].includes(stageId) ? hbSaturation(here.o2) : null;
  return {
    stage: STAGES.find(s => s.id === stageId), m,
    o2: { p: here.o2, next: o2Down, nextName: o2Down ? (STAGES.find(s => s.id === o2Down)?.name || o2Down) : 'used here: it reacts with glucose and becomes part of water molecules', rate, saturation: satur, amount: m.o2.absorbed },
    co2: { p: here.co2, next: co2Next, nextName: co2Next ? (STAGES.find(s => s.id === co2Next)?.name || co2Next) : 'breathed out', rate, amount: m.co2.made },
    glucose: ['musclecap', 'tissuefluid', 'cell', 'mito', 'arterial', 'pulmcap'].includes(stageId) ? { conc: stageId === 'cell' || stageId === 'mito' ? 1.5 : 5.0, amount: m.glucose.total } : null,
    water: stageId === 'mito' ? { made: m.water.made } : null,
    ok: minuteConserved(m)
  };
}

// ------------------------------------------------------------------------------------------------ yeast fermentation
export function yeastActivity(T) {
  if (T <= 4) return 0;
  const rise = Math.exp(0.069 * (T - 35)); // ≈ doubles per 10 °C below the optimum
  const den = T <= 38 ? 1 : Math.exp(-(((T - 38) / 6) ** 2));
  return Math.min(1, rise) * den;
}
export const glucoseTerm = (pc) => pc <= 0 ? 0 : pc / (pc + 2);
/** cm³ of CO2 in a gas syringe after `min` minutes (10 cm³ yeast suspension); deterministic mean value */
export const yeastCO2 = (T, glucosePct, min = 10) => 3.6 * yeastActivity(T) * glucoseTerm(glucosePct) / glucoseTerm(5) * min;

// ------------------------------------------------------------------------------------------------ lung volumes
export const LUNG_VOLUMES = { TV: 0.5, IRV: 3.0, ERV: 1.2, RV: 1.2 };
export const VC = LUNG_VOLUMES.TV + LUNG_VOLUMES.IRV + LUNG_VOLUMES.ERV; // 4.7
export const TLC = VC + LUNG_VOLUMES.RV; // 5.9
export const minuteVentilation = (br, tvDm3) => br * tvDm3;

// ------------------------------------------------------------------------------------------------ SA:V
export const cubeSAV = (side) => (6 * side * side) / (side ** 3);
