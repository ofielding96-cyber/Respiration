// Field tasks: short activities done IN the 3D scene (or in a tool opened from it), checked by ui/fieldtasks.js,
// each followed by a question.
// kind 'pick': click (or choose from the accessible list) each target in the scene. targets: [{ id: pick id prefix, alt, label }]
// kind 'control': change the scene's controls until check(env, st) is true.
// kind 'tool': use a tool – checked by a flag the tool sets (tool: the app tool to open).
const o = (t, ok, fb) => ({ t, ok: !!ok, fb });

export const FIELD_TASKS = [
  { id: 'ft_three', stops: ['t_three'], kind: 'pick', title: 'Three processes, three places', ao: 'AO1',
    how: 'Click a structure that does each job: a muscle that moves air for BREATHING, the organ where GAS EXCHANGE happens, and a living tissue where RESPIRATION happens (any tissue will do – for example the skin or the liver).',
    targets: [{ id: 'diaphragm', alt: ['intercostal'], label: 'Breathing: a muscle that changes the volume of the chest' }, { id: 'right lung', alt: ['left lung'], label: 'Gas exchange: a lung' },
      { id: 'skin', alt: ['liver', 'stomach', 'tongue', 'oesophagus'], label: 'Respiration: any living tissue (e.g. skin or liver)' }],
    distract: ['Air outside the body', 'Air inside the trachea'],
    q: { id: 'ft_three_q', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'You could have chosen almost any tissue for respiration. Why?',
      options: [o('Respiration happens continuously in every living cell', 1, 'Correct.'), o('Every tissue contains lungs', 0, 'No.'), o('Respiration is the same as breathing', 0, 'Breathing moves air; respiration is a reaction in cells.'), o('Respiration only happens in the skin', 0, 'It happens in all living cells.')] } },
  { id: 'ft_breathe', stops: ['m_inhale', 'm_exhale'], kind: 'control', title: 'Take control of a breath', ao: 'AO2',
    how: 'In Controls, drag the “breath” slider all the way to FULLY IN (above 90 %), watch the diaphragm, ribs and pressure gauge, then drag it to FULLY OUT (below 10 %).',
    check: (env, st) => { const h = env.params && env.params.hold; if (h == null) return false; if (h > 0.9) st.inn = true; return !!(st.inn && h < 0.1); },
    q: { id: 'ft_breathe_q', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'KS3: what did the model show while you moved the slider from fully out to fully in?',
      options: [o('The diaphragm flattened, the ribs moved up and out, the volume increased and the pressure inside fell, so air flowed in', 1, 'Correct.'), o('The lungs pumped air in, then the diaphragm moved up', 0, 'The lungs follow the chest wall; the diaphragm moves DOWN.'),
        o('The pressure inside rose, pulling air in', 0, 'A lower pressure inside lets the higher outside pressure push air in.'), o('Nothing moved until the air arrived', 0, 'The muscles move first; air follows the pressure change.')] } },
  { id: 'ft_atoms', stops: ['mo_equation'], kind: 'pick', title: 'Meet the molecules', ao: 'AO1',
    how: 'Click one model of each substance in the equation: glucose, oxygen, carbon dioxide and water. Count their atoms as you go.',
    targets: [{ id: 'glucose', label: 'Glucose (C₆H₁₂O₆)' }, { id: 'oxygen', label: 'Oxygen (O₂)' }, { id: 'carbon dioxide', label: 'Carbon dioxide (CO₂)' }, { id: 'water', label: 'Water (H₂O)' }],
    distract: ['Lactic acid', 'Nitrogen', 'Ethanol'],
    q: { id: 'ft_atoms_q', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'One glucose molecule has 6 carbon atoms. How many carbon dioxide molecules are made from it in aerobic respiration, and why?',
      options: [o('6 – each CO₂ carries one carbon atom from the glucose', 1, 'Correct: atoms are rearranged, not made or destroyed.'), o('1 – one glucose makes one CO₂', 0, 'Count the carbon atoms: 6 in glucose.'),
        o('12 – one for every oxygen atom breathed in', 0, 'The carbon in CO₂ comes from glucose, not from oxygen.'), o('None – carbon dioxide is used-up oxygen', 0, 'The carbon comes from glucose.')] } },
  { id: 'ft_anaer', stops: ['cy_muscle', 'cy_yeast'], kind: 'pick', title: 'Spot the products', ao: 'AO1',
    how: 'In the muscle, click a lactic acid symbol. In the yeast, click an ethanol symbol and a carbon dioxide bubble (or symbol). Use the list if you prefer.',
    targets: [{ id: 'lactic acid', label: 'Lactic acid (muscle)' }, { id: 'ethanol', label: 'Ethanol (yeast)' }, { id: 'bubble of carbon dioxide', alt: ['carbon dioxide'], label: 'Carbon dioxide (yeast)' }],
    distract: ['Oxygen', 'Water', 'Pyruvate'],
    q: { id: 'ft_anaer_q', type: 'match', ao: 'AO1', marks: 2, prompt: 'Match each organism to the products of its anaerobic respiration.',
      pairs: [{ left: 'Human muscle cell', answer: 'Lactic acid only' }, { left: 'Yeast cell', answer: 'Ethanol and carbon dioxide' }],
      choices: ['Lactic acid only', 'Ethanol and carbon dioxide', 'Carbon dioxide and water', 'Ethanol only'] } }
];
