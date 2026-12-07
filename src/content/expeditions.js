// Expedition lengths and topic missions, built from the same environments, hotspots and tasks.
// stops/hotspots null = all. "investigations" lists the six virtual investigations (ventilation, diffusion, exercise, yeast,
// debt, volumes) and the exchange-surfaces comparison (exchange); see INV_NAMES in core/progress.js.
// Lengths and missions are independent of the curriculum PATHWAY (KS3 / Foundation / Higher / Advanced, see curriculum.js).
// Use ?mission=<id> in the URL to start directly in a mission (e.g. ?mission=gasexchange).
const ALL_FT = ['ft_three', 'ft_breathe', 'ft_atoms', 'ft_anaer'];
const ALL_INV = ['ventilation', 'diffusion', 'exercise', 'yeast', 'debt', 'volumes', 'exchange'];
const ALL_EXAM_CORE = ['A. Multiple choice', 'B. Data and calculations', 'C. Sequencing and explaining'];

export const EXPEDITIONS = {
  express: {
    id: 'express', kind: 'length', name: 'Express', time: '15–20 minutes',
    desc: 'A fast route from breath to ATP: the lungs, the alveoli, diffusion into the blood, delivery to a muscle, aerobic and anaerobic respiration and exercise, with two field tasks and a short multiple-choice check.',
    stops: ['t_body', 't_three', 'a_trachea', 'al_duct', 'al_net', 'br_o2', 'c_left', 'mu_o2', 'mi_cristae', 'cy_muscle', 'cy_yeast', 'lab_bike'],
    hotspots: ['h_system', 'h_air', 'h_breathing', 'h_gasx', 'h_resp', 'h_a_trachea', 'h_al_cluster', 'h_al_sa', 'h_al_cap', 'h_al_rbc', 'h_br_diffuse', 'h_c_pv', 'h_c_lv',
      'h_mu_o2', 'h_mu_glucose', 'h_mi_aerobic', 'h_mi_uses', 'h_cy_lactic', 'h_cy_less', 'h_cy_ferment', 'h_lab_hr', 'h_lab_breath', 'h_lab_anaer'],
    fieldTasks: ['ft_three', 'ft_anaer'], challenges: false, investigations: [], exam: ['A. Multiple choice']
  },
  core: {
    id: 'core', kind: 'length', name: 'Core', time: '40–50 minutes',
    desc: 'Every checkpoint and challenge, all four field tasks, the alveolar diffusion and exercise investigations, the exchange-surfaces comparison and the core exam sections.',
    stops: null, hotspots: null, fieldTasks: ALL_FT,
    challenges: true, investigations: ['diffusion', 'exercise', 'exchange'], exam: ALL_EXAM_CORE
  },
  full: {
    id: 'full', kind: 'length', name: 'Full', time: '80–110 minutes (can be split over lessons)',
    desc: 'Everything: all field tasks, all six virtual investigations, the exchange-surfaces comparison and every exam section, including the four 6-mark questions.',
    stops: null, hotspots: null, fieldTasks: ALL_FT, challenges: true, investigations: ALL_INV, exam: 'all'
  },
  // ---------------- topic missions
  breathing: {
    id: 'breathing', kind: 'mission', name: 'Mission: How breathing works', time: '15–20 minutes', spec: 'KS3 (supporting at GCSE)',
    desc: 'The diaphragm, intercostal muscles, volume and pressure – and why breathing is not respiration. Ends with the ventilation and lung volumes investigations.',
    stops: ['t_body', 't_three', 'm_inhale', 'm_exhale', 'm_exercise'], hotspots: null,
    fieldTasks: ['ft_three', 'ft_breathe'], challenges: true, investigations: ['ventilation', 'volumes'], exam: [], examOnly: []
  },
  airways: {
    id: 'airways', kind: 'mission', name: 'Mission: The airways', time: '15–20 minutes', spec: '4.2.2.2 · 4.3.1.6',
    desc: 'From the nose to the alveoli: cartilage, branching and the mucus–cilia cleaning system (and what smoking does to it).',
    stops: ['t_head', 'a_trachea', 'e_cilia', 'e_clear', 'a_bronchi', 'a_bronchiole', 'a_terminal'], hotspots: null,
    fieldTasks: [], challenges: true, investigations: [], exam: ['A. Multiple choice']
  },
  gasexchange: {
    id: 'gasexchange', kind: 'mission', name: 'Mission: The alveoli – an exchange surface', time: '20–25 minutes', spec: '4.1.3.1 · 4.2.2.2',
    desc: 'How alveoli are adapted for efficient gas exchange, compared with gills, villi, roots and leaves. Ends with the alveoli 6-mark question.',
    stops: ['a_terminal', 'al_duct', 'al_inside', 'al_net', 'al_section', 'br_layers'], hotspots: null,
    fieldTasks: [], challenges: true, investigations: ['diffusion', 'exchange'], exam: ['D. Six-mark questions'], examOnly: ['x6_alv']
  },
  diffusion: {
    id: 'diffusion', kind: 'mission', name: 'Mission: Diffusion across the barrier', time: '20 minutes', spec: '4.1.3.1 · 4.2.2.3',
    desc: 'Molecular scale: random movement, net diffusion, the factors that affect its rate, and how the blood carries oxygen and carbon dioxide.',
    stops: ['al_net', 'br_layers', 'br_o2', 'br_co2', 'br_hb', 'mu_o2', 'mu_co2'], hotspots: null,
    fieldTasks: [], challenges: true, investigations: ['diffusion'], exam: ['B. Data and calculations']
  },
  respiration: {
    id: 'respiration', kind: 'mission', name: 'Mission: Aerobic respiration', time: '20 minutes', spec: '4.4.2.1 · 4.1.1.2',
    desc: 'Into a muscle fibre and a mitochondrion. The word equation, the atoms and what the transferred energy is used for.',
    stops: ['t_three', 'mu_tissue', 'mu_fibre', 'mi_outer', 'mi_cristae', 'mo_equation'], hotspots: null,
    fieldTasks: ['ft_three', 'ft_atoms'], challenges: true, investigations: [], exam: ['A. Multiple choice']
  },
  anaerobic: {
    id: 'anaerobic', kind: 'mission', name: 'Mission: Aerobic vs anaerobic', time: '20 minutes', spec: '4.4.2.1',
    desc: 'Compare respiration with and without oxygen in muscle and yeast. Ends with the comparison 6-mark question.',
    stops: ['mi_cristae', 'mo_equation', 'cy_muscle', 'cy_yeast'], hotspots: null,
    fieldTasks: ['ft_anaer'], challenges: true, investigations: [], exam: ['D. Six-mark questions'], examOnly: ['x6_compare']
  },
  exercise: {
    id: 'exercise', kind: 'mission', name: 'Mission: The response to exercise', time: '25–30 minutes', spec: '4.4.2.2 (HT: oxygen debt)',
    desc: 'The exercise lab: heart rate, breathing, lactic acid, fatigue and the oxygen debt, with the exercise and oxygen debt investigations and the exercise 6-mark questions.',
    stops: ['m_exercise', 'lab_room', 'lab_bike', 'lab_recover', 'cy_muscle'], hotspots: null,
    fieldTasks: [], challenges: true, investigations: ['exercise', 'debt'], exam: ['D. Six-mark questions'], examOnly: ['x6_exercise', 'x6_analyse']
  },
  fermentation: {
    id: 'fermentation', kind: 'mission', name: 'Mission: Fermentation', time: '15–20 minutes', spec: '4.4.2.1',
    desc: 'Yeast, bread and brewing: investigate how temperature and glucose affect the rate of fermentation.',
    stops: ['cy_muscle', 'cy_yeast'], hotspots: null,
    fieldTasks: ['ft_anaer'], challenges: false, investigations: ['yeast'], exam: ['B. Data and calculations']
  }
};
export const LENGTHS = ['express', 'core', 'full'];
export const MISSIONS = ['breathing', 'airways', 'gasexchange', 'diffusion', 'respiration', 'anaerobic', 'exercise', 'fermentation'];
export const expeditionOf = (d) => EXPEDITIONS[d && d.expedition] || EXPEDITIONS.core;
