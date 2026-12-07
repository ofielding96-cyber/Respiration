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
* **Energy.** The 32 : 2 ATP ratio is a textbook simplification. Real aerobic yields are about 30–32 ATP per glucose.
* **Partial pressures and haemoglobin saturation.** These are typical textbook values and a fitted curve: Hill equation, P50 3.5 kPa, n 2.7. They are shown only as Advanced content.

## Visual models

* **Representative structures.**
  * The 3D models are illustrative and procedural.
  * They show representative clusters, not every alveolus (there are hundreds of millions) or every capillary.
  * Sizes are true only in views that the scale panel marks as calibrated.
* **The heart and circulation** are schematic. The circulation scene is a loop through the heart, the lungs and one muscle, not a full vascular map.
* **Molecules in flowing scenes** are symbols with fixed shapes and colours, hugely enlarged and far fewer than in reality. Only the molecules stop shows real structures.
* **The torso** is simplified. Organs not involved in breathing are omitted or shown as faint outlines.
* **Software rendering.** Screenshots in the QA run were captured with software WebGL (SwiftShader), so lighting and anti-aliasing in them are lower quality than on a real GPU.

## Curriculum and assessment

* **AO balance.**
  * Across all items, AO1 is over-represented: 56 % of marks, against about 40 % in AQA papers.
  * This is because each of the 65 hotspot cards has a short recall check.
  * The exam-practice section alone is closer to AQA weightings: AO1 24, AO2 24, AO3 6 marks.
* **Written answers are self-assessed.** This is deliberate, because the app never keyword-marks. It does mean scores for written answers depend on the pupil's honesty and judgement; teachers should check them.
* **Breathing mechanics are KS3.** The diaphragm and intercostal muscles are not in AQA 8461. They count only on the KS3 pathway.
* **Language.** The interface is in English only. Strings are kept in `src/i18n/strings.js` for translation.

## Technical

* **Storage.** Progress is kept in the browser's localStorage. It is lost if the browser data is cleared, and it does not move between devices; use the report export to keep a record.
* **WebGL is required.** Without it, the app shows a message instead of the expedition.
* **Read-aloud** uses the browser's speech synthesis. Voices and availability vary.
* **Tested browser.** Automated tests ran in headless Chromium only. Firefox and Safari were not tested in this build; see [TESTING.md](TESTING.md).
