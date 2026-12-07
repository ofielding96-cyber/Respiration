# Scientific design — Respiratory Expedition

Written before implementation (pre-development audit, step 5). It sets out the anatomical models, the simulation
assumptions and the particle pathways that every environment, tracker, graph and question must agree with. Values are
rounded textbook figures for a healthy young adult at rest. They are approximate and are labelled as model values in
the app.

## 1. Scales and environments

| Env id | Scale | Calibration | What it models |
|---|---|---|---|
| `torso` | body | illustrative | Upper body: nose, mouth, pharynx, larynx, trachea in front of the oesophagus, primary bronchi, a right lung with 3 lobes and a left lung with 2 lobes and a cardiac notch, the heart between the lungs, the domed diaphragm below them, 12 pairs of ribs with intercostal muscles and the spine. A breathing mode animates ribs, diaphragm and lungs together (Checkpoint 2). |
| `airways` | organ → tissue | illustrative | A connected bronchial tree. Trachea (≈ 18 mm wide) with C-shaped cartilage rings, open at the back. Primary bronchi with rings, then smaller bronchi with irregular cartilage plates, then bronchioles (≈ 1 mm or less) with no cartilage and a smooth-muscle coat, then terminal and respiratory bronchioles and alveolar ducts. The tree is generated as one recursive structure, so no branch floats free. Diameter falls at every generation. |
| `epithelium` | cell | 1 unit ≈ 1 µm | Tracheal lining: ciliated columnar cells (cilia ≈ 6 µm), goblet cells full of mucus granules, basal cells, a basement membrane, a watery periciliary layer and a mucus blanket carrying dust. The mucus moves towards the pharynx (up the airway). |
| `alveoli` | tissue | 1 unit ≈ 10 µm | Alveolar duct ending in alveolar sacs. Alveoli (≈ 200–250 µm across) are closely packed polyhedral spaces that share thin walls, not separate balloons. A dense capillary net lies in and on the walls. Red blood cells move only inside capillaries. A cut-section stop shows type I and type II cells and a macrophage (Beyond GCSE). |
| `barrier` | cell → molecular | illustrative close-up | The air–blood barrier in order: alveolar air → surface liquid → type I epithelial cell → fused basement membranes / interstitium → capillary endothelium → plasma → red blood cell. Total thickness ≈ 0.5 µm (≈ 0.2–0.6 µm). Molecules are hugely enlarged symbols. |
| `circulation` | organ | illustrative | Schematic heart (4 chambers) and the great vessels: pulmonary veins → left atrium → left ventricle → aorta → systemic artery to the leg muscles; and the return: veins → vena cava → right atrium → right ventricle → pulmonary artery → lungs. Oxygenated blood is bright red; deoxygenated blood is dark red. Blue is avoided for blood colour and used only on a small key. |
| `muscle` | tissue → cell | 1 unit ≈ 2 µm | Skeletal muscle: parallel striated fibres (≈ 50–100 µm wide) with capillaries running between them, tissue fluid in the spaces, and one fibre cut open to show myofibrils and rows of mitochondria. |
| `mito` | organelle | 1 unit ≈ 0.1 µm | The Cellular Expedition mitochondrion (continuous inner membrane folded into cristae, outer membrane, intermembrane space, matrix), cut open. Glycolysis is shown in the cytoplasm **outside** it. |
| `molecules` | molecular | illustrative | Ball-and-stick models with correct atoms and geometry: glucose (β-D-glucopyranose ring), 6 O₂, 6 CO₂ (linear), 6 H₂O (bent, 104.5°), arranged as the balanced equation, plus ethanol and lactic acid. CPK-style colours: C dark grey, H white, O red. |
| `anaerobic` | cell | illustrative | (a) Muscle-fibre cytoplasm with glucose → 2 lactic acid. No CO₂ and no ethanol. (b) Yeast cells (≈ 5–10 µm, ovoid, some budding) with glucose → 2 ethanol + 2 CO₂ in the cytoplasm. |
| `lab` | room | 1 unit = 1 m | Sports physiology lab: participant on an exercise bike, monitors and a spirometry cart. |

## 2. Particle pathways (the only routes particles may take)

**Oxygen:** atmosphere → nose or mouth → pharynx → larynx → trachea → bronchi → bronchioles → alveolar duct → alveolus
→ (diffusion) surface liquid → epithelium → interstitium → endothelium → plasma → red blood cell (haemoglobin) →
pulmonary capillary → pulmonary vein → left atrium → left ventricle → aorta → systemic artery → muscle capillary →
(dissociation) plasma → endothelium → tissue fluid → muscle-cell membrane → cytoplasm → mitochondrion (used to make water).

**Carbon dioxide:** mitochondrion (made) → cytoplasm → cell membrane → tissue fluid → capillary endothelium → plasma (mostly
as hydrogencarbonate ions, some bound to proteins, a little dissolved) → venules → veins → vena cava → right atrium →
right ventricle → pulmonary artery → pulmonary capillary → (diffusion) → alveolus → bronchioles → bronchi → trachea → atmosphere.

**Glucose:** small intestine (Digestive Expedition) → blood plasma (not inside red blood cells) → muscle capillary →
tissue fluid → muscle cell → cytoplasm (glycolysis, advanced) → products enter the mitochondrion (advanced). At GCSE we say
“aerobic respiration happens mostly in mitochondria”.

Rules enforced in the 3D scenes: no particle passes through a membrane or wall that is not drawn as part of its route; red
blood cells never leave vessels; no particle travels from lungs to muscle except inside blood vessels; diffusing particles
move randomly, with a bias that gives a net movement down the gradient.

## 3. The shared model (`src/sim/respiration.js`)

One module produces every number that is displayed: the tracker, the controls panels, the investigations, the graphs and
the calculation questions. Tests check that they agree.

### 3.1 Ventilation mechanics (Checkpoint 2, Investigation 1)

Boyle’s law for the air in the lungs: P·V = n·k. Thoracic volume V_t(t) is set by the muscles (diaphragm plus external
intercostals). Lung volume follows it, because the lungs are held to the chest wall by the pleural fluid. Airflow is
Q = (P_atm − P_alv) / R. The amount of air changes by Q·dt. Values: functional residual volume 2.4 dm³, quiet tidal
volume 0.5 dm³ at 12 breaths per minute, airway resistance chosen so that P_alv swings by about ±0.1 kPa (≈ ±1 cmH₂O)
during quiet breathing. Pressures are shown **relative to atmospheric pressure**. Quiet exhalation is passive (elastic
recoil only). Forced exhalation (internal intercostals and abdominal muscles) appears only in the exercise mode and is
labelled Beyond GCSE.

### 3.2 Gas composition (approximate, dry air)

| | O₂ | CO₂ | N₂ (+ argon) |
|---|---|---|---|
| Inhaled air | 21 % | 0.04 % | 79 % |
| Exhaled air | ≈ 16 % | ≈ 4 % | ≈ 79 % |
| Alveolar air | ≈ 14 % (13.3 kPa) | ≈ 5 % (5.3 kPa) | |

Exhaled air also carries water vapour (saturated at body temperature).

### 3.3 Diffusion (Checkpoint 5, Investigation 2)

Simplified Fick relationship: **rate ∝ surface area × concentration difference ÷ diffusion distance**. Normal values are
set to 1 (relative units). In Investigation 2, repeat measurements get ±4 % seeded random variation. The investigation
says that this is a model and that real gas exchange also depends on ventilation and blood flow.

### 3.4 Blood gases (Advanced pathway)

| | P_O₂ / kPa | P_CO₂ / kPa | Hb saturation |
|---|---|---|---|
| Alveolar air | 13.3 | 5.3 | — |
| Arterial blood | 13 | 5.3 | ≈ 97 % |
| Mixed venous blood (rest) | 5.3 | 6.1 | ≈ 75 % |
| Exercising muscle capillary (end) | ≈ 2.7 | ≈ 7 | ≈ 35 % |

Haemoglobin saturation uses the Hill equation S = Pⁿ / (Pⁿ + P50ⁿ) with P50 = 3.5 kPa and n = 2.7. About 98 % of the
oxygen in arterial blood is bound to haemoglobin. Carbon dioxide transport: ≈ 70 % as hydrogencarbonate ions in the
plasma, ≈ 20–23 % bound to proteins including haemoglobin, ≈ 7–10 % dissolved. The app never says that all CO₂ is
dissolved or that all of it is carried by haemoglobin.

### 3.5 Respiration stoichiometry (tracker, conservation)

* Aerobic: C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O. Atoms: C 6 = 6; H 12 = 12; O 6 + 12 = 12 + 6 = 18.
* Anaerobic (muscle): C₆H₁₂O₆ → 2C₃H₆O₃.
* Anaerobic (yeast and plants): C₆H₁₂O₆ → 2C₂H₅OH + 2CO₂.
* The model assumes **glucose is the only fuel**, so CO₂ produced equals O₂ used (respiratory exchange ratio 1). Real
  values at rest are about 0.8 because fats are also respired. This is listed in LIMITATIONS.
* Energy: aerobic ≈ 2 800 kJ per mole of glucose; anaerobic to lactic acid ≈ 120 kJ per mole. The model uses the ratio
  of ATP made, about 32 : 2, so aerobic respiration transfers about **16 times** as much energy, which is presented as
  “about 15–16 times”. ATP is Supporting or Beyond context only. Energy is shown as *transferred*, never as a substance
  that is made or that flows.
* Molar volume for gas amounts: 24 dm³ mol⁻¹ (room temperature), stated where used.

### 3.6 Exercise physiology (Checkpoint 8, Investigations 3 and 5) — simulated educational data

Work intensity w (0 rest, 0.3 light, 0.55 moderate, 0.85 vigorous). Steady-state targets for a fictional healthy
participant:

| | Rest | Light | Moderate | Vigorous |
|---|---|---|---|---|
| Heart rate / bpm | 70 | 105 | 135 | 175 |
| Breathing rate / min⁻¹ | 12 | 18 | 26 | 40 |
| Tidal volume / dm³ | 0.5 | 1.1 | 1.7 | 2.4 |
| Minute ventilation / dm³ min⁻¹ | 6 | 19.8 | 44.2 | 96 |
| O₂ uptake / dm³ min⁻¹ | 0.30 | 1.05 | 1.80 | 2.70 (demand 3.0) |
| Blood lactate / mmol dm⁻³ | 1.0 | 1.2 | 2.5 | rising to ≈ 9 |

Kinetics: first-order responses (time constant ≈ 0.6 min for heart rate and O₂ uptake at the onset). Recovery has a fast
component (≈ 1 min) and a slow component (≈ 8 min) that follows lactate removal. When oxygen demand is above the maximum
uptake, the shortfall is supplied by anaerobic respiration: lactate rises in proportion to the unmet demand.
Excess post-exercise oxygen consumption (EPOC, the “oxygen debt”) is the area of extra O₂ uptake above resting during
recovery. The model labels its parts: replacing oxygen stores and phosphocreatine, plus raised heart, breathing and
temperature (fast), and lactic acid removal (slow). This avoids the misleading idea that the debt is only for lactate.
At GCSE (HT) the debt is “the extra oxygen needed to react with the accumulated lactic acid”, which the app teaches as the
exam definition, with the fuller picture as Beyond GCSE.

### 3.7 Yeast fermentation (Investigation 4)

CO₂ production rate ∝ enzyme activity f(T) × glucose term g. f(T) rises from 10 °C, peaks at ≈ 35 °C and falls steeply
above 45 °C (denaturation). g = G / (G + 2 %), a Michaelis–Menten shape in glucose concentration. Over a 10-minute run,
volumes in a gas syringe are rounded to 0.5 cm³, with seeded random variation of ±6 % between repeats. One deliberate
anomaly can appear for pupils to spot.

### 3.8 Lung volumes (Investigation 6)

Tidal volume 0.5 dm³, inspiratory reserve volume 3.0 dm³, expiratory reserve volume 1.2 dm³, residual volume 1.2 dm³.
Vital capacity 4.7 dm³ (TV + IRV + ERV). Total lung capacity 5.9 dm³ (VC + RV). The spirometer cannot measure residual
volume.

## 4. Deliberate simplifications (also in LIMITATIONS.md)

* Representative clusters, not every alveolus (there are roughly 300–500 million in an adult, a range taken from
  published morphometry; the app always says “hundreds of millions”).
* Total alveolar surface area is given only as an approximate range (≈ 50–100 m², often compared to half a tennis
  court), labelled approximate.
* Molecules in flow scenes are symbols. Only the `molecules` environment shows real structures.
* Heart and circulation are schematic. They are not a full circulatory map.
* The exercise model is not physiologically complete and must not be used to assess real fitness.

## 5. As built: differences from this design

This document was written before the build and is kept as written above. The built model differs in these places. `tests/run.mjs` checks the as-built values.

| Design | As built | Reason |
|---|---|---|
| Vigorous blood lactate “rising to ≈ 9 mmol dm⁻³” | Peaks at ≈ 4.5 mmol dm⁻³ after 5–6 minutes of vigorous exercise (w = 0.85) | Lactate production is proportional to the oxygen shortfall, which is modest at 0.85 of maximum. 4–5 mmol dm⁻³ is a realistic value for hard but sustainable exercise; ≈ 9 is reached only near maximal effort. |
| Light / moderate heart rate 105 / 135 bpm | Steady targets as designed; the live reading after 5 minutes is 107 / 139 bpm | Heart rate also rises with lactate above baseline (a small drift term). |
| Diffusion repeats with ±4 % seeded variation | Investigation 2 gives exact model values (no repeats) | The investigation changes one factor at a time and records relative rates; repeats and anomalies are taught in Investigation 3 instead. |
| Yeast volumes rounded to 0.5 cm³ with ±6 % variation and an anomaly | Model means to 0.1 cm³, no variation | The anomaly task is in Investigation 3 (exercise, light intensity repeat 2). The limits section of Investigation 4 says that real results would scatter. |
| Investigation 1 called “ventilation (KS3)” with a bell jar | A sealed syringe model of the chest (same physics as the bell jar), with an “open the outlet” step | A syringe makes the volume an exact, controllable independent variable. The bell-jar model is still named in the text and in the limits. |
| Oxygen debt parts labelled fast / slow on the graph | The debt is shown as one area (total) in the investigation; fast and slow parts are computed by the model and explained in the limits text | Simpler graph for GCSE; the Beyond-GCSE explanation is kept in text. |
