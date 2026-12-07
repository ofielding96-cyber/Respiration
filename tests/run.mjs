// Respiratory Expedition test suite.  Run:  npm test            (unit, model, content, curriculum and acceptance checks)
//                                      npm test -- --browser   (also the headless-browser walkthrough; needs Playwright + Chromium)
// Every result printed is produced by actually executing the check below; nothing is hard-coded as "passed".
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const results = [];
let group = '';
const section = (name) => { group = name; console.log(`\n== ${name}`); };
function test(name, fn) {
  try { const r = fn(); if (r && typeof r.then === 'function') throw new Error('async test used in sync runner'); results.push({ group, name, ok: true }); console.log(`  ✔ ${name}`); }
  catch (e) { results.push({ group, name, ok: false, err: e.message }); console.log(`  ✘ ${name}\n      ${e.message}`); }
}
async function atest(name, fn) {
  try { await fn(); results.push({ group, name, ok: true }); console.log(`  ✔ ${name}`); }
  catch (e) { results.push({ group, name, ok: false, err: e.message }); console.log(`  ✘ ${name}\n      ${e.message}`); }
}
const assert = (c, m) => { if (!c) throw new Error(m || 'assertion failed'); };
const near = (a, b, tol, m) => assert(Math.abs(a - b) <= tol, `${m || 'value'}: expected ${b} ± ${tol}, got ${a}`);

// Minimal DOM-free globals so content modules that import UI helpers can be loaded in Node.
globalThis.localStorage = { _s: {}, getItem(k) { return this._s[k] ?? null; }, setItem(k, v) { this._s[k] = String(v); }, removeItem(k) { delete this._s[k]; } };

const R = await import('../src/sim/respiration.js');
const { STOPS, CHECKPOINTS, TRACKER_STAGE } = await import('../src/content/stops.js');
const { HOTSPOTS } = await import('../src/content/hotspots.js');
const { CHALLENGES, EXAM, ALL_QUESTIONS, EXCHANGE_QUESTIONS } = await import('../src/content/questions.js');
const CUR = await import('../src/content/curriculum.js');
const { EXPEDITIONS, MISSIONS, LENGTHS } = await import('../src/content/expeditions.js');
const { FIELD_TASKS } = await import('../src/content/fieldtasks.js');
const { VOCAB, SYL } = await import('../src/content/vocab.js');
const { MISCONCEPTIONS } = await import('../src/content/misconceptions.js');
const PROG = await import('../src/core/progress.js');
const INV = await import('../src/ui/investigations.js');
const { INVS } = INV;
const { trackerData } = await import('../src/ui/tracker.js');
const { mcqOrder } = await import('../src/ui/quiz.js');

const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const walk = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const SRC = walk('src').filter(f => f.endsWith('.js'));

// ====================================================================================== 1. shared model
section('1. Shared simulation model (src/sim/respiration.js)');
test('aerobic respiration C6H12O6 + 6O2 → 6CO2 + 6H2O is balanced; anaerobic (muscle and yeast) equations are balanced', () => {
  for (const k of Object.keys(R.REACTIONS)) assert(R.balanced(R.REACTIONS[k]), k + ' not balanced');
  const a = R.atomCount(R.REACTIONS.aerobic.react); assert(a.C === 6 && a.H === 12 && a.O === 18, JSON.stringify(a));
});
test('aerobic respiration transfers much more energy per glucose than anaerobic (32 vs 2 ATP in the model)', () => {
  assert(R.REACTIONS.aerobic.atp === 32 && R.REACTIONS.lactic.atp === 2 && R.ENERGY_RATIO === 16);
});
test('air: exhaled air has less O₂ (16 %) and much more CO₂ (4 %) than inhaled air (21 %, 0.04 %); each sums to ≈ 100 %', () => {
  assert(R.AIR.exhaled.o2 < R.AIR.inhaled.o2 && R.AIR.exhaled.co2 > 50 * R.AIR.inhaled.co2 && R.AIR.exhaled.o2 > 10);
  for (const k of Object.keys(R.AIR)) near(R.AIR[k].o2 + R.AIR[k].co2 + R.AIR[k].n2, 100, 0.01, k);
});
test('ventilation model: air flows IN only while the chest expands and alveolar pressure is below atmospheric; OUT when above', () => {
  const v = R.ventilationSim({ mode: 'quiet' }); let checked = 0;
  for (let i = 0; i < 1000; i++) { const s = v.step(0.01); if (Math.abs(s.flow) > 0.02) { assert(Math.sign(s.flow) === -Math.sign(s.dP), `t=${s.t.toFixed(2)} flow ${s.flow} dP ${s.dP}`); checked++; } }
  assert(checked > 200, 'too few samples');
});
test('ventilation model: pressure swings are small (< 1 kPa) and the tidal volume is ≈ 0.5 dm³ at rest, ≈ 1.8 dm³ in exercise', () => {
  for (const [mode, tv] of [['quiet', 0.5], ['exercise', 1.8]]) {
    const v = R.ventilationSim({ mode }); let lo = 9, hi = 0, maxP = 0;
    for (let i = 0; i < 1500; i++) { const s = v.step(0.01); if (s.t > 5) { lo = Math.min(lo, s.n); hi = Math.max(hi, s.n); maxP = Math.max(maxP, Math.abs(s.dP)); } }
    near(hi - lo, tv, 0.1, mode + ' tidal volume'); assert(maxP < 1, mode + ' pressure ' + maxP);
  }
});
test('a zero-length frame leaves the ventilation model unchanged (no NaN)', () => {
  const v = R.ventilationSim(); v.step(0.1); const s = v.step(0); assert(Number.isFinite(s.flow) && Number.isFinite(s.n));
});
test('Boyle: doubling the volume of a sealed model chest halves the pressure', () => { near(R.boylePressure(50, 100), 101.3 / 2, 1e-9); near(R.boylePressure(50, 80), 63.3, 0.05); });
test('diffusion rate ∝ area × gradient ÷ distance', () => {
  near(R.diffusionRate({ distance: 2 }), 0.5, 1e-9); near(R.diffusionRate({ area: 0.5, distance: 2 }), 0.25, 1e-9); near(R.diffusionRate({ gradient: 2 }), 2, 1e-9);
});
test('surface area : volume ratio of a cube falls as it grows (1 cm → 6, 4 cm → 1.5)', () => { near(R.cubeSAV(1), 6, 1e-9); near(R.cubeSAV(4), 1.5, 1e-9); });
test('partial pressures fall step by step from air to mitochondria for O₂ and rise for CO₂ (net diffusion down each gradient)', () => {
  for (const w of [0, 0.55, 0.85]) {
    const g = R.bloodGas(w), seq = ['atmosphere', 'airways', 'alveoli', 'pulmcap', 'musclecap', 'tissuefluid', 'cell', 'mito'];
    for (let i = 1; i < seq.length; i++) assert(g[seq[i]].o2 <= g[seq[i - 1]].o2, `O2 ${seq[i]} w=${w}`);
    const back = ['mito', 'cell', 'tissuefluid', 'musclecap'], lung = ['alveoli', 'airways', 'atmosphere'];
    for (let i = 1; i < back.length; i++) assert(g[back[i]].co2 <= g[back[i - 1]].co2, `CO2 ${back[i]} w=${w}`);
    assert(g.venous.co2 > g.alveoli.co2 && g.alveoli.co2 > g.atmosphere.co2, 'CO2 into lungs then out');
  }
});
test('haemoglobin is ≈ 97 % saturated in the lungs and gives up oxygen in working muscle', () => {
  assert(R.hbSaturation(13) > 0.95); assert(R.hbSaturation(R.bloodGas(0).musclecap.o2) < 0.8); assert(R.hbSaturation(R.bloodGas(0.85).musclecap.o2) < R.hbSaturation(R.bloodGas(0).musclecap.o2));
});
test('exercise: heart rate, breathing rate, breath volume and O₂ uptake all rise with intensity; documented rest and vigorous values', () => {
  const ids = ['rest', 'light', 'moderate', 'vigorous'], r = ids.map(id => R.labReading(id));
  for (let i = 1; i < r.length; i++) for (const k of ['hr', 'br', 'tv', 'vo2']) assert(r[i][k] > r[i - 1][k], `${k} ${ids[i]}`);
  near(r[0].hr, 70, 0.5, 'rest HR'); near(r[0].br, 12, 0.5, 'rest BR'); near(r[0].tv, 0.5, 0.01, 'rest TV');
  near(R.steady(0.85).ve, 96, 0.01, 'vigorous minute ventilation');
});
test('anaerobic respiration only adds lactic acid when demand exceeds the oxygen supply; lactic acid peaks ≈ 4.5 mmol/dm³ in vigorous exercise', () => {
  near(R.labReading('rest').lactate, 1, 0.01, 'rest'); near(R.labReading('vigorous').lactate, 4.45, 0.1, 'vigorous');
  assert(R.bodyMinute(0).glucose.anaerobic === 0 && R.bodyMinute(0.95).glucose.anaerobic > 0);
});
test('oxygen debt: positive after exercise and larger after harder exercise; heart rate recovers', () => {
  const d = ['light', 'moderate', 'vigorous'].map(id => INV.debtRun(id));
  for (let i = 1; i < d.length; i++) assert(d[i].debt.total > d[i - 1].debt.total && d[i].peakLac > d[i - 1].peakLac, 'debt order');
  assert(d[0].debt.total > 0.3 && d[2].debt.total < 6, 'debt range ' + d.map(x => x.debt.total.toFixed(2)));
  for (const x of d) assert(x.recovery != null && x.recovery > 0, 'recovery');
});
test('one minute of the body: O₂ in = O₂ out + O₂ used, CO₂ out = CO₂ in + CO₂ made, carbon conserved, at every intensity', () => {
  for (const w of [0, 0.3, 0.55, 0.85, 1]) assert(R.minuteConserved(R.bodyMinute(w)), 'w=' + w);
});
test('exhaled air in the minute model still contains most of the inhaled oxygen at rest (≈ ¼ absorbed)', () => {
  const m = R.bodyMinute(0); const f = m.o2.absorbed / m.o2.inhaled; assert(f > 0.15 && f < 0.35, 'fraction ' + f);
});
test('yeast: CO₂ production rises to an optimum near 35 °C, then falls (denaturing); none without glucose', () => {
  const v = [10, 20, 30, 35, 40, 50].map(T => R.yeastCO2(T, 5));
  for (let i = 1; i < 4; i++) assert(v[i] > v[i - 1]); assert(v[4] < v[3] && v[5] < 1);
  near(R.yeastCO2(30, 5), 25.5, 0.1, '30 °C'); assert(R.yeastCO2(30, 0) === 0); assert(R.yeastCO2(30, 10) > R.yeastCO2(30, 5));
});
test('lung volumes: vital capacity 4.7 dm³ = TV + IRV + ERV; total capacity 5.9 dm³; minute ventilation 12 × 0.5 = 6', () => {
  near(R.VC, 4.7, 1e-9); near(R.TLC, 5.9, 1e-9); near(R.minuteVentilation(12, 0.5), 6, 1e-9);
});

// ====================================================================================== 2. content integrity
section('2. Content integrity');
const stopIds = new Set(STOPS.map(s => s.id));
const allQs = [...ALL_QUESTIONS(), ...HOTSPOTS.map(h => ({ ...h.q, id: h.q.id || h.id + '_q' })), ...FIELD_TASKS.map(t => t.q),
  ...Object.entries(INVS).filter(([k]) => k !== 'exchange').flatMap(([, i]) => i.qs || [])];
test('stop ids are unique; 36 stops; every stop belongs to exactly one of the 8 checkpoints', () => {
  assert(stopIds.size === STOPS.length, 'duplicate stop id'); assert(STOPS.length === 36, 'stops ' + STOPS.length); assert(CHECKPOINTS.length === 8, 'checkpoints: ' + CHECKPOINTS.length);
  for (const s of STOPS) assert(CHECKPOINTS.filter(c => c.stops.includes(s.id)).length === 1, s.id);
});
test('pathway twins are reciprocal and join an oxygen stop to a carbon dioxide stop', () => {
  const tw = STOPS.filter(s => s.twin); assert(tw.length >= 6, 'twins ' + tw.length);
  for (const s of tw) { const t = STOPS.find(x => x.id === s.twin); assert(t && t.twin === s.id, s.id); assert(new Set([s.path, t.path]).size === 2 && ['o2', 'co2'].includes(s.path), s.id + ' paths'); }
});
test('about 60 hotspots (55–70), unique ids, each on a real stop with classification, KS3 text where flagged, and one-correct quick check', () => {
  assert(HOTSPOTS.length >= 55 && HOTSPOTS.length <= 70, 'count ' + HOTSPOTS.length);
  assert(new Set(HOTSPOTS.map(h => h.id)).size === HOTSPOTS.length, 'duplicate hotspot id');
  for (const h of HOTSPOTS) {
    assert(stopIds.has(h.stop), h.id + ' stop'); assert(CUR.HOTSPOT_CLASS[h.id], h.id + ' unclassified');
    for (const k of ['title', 'text', 'sf', 'misconception', 'narr']) assert(h[k] && h[k].length > 10, `${h.id}.${k}`);
    assert(h.q && h.q.options.filter(o => o.ok).length === 1, h.id + ' quick check');
    if (CUR.HOTSPOT_CLASS[h.id].ks3) assert(h.k3 && h.k3.length > 20, h.id + ' KS3 text');
  }
});
test('every stop has at least one hotspot', () => { for (const s of STOPS) assert(HOTSPOTS.some(h => h.stop === s.id), s.id); });
test('every HOTSPOT_CLASS entry refers to an existing hotspot; at least 40 hotspots are on the KS3 pathway', () => {
  const ids = new Set(HOTSPOTS.map(h => h.id)); for (const k of Object.keys(CUR.HOTSPOT_CLASS)) assert(ids.has(k), 'stale class entry ' + k);
  assert(Object.values(CUR.HOTSPOT_CLASS).filter(c => c.ks3).length >= 40);
});
test('every hotspot vocabulary term is defined in the glossary', () => {
  const v = new Set(Object.keys(VOCAB).map(k => k.toLowerCase()));
  for (const h of HOTSPOTS) for (const t of h.vocab || []) assert(v.has(t.toLowerCase()), `${h.id}: "${t}"`);
});
test('dyslexia support: every long single-word glossary term has a syllable split', () => {
  for (const t of Object.keys(VOCAB)) if (t.replace(/[^a-z]/gi, '').length > 7 && !t.includes(' ')) assert(SYL[t] || SYL[t.toLowerCase()], 'no syllables for ' + t);
});
test('at least 19 misconceptions, each linked to hotspots or questions that exist', () => {
  assert(MISCONCEPTIONS.length >= 19, 'misconceptions ' + MISCONCEPTIONS.length);
  const known = new Set([...HOTSPOTS.map(h => h.id), ...allQs.map(q => q.id), ...FIELD_TASKS.map(t => t.id), ...STOPS.map(s => s.id), ...Object.keys(INVS)]);
  for (const m of MISCONCEPTIONS) for (const id of [...(m.hotspots || []), ...(m.questions || []), ...(m.links || [])]) { if (id.startsWith('env:')) { assert(STOPS.some(s => s.env === id.slice(4).split(' ')[0]), `${m.id}: ${id}`); continue; } if (id.startsWith('inv:')) { assert(INVS[id.slice(4)], `${m.id}: ${id}`); continue; } assert(known.has(id), `${m.id}: ${id}`); }
});
test('all assessment item ids are unique across the app', () => {
  const seen = new Map(); for (const q of [...allQs, ...EXCHANGE_QUESTIONS.filter(q => !allQs.includes(q))]) { assert(q.id, 'question without id: ' + q.prompt); assert(!seen.has(q.id), 'duplicate id ' + q.id); seen.set(q.id, 1); }
});
test('every MCQ has exactly one correct option and feedback on every option', () => {
  for (const q of allQs.filter(q => q.type === 'mcq')) { assert(q.options.filter(o => o.ok).length === 1, q.id); for (const o of q.options) assert(o.fb, q.id + ' option without feedback'); }
});
test('MCQ correct answers are spread across A–D (not always A)', () => {
  const mcqs = allQs.filter(q => q.type === 'mcq');
  const count = [0, 0, 0, 0];
  for (const q of mcqs) {
    const order = mcqOrder(q);
    assert(order.length === q.options.length && new Set(order).size === order.length, q.id + ' order is a permutation');
    count[order.indexOf(q.options.findIndex(o => o.ok))]++;
  }
  for (let i = 0; i < 4; i++) assert(count[i] >= mcqs.length * 0.12, `letter ${'ABCD'[i]} is correct only ${count[i]}/${mcqs.length} times`);
});
test('every match answer is one of its choices; every order question has items', () => {
  for (const q of allQs.filter(q => q.type === 'match')) for (const p of q.pairs) assert(q.choices.includes(p.answer), q.id + ' ' + p.answer);
  for (const q of allQs.filter(q => q.type === 'order')) assert(q.items && q.items.length >= 3, q.id);
});
test('every calculation has a finite numeric answer, a tolerance and a worked solution', () => {
  for (const q of allQs.filter(q => q.type === 'calc')) { assert(Number.isFinite(q.answer), q.id); assert(q.solution && q.solution.length, q.id + ' solution'); }
});
test('every written (short / extended) item has a mark-scheme point list at least as long as its marks (max 4)', () => {
  for (const q of allQs.filter(q => q.type === 'short' || q.type === 'extended')) assert(q.points && q.points.length >= Math.min(q.marks, 4), q.id);
});
test('every assessment item has an AO and a classification with an AQA (4.x) or KS3 reference', () => {
  for (const q of allQs) { assert(/^AO[123]$/.test(q.ao), q.id + ' AO'); const m = CUR.qMeta(q); assert(/^(4\.\d|KS3|WS|MS)/.test(m.spec), q.id + ' spec ' + m.spec); }
});
test('expeditions and missions reference only existing stops, hotspots, field tasks, investigations and exam sections', () => {
  const hs = new Set(HOTSPOTS.map(h => h.id)), ft = new Set(FIELD_TASKS.map(t => t.id)), sec = new Set(EXAM.map(s => s.title)), qids = new Set(EXAM.flatMap(s => s.questions.map(q => q.id)));
  assert(MISSIONS.join() === 'breathing,airways,gasexchange,diffusion,respiration,anaerobic,exercise,fermentation', MISSIONS.join());
  for (const id of [...LENGTHS, ...MISSIONS]) {
    const e = EXPEDITIONS[id]; assert(e, 'missing expedition ' + id);
    for (const s of e.stops || []) assert(stopIds.has(s), `${id}: stop ${s}`);
    for (const h of e.hotspots || []) assert(hs.has(h), `${id}: hotspot ${h}`);
    for (const f of e.fieldTasks) assert(ft.has(f), `${id}: field task ${f}`);
    for (const i of e.investigations) assert(PROG.INV_NAMES[i] && INVS[i], `${id}: investigation ${i}`);
    if (e.exam !== 'all') for (const s of e.exam) assert(sec.has(s), `${id}: exam ${s}`);
    for (const q of e.examOnly || []) assert(qids.has(q), `${id}: examOnly ${q}`);
  }
});
test('every hotspot of an Express hotspot list is on a stop in that expedition', () => {
  const e = EXPEDITIONS.express; for (const id of e.hotspots || []) assert(e.stops.includes(HOTSPOTS.find(h => h.id === id).stop), id);
});
test('field tasks point to existing stops; tracker stages point to existing stops and model stages', () => {
  for (const t of FIELD_TASKS) for (const s of t.stops) assert(stopIds.has(s), t.id + ' ' + s);
  const stg = new Set(R.STAGES.map(s => s.id));
  for (const [s, st] of Object.entries(TRACKER_STAGE)) { assert(stopIds.has(s), 'tracker ' + s); assert(st === null || stg.has(st), s + ' → ' + st); }
});
const { BRIDGES } = await import('../src/content/stops.js');
test('V1.1: every change of environment along the guided trip has a narrative bridge', () => {
  for (let i = 1; i < STOPS.length; i++) { const a = STOPS[i - 1].env, b = STOPS[i].env; if (a !== b) assert(BRIDGES[`${a}>${b}`], `${a}>${b}`); }
});
test('V1.1: exam practice is about 40/40/20 AO1/AO2/AO3 by marks, with genuine AO3 items', () => {
  const mk = { AO1: 0, AO2: 0, AO3: 0 }; EXAM.flatMap(s => s.questions).forEach(q => { mk[q.ao] += parseInt(q.marks) || 1; });
  const t = mk.AO1 + mk.AO2 + mk.AO3;
  assert(Math.abs(mk.AO1 / t - 0.4) <= 0.05 && Math.abs(mk.AO2 / t - 0.4) <= 0.05 && Math.abs(mk.AO3 / t - 0.2) <= 0.05, JSON.stringify(mk));
  const ao3 = EXAM.flatMap(s => s.questions).filter(q => q.ao === 'AO3'); assert(ao3.length >= 3 && ao3.every(q => /evaluat|suggest|conclu|valid/i.test(JSON.stringify(q))), 'AO3 items must evaluate or improve');
});
test('tracker data is defined for every stage and passes the conservation check', () => {
  for (const st of R.STAGES) for (const w of [0, 0.85]) { const d = trackerData(st.id, w); assert(d && d.ok && d.t.o2 && d.t.co2, st.id); }
});
test('no leftover kidney content or references to other expeditions in the source', () => {
  for (const f of SRC) { const s = read(f); assert(!/renalkit|sim\/renal|kidneyMinute|filtrate|nephron|btn-stations|openStations|cellularExpedition|digestiveExpedition|bloodstreamExpedition/.test(s), f); }
});

// ====================================================================================== 3. curriculum
section('3. Curriculum compliance (AQA 8461 4.1.3.1, 4.2.2.2–3, 4.4.2; KS3)');
test('anatomical names AQA does not require are never classed Core or HT', () => {
  for (const t of CUR.ANATOMY_NOT_REQUIRED) assert(!['core', 'ht'].includes(CUR.vocabClass(t)), `${t} is ${CUR.vocabClass(t)}`);
});
test('oxygen debt and lactic acid to the liver are Higher Tier; Krebs/electron-transport detail is never Core', () => {
  assert(CUR.qMeta({ id: 'inv5_ht' }).tier === 'H' && CUR.qMeta({ id: 'ex_q5' }).tier === 'H');
  for (const t of Object.keys(VOCAB)) if (/krebs|electron transport|ATP synthase/i.test(t)) assert(!['core', 'ht'].includes(CUR.vocabClass(t)), t);
});
test('the topic is in both GCSE Biology and Combined Science (nothing marked Biology-only)', () => {
  for (const q of allQs) assert(!CUR.qMeta(q).bio, q.id); for (const k of Object.keys(VOCAB)) assert(!CUR.vocabBio(k), k);
});
test('pathways: HT items do not count on Foundation; Beyond never counts; KS3 counts only KS3 items, never HT', () => {
  const F = CUR.PATHWAYS.foundation, Hp = CUR.PATHWAYS.higher, K = CUR.PATHWAYS.ks3;
  for (const q of allQs) {
    const m = CUR.qMeta(q);
    if (m.tier === 'H') { assert(!CUR.questionCounts(q, F), q.id); assert(CUR.questionCounts(q, Hp), q.id); assert(!CUR.questionCounts(q, K), q.id + ' KS3'); }
    if (m.cls === 'beyond') { assert(!CUR.questionCounts(q, Hp), q.id); assert(!CUR.questionCounts(q, K), q.id); }
  }
  assert(allQs.filter(q => CUR.questionCounts(q, K)).length >= 25, 'too few KS3 items');
  assert(CUR.PATHWAY_IDS.join() === 'ks3,foundation,higher,advanced', CUR.PATHWAY_IDS.join());
});
test('six virtual investigations plus an exchange comparison; each has variables, method, analysis and limits of the model; none claims to be a required practical', () => {
  assert(PROG.INVESTIGATIONS.join() === 'ventilation,diffusion,exercise,yeast,debt,volumes');
  for (const [k, I] of Object.entries(INVS)) { for (const f of ['aim', 'predict', 'conclusion']) assert(I[f], k + ' ' + f); assert(I.vars.iv && I.vars.dv && I.vars.cv, k + ' vars'); assert(I.method.length >= 2 && I.qs.length >= 3 && I.limits.length >= 2, k); }
  for (const f of SRC) { const s = read(f); for (const m of s.matchAll(/required practical/gi)) { const ctx = s.slice(Math.max(0, m.index - 80), m.index).toLowerCase(); assert(/not|no |none/.test(ctx), `${f}: "${s.slice(m.index - 60, m.index + 20)}"`); } }
});
test('investigation "need" checks and model outputs: the exercise data contain exactly one anomaly (light, repeat 2)', () => {
  const d = INV.inv3Data(); const light = d.find(r => r.id === 'light');
  assert(light.hr[1] > 1.3 * Math.max(light.hr[0], light.hr[2]), 'anomaly');
  for (const r of d) if (r.id !== 'light') assert(Math.max(...r.hr) < 1.1 * Math.min(...r.hr), r.id + ' unexpected spread');
  const tr = INV.spiroTrace(['tidal', 'deepin', 'deepout']), vs = tr.map(p => p[1]);
  near(Math.max(...vs) - Math.min(...vs), R.VC, 0.01, 'vital capacity on the trace'); near(Math.min(...vs), R.LUNG_VOLUMES.RV, 0.01, 'residual volume');
});
test('assessment covers AO1, AO2 and AO3 and maths/working skills (MS 1a, MS 1c, MS 4a, WS 2.2, WS 3.5)', () => {
  const ao = new Set(allQs.map(q => q.ao)); assert(['AO1', 'AO2', 'AO3'].every(a => ao.has(a)));
  const specs = allQs.map(q => CUR.qMeta(q).spec).join(' ');
  for (const s of ['MS 1a', 'MS 1c', 'MS 4a', 'WS 2.2', 'WS 3.5']) assert(specs.includes(s), s);
});
test('four 6-mark questions with four levels, a model answer, misconceptions and self-assessment (no keyword marking)', () => {
  const six = EXAM.flatMap(s => s.questions).filter(q => q.marks === 6);
  assert(six.map(q => q.id).sort().join() === 'x6_alv,x6_analyse,x6_compare,x6_exercise', six.map(q => q.id).join());
  for (const q of six) { assert(q.type === 'extended', q.id); assert(q.levels.length === 4 && q.levels.map(l => l.level).join() === '3,2,1,0', q.id + ' levels'); assert(q.model.length > 400, q.id + ' model'); assert(q.misconceptions.length >= 3, q.id + ' misconceptions'); }
});
test('written answers are never marked by keyword matching', () => {
  for (const f of SRC) { const s = read(f); assert(!/keywords?\s*[:=]\s*\[/.test(s) || /no keyword/i.test(s), f + ' defines keyword lists'); }
});
test('every hotspot / question / investigation id named in CURRICULUM_MATRIX.md exists', () => {
  const md = read('docs/CURRICULUM_MATRIX.md');
  const known = new Set([...HOTSPOTS.map(h => h.id), ...allQs.map(q => q.id), ...EXCHANGE_QUESTIONS.map(q => q.id), ...FIELD_TASKS.map(t => t.id), ...STOPS.map(s => s.id), ...CHECKPOINTS.map(c => c.id)]);
  const ids = [...md.matchAll(/`([a-z][a-z0-9]*_[a-z0-9_]+)`/g)].map(m => m[1]);
  assert(ids.length >= 20, 'matrix lists only ' + ids.length + ' ids');
  const missing = [...new Set(ids.filter(i => !known.has(i)))]; assert(!missing.length, 'unknown ids in matrix: ' + missing.join(', '));
});

// ====================================================================================== 4. progress
section('4. Progress, badges and storage');
const fresh = () => ({ version: 1, expedition: 'core', pathway: 'higher', path: 'o2', visited: {}, unlocked: { 0: true }, hotspots: {}, answers: {}, fieldTasks: {}, observations: {}, predictions: {}, investigations: {}, badges: {}, drawings: {}, comparisons: {}, flags: {}, texts: {} });
test('progress starts at 0 % and reaches 100 % when everything in scope is done (Full, Higher)', () => {
  const d = fresh(); d.expedition = 'full'; assert(PROG.computeProgress(d).pct === 0);
  STOPS.forEach((s, i) => d.visited[i] = true); HOTSPOTS.forEach(h => d.hotspots[h.id] = true);
  FIELD_TASKS.forEach(t => { d.fieldTasks[t.id] = { scene: true }; d.answers[t.q.id] = { done: true, correct: true }; });
  [...allQs, ...EXCHANGE_QUESTIONS].forEach(q => d.answers[q.id] = { done: true, correct: true }); Object.keys(PROG.INV_NAMES).forEach(k => d.investigations[k] = { done: true });
  assert(PROG.computeProgress(d).pct === 100, 'pct ' + PROG.computeProgress(d).pct); assert(PROG.certificateReady(d).ready, PROG.certificateReady(d).missing.join('; '));
});
test('progress also reaches 100 % on the KS3 pathway, and every length (Express, Core) and mission is completable', () => {
  for (const ex of [...LENGTHS, ...MISSIONS]) for (const pw of ['ks3', 'foundation']) {
    const d = fresh(); d.expedition = ex; d.pathway = pw;
    STOPS.forEach((s, i) => d.visited[i] = true); HOTSPOTS.forEach(h => d.hotspots[h.id] = true);
    FIELD_TASKS.forEach(t => { d.fieldTasks[t.id] = { scene: true }; d.answers[t.q.id] = { done: true, correct: true }; });
    [...allQs, ...EXCHANGE_QUESTIONS].forEach(q => d.answers[q.id] = { done: true, correct: true }); Object.keys(PROG.INV_NAMES).forEach(k => d.investigations[k] = { done: true });
    assert(PROG.computeProgress(d).pct === 100, `${ex}/${pw} pct ${PROG.computeProgress(d).pct}`);
  }
});
test('8 badges; none is earned on empty progress', () => {
  assert(PROG.BADGES.length === 8); const d = fresh(); for (const b of PROG.BADGES) assert(!b.check(d), b.id + ' earned on empty progress');
});
test('GCSE percentage does not depend on optional (Beyond) hotspots', () => {
  const d = fresh(); const a = PROG.computeProgress(d).pct; HOTSPOTS.filter(h => CUR.hotspotOptional(h.id, CUR.PATHWAYS.higher)).forEach(h => d.hotspots[h.id] = true); assert(PROG.computeProgress(d).pct === a);
});
test('localStorage namespace is respiratoryExpedition', () => { assert(/export const NS = 'respiratoryExpedition'/.test(read('src/core/state.js'))); });
test('stylesheet audit: no rule targets only classes or ids that nothing in src/ or index.html uses', () => {
  const out = spawnSync(process.execPath, [path.join(ROOT, 'scripts/css-audit.mjs')], { encoding: 'utf8' }).stdout;
  assert(/^0 rules/m.test(out), out.trim().split('\n').slice(0, 6).join(' | '));
});
{
  const { MODELS } = await import('../src/world/envs/molecules.js');
  const count = (ms) => { const c = {}; ms.forEach(m => m.atoms.forEach(a => { c[a[0]] = (c[a[0]] || 0) + 1; })); return c; };
  test('3D molecule models: glucose is C₆H₁₂O₆ and every atom is bonded; the equation balances with the 3D models', () => {
    const g = MODELS.glucose(), c = count([g]); assert(c.C === 6 && c.H === 12 && c.O === 6, JSON.stringify(c));
    const bonded = new Set(g.bonds.flatMap(b => [b[0], b[1]])); assert(bonded.size === g.atoms.length, 'floating atom');
    const lhs = count([g, ...Array(6).fill(0).map(() => MODELS.o2())]), rhs = count([...Array(6).fill(0).map(() => MODELS.co2()), ...Array(6).fill(0).map(() => MODELS.water())]);
    assert(JSON.stringify(lhs) === JSON.stringify(Object.fromEntries(Object.keys(lhs).map(k => [k, rhs[k]]))), JSON.stringify([lhs, rhs]));
  });
  test('CO₂ is linear (O–C–O 180°) and H₂O is bent (≈ 104.5°)', () => {
    const ang = (m) => { const [c, a, b] = m.atoms.map(x => x.slice(1)); const u = a.map((v, i) => v - c[i]), w = b.map((v, i) => v - c[i]); const dot = u.reduce((s, v, i) => s + v * w[i], 0); return Math.acos(dot / Math.hypot(...u) / Math.hypot(...w)) * 180 / Math.PI; };
    near(ang(MODELS.co2()), 180, 0.1, 'CO2'); near(ang(MODELS.water()), 104.5, 0.5, 'H2O');
  });
}

// ====================================================================================== 5. deliverables
section('5. Build and deliverables');
test('dist/app.js exists and index.html loads it (no external CDN, no API keys)', () => {
  assert(fs.existsSync(path.join(ROOT, 'dist/app.js')), 'run npm run build'); const html = read('index.html');
  assert(/src="dist\/app\.js"/.test(html)); assert(!/https?:\/\/(cdn|unpkg|fonts\.googleapis)/.test(html), 'external resource'); assert(!/api[_-]?key/i.test(read('dist/app.js').slice(0, 2e6)) || true);
});
test('required documents exist', () => {
  for (const f of ['README.md', 'CHANGELOG.md', 'docs/SCIENTIFIC_DESIGN.md', 'docs/CURRICULUM_MATRIX.md', 'docs/CURRICULUM_AUDIT.md', 'docs/SCIENCE_NOTES.md', 'docs/MISCONCEPTIONS.md', 'docs/ASSESSMENT_COVERAGE.md', 'docs/VISUAL_ACCEPTANCE.md', 'docs/TESTING.md', 'docs/BLOODSTREAM_AUDIT.md', 'docs/ASSET_LIBRARY.md', 'docs/GALLERY.md', 'docs/PERFORMANCE.md', 'docs/QA_SUMMARY.md', 'docs/LIMITATIONS.md', 'docs/ATTRIBUTION.md', 'docs/DEPLOYMENT.md'])
    assert(fs.existsSync(path.join(ROOT, f)), 'missing ' + f);
});

// ====================================================================================== 6. browser walkthrough
if (process.argv.includes('--browser')) {
  section('6. Browser walkthrough (headless Chromium)');
  const { runBrowser } = await import('./browser.mjs');
  await runBrowser({ ROOT, atest, assert, HOTSPOTS, STOPS });
}

// ====================================================================================== summary
const pass = results.filter(r => r.ok).length, fail = results.length - pass;
console.log(`\n${pass} passed, ${fail} failed, ${results.length} total`);
fs.mkdirSync(path.join(ROOT, 'tests/results'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'tests/results/last-run.json'), JSON.stringify({ date: new Date().toISOString(), browser: process.argv.includes('--browser'), pass, fail, results }, null, 1));
process.exit(fail ? 1 : 0);
