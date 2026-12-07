// Expedition route. Every stop is a viewpoint in an environment.
// level: biological scale shown (room / body / organ / tissue / cell / organelle / molecular).
// path: the gas being followed – 'o2' (oxygen pathway) or 'co2' (carbon dioxide pathway) – or null.
// twin: the stop on the OTHER pathway at the same place (used by “Switch pathway”). Both pathways always follow the
// real route through the circulation (never a shortcut from the lungs to the muscle).
export const STOPS = [
  // 1 breath
  { id: 't_body', env: 'torso', name: 'The breathing system', level: 'body', subject: 'resp', path: 'o2' },
  { id: 't_head', env: 'torso', name: 'Nose, mouth and throat', level: 'body', subject: 'resp', path: 'o2' },
  { id: 't_lungs', env: 'torso', name: 'The lungs (isolated)', level: 'organ', subject: 'resp', path: null },
  { id: 't_three', env: 'torso', name: 'Breathing, gas exchange, respiration', level: 'body', subject: 'resp', path: null },
  // 2 mechanics (KS3 / supporting)
  { id: 'm_inhale', env: 'torso', name: 'Breathing in', level: 'body', subject: 'resp', path: null },
  { id: 'm_exhale', env: 'torso', name: 'Breathing out', level: 'body', subject: 'resp', path: null },
  { id: 'm_exercise', env: 'torso', name: 'Breathing during exercise', level: 'body', subject: 'resp', path: null },
  // 3 airways
  { id: 'a_trachea', env: 'airways', name: 'The trachea', level: 'organ', subject: 'resp', path: 'o2' },
  { id: 'e_cilia', env: 'epithelium', name: 'The airway lining: cilia', level: 'cell', subject: 'resp', path: null },
  { id: 'e_clear', env: 'epithelium', name: 'Clearing mucus', level: 'cell', subject: 'resp', path: null },
  { id: 'a_bronchi', env: 'airways', name: 'The bronchi', level: 'organ', subject: 'resp', path: 'o2' },
  { id: 'a_bronchiole', env: 'airways', name: 'Bronchioles', level: 'tissue', subject: 'resp', path: 'o2' },
  { id: 'a_terminal', env: 'airways', name: 'The end of the airways', level: 'tissue', subject: 'resp', path: 'o2' },
  // 4 alveoli
  { id: 'al_duct', env: 'alveoli', name: 'A cluster of alveoli', level: 'tissue', subject: 'resp', path: 'o2' },
  { id: 'al_inside', env: 'alveoli', name: 'Inside an alveolus', level: 'tissue', subject: 'resp', path: 'o2' },
  { id: 'al_net', env: 'alveoli', name: 'The capillary network', level: 'tissue', subject: 'resp', path: 'o2' },
  { id: 'al_section', env: 'alveoli', name: 'The alveolar wall, magnified', level: 'cell', subject: 'resp', path: null },
  // 5 crossing the barrier
  { id: 'br_layers', env: 'barrier', name: 'The gas exchange barrier', level: 'cell', subject: 'resp', path: null },
  { id: 'br_o2', env: 'barrier', name: 'Oxygen diffuses into the blood', level: 'molecular', subject: 'resp', path: 'o2', twin: 'br_co2' },
  { id: 'br_co2', env: 'barrier', name: 'Carbon dioxide diffuses out', level: 'molecular', subject: 'resp', path: 'co2', twin: 'br_o2' },
  { id: 'br_hb', env: 'barrier', name: 'Haemoglobin picks up oxygen', level: 'molecular', subject: 'resp', path: 'o2' },
  // 6 delivery
  { id: 'c_left', env: 'circulation', name: 'Lungs → left side of the heart', level: 'organ', subject: 'resp', path: 'o2', twin: 'c_right' },
  { id: 'c_body', env: 'circulation', name: 'The aorta to the muscles', level: 'organ', subject: 'resp', path: 'o2' },
  { id: 'mu_tissue', env: 'muscle', name: 'Capillaries between muscle fibres', level: 'tissue', subject: 'resp', path: 'o2' },
  { id: 'mu_o2', env: 'muscle', name: 'Oxygen and glucose enter the muscle', level: 'cell', subject: 'resp', path: 'o2', twin: 'mu_co2' },
  { id: 'mu_co2', env: 'muscle', name: 'Carbon dioxide leaves the muscle', level: 'cell', subject: 'resp', path: 'co2', twin: 'mu_o2' },
  { id: 'c_right', env: 'circulation', name: 'Back to the right side of the heart', level: 'organ', subject: 'resp', path: 'co2', twin: 'c_left' },
  // 7 respiration
  { id: 'mu_fibre', env: 'muscle', name: 'Inside a muscle fibre', level: 'cell', subject: 'resp', path: 'o2' },
  { id: 'mi_outer', env: 'mito', name: 'Mitochondria', level: 'organelle', subject: 'resp', path: 'o2' },
  { id: 'mi_cristae', env: 'mito', name: 'Aerobic respiration', level: 'organelle', subject: 'resp', path: 'o2' },
  { id: 'mo_equation', env: 'molecules', name: 'The balanced equation', level: 'molecular', subject: 'resp', path: null },
  { id: 'cy_muscle', env: 'anaerobic', name: 'Anaerobic respiration in muscle', level: 'cell', subject: 'resp', path: null },
  { id: 'cy_yeast', env: 'anaerobic', name: 'Fermentation in yeast', level: 'cell', subject: 'resp', path: null },
  // 8 exercise lab
  { id: 'lab_room', env: 'lab', name: 'The exercise lab', level: 'room', subject: 'lab', path: null },
  { id: 'lab_bike', env: 'lab', name: 'Vigorous exercise', level: 'room', subject: 'lab', path: null },
  { id: 'lab_recover', env: 'lab', name: 'Recovery and oxygen debt', level: 'room', subject: 'lab', path: null }
];

export const CHECKPOINTS = [
  { id: 'cp_breath', n: 1, title: 'Take a breath', area: 'Whole body', stops: ['t_body', 't_head', 't_lungs', 't_three'], spec: '4.2.2.2',
    brief: 'Follow a breath in through the nose and mouth, down the trachea and into the lungs. Explore the lungs from every side, then sort out three processes that are often confused.',
    focus: 'Breathing (ventilation), gas exchange and respiration are three DIFFERENT processes. Respiration happens in every living cell.' },
  { id: 'cp_mech', n: 2, title: 'How breathing works', area: 'Thorax', stops: ['m_inhale', 'm_exhale', 'm_exercise'], spec: 'KS3 · supporting',
    brief: 'Watch the diaphragm and the muscles between the ribs change the volume of the chest. See how the pressure changes and why air moves in and out.',
    focus: 'KS3 content: not examined in AQA GCSE Biology. Lungs do not pump air; air moves because the pressure changes. Quiet breathing out is passive.' },
  { id: 'cp_air', n: 3, title: 'The airways', area: 'Trachea → bronchioles', stops: ['a_trachea', 'e_cilia', 'e_clear', 'a_bronchi', 'a_bronchiole', 'a_terminal'], spec: '4.2.2.2 · 4.3.1.6',
    brief: 'Travel down the branching airways. Find out how cartilage keeps them open, and how the lining cleans the air you breathe in.',
    focus: 'Trachea → bronchi → bronchioles → alveoli. Cilia move mucus UP towards the throat, away from the lungs.' },
  { id: 'cp_alv', n: 4, title: 'The alveoli', area: 'Gas exchange surface', stops: ['al_duct', 'al_inside', 'al_net', 'al_section'], spec: '4.1.3.1 · 4.2.2.2',
    brief: 'The flagship stop. Explore millions of tiny air sacs packed together and wrapped in capillaries. How is this surface adapted for fast gas exchange?',
    focus: 'Large surface area, thin walls (short diffusion distance), a good blood supply and ventilation keep the gradients steep.' },
  { id: 'cp_cross', n: 5, title: 'Crossing the barrier', area: 'Alveolus → blood', stops: ['br_layers', 'br_o2', 'br_co2', 'br_hb'], spec: '4.1.3.1 · 4.2.2.3',
    brief: 'Shrink to molecular scale. Watch oxygen and carbon dioxide molecules move at random – yet overall, each gas moves one way. Then see oxygen join haemoglobin.',
    focus: 'Diffusion is passive: the NET movement is from high to low concentration. Red blood cells stay in the capillaries.' },
  { id: 'cp_deliver', n: 6, title: 'Delivery to the muscles', area: 'Heart → muscle', stops: ['c_left', 'c_body', 'mu_tissue', 'mu_o2', 'mu_co2', 'c_right'], spec: '4.2.2.2 · 4.2.2.3',
    brief: 'Ride the blood from the lungs to the heart, out through the aorta to a muscle, and back again. Watch what leaves and what enters the blood in the muscle.',
    focus: 'Lungs → pulmonary vein → left side of the heart → aorta → arteries → capillaries. Glucose travels in the plasma.' },
  { id: 'cp_mito', n: 7, title: 'Respiration', area: 'Muscle cell → molecules', stops: ['mu_fibre', 'mi_outer', 'mi_cristae', 'mo_equation', 'cy_muscle', 'cy_yeast'], spec: '4.4.2.1 · 4.1.1.2',
    brief: 'Enter a muscle fibre and a mitochondrion. Track the atoms through the equation, then compare respiration with and without oxygen – in muscle and in yeast.',
    focus: 'Aerobic: glucose + oxygen → carbon dioxide + water. Anaerobic in muscle: glucose → lactic acid. In yeast: glucose → ethanol + carbon dioxide.' },
  { id: 'cp_lab', n: 8, title: 'The exercise lab', area: 'Human scale', stops: ['lab_room', 'lab_bike', 'lab_recover'], spec: '4.4.2.2',
    brief: 'A volunteer cycles harder and harder. Use the simulated data to explain the changes in heart rate, breathing and lactic acid – and what happens afterwards.',
    focus: 'Heart rate, breathing rate and breath volume rise in exercise. Lactic acid builds up when oxygen is short: an oxygen debt.' }
];
export const checkpointOf = (stopId) => CHECKPOINTS.find(c => c.stops.includes(stopId));
export const stopIndex = (id) => STOPS.findIndex(s => s.id === id);

/** where each scale step goes for each subject */
export const SCALE_MAP = {
  resp: { body: 't_body', organ: 't_lungs', tissue: 'al_duct', cell: 'br_layers', organelle: 'mi_outer', molecular: 'mo_equation' },
  lab: { room: 'lab_room', body: 't_body' }
};

/** where the persistent gas tracker is along the pathway at each stop (stage ids from sim/respiration.js STAGES) */
export const TRACKER_STAGE = {
  t_body: 'atmosphere', t_head: 'airways', t_lungs: 'airways', t_three: 'atmosphere', m_inhale: 'airways', m_exhale: 'airways', m_exercise: 'airways',
  a_trachea: 'airways', e_cilia: 'airways', e_clear: 'airways', a_bronchi: 'airways', a_bronchiole: 'airways', a_terminal: 'alveoli',
  al_duct: 'alveoli', al_inside: 'alveoli', al_net: 'pulmcap', al_section: 'alveoli',
  br_layers: 'pulmcap', br_o2: 'pulmcap', br_co2: 'pulmcap', br_hb: 'pulmcap',
  c_left: 'arterial', c_body: 'arterial', mu_tissue: 'musclecap', mu_o2: 'tissuefluid', mu_co2: 'tissuefluid', c_right: 'musclecap',
  mu_fibre: 'cell', mi_outer: 'mito', mi_cristae: 'mito', mo_equation: 'mito', cy_muscle: 'cell', cy_yeast: null,
  lab_room: null, lab_bike: null, lab_recover: null
};

/** the optional opening cinematic: body → organ → tissue → cell → organelle → molecule */
export const CINEMATIC = [
  { stop: 't_body', text: 'Every few seconds you take a breath – about 20 000 a day – without thinking about it.', ms: 5200 },
  { stop: 't_lungs', text: 'Organ scale: two lungs, a branching tree of airways and a heart between them.', ms: 4600 },
  { stop: 'al_duct', text: 'Tissue scale: about 300–500 million alveoli, wrapped in capillaries.', ms: 4600 },
  { stop: 'br_o2', text: 'Molecular scale: oxygen crosses a barrier thinner than a thousandth of a millimetre.', ms: 4600 },
  { stop: 'mu_tissue', text: 'The blood carries it to every cell – here, a working muscle.', ms: 4400 },
  { stop: 'mi_cristae', text: 'Inside the mitochondria, oxygen reacts with glucose. Energy is transferred to keep the cell working.', ms: 5200 },
  { stop: 't_body', text: 'Your mission: follow a breath of air from the atmosphere to the mitochondria, and discover how your cells transfer the energy they need.', ms: 7000 }
];

// V1.1: narrative bridges shown during the transition between two environments (from env > to env), so each change of
// scene reads as one continuous journey rather than a cut. Both directions are covered where the route runs both ways.
export const BRIDGES = {
  'torso>airways': 'In through the nose and mouth, down the trachea – the air is warmed, moistened and filtered on the way.',
  'airways>torso': 'Back out to the whole body.',
  'airways>epithelium': 'Closer still: the lining of the airway, where cilia sweep mucus and trapped dust towards the throat.',
  'epithelium>airways': 'Back into the airway, following the air deeper into the lungs.',
  'airways>alveoli': 'The smallest bronchioles end in clusters of alveoli – millions of tiny air sacs.',
  'alveoli>airways': 'Back up the branching airways.',
  'alveoli>barrier': 'Shrinking to the scale of molecules: the wall between air and blood is thinner than a thousandth of a millimetre.',
  'barrier>alveoli': 'Back out to the alveoli.',
  'barrier>circulation': 'Oxygen is now in the blood. The pulmonary vein carries it to the heart, which pumps it round the body.',
  'circulation>barrier': 'Back to the lungs, where carbon dioxide leaves the blood.',
  'circulation>muscle': 'Arteries branch into capillaries that run between the muscle fibres.',
  'muscle>circulation': 'The blood, now carrying more carbon dioxide, returns towards the heart in the veins.',
  'muscle>mito': 'Into a muscle fibre, where mitochondria use the oxygen.',
  'mito>muscle': 'Back out of the mitochondrion into the muscle fibre.',
  'mito>molecules': 'Down to the atoms: what actually happens to glucose and oxygen?',
  'molecules>anaerobic': 'What if there is not enough oxygen? Respiration without it, in muscle and in yeast.',
  'anaerobic>lab': 'Out to the whole person: a volunteer exercising in the lab.',
  'lab>torso': 'From the exercising body back to the breathing system.',
  'torso>lab': 'From one breath to a whole body at work.'
};
