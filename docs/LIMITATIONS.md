# Limitations — Respiratory Expedition

These limitations are stated in the app as well: in the “About this model” notes, each investigation's “Limits of this model” section, and the scale panel. They are recorded here so that teachers can judge the app fairly.

## Scientific model

* **One fictional person.**
  * All exercise, oxygen-debt and lung-volume numbers come from one simplified model of a healthy young adult.
  * Real people differ with fitness, age, size and sex.
  * The model must not be used to judge anyone's real fitness or health.
* **Glucose is the only fuel.** CO₂ made equals O₂ used, so the respiratory exchange ratio is 1. At rest it is really about 0.8, because fat is also respired.
* **Ventilation.**
  * The breathing model is a single compartment: one lung volume, one airway resistance.
  * It ignores the separate behaviour of the two lungs and the elastic properties of lung tissue.
  * It also ignores how breathing is controlled: CO₂ sensing in the brain is not modelled.
  * The sealed-syringe Investigation 1 exaggerates the pressure change compared with a real breath, where the airway is open.
* **Diffusion.**
  * Investigation 2 uses a simplified rule, rate ∝ area × difference ÷ distance, in relative units, and changes one factor at a time.
  * Real gas exchange also depends on blood flow, haemoglobin and how long blood stays in the capillary.
* **Oxygen debt.**
  * The HT exam definition (oxygen to react with lactic acid) is taught as written.
  * Real excess post-exercise oxygen consumption also restores oxygen stores and phosphocreatine and supports raised temperature, heart rate and breathing. This is explained as Beyond GCSE.
  * Lactate is modelled as a net amount; real lactate is continually made and removed.
* **Yeast.**
  * Investigation 4 shows model means without measurement scatter.
  * It assumes one optimum (about 35 °C) and fully anaerobic conditions.
  * In a real gas syringe some CO₂ dissolves in the liquid.
* **Energy.** The 32 : 2 ATP ratio is a textbook simplification. Real aerobic yields are about 30–32 ATP per glucose. ATP is an energy carrier, so ATP counts are only an approximate guide to the energy transferred, not an exact measure (stated in the app since V1.1).
* **Partial pressures and haemoglobin saturation.** These are typical textbook values and a fitted curve: Hill equation, P50 3.5 kPa, n 2.7. They are shown only as Advanced content.

## Visual models

* **Representative structures.**
  * The 3D models are illustrative and procedural.
  * They show representative clusters, not every alveolus (there are hundreds of millions) or every capillary.
  * Sizes are true only in views that the scale panel marks as calibrated.
* **The heart and circulation.** The overview (`c_left`) is a schematic loop through the heart, the lungs and one muscle, not a full vascular map; it is a navigation aid. Since V1.1, `c_body` and `c_right` are seen from inside an artery and the vena cava. Those vessel interiors are representative short segments, and the red-cell density is lower than in real blood so that the view stays readable.
* **Molecules in flowing scenes** are symbols with fixed shapes and colours, hugely enlarged and far fewer than in reality. Only the molecules stop shows real structures.
* **The torso** is simplified. Organs not involved in breathing are omitted or shown as faint outlines.
* **Software rendering.** Screenshots in the QA run were captured with software WebGL (SwiftShader), so lighting and anti-aliasing in them are lower quality than on a real GPU.

## Visual models added in V1.1

* **Lungs, airways and alveoli are procedural SDF meshes.** The lungs are shaped by the rib cage, the diaphragm and the heart, with lobes, fissures and a cardiac notch. Lobe proportions and fissure lines are representative, not measured from a scan. No licensed anatomical model is used (see [ASSET_LIBRARY.md](ASSET_LIBRARY.md)).
* **The airway route** is one followed path. Only branches on the path divide fully; side branches end early, and real lungs have about 23 generations.
* **Breathing deformation** is exaggerated at the mechanics stops (Checkpoint 2) for clarity.
* **Cilia, mucus and periciliary liquid** are to scale only in the airway-lining view. The beat is a simplified metachronal wave.
* **The alveolar wall section** (`al_section`) is a stylised septum. Capillary spacing and wall thickness are representative, magnified ×4 beyond the alveoli scene.
* **Muscle** shows six fibres and four capillaries. Myofibril packing is looser than in real muscle so that the mitochondria between them can be seen.
* **Lighting and haze** are artistic choices: tinted like the fluid around the structure, not physically simulated.

## Curriculum and assessment

* **AO balance.**
  * Across all items, AO1 is over-represented: 56 % of marks, against about 40 % in AQA papers.
  * This is because each of the 65 hotspot cards has a short recall check.
  * Since V1.1 the exam-practice section matches AQA weightings: AO1 24, AO2 24 and AO3 11 marks (41 / 41 / 19 %), with three new AO3 items that evaluate a conclusion, improve a method and judge a sample size.
* **Written answers are self-assessed.** This is deliberate, because the app never keyword-marks. It does mean scores for written answers depend on the pupil's honesty and judgement; teachers should check them.
* **Breathing mechanics are KS3.** The diaphragm and intercostal muscles are not in AQA 8461. They count only on the KS3 pathway.
* **Language.** The interface is in English only. Strings are kept in `src/i18n/strings.js` for translation.

## Technical

* **Storage.** Progress is kept in the browser's localStorage. It is lost if the browser data is cleared, and it does not move between devices; use the report export to keep a record.
* **WebGL is required.** Without it, the app shows a message instead of the expedition.
* **Read-aloud** uses the browser's speech synthesis. Voices and availability vary.
* **Build time and memory (V1.1).** Organic meshes take 1.3–2.5 s to build on first visit to an environment, measured with a software renderer, and the heap reaches about 73 MB at High after all 11 environments. See [PERFORMANCE.md](PERFORMANCE.md).
* **Tested browser.** Automated tests ran in headless Chromium only. Firefox and Safari were not tested in this build; see [TESTING.md](TESTING.md).
