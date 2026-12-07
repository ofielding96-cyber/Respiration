// Original assessment items for AQA GCSE Biology 8461: gas exchange, the lungs, transport of gases and respiration.
// ao: AO1 knowledge, AO2 application, AO3 analysis/evaluation (judged by what the pupil actually does). cmd = command word.
// Tier (Higher Tier only), KS3 suitability and the classification of every item live in src/content/curriculum.js (QUESTION_META).
// Objective items (mcq, order, match, calc) are marked automatically; calc accepts equivalent forms and sensible rounding.
// Short and extended answers are SELF-ASSESSED against a mark scheme: the app never marks free text by keyword matching.
// Extended (6-mark) items carry: points (indicative content), levels (level descriptors), model (a model answer),
// misconceptions (common errors that lose marks), chains (weak → strong reasoning) and tip.
// Every number in a data question comes from the shared model (sim/respiration.js) via figures.js.
import { EXERCISE_TABLE_HTML, YEAST_TABLE_HTML, AIR_BAR_SVG, LACTATE_SVG, tableHTML, barChartSVG, exerciseData, yeastData } from './figures.js';
const o = (t, ok, fb) => ({ t, ok: !!ok, fb });

const EX = Object.fromEntries(exerciseData().map(r => [r.id, r]));
const pct = (a, b) => (b - a) / a * 100;

export const CHALLENGES = {
  cp_breath: [
    { id: 'br1_q1', type: 'match', ao: 'AO1', marks: 3, prompt: 'Match each part of the breathing system to its description.',
      pairs: [{ left: 'Trachea', answer: 'Tube from the throat that divides into two' }, { left: 'Bronchus', answer: 'Tube carrying air into one lung' }, { left: 'Alveolus', answer: 'Tiny air sac where gas exchange happens' }],
      choices: ['Tube from the throat that divides into two', 'Tube carrying air into one lung', 'Tiny air sac where gas exchange happens', 'Tube carrying food to the stomach'] },
    { id: 'br1_q2', type: 'match', ao: 'AO1', marks: 3, prompt: 'Breathing, gas exchange and respiration are different processes. Match each one to its description.',
      pairs: [{ left: 'Breathing (ventilation)', answer: 'Moving air into and out of the lungs' }, { left: 'Gas exchange', answer: 'Diffusion of oxygen into the blood and carbon dioxide out, in the lungs' }, { left: 'Respiration', answer: 'A chemical reaction in every living cell that transfers energy from glucose' }],
      choices: ['Moving air into and out of the lungs', 'Diffusion of oxygen into the blood and carbon dioxide out, in the lungs', 'A chemical reaction in every living cell that transfers energy from glucose', 'Pumping blood around the body'] },
    { id: 'br1_q3', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'A student says: “Respiration happens in the lungs when we breathe.” Which is the best correction?',
      options: [o('Respiration is a chemical reaction that happens continuously in all living cells; the lungs are where gas exchange happens', 1, 'Correct.'), o('Respiration happens only in the muscles', 0, 'It happens in all living cells.'),
        o('Respiration only happens during exercise', 0, 'It is continuous.'), o('The student is correct', 0, 'Breathing and respiration are different processes.')] },
    { id: 'br1_q4', type: 'mcq', ao: 'AO2', marks: 1, figure: AIR_BAR_SVG(), prompt: 'Use the bar chart. Which conclusion is correct?',
      options: [o('Exhaled air contains less oxygen than inhaled air, but still about 16 %', 1, 'Correct – only part of the oxygen is absorbed.'), o('Exhaled air contains no oxygen', 0, 'Look at the exhaled oxygen bar: about 16 %.'),
        o('Inhaled air is pure oxygen', 0, 'Inhaled air is about 21 % oxygen – mostly nitrogen.'), o('Carbon dioxide falls when we breathe out', 0, 'It rises from 0.04 % to about 4 %.')] }
  ],
  cp_mech: [
    { id: 'me_q1', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'KS3: what causes air to move INTO the lungs?',
      options: [o('The volume of the thorax increases, so the pressure inside falls below atmospheric pressure', 1, 'Correct.'), o('The lungs pump air in', 0, 'The lungs have no muscle to pump air.'),
        o('The pressure in the lungs rises', 0, 'It falls.'), o('The diaphragm pushes air in', 0, 'The diaphragm changes the volume of the thorax.')] },
    { id: 'me_q2', type: 'order', ao: 'AO1', marks: 2, prompt: 'KS3: put the events of breathing IN in order.',
      items: ['The diaphragm contracts and flattens; the intercostal muscles pull the ribs up and out', 'The volume of the thorax increases', 'The pressure inside the lungs falls below atmospheric pressure', 'Air moves into the lungs'] },
    { id: 'me_q3', type: 'short', ao: 'AO2', marks: 3, cmd: 'Explain', prompt: 'KS3: explain how air is moved OUT of the lungs during quiet breathing. (3 marks)',
      points: ['The diaphragm relaxes (domes up) and the intercostal muscles relax so the ribs move down and in', 'The volume of the thorax decreases, so the pressure inside the lungs increases (above atmospheric pressure)', 'Air moves out from higher to lower pressure (quiet breathing out is passive)'] }
  ],
  cp_air: [
    { id: 'ai_q1', type: 'order', ao: 'AO1', marks: 2, prompt: 'Order the structures that air passes through on its way to the blood.',
      items: ['Nose or mouth', 'Trachea', 'Bronchus', 'Bronchiole', 'Alveolus'] },
    { id: 'ai_q2', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'The trachea has rings of cartilage but the alveoli do not. Suggest why.',
      options: [o('The trachea must stay open for air to flow; the alveoli need very thin walls for diffusion', 1, 'Correct.'), o('Cartilage helps gas exchange', 0, 'Cartilage would make the barrier thicker.'),
        o('The alveoli contain more cartilage than the trachea', 0, 'Alveoli have no cartilage.'), o('Cartilage traps dust', 0, 'Mucus traps dust.')] },
    { id: 'ai_q3', type: 'short', ao: 'AO1', marks: 2, cmd: 'Describe', prompt: 'Supporting (AQA 4.3.1.6): describe how the trachea and bronchi help to stop pathogens reaching the lungs. (2 marks)',
      points: ['Mucus (made by cells in the lining) traps pathogens / dust', 'Cilia move (beat to sweep) the mucus up to the throat, where it is swallowed'] }
  ],
  cp_alv: [
    { id: 'al_q1', type: 'match', ao: 'AO1', marks: 3, prompt: 'Match each feature of the alveoli to how it makes gas exchange efficient.',
      pairs: [{ left: 'Hundreds of millions of tiny alveoli', answer: 'Large surface area' }, { left: 'Walls one cell thick', answer: 'Short diffusion distance' }, { left: 'Dense network of capillaries', answer: 'Blood carries oxygen away, keeping the gradient steep' }],
      choices: ['Large surface area', 'Short diffusion distance', 'Blood carries oxygen away, keeping the gradient steep', 'Pumps oxygen into the blood'] },
    { id: 'al_q2', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'A person holds their breath. Why does the rate of oxygen diffusion into the blood soon fall?',
      options: [o('The oxygen concentration in the alveoli falls, so the concentration gradient is less steep', 1, 'Correct – without ventilation the gradient is not maintained.'), o('The alveolar walls get thicker', 0, 'No.'),
        o('The surface area of the alveoli increases', 0, 'No.'), o('Oxygen starts to diffuse by active transport', 0, 'Diffusion is passive.')] },
    { id: 'al_q3', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: 'MS 1c. A cube has sides of 2 cm. Calculate its surface area to volume ratio. Give your answer as a number x, where the ratio is x : 1.', answer: 3, abs: 0.01, unit: ': 1',
      solution: ['Surface area = 6 × (2 × 2) = 24 cm²', 'Volume = 2 × 2 × 2 = 8 cm³', 'Ratio = 24 ÷ 8 = 3, so 3 : 1'], alts: [{ value: 0.333, abs: 0.01, wrong: true, note: 'You divided volume by surface area. Divide the surface area by the volume.' }, { value: 24, wrong: true, note: '24 cm² is the surface area. Now divide by the volume (8 cm³).' }] },
    { id: 'al_q4', type: 'short', ao: 'AO2', marks: 3, cmd: 'Explain', prompt: 'In the lung disease emphysema (often caused by smoking), the walls between alveoli break down, so there are fewer, larger air spaces. Explain why people with emphysema become breathless during exercise. (3 marks)',
      points: ['Fewer, larger air spaces have a smaller (total) surface area', 'So less oxygen diffuses into the blood (per minute)', 'Muscles get less oxygen for (aerobic) respiration, so the person breathes faster / more deeply to compensate'] }
  ],
  cp_cross: [
    { id: 'cr_q1', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Which statement about gas exchange in the alveoli is correct?',
      options: [o('Oxygen and carbon dioxide move by diffusion, which does not need energy from respiration', 1, 'Correct.'), o('Oxygen is moved by active transport', 0, 'Gas exchange is passive diffusion.'),
        o('Carbon dioxide is pumped out of the blood', 0, 'It diffuses.'), o('Every oxygen molecule moves in the same direction', 0, 'Molecules move randomly; the NET movement is into the blood.')] },
    { id: 'cr_q2', type: 'short', ao: 'AO2', marks: 3, cmd: 'Explain', prompt: 'Explain why oxygen diffuses into the blood in the lungs, but out of the blood in a muscle. (3 marks)',
      points: ['Diffusion is the net movement from a higher to a lower concentration', 'In the lungs the oxygen concentration is higher in the alveoli than in the blood arriving', 'In the muscle the concentration is lower in the cells (oxygen is used in respiration) than in the blood'] },
    { id: 'cr_q3', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'What happens to red blood cells as they pass an alveolus?',
      options: [o('They stay in the capillary and pick up oxygen that diffuses in', 1, 'Correct.'), o('They pass into the alveolus to collect oxygen', 0, 'Cells cannot cross the barrier.'),
        o('They release oxygen into the alveolus', 0, 'That would be the wrong direction.'), o('They turn blue', 0, 'Blood is never blue; it turns from dark red to bright red.')] }
  ],
  cp_deliver: [
    { id: 'de_q1', type: 'order', ao: 'AO1', marks: 3, prompt: 'Order the route that an oxygen molecule takes from the lungs to a leg muscle.',
      items: ['Capillary around an alveolus', 'Pulmonary vein', 'Left atrium', 'Left ventricle', 'Aorta', 'Artery to the leg', 'Capillary in the muscle'] },
    { id: 'de_q2', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Which blood vessel carries DEOXYGENATED blood away from the heart?',
      options: [o('The pulmonary artery', 1, 'Correct – it takes blood from the right ventricle to the lungs.'), o('The aorta', 0, 'The aorta carries oxygenated blood.'), o('The pulmonary vein', 0, 'This carries oxygenated blood TO the heart.'), o('The vena cava', 0, 'This carries blood TO the heart.')] },
    { id: 'de_q3', type: 'match', ao: 'AO1', marks: 3, prompt: 'Match each chamber of the heart to where it pumps (or receives) blood.',
      pairs: [{ left: 'Right ventricle', answer: 'Pumps blood to the lungs' }, { left: 'Left ventricle', answer: 'Pumps blood to the rest of the body' }, { left: 'Left atrium', answer: 'Receives blood from the lungs' }],
      choices: ['Pumps blood to the lungs', 'Pumps blood to the rest of the body', 'Receives blood from the lungs', 'Receives blood from the stomach'] },
    { id: 'de_q4', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'Why are substances exchanged with the muscle cells in the capillaries, not in the arteries?',
      options: [o('Capillary walls are one cell thick, giving a short diffusion distance', 1, 'Correct.'), o('Arteries carry no oxygen', 0, 'Arteries carry oxygenated blood.'), o('Capillaries pump blood', 0, 'The heart pumps blood.'), o('Arteries are too slow', 0, 'Their thick walls are the reason.')] },
    { id: 'de_q5', type: 'match', ao: 'AO1', marks: 3, prompt: 'Match each substance to how it is carried in the blood.',
      pairs: [{ left: 'Oxygen', answer: 'By red blood cells (haemoglobin)' }, { left: 'Glucose', answer: 'Dissolved in the plasma' }, { left: 'Carbon dioxide', answer: 'Mainly in the plasma' }],
      choices: ['By red blood cells (haemoglobin)', 'Dissolved in the plasma', 'Mainly in the plasma', 'By platelets'] }
  ],
  cp_mito: [
    { id: 'mi_q1', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'In which part of a cell does aerobic respiration take place?',
      options: [o('Mitochondria', 1, 'Correct.'), o('Nucleus', 0, 'The nucleus contains genetic material.'), o('Ribosomes', 0, 'Ribosomes make proteins.'), o('Cell membrane', 0, 'The membrane controls what enters and leaves.')] },
    { id: 'mi_q2', type: 'match', ao: 'AO1', marks: 2, prompt: 'Complete the word equation for aerobic respiration:  glucose + ____ → ____ + water',
      pairs: [{ left: 'First gap (a reactant)', answer: 'oxygen' }, { left: 'Second gap (a product)', answer: 'carbon dioxide' }],
      choices: ['oxygen', 'carbon dioxide', 'lactic acid', 'ethanol', 'nitrogen'] },
    { id: 'mi_q3', type: 'short', ao: 'AO1', marks: 3, cmd: 'Give', prompt: 'Give THREE ways in which organisms use the energy transferred by respiration. (3 marks)',
      points: ['Chemical reactions to build larger molecules (e.g. proteins from amino acids)', 'Movement (muscle contraction)', 'Keeping warm'] },
    { id: 'mi_q4', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'Which statement about aerobic respiration is correct?',
      options: [o('It is exothermic: energy is transferred from glucose, and atoms are rearranged into carbon dioxide and water', 1, 'Correct.'), o('Oxygen is converted into energy', 0, 'Oxygen reacts with glucose and ends up in water.'),
        o('Energy is created from glucose', 0, 'Energy cannot be created; it is transferred.'), o('The carbon dioxide comes from the oxygen breathed in', 0, 'Its carbon comes from glucose.')] },
    { id: 'an_q1', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Where in a muscle cell does anaerobic respiration happen?',
      options: [o('In the cytoplasm', 1, 'Correct.'), o('In the mitochondria', 0, 'Anaerobic respiration happens in the cytoplasm.'), o('In the nucleus', 0, 'No.'), o('In the capillaries', 0, 'Capillaries are blood vessels.')] },
    { id: 'an_q2', type: 'match', ao: 'AO1', marks: 3, prompt: 'Compare aerobic respiration with anaerobic respiration in muscle.',
      pairs: [{ left: 'Needs oxygen?', answer: 'Aerobic only' }, { left: 'Makes carbon dioxide?', answer: 'Aerobic only ' }, { left: 'Energy transferred per glucose', answer: 'Much more in aerobic' }],
      choices: ['Aerobic only', 'Aerobic only ', 'Much more in aerobic', 'Anaerobic only', 'The same in both'] },
    { id: 'an_q3', type: 'match', ao: 'AO1', marks: 3, prompt: 'Match each situation to the products of respiration.',
      pairs: [{ left: 'Human muscle, short of oxygen', answer: 'Lactic acid' }, { left: 'Yeast in bread dough, no oxygen', answer: 'Ethanol and carbon dioxide' }, { left: 'Any cell with enough oxygen', answer: 'Carbon dioxide and water' }],
      choices: ['Lactic acid', 'Ethanol and carbon dioxide', 'Carbon dioxide and water', 'Glucose and oxygen'] },
    { id: 'an_q4', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'Why does bread dough rise in a warm place?',
      options: [o('Yeast respires anaerobically (ferments) and produces carbon dioxide gas', 1, 'Correct.'), o('The ethanol expands', 0, 'Carbon dioxide gas makes it rise.'), o('Yeast produces oxygen', 0, 'No.'), o('The flour reacts with water', 0, 'No.')] }
  ],
  cp_lab: [
    { id: 'ex_q1', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', figure: EXERCISE_TABLE_HTML(), prompt: `MS 1c. Use the table. Calculate the percentage increase in heart rate from rest to vigorous exercise.`, answer: +pct(EX.rest.hr, EX.vigorous.hr).toFixed(1), abs: 0.6, unit: '%',
      solution: [`Increase = ${EX.vigorous.hr} − ${EX.rest.hr} = ${EX.vigorous.hr - EX.rest.hr} beats/min`, `% increase = ${EX.vigorous.hr - EX.rest.hr} ÷ ${EX.rest.hr} × 100 = ${pct(EX.rest.hr, EX.vigorous.hr).toFixed(0)} %`],
      alts: [{ value: +(EX.vigorous.hr / EX.rest.hr * 100).toFixed(1), abs: 0.6, wrong: true, note: 'That is the new value as a percentage of the old one. Subtract 100 % (or divide the INCREASE by the resting value).' }] },
    { id: 'ex_q2', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', figure: EXERCISE_TABLE_HTML(), prompt: 'MS 1a. The volume of air breathed per minute = breathing rate × breath volume. Calculate it for moderate exercise, in dm³ per minute.', answer: +(EX.moderate.br * EX.moderate.tv).toFixed(1), abs: 0.06, unit: 'dm³/min',
      solution: [`${EX.moderate.br} breaths/min × ${EX.moderate.tv} dm³ = ${(EX.moderate.br * EX.moderate.tv).toFixed(1)} dm³/min`] },
    { id: 'ex_q3', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'During a sprint, a runner’s muscles produce lactic acid. Which statement is correct?',
      options: [o('Aerobic respiration continues, but not enough oxygen is supplied, so anaerobic respiration is added', 1, 'Correct.'), o('Aerobic respiration stops completely', 0, 'It continues at its maximum rate.'),
        o('The muscles stop needing oxygen', 0, 'They need more.'), o('The muscles make ethanol', 0, 'Human muscle makes lactic acid.')] },
    { id: 'ex_q4', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'What happens to muscles during long periods of vigorous activity?',
      options: [o('They become fatigued and stop contracting efficiently', 1, 'Correct.'), o('They stop respiring', 0, 'Respiration continues.'), o('They make more oxygen', 0, 'Muscles do not make oxygen.'), o('They contract more strongly', 0, 'Fatigued muscles contract less efficiently.')] },
    { id: 'ex_q5', type: 'short', ao: 'AO1', marks: 3, cmd: 'Explain', prompt: 'Higher Tier: after a race, a runner continues to breathe deeply for several minutes. Explain why. (3 marks)',
      points: ['Lactic acid built up (from anaerobic respiration) – an oxygen debt', 'Extra oxygen is needed to react with the lactic acid and remove it from the cells', 'Blood carries lactic acid to the liver, where it is converted back into glucose'] }
  ]
};

// ------------------------------------------------------------------------------------------------ exchange-surfaces comparison
// asked in the comparison tool (ui/investigations.js); classified in curriculum.js
export const EXCHANGE_QUESTIONS = [
  { id: 'xs_q1', type: 'match', ao: 'AO1', marks: 4, prompt: 'Match each exchange surface to the main feature that gives it a large surface area.',
    pairs: [{ left: 'Lungs', answer: 'Millions of alveoli' }, { left: 'Small intestine', answer: 'Villi (and microvilli)' }, { left: 'Fish gills', answer: 'Many thin filaments with lamellae' }, { left: 'Plant roots', answer: 'Root hair cells' }],
    choices: ['Millions of alveoli', 'Villi (and microvilli)', 'Many thin filaments with lamellae', 'Root hair cells', 'Thick cuticle'] },
  { id: 'xs_q2', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'Which feature do the alveoli, villi and gill lamellae ALL share?',
    options: [o('A thin surface and a rich blood supply', 1, 'Correct.'), o('They are all ventilated with air', 0, 'Gills are ventilated with water; villi are not ventilated.'), o('They all contain chloroplasts', 0, 'No.'), o('They all use active transport only', 0, 'Gases cross by diffusion.')] },
  { id: 'xs_q3', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'Why does a single-celled organism NOT need lungs or gills?',
    options: [o('It has a large surface area to volume ratio, so diffusion across its surface is enough', 1, 'Correct.'), o('It does not respire', 0, 'All living cells respire.'), o('It has a small surface area to volume ratio', 0, 'Small organisms have a LARGE ratio.'), o('It makes its own oxygen', 0, 'Not all of them photosynthesise.')] }
];

// ------------------------------------------------------------------------------------------------ six-mark questions
const SIX_ALV = {
  id: 'x6_alv', type: 'extended', ao: 'AO1', marks: 6, cmd: 'Explain',
  prompt: 'Explain how the structure of the lungs and the alveoli is adapted for efficient gas exchange. (6 marks)',
  points: [
    'Millions of alveoli give a very large surface area (about 70 m²)', 'Alveolar walls (and capillary walls) are very thin / one cell thick, so the diffusion distance is short',
    'A dense network of capillaries around each alveolus; blood flow carries oxygen away and brings carbon dioxide', 'This maintains a steep concentration gradient for both gases',
    'Ventilation (breathing) brings fresh air, keeping oxygen high and carbon dioxide low in the alveoli', 'Moist lining: gases dissolve before diffusing',
    'Oxygen diffuses from the alveoli into the blood; carbon dioxide diffuses from the blood into the alveoli', 'Trachea and bronchi (with cartilage) carry air to the alveoli'
  ],
  levels: [
    { level: 3, marks: '5–6', desc: 'Several adaptations (surface area, thin walls, blood supply, ventilation), EACH linked to how it increases the rate of diffusion, with correct directions of oxygen and carbon dioxide.' },
    { level: 2, marks: '3–4', desc: 'Some adaptations with some explanation of how they help diffusion. Explanations may be incomplete.' },
    { level: 1, marks: '1–2', desc: 'Simple statements of features (e.g. “thin walls”, “lots of alveoli”) with little explanation.' },
    { level: 0, marks: '0', desc: 'No relevant content.' }
  ],
  model: 'The lungs contain hundreds of millions of tiny alveoli, which give a very large surface area, so many molecules can diffuse at the same time. The walls of the alveoli and the capillaries are only one cell thick, so the diffusion distance between the air and the blood is very short and diffusion is fast. Each alveolus is surrounded by a dense network of capillaries. The flowing blood carries oxygen away as soon as it diffuses in and brings more carbon dioxide, so a steep concentration gradient is maintained. Breathing ventilates the alveoli: fresh air keeps the oxygen concentration high and removes carbon dioxide, which also keeps the gradients steep. Oxygen diffuses from the alveoli into the blood, and carbon dioxide diffuses from the blood into the alveoli, each down its own concentration gradient.',
  misconceptions: ['Saying the walls are “thin” without saying this gives a SHORT DIFFUSION DISTANCE.', 'Saying “large surface area” without linking it to MORE diffusion.', 'Saying gases move by active transport.', 'Saying red blood cells enter the alveoli.', 'Saying the blood supply “brings oxygen” to the lungs – it carries oxygen AWAY.'],
  chains: [['Alveoli have thin walls.', 'Alveoli have walls one cell thick, so oxygen has only a short distance to diffuse into the blood, so diffusion is faster.'],
    ['There are lots of capillaries.', 'A dense capillary network with flowing blood keeps carrying oxygen away, which maintains a steep concentration gradient between the air and the blood.']],
  tip: 'For each feature use: feature → what it does (area / distance / gradient) → so diffusion is faster.'
};
const SIX_EXERCISE = {
  id: 'x6_exercise', type: 'extended', ao: 'AO2', marks: 6, cmd: 'Explain', figure: EXERCISE_TABLE_HTML(),
  prompt: 'Use the table and your own knowledge. Explain why heart rate, breathing rate and breath volume change during exercise, and what happens in the muscles during VIGOROUS exercise. (6 marks)',
  points: [
    `Heart rate rises (${EX.rest.hr} → ${EX.vigorous.hr} beats/min), breathing rate rises (${EX.rest.br} → ${EX.vigorous.br}) and breath volume rises (${EX.rest.tv} → ${EX.vigorous.tv} dm³)`, 'Muscles contract more, so they need more energy and respire faster',
    'More oxygen is needed (and more glucose); more carbon dioxide is produced and must be removed', 'Faster, deeper breathing brings more oxygen into the blood and removes carbon dioxide from it',
    'Faster heart rate supplies the muscles with more oxygenated blood (and glucose) and removes CO₂ faster', 'In vigorous exercise oxygen supply cannot meet demand, so anaerobic respiration also happens',
    'Glucose → lactic acid; much less energy per glucose (incomplete oxidation)', 'Lactic acid builds up: oxygen debt; muscles can become fatigued'
  ],
  levels: [
    { level: 3, marks: '5–6', desc: 'Uses data from the table. Clear explanation linking increased respiration in muscles to the need for more oxygen delivery and carbon dioxide removal, AND explains anaerobic respiration and lactic acid in vigorous exercise.' },
    { level: 2, marks: '3–4', desc: 'Describes the changes (possibly with some data) and gives some explanation, OR explains anaerobic respiration with limited explanation of the other changes.' },
    { level: 1, marks: '1–2', desc: 'Simple descriptions of the changes, e.g. “heart rate goes up”, with little or no explanation.' },
    { level: 0, marks: '0', desc: 'No relevant content.' }
  ],
  model: `The table shows that heart rate rises from ${EX.rest.hr} to ${EX.vigorous.hr} beats per minute, breathing rate from ${EX.rest.br} to ${EX.vigorous.br} breaths per minute and breath volume from ${EX.rest.tv} to ${EX.vigorous.tv} dm³. During exercise the muscles contract more, so they need more energy and their cells respire faster. They need more oxygen and glucose, and they produce more carbon dioxide. Breathing faster and more deeply brings more oxygen into the lungs, so more diffuses into the blood, and removes the extra carbon dioxide. The faster heart rate pumps more oxygenated blood to the muscles each minute. During vigorous exercise, the supply of oxygen cannot meet the demand, so the muscles also respire anaerobically. Glucose is converted to lactic acid, which transfers much less energy per glucose. Lactic acid builds up, creating an oxygen debt, and the muscles may become fatigued.`,
  misconceptions: ['Saying the heart beats faster “to make more oxygen”.', 'Saying “more energy is made” – energy is transferred, not made.', 'Saying aerobic respiration stops during vigorous exercise.', 'Saying anaerobic respiration in muscles makes ethanol or carbon dioxide.', 'Describing the data without explaining it.'],
  chains: [['The heart beats faster.', 'The heart beats faster so more oxygenated blood reaches the muscles each minute, supplying the oxygen needed for faster aerobic respiration.'],
    ['Muscles make lactic acid.', 'When the oxygen supply cannot meet demand, the muscles also respire anaerobically; glucose is only partly broken down to lactic acid, which builds up.']],
  tip: 'Describe (with numbers from the table) → explain (more respiration → more O₂ needed, more CO₂ removed) → vigorous: anaerobic → lactic acid → oxygen debt.'
};
const SIX_COMPARE = {
  id: 'x6_compare', type: 'extended', ao: 'AO1', marks: 6, cmd: 'Compare',
  prompt: 'Compare aerobic respiration in human muscle cells with anaerobic respiration in human muscle cells and in yeast. (6 marks)',
  points: [
    'Aerobic needs oxygen; anaerobic does not', 'Aerobic: glucose + oxygen → carbon dioxide + water', 'Anaerobic in muscle: glucose → lactic acid (no carbon dioxide)', 'Anaerobic in yeast (fermentation): glucose → ethanol + carbon dioxide',
    'Aerobic transfers much more energy per glucose; anaerobic much less, because oxidation of glucose is incomplete', 'Aerobic happens (mostly) in mitochondria; anaerobic in the cytoplasm',
    'Both use glucose and are exothermic (transfer energy)', 'Muscle: anaerobic happens when oxygen is insufficient (vigorous exercise) and causes an oxygen debt; yeast fermentation used for bread and alcoholic drinks'
  ],
  levels: [
    { level: 3, marks: '5–6', desc: 'A clear comparison covering oxygen use, products of ALL three, the difference in energy transferred (with reason), and at least one similarity or location. Uses comparative language throughout.' },
    { level: 2, marks: '3–4', desc: 'Correct products for at least two types, with some direct comparison (e.g. oxygen use or energy).' },
    { level: 1, marks: '1–2', desc: 'Some correct statements about one type of respiration, with little comparison.' },
    { level: 0, marks: '0', desc: 'No relevant content.' }
  ],
  model: 'Both aerobic and anaerobic respiration use glucose and transfer energy, so both are exothermic. Aerobic respiration needs oxygen, but anaerobic respiration does not. In aerobic respiration glucose reacts with oxygen to form carbon dioxide and water, mostly in the mitochondria. In anaerobic respiration in muscle cells, glucose is converted to lactic acid in the cytoplasm and no carbon dioxide is made. In yeast, anaerobic respiration (fermentation) converts glucose into ethanol and carbon dioxide. Aerobic respiration transfers much more energy per glucose molecule than anaerobic respiration, because in anaerobic respiration the oxidation of glucose is incomplete. In muscles, anaerobic respiration only happens when not enough oxygen is supplied, and the lactic acid builds up to create an oxygen debt; fermentation in yeast is used to make bread and alcoholic drinks.',
  misconceptions: ['Saying anaerobic respiration transfers NO energy.', 'Saying muscle cells make ethanol, or that yeast makes lactic acid.', 'Writing separate descriptions without comparing (“whereas”, “but”, “both”).', 'Saying anaerobic respiration makes carbon dioxide in muscles.', 'Saying anaerobic respiration happens in mitochondria.'],
  chains: [['Anaerobic makes less energy.', 'Anaerobic respiration transfers much less energy per glucose than aerobic, because glucose is only partly oxidised – lactic acid still contains chemical energy.'],
    ['Yeast makes alcohol.', 'Whereas muscle cells make only lactic acid, yeast cells make ethanol and carbon dioxide; the carbon dioxide makes bread rise.']],
  tip: 'Compare = similarities AND differences, in the same sentence: oxygen? products? energy? where? when?'
};
// a small fictional class data set for the analysis question, with one anomaly (D). Every value is a multiple of 4,
// because each pulse was counted for 15 s and multiplied by 4.
const ANALYSE_TABLE = tableHTML(['Student', 'Resting pulse (beats/min)', 'Pulse after 2 min of step-ups (beats/min)', 'Pulse 3 min after stopping (beats/min)'],
  [['A', 68, 128, 84], ['B', 76, 136, 92], ['C', 60, 112, 72], ['D', 72, 76, 72], ['E', 80, 148, 100]], 'Fictional class results');
const SIX_ANALYSE = {
  id: 'x6_analyse', type: 'extended', ao: 'AO3', marks: 6, cmd: 'Evaluate', figure: ANALYSE_TABLE,
  prompt: 'A class investigated the effect of exercise on pulse rate. Each student measured their pulse by counting beats for 15 seconds and multiplying by 4. The table shows their results. Analyse the results and evaluate the method. Suggest improvements. (6 marks)',
  points: [
    'Pattern: pulse rate increased during exercise for most students (e.g. A 68 → 128) and fell again after stopping, but not fully back to resting after 3 minutes', 'Explanation: muscles respiring faster need more oxygen and glucose; more CO₂ to remove',
    'Student D is anomalous (pulse barely changed) – probably did not exercise properly or miscounted; it should be checked / repeated and not used in a mean',
    'Students differ in resting pulse and fitness (e.g. C lowest rise), so compare CHANGES not raw values', 'Counting for 15 s and × 4 multiplies any counting error by 4 – count for 60 s or use a pulse monitor',
    'Control variables: same step height, rate (metronome) and duration; same time to sit before resting reading', 'Repeat measurements and calculate a mean to improve repeatability',
    'Recovery not complete after 3 min: measure until the pulse returns to resting, at regular intervals'
  ],
  levels: [
    { level: 3, marks: '5–6', desc: 'Describes the pattern with data, identifies the anomaly and handles it correctly, evaluates the method (accuracy of counting, control variables, repeats) and gives specific, justified improvements.' },
    { level: 2, marks: '3–4', desc: 'Describes the pattern and makes some valid evaluation points OR improvements, with limited justification.' },
    { level: 1, marks: '1–2', desc: 'Simple description of the results or a general improvement such as “do it again”.' },
    { level: 0, marks: '0', desc: 'No relevant content.' }
  ],
  model: 'For most students pulse rate rose a lot during exercise – for example student A from 68 to 128 beats per minute – because their muscles were respiring faster and needed more oxygen. Three minutes after stopping, every student except D had a lower pulse, but still above their resting value (A: 84), so recovery was not complete. Student D’s result is anomalous: their pulse hardly changed, so they probably did not exercise properly or counted wrongly; this result should be repeated and left out of any mean. The students had different resting pulse rates, so it is better to compare the increase for each student. Counting for only 15 seconds and multiplying by 4 means a miscount of one beat gives an error of 4 beats per minute; counting for a full minute or using a pulse monitor would be more accurate. The step height, stepping rate and duration should be controlled, for example using a metronome. Each student should repeat the test and calculate a mean, and the pulse should be measured every minute until it returns to resting.',
  misconceptions: ['Saying “the results are wrong” without identifying WHICH result is anomalous and why.', 'Suggesting “do it again” without saying how it improves the investigation.', 'Ignoring that students start at different resting rates.', 'Saying a pulse monitor makes the results “more fair” – it makes them more accurate.', 'Saying the pulse fell because the muscles stopped respiring.'],
  chains: [['Do more repeats.', 'Repeat each measurement and calculate a mean, so any random counting errors have less effect and anomalies can be spotted.'],
    ['D is an anomaly.', 'Student D’s pulse barely rose, which does not fit the pattern of the others; they may not have exercised at the same intensity, so their result should be checked and excluded from a mean.']],
  tip: 'Analyse (pattern + data + anomaly) → evaluate (what limits accuracy and validity) → improve (specific changes, each with a reason).'
};

const LACT = LACTATE_SVG();

export const EXAM = [
  { title: 'A. Multiple choice', questions: [
    { id: 'xa1', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Which structures are found inside the lungs?', options: [o('Bronchi, bronchioles and alveoli', 1, 'Correct. (The trachea leads to the lungs but is outside them.)'), o('Oesophagus, alveoli and villi', 0, 'The oesophagus and villi belong to the digestive system.'), o('Nephrons and alveoli', 0, 'Nephrons are in the kidneys.'), o('Atria and ventricles', 0, 'These are in the heart.')] },
    { id: 'xa2', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Which process transfers energy from glucose in every living cell?', options: [o('Respiration', 1, 'Correct.'), o('Breathing', 0, 'Breathing moves air.'), o('Gas exchange', 0, 'Gas exchange is diffusion of gases in the lungs.'), o('Circulation', 0, 'Circulation transports substances.')] },
    { id: 'xa3', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'How does oxygen move from the alveoli into the blood?', options: [o('By diffusion', 1, 'Correct.'), o('By active transport', 0, 'No energy is needed.'), o('By osmosis', 0, 'Osmosis is the movement of water.'), o('It is pumped by the heart', 0, 'The heart pumps the blood, but oxygen crosses the alveolus and capillary walls by diffusion.')] },
    { id: 'xa4', type: 'mcq', ao: 'AO2', marks: 1, figure: AIR_BAR_SVG(), prompt: 'Use the bar chart. By how many percentage points does the oxygen content fall between inhaled and exhaled air?', options: [o('5', 1, 'Correct: 21 − 16 = 5.'), o('21', 0, 'That is the inhaled value.'), o('16', 0, 'That is the exhaled value.'), o('4', 0, 'That is the carbon dioxide in exhaled air.')] },
    { id: 'xa5', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Which word equation shows aerobic respiration?', options: [o('glucose + oxygen → carbon dioxide + water', 1, 'Correct.'), o('glucose → lactic acid', 0, 'Anaerobic in muscle.'), o('glucose → ethanol + carbon dioxide', 0, 'Fermentation.'), o('carbon dioxide + water → glucose + oxygen', 0, 'Photosynthesis.')] },
    { id: 'xa6', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Respiration is described as exothermic. What does this mean?', options: [o('It transfers energy to the surroundings', 1, 'Correct.'), o('It takes in energy from the surroundings', 0, 'That is endothermic.'), o('It creates energy', 0, 'Energy cannot be created.'), o('It only happens when it is warm', 0, 'Exothermic is about energy being transferred, not about temperature: respiration happens all the time in living cells.')] },
    { id: 'xa7', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'What is anaerobic respiration in yeast called?', options: [o('Fermentation', 1, 'Correct.'), o('Ventilation', 0, 'Ventilation is breathing.'), o('Photosynthesis', 0, 'Photosynthesis makes glucose; it is not a type of respiration.'), o('Oxygen debt', 0, 'Oxygen debt follows anaerobic respiration in muscles.')] },
    { id: 'xa8', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Which part of the blood carries oxygen?', options: [o('Red blood cells', 1, 'Correct.'), o('Plasma only', 0, 'Plasma carries carbon dioxide and glucose.'), o('White blood cells', 0, 'They defend against pathogens.'), o('Platelets', 0, 'Platelets help clotting.')] },
    { id: 'xa9', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'Fish gills, the small intestine and the lungs are all exchange surfaces. Which feature is NOT shared by all three?', options: [o('Being ventilated with air', 1, 'Correct – gills are ventilated with water and the intestine is not ventilated.'), o('A large surface area', 0, 'All three have this.'), o('A thin exchange surface', 0, 'All three have this.'), o('A good blood supply', 0, 'All three have this.')] }
  ] },
  { title: 'B. Data and calculations', questions: [
    { id: 'xb1', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', figure: EXERCISE_TABLE_HTML(), prompt: 'MS 1c. Calculate the percentage increase in breathing rate from rest to moderate exercise. Give your answer to the nearest whole number.', answer: Math.round(pct(EX.rest.br, EX.moderate.br)), abs: 0.6, unit: '%',
      solution: [`Increase = ${EX.moderate.br} − ${EX.rest.br} = ${EX.moderate.br - EX.rest.br}`, `${EX.moderate.br - EX.rest.br} ÷ ${EX.rest.br} × 100 = ${pct(EX.rest.br, EX.moderate.br).toFixed(1)} ≈ ${Math.round(pct(EX.rest.br, EX.moderate.br))} %`] },
    { id: 'xb2', type: 'calc', ao: 'AO2', marks: 3, cmd: 'Calculate', prompt: 'MS 1c. A 4 cm cube is cut into 64 cubes of side 1 cm. The total volume is unchanged. How many times larger is the TOTAL surface area of the 64 small cubes than the surface area of the large cube?', answer: 4, abs: 0.01, unit: 'times',
      solution: ['Large cube: 6 × 4 × 4 = 96 cm²', 'Small cubes: 64 × (6 × 1 × 1) = 384 cm²', '384 ÷ 96 = 4 times larger – the same idea as dividing the lungs into millions of tiny alveoli'], alts: [{ value: 0.25, wrong: true, note: 'Divide the SMALL cubes’ total area by the large cube’s area.' }] },
    { id: 'xb3', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', figure: YEAST_TABLE_HTML(), prompt: 'MS 1a. Calculate the mean rate of carbon dioxide production at 35 °C, in cm³ per minute.', answer: +(yeastData().find(r => r.T === 35).co2 / 10).toFixed(2), abs: 0.06, unit: 'cm³/min',
      solution: [`${yeastData().find(r => r.T === 35).co2} cm³ ÷ 10 min = ${(yeastData().find(r => r.T === 35).co2 / 10).toFixed(1)} cm³/min`] },
    { id: 'xb4', type: 'calc', ao: 'AO2', marks: 1, cmd: 'Identify', figure: LACT, prompt: 'MS 4a. Use the graph. What is the highest concentration of lactic acid in the blood, in mmol/dm³?', answer: 4.4, abs: 0.25, unit: 'mmol/dm³',
      solution: ['Find the peak of the line (at the end of the exercise, 6 minutes).', 'Read across to the y-axis: about 4.4 mmol/dm³.'] },
    { id: 'xb5', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', figure: EXERCISE_TABLE_HTML(), prompt: 'MS 1a. Volume of air breathed per minute = breathing rate × breath volume. How many times more air per minute does the participant breathe in vigorous exercise than at rest?', answer: +((EX.vigorous.br * EX.vigorous.tv) / (EX.rest.br * EX.rest.tv)).toFixed(1), abs: 0.06, unit: 'times',
      solution: [`Rest: ${EX.rest.br} × ${EX.rest.tv} = ${(EX.rest.br * EX.rest.tv).toFixed(1)} dm³/min`, `Vigorous: ${EX.vigorous.br} × ${EX.vigorous.tv} = ${(EX.vigorous.br * EX.vigorous.tv).toFixed(1)} dm³/min`, `${(EX.vigorous.br * EX.vigorous.tv).toFixed(1)} ÷ ${(EX.rest.br * EX.rest.tv).toFixed(1)} = ${((EX.vigorous.br * EX.vigorous.tv) / (EX.rest.br * EX.rest.tv)).toFixed(0)} times`] },
    { id: 'xb6', type: 'short', ao: 'AO2', marks: 3, cmd: 'Explain', figure: LACT, prompt: 'Higher Tier: use the graph. Explain why the concentration of lactic acid falls after the exercise ends, and why the person keeps breathing faster than at rest. (3 marks)',
      points: ['After exercise there is an oxygen debt: extra oxygen is needed to react with the accumulated lactic acid', 'Blood carries lactic acid from the muscles to the liver, where it is converted back into glucose – so the concentration falls', 'Faster / deeper breathing supplies this extra oxygen until the lactic acid is removed'] }
  ] },
  { title: 'C. Sequencing and explaining', questions: [
    { id: 'xc1', type: 'order', ao: 'AO1', marks: 3, prompt: 'Order the journey of a carbon dioxide molecule from a muscle cell to the air.',
      items: ['Made by respiration in a mitochondrion', 'Diffuses out of the muscle cell into the blood plasma', 'Carried in a vein to the vena cava', 'Right atrium, then right ventricle', 'Pulmonary artery to the lungs', 'Diffuses into an alveolus and is breathed out'] },
    { id: 'xc2', type: 'short', ao: 'AO2', marks: 3, cmd: 'Explain', prompt: 'Explain why a person’s breathing rate increases when they start to run. (3 marks)',
      points: ['Muscles contract more so they respire faster / need more energy', 'They need more oxygen (for aerobic respiration) and produce more carbon dioxide', 'Faster breathing takes more oxygen into the blood and removes carbon dioxide faster'] },
    { id: 'xc3', type: 'order', ao: 'AO1', marks: 2, prompt: 'WS 2.2. Order the steps of an investigation into the effect of exercise on breathing rate.',
      items: ['Sit still for 5 minutes, then count breaths for 1 minute (resting rate)', 'Do step-ups at a fixed rate (metronome) for 3 minutes', 'Immediately count breaths for 1 minute', 'Count breaths every minute until the rate returns to resting', 'Repeat and calculate a mean'] }
  ] },
  { title: 'D. Six-mark questions', questions: [SIX_ALV, SIX_EXERCISE, SIX_COMPARE, SIX_ANALYSE] },
  // V1.1: genuine AO3 items (analyse data, evaluate a conclusion, improve a method) so the paper is about 40/40/20 AO1/AO2/AO3
  { title: 'E. Evaluating evidence', questions: [
    { id: 'xe1', type: 'short', ao: 'AO3', marks: 2, cmd: 'Evaluate', figure: EXERCISE_TABLE_HTML(), prompt: `WS 3.5. A student concludes: “During exercise, breathing rate and heart rate rise by the same proportion.” Use the data to evaluate this conclusion. (2 marks)`,
      points: [`Heart rate rises from ${EX.rest.hr} to ${EX.vigorous.hr} beats per minute: about ${(EX.vigorous.hr / EX.rest.hr).toFixed(1)} times`, `Breathing rate rises from ${EX.rest.br} to ${EX.vigorous.br} breaths per minute: about ${(EX.vigorous.br / EX.rest.br).toFixed(1)} times – a larger proportion, so the conclusion is not supported (and the data come from one person)`] },
    { id: 'xe2', type: 'short', ao: 'AO3', marks: 2, cmd: 'Suggest', figure: tableHTML(['Temperature (°C)', 'Volume of CO₂ in 10 minutes (cm³)'], yeastData().map(r => [r.T, r.co2]), 'One student’s results (one trial at each temperature)'), prompt: 'WS 2.3. The student measured the carbon dioxide produced once at each temperature and concluded that the optimum temperature for yeast respiration is 35 °C. Suggest two improvements that would make this conclusion more valid. (2 marks)',
      points: ['Repeat each temperature (at least three times) and calculate a mean; identify and re-test anomalous results', 'Test more temperatures between 30 °C and 40 °C (smaller intervals) to locate the optimum more precisely; keep the yeast mass and glucose concentration the same'] },
    { id: 'xe3', type: 'mcq', ao: 'AO3', marks: 1, figure: LACT, prompt: 'The graph shows blood lactic acid for ONE person during and after exercise. Which is the best evaluation of the evidence?', options: [
      o('It shows a clear pattern for this person, but more people should be tested before drawing a general conclusion', 1, 'Correct: one person is a small sample.'),
      o('It proves that everyone makes the same amount of lactic acid', 0, 'One person cannot show that; people differ.'),
      o('It is invalid because lactic acid cannot be measured in blood', 0, 'Blood lactic acid can be measured.'),
      o('It shows that lactic acid causes faster breathing in all animals', 0, 'The data are from one human only.')] }
  ] }
];

export const ALL_QUESTIONS = () => [...Object.values(CHALLENGES).flat(), ...EXCHANGE_QUESTIONS, ...EXAM.flatMap(s => s.questions)];
export { barChartSVG };
