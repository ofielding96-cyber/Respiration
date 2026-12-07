// Curriculum classification for AQA GCSE Biology 8461 (gas exchange, the lungs, transport of gases and respiration).
// This file is the single source for what is compulsory GCSE content, what is Higher Tier only, what is supporting
// context and what is enrichment, and for the separate KS3 flag. Completion, scores, badges and the coverage matrix all read
// from it. See docs/CURRICULUM_MATRIX.md for the audit that produced it.
//
// Classes (Biology Expeditions framework):
//   core    – GCSE Core: examinable for Foundation AND Higher Tier
//   ht      – GCSE Higher Tier only
//   support – Supporting scientific context: helps understanding, or is examined in another AQA section; not required here
//   beyond  – Beyond GCSE enrichment: never counted towards GCSE completion or scores
// KS3 suitability (ks3) is a SEPARATE flag: it marks items that match the KS3 National Curriculum statements on gas exchange,
// the mechanism of breathing, cellular respiration, exercise and smoking. It is independent of the GCSE class.
//
// Key audit decisions: the MECHANISM of breathing (diaphragm, intercostals, pressure) is not in AQA 8461 → support + ks3.
// Cilia and mucus are examined in 4.3.1.6, not here → support. ATP, glycolysis, partial pressure, bicarbonate, surfactant,
// pneumocytes, lobes → beyond. Recognising C₆H₁₂O₆, O₂ and CO₂ → core (4.4.2.1); the balanced symbol equation → support. The definition of oxygen debt and the conversion of lactic acid
// to glucose in the liver → ht. Nothing here is Separate-Biology only (all of it is also in Combined Science).

export const CLS = {
  core: { label: 'GCSE Core', short: 'Core', desc: 'Examinable for Foundation and Higher Tier.' },
  ht: { label: 'GCSE Higher Tier only', short: 'Higher Tier', desc: 'Examinable for Higher Tier only.' },
  support: { label: 'Supporting scientific context', short: 'Context', desc: 'Helps you understand the GCSE content, or is examined in another topic. Not required here.' },
  beyond: { label: 'Beyond GCSE', short: 'Beyond GCSE', desc: 'Enrichment. Never needed for GCSE marks.' }
};

/** Curriculum pathways. Independent of expedition LENGTH (Express / Core / Full) and of topic missions. */
export const PATHWAYS = {
  ks3: { id: 'ks3', name: 'KS3', counts: [], ks3: true, desc: 'Key Stage 3: the parts of the lungs, how breathing works, gas exchange, aerobic and anaerobic respiration, exercise and smoking. Cards start with a simpler explanation. Higher Tier and Beyond GCSE items are shown but never needed.' },
  foundation: { id: 'foundation', name: 'GCSE Foundation', counts: ['core'], desc: 'Everything examined at Foundation Tier: the lungs and alveoli as an exchange surface, diffusion, transport of gases in the blood, aerobic and anaerobic respiration, and the response to exercise. Higher Tier-only items (the definition of oxygen debt and the role of the liver) are shown but optional.' },
  higher: { id: 'higher', name: 'GCSE Higher', counts: ['core', 'ht'], desc: 'Everything at Foundation Tier plus the Higher Tier content: the oxygen debt and how lactic acid is removed by the liver.' },
  advanced: { id: 'advanced', name: 'Advanced Exploration', counts: ['core', 'ht'], enrichment: true, desc: 'The GCSE Higher content, plus a tracker for Beyond GCSE enrichment (lobes, pneumocytes and surfactant, partial pressure, carbon dioxide transport, glycolysis and ATP, the cristae). Enrichment never changes your GCSE percentage or scores.' }
};
export const PATHWAY_IDS = ['ks3', 'foundation', 'higher', 'advanced'];
export const pathwayOf = (d) => PATHWAYS[d && d.pathway] || PATHWAYS.higher;

// ------------------------------------------------------------------------------------------------ hotspots
// spec: main specification reference. obj: the learning objectives on the card, each [class, text]. ks3: KS3-suitable.
// A hotspot counts towards GCSE completion if ANY of its objectives is in the pathway's counted classes; on the KS3 pathway it
// counts if it is flagged ks3.
const S = (spec, obj, ks3 = false) => ({ spec, obj, ks3, bio: false });
export const HOTSPOT_CLASS = {
  // 1. take a breath
  h_system: S('4.2.2.2', [['core', 'The structure of the lungs: trachea, bronchi and alveoli'], ['support', 'The thorax and ribs']], true),
  h_air: S('4.2.2.2', [['support', 'Composition of inhaled and exhaled air'], ['support', 'Water leaves the body via the lungs during exhalation (4.5.3.3)']], true),
  h_nose: S('4.2.2.2', [['support', 'Air enters through the nose and mouth; the nose warms, moistens and filters it'], ['beyond', 'Pharynx, larynx and epiglottis']], true),
  h_trachea_bronchi: S('4.2.2.2', [['core', 'The trachea divides into two bronchi'], ['support', 'Cartilage keeps the airways open']], true),
  h_lobes: S('4.2.2.2', [['beyond', 'Lobes, fissures and the cardiac notch']]),
  h_heart: S('4.2.2.2', [['core', 'The right ventricle pumps blood to the lungs, where gas exchange takes place']], false),
  h_breathing: S('4.4.2.1', [['support', 'Breathing (ventilation) moves air into and out of the lungs; it is not respiration'], ['core', 'The lungs are ventilated (4.1.3.1)']], true),
  h_gasx: S('4.2.2.2', [['core', 'Gas exchange takes place in the lungs'], ['core', 'Oxygen and carbon dioxide move by diffusion (4.1.3.1)']], true),
  h_resp: S('4.4.2.1', [['core', 'Cellular respiration is an exothermic reaction which is continuously occurring in living cells'], ['core', 'Organisms need energy for building larger molecules, movement and keeping warm']], true),
  // 2. mechanics (KS3)
  h_m_inhale: S('KS3', [['support', 'KS3: the diaphragm and intercostal muscles increase the volume of the thorax (not in AQA 8461)']], true),
  h_m_pressure: S('KS3', [['support', 'KS3: volume and pressure changes move air into and out of the lungs (not in AQA 8461)']], true),
  h_m_exhale: S('KS3', [['support', 'KS3: the muscles relax and the volume of the thorax decreases (not in AQA 8461)'], ['beyond', 'Forced exhalation; internal intercostals']], true),
  h_m_exercise: S('4.4.2.2', [['core', 'During exercise breathing rate and breath volume increase']], true),
  // 3. airways
  h_a_trachea: S('4.2.2.2', [['core', 'The trachea carries air to the lungs'], ['support', 'C-shaped cartilage rings keep the trachea open']], true),
  h_e_cilia: S('4.3.1.6', [['support', 'The trachea and bronchi secrete mucus to trap pathogens; cilia move the mucus up to the throat (examined in 4.3.1.6)'], ['beyond', 'Goblet cells; the number and beat frequency of cilia']], true),
  h_e_clear: S('4.3.1.6', [['support', 'Mucus is moved up towards the throat and swallowed (examined in 4.3.1.6)']], true),
  h_e_smoke: S('4.2.2.6', [['support', 'Smoking is a lifestyle risk factor for lung disease (4.2.2.6); it damages cilia']], true),
  h_a_bronchi: S('4.2.2.2', [['core', 'The bronchi carry air into the lungs']], true),
  h_a_bronchiole: S('4.2.2.2', [['support', 'Bronchioles are smaller airways (name not required at GCSE)'], ['beyond', 'Smooth muscle and asthma']], true),
  h_a_terminal: S('4.2.2.2', [['beyond', 'Terminal and respiratory bronchioles and alveolar ducts'], ['support', 'The airways end in alveoli']]),
  h_a_ventilate: S('4.1.3.1', [['core', 'In animals, the effectiveness of an exchange surface is increased by being ventilated (steep gradients)']], true),
  // 4. alveoli
  h_al_cluster: S('4.2.2.2', [['core', 'The lungs contain alveoli, the site of gas exchange']], true),
  h_al_sa: S('4.1.3.1', [['core', 'Exchange surfaces have a large surface area'], ['core', 'Surface area to volume ratio (MS 1c)']], true),
  h_al_thin: S('4.1.3.1', [['core', 'Exchange surfaces have a thin membrane (short diffusion path)']], true),
  h_al_moist: S('4.1.3.1', [['support', 'Gases dissolve in the moist lining'], ['beyond', 'Surfactant']]),
  h_al_cap: S('4.2.2.2', [['core', 'Alveoli are surrounded by a network of capillaries'], ['core', 'An efficient blood supply maintains the concentration gradient (4.1.3.1)']], true),
  h_al_rbc: S('4.2.2.3', [['core', 'Red blood cells carry oxygen'], ['support', 'Blood cells stay inside the capillaries']], true),
  h_al_type1: S('4.1.3.1', [['beyond', 'Type I pneumocytes']]),
  h_al_type2: S('4.1.3.1', [['beyond', 'Type II pneumocytes and surfactant']]),
  h_al_macro: S('4.3.1.6', [['support', 'White blood cells ingest pathogens by phagocytosis (4.3.1.6)'], ['beyond', 'Alveolar macrophages']]),
  // 5. crossing
  h_br_layers: S('4.1.3.1', [['core', 'Exchange surfaces have a thin membrane (short diffusion path)'], ['beyond', 'The names of the layers of the barrier']], true),
  h_br_diffuse: S('4.1.3.1', [['core', 'Diffusion is the net movement of particles from higher to lower concentration'], ['core', 'Oxygen diffuses from the alveoli into the blood'], ['core', 'Factors that affect the rate of diffusion']], true),
  h_br_pp: S('4.1.3.1', [['beyond', 'Partial pressures of oxygen and carbon dioxide']]),
  h_br_co2: S('4.1.3.1', [['core', 'Carbon dioxide diffuses from the blood into the alveoli']], true),
  h_br_bicarb: S('4.2.2.3', [['core', 'Plasma transports carbon dioxide from the organs to the lungs'], ['beyond', 'Hydrogencarbonate ions; percentages of CO₂ transport']]),
  h_br_hb: S('4.2.2.3', [['core', 'Red blood cells carry oxygen'], ['support', 'Haemoglobin; red blood cells have no nucleus'], ['beyond', 'Four oxygen molecules per haemoglobin; reversible binding']], true),
  // 6. delivery
  h_c_pv: S('4.2.2.2', [['core', 'Oxygenated blood returns from the lungs to the heart in the pulmonary vein']], true),
  h_c_lv: S('4.2.2.2', [['core', 'The left ventricle pumps blood around the body via the aorta; the double circulatory system']], true),
  h_c_arteries: S('4.2.2.3', [['core', 'Plasma transports glucose; arteries carry blood away from the heart (4.2.2.2)']], true),
  h_mu_caps: S('4.2.2.2', [['core', 'Capillaries: walls one cell thick for exchange of substances with tissues']], true),
  h_mu_o2: S('4.1.3.1', [['core', 'Oxygen diffuses from the blood into respiring cells']], true),
  h_mu_glucose: S('4.4.2.1', [['core', 'Glucose is used in respiration'], ['support', 'Glycogen (4.4.2.3)']], true),
  h_mu_co2: S('4.1.3.1', [['core', 'Carbon dioxide, a waste product of respiration, diffuses from cells into the blood plasma']], true),
  h_c_vc: S('4.2.2.2', [['core', 'Deoxygenated blood returns to the heart in the vena cava']], true),
  h_c_double: S('4.2.2.2', [['core', 'The right ventricle pumps blood to the lungs via the pulmonary artery: double circulation']], true),
  // 7. respiration
  h_mf_mito: S('4.1.1.2', [['core', 'Mitochondria are where aerobic respiration takes place'], ['support', 'Muscle cells contain many mitochondria (4.1.1.3)']], true),
  h_mi_struct: S('4.1.1.2', [['beyond', 'Outer and inner membranes, cristae and matrix']]),
  h_mi_atp: S('4.4.2.1', [['support', 'Anaerobic respiration happens in the cytoplasm'], ['beyond', 'Glycolysis, pyruvate and ATP']]),
  h_mi_aerobic: S('4.4.2.1', [['core', 'Aerobic respiration: glucose + oxygen → carbon dioxide + water']], true),
  h_mi_uses: S('4.4.2.1', [['core', 'Organisms need energy for chemical reactions to build larger molecules, movement and keeping warm'], ['support', 'Metabolism (4.4.2.3)']], true),
  h_mi_cristae: S('4.4.2.1', [['beyond', 'Cristae, the electron transport chain and the Krebs cycle']]),
  h_mo_atoms: S('4.4.2.1', [['core', 'Respiration is exothermic: energy is transferred'], ['core', 'Recognise the chemical symbols C₆H₁₂O₆, O₂ and CO₂'], ['support', 'The balanced symbol equation; conservation of atoms']], true),
  h_mo_balance: S('4.4.2.1', [['support', 'Glucose is C₆H₁₂O₆ (recognised from 4.4.1.1)'], ['beyond', 'Ring structure; bond energies (Chemistry)']]),
  h_cy_lactic: S('4.4.2.1', [['core', 'Anaerobic respiration in muscles: glucose → lactic acid']], true),
  h_cy_less: S('4.4.2.1', [['core', 'Anaerobic respiration transfers much less energy because the oxidation of glucose is incomplete'], ['beyond', 'ATP yields']], true),
  h_cy_ferment: S('4.4.2.1', [['core', 'Anaerobic respiration in plant and yeast cells: glucose → ethanol + carbon dioxide; called fermentation']], true),
  h_cy_uses: S('4.4.2.1', [['core', 'Fermentation in yeast is used to make bread and alcoholic drinks']], true),
  // 8. lab
  h_lab_rest: S('4.4.2.1', [['core', 'Respiration occurs continuously in living cells']], true),
  h_lab_model: S('4.4.2.2 WS 1.2', [['support', 'Models and simulated data; variation between individuals (WS 1.2, 3.5)']]),
  h_lab_hr: S('4.4.2.2', [['core', 'During exercise the heart rate increases to supply the muscles with more oxygenated blood']], true),
  h_lab_breath: S('4.4.2.2', [['core', 'During exercise breathing rate and breath volume increase']], true),
  h_lab_anaer: S('4.4.2.2', [['core', 'If insufficient oxygen is supplied, anaerobic respiration takes place in muscles']], true),
  h_lab_debt: S('4.4.2.2', [['core', 'Lactic acid builds up and creates an oxygen debt'], ['ht', 'Oxygen debt: the amount of extra oxygen the body needs after exercise to react with the accumulated lactic acid and remove it from the cells'], ['beyond', 'EPOC']], true),
  h_lab_liver: S('4.4.2.2', [['ht', 'Blood flowing through the muscles transports lactic acid to the liver, where it is converted back into glucose']]),
  h_lab_fatigue: S('4.4.2.2', [['core', 'During long periods of vigorous activity muscles become fatigued and stop contracting efficiently']], true)
};
export const hotspotClasses = (id) => new Set((HOTSPOT_CLASS[id]?.obj || []).map(o => o[0]));
export const hotspotKs3 = (id) => !!HOTSPOT_CLASS[id]?.ks3;
/** true if the hotspot carries knowledge the pathway counts (any objective; KS3: the ks3 flag) */
export const hotspotRequired = (id, pw) => pw.ks3 ? hotspotKs3(id) : [...hotspotClasses(id)].some(c => pw.counts.includes(c));
/** true if the hotspot carries only enrichment / context (on the GCSE pathways) */
export const hotspotOptional = (id, pw) => pw && pw.ks3 ? !hotspotKs3(id) : ![...hotspotClasses(id)].some(c => c === 'core' || c === 'ht');
/** highest-priority class on the card (for its badge) */
export const hotspotMainClass = (id) => { const c = hotspotClasses(id); return c.has('core') ? 'core' : c.has('ht') ? 'ht' : c.has('support') ? 'support' : 'beyond'; };

// ------------------------------------------------------------------------------------------------ questions
// spec reference for every assessment item; tier 'H' = Higher Tier only; cls 'beyond' never counts; ks3 = on the KS3 pathway.
const Q = (spec, extra = {}) => ({ spec, tier: 'FH', cls: 'core', bio: false, ks3: false, ...extra });
const K = (spec, extra = {}) => Q(spec, { ks3: true, ...extra });
const H = (spec, extra = {}) => Q(spec, { tier: 'H', ...extra });
const SUP = { cls: 'support' };
export const QUESTION_META = {
  // checkpoint challenges
  br1_q1: K('4.2.2.2'), br1_q2: K('4.4.2.1'), br1_q3: K('4.4.2.1'), br1_q4: K('4.2.2.2 MS 2c', SUP),
  me_q1: K('KS3', SUP), me_q2: K('KS3', SUP), me_q3: K('KS3', SUP),
  ai_q1: K('4.2.2.2'), ai_q2: K('4.2.2.2', SUP), ai_q3: K('4.3.1.6', SUP),
  al_q1: K('4.1.3.1'), al_q2: Q('4.1.3.1'), al_q3: Q('4.1.3.1 MS 1c'), al_q4: K('4.1.3.1 4.2.2.6'),
  cr_q1: K('4.1.3.1'), cr_q2: K('4.1.3.1'), cr_q3: K('4.2.2.3'),
  de_q1: Q('4.2.2.2'), de_q2: Q('4.2.2.2'), de_q3: Q('4.2.2.2'), de_q4: K('4.2.2.2'), de_q5: Q('4.2.2.3'),
  mi_q1: K('4.1.1.2'), mi_q2: K('4.4.2.1'), mi_q3: K('4.4.2.1'), mi_q4: K('4.4.2.1'),
  an_q1: K('4.4.2.1'), an_q2: K('4.4.2.1'), an_q3: K('4.4.2.1'), an_q4: K('4.4.2.1'),
  ex_q1: K('4.4.2.2 MS 1c'), ex_q2: Q('4.4.2.2 MS 1a'), ex_q3: K('4.4.2.2'), ex_q4: K('4.4.2.2'), ex_q5: H('4.4.2.2'),
  // exchange-surfaces comparison
  xs_q1: Q('4.1.3.1'), xs_q2: Q('4.1.3.1'), xs_q3: Q('4.1.3.1'),
  // exam practice
  xa1: K('4.2.2.2'), xa2: K('4.4.2.1'), xa3: K('4.1.3.1'), xa4: K('4.2.2.2 MS 4a', SUP), xa5: K('4.4.2.1'), xa6: K('4.4.2.1'), xa7: K('4.4.2.1'), xa8: Q('4.2.2.3'), xa9: Q('4.1.3.1'),
  xb1: K('4.4.2.2 MS 1c'), xb2: Q('4.1.3.1 MS 1c'), xb3: Q('4.4.2.1 MS 4a'), xb4: Q('4.4.2.2 MS 4a'), xb5: Q('4.4.2.2 MS 1a'), xb6: H('4.4.2.2'),
  xc1: Q('4.2.2.2'), xc2: K('4.4.2.2'), xc3: Q('4.4.2.2 WS 2.2'),
  x6_alv: Q('4.1.3.1 4.2.2.2'), x6_exercise: Q('4.4.2.2'), x6_compare: K('4.4.2.1'), x6_analyse: Q('4.4.2.2 WS 3.5'),
  xe1: Q('4.4.2.2 WS 3.5'), xe2: Q('4.4.2.1 WS 2.3'), xe3: Q('4.4.2.2 WS 3.5')
};
// investigation items take their investigation's spec
const INV_SPEC = {
  inv1: K('KS3 WS 1.2', SUP), inv2: K('4.1.3.1 MS 1c, WS 2.7'), inv3: K('4.4.2.2 WS 3.5'), inv4: K('4.4.2.1 WS 2.2, MS 4a'), inv5: Q('4.4.2.2 WS 3.5'), inv6: Q('4.4.2.2 MS 1a', SUP)
};
// a few investigation items are Higher Tier or enrichment within their investigation
const INV_OVERRIDE = { inv5_ht: H('4.4.2.2'), inv5_liver: H('4.4.2.2'), inv6_rv: Q('4.4.2.2', { cls: 'beyond' }) };

/** classification of an assessment item; questions without an entry (e.g. hotspot quick checks) take their hotspot's class */
export function qMeta(q) {
  const id = q.id || '';
  if (QUESTION_META[id]) return QUESTION_META[id];
  if (INV_OVERRIDE[id]) return INV_OVERRIDE[id];
  const inv = id.match(/^(inv\d)_/); if (inv && INV_SPEC[inv[1]]) return INV_SPEC[inv[1]];
  if (id.endsWith('_q')) {
    const base = id.slice(0, -2), hs = HOTSPOT_CLASS[base];
    if (hs) { const c = hotspotMainClass(base); return { spec: hs.spec, tier: c === 'ht' ? 'H' : 'FH', cls: c === 'ht' ? 'core' : c, bio: false, ks3: hs.ks3 }; }
    if (base.startsWith('ft_')) return FIELD_TASK_META[base] || Q('4.4.2.1');
  }
  return Q('4.4.2.1');
}
const FIELD_TASK_META = { ft_three: K('4.4.2.1'), ft_breathe: K('KS3', SUP), ft_atoms: K('4.4.2.1', SUP), ft_anaer: K('4.4.2.1') };
/** does this question count towards completion and scores on this pathway? */
export const questionCounts = (q, pw) => {
  const m = qMeta(q);
  if (pw && pw.ks3) return !!m.ks3 && m.tier !== 'H' && m.cls !== 'beyond';
  if (m.cls === 'beyond') return false; if (m.tier === 'H' && !pw.counts.includes('ht')) return false; return true;
};

// ------------------------------------------------------------------------------------------------ vocabulary
// Every term in the vocabulary list is classified. Default: core.
export const VOCAB_CLASS = {
  thorax: 'support', cartilage: 'support', diaphragm: 'support', 'intercostal muscles': 'support', inhale: 'support', exhale: 'support', pressure: 'support', volume: 'support', relax: 'support',
  nitrogen: 'support', 'water vapour': 'support', larynx: 'beyond', epiglottis: 'beyond', mucus: 'support', cilia: 'support', 'goblet cell': 'beyond', pathogen: 'support', tar: 'support', 'risk factor': 'support',
  bronchiole: 'support', 'smooth muscle': 'beyond', 'alveolar duct': 'beyond', lobe: 'beyond', 'cardiac notch': 'beyond', surfactant: 'beyond', 'type I cell': 'beyond', 'type II cell': 'beyond',
  macrophage: 'beyond', phagocytosis: 'support', 'partial pressure': 'beyond', hydrogencarbonate: 'beyond', haemoglobin: 'support', oxyhaemoglobin: 'beyond', 'net movement': 'core', passive: 'core',
  ventricle: 'support', atrium: 'support', 'pulmonary artery': 'core', 'pulmonary vein': 'core', 'vena cava': 'core', aorta: 'core', heart: 'core', glycogen: 'support', 'muscle fibre': 'support', myofibril: 'beyond',
  'tissue fluid': 'support', cristae: 'beyond', matrix: 'beyond', glycolysis: 'beyond', pyruvate: 'beyond', ATP: 'beyond', atp: 'beyond', enzyme: 'support', metabolism: 'support', atom: 'support', molecule: 'support',
  'incomplete oxidation': 'core', 'oxygen debt': 'core', liver: 'ht', fatigue: 'core', model: 'support', 'simulated data': 'support', 'waste product': 'support', 'oxygenated': 'core', 'deoxygenated': 'core',
  'breathing': 'support', 'ventilation': 'core', 'artery': 'core', 'vein': 'core', 'red blood cell': 'core', plasma: 'core', 'double circulatory system': 'core', 'surface area to volume ratio': 'core'
};
export const vocabClass = (term) => VOCAB_CLASS[term] || VOCAB_CLASS[term.toLowerCase()] || 'core';
/** nothing in this topic is Separate-Biology only */
export const vocabBio = () => false;

/** structures beyond the AQA lung list (trachea, bronchi, alveoli, capillary network): never classified core/ht */
export const ANATOMY_NOT_REQUIRED = ['larynx', 'epiglottis', 'goblet cell', 'lobe', 'cardiac notch', 'type I cell', 'type II cell', 'surfactant', 'alveolar duct', 'cristae', 'matrix', 'myofibril'];
/** the mechanism of breathing is KS3, not AQA 8461: tested to be never core/ht */
export const MECHANISM_TERMS = ['diaphragm', 'intercostal muscles', 'pressure', 'inhale', 'exhale'];
