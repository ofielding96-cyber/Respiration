# Changelog

## 1.0.0 – 2026-12-07: first release

Respiratory Expedition: From Breath to ATP is the fifth app in the *Biology Expeditions* series. It reuses the series shell from Renal Expedition 1.2: the navigator, quiz engine, journal, scale panel and accessibility settings. All of its content, environments and model are new.

### Added

* **Eleven 3D environments.**
  * Torso, with a controllable breathing mechanism.
  * Bronchial tree, airway lining (cilia and mucus), alveoli, air–blood barrier, double circulation and working muscle.
  * Mitochondrion, respiration molecules, anaerobic respiration (muscle and yeast) and the exercise lab.
* **The route: 36 stops in 8 checkpoints.**
  * Scale transitions from room to molecule, including a new organelle level.
  * Guided and free modes, and a 35-second skippable opening sequence.
* **Pathway switching.** O₂ ⇄ CO₂ switching at the barrier, the heart and the muscle.
* **Gas tracker.** It follows either gas through nine stages, showing partial pressure, the next destination and haemoglobin loading. Its detail view has a pressure profile, a one-minute balance and a conservation check.
* **One shared model, `src/sim/respiration.js`.** It covers:
  * balanced equations and air composition;
  * Boyle's-law ventilation and diffusion;
  * blood gases and haemoglobin;
  * exercise kinetics, lactate and oxygen debt;
  * yeast fermentation and lung volumes.
* **65 hotspots.** Each has:
  * a classification (Core, HT, Support or Beyond), with KS3 text for the 50 KS3-flagged cards;
  * a misconception;
  * narration;
  * a quick check.
* **Four field tasks** in the 3D scenes.
* **Six virtual investigations**: ventilation (KS3), alveolar diffusion, exercise, yeast fermentation, oxygen debt and lung volumes. Each has a “Limits of this model” section.
* **Exchange-surfaces comparison**, with a surface area to volume ratio calculator.
* **Assessment: 159 items worth 236 marks.**
  * 8 checkpoint challenges.
  * Exam practice in sections A–D, including four 6-mark questions with levels, model answers and self-assessment.
* **19 required misconceptions**, linked to the places where the app confronts them.
* **Four curriculum pathways**: KS3, Foundation, Higher and Advanced.
* **Expedition lengths and missions.**
  * Express, Core and Full lengths.
  * Eight missions launched by `?mission=`; `?stop=` links.
* **Journal and rewards.**
  * Field journal with labelled diagrams that unlock, and comparisons of inhaled and exhaled air and of aerobic and anaerobic respiration.
  * HTML report export, 8 badges and a certificate.
* **Tests and documentation.**
  * Automated tests: model, content, curriculum, progress, build and 25 browser acceptance tests.
  * Screenshot scripts for every stop (High and Low quality) and a keyboard-only walkthrough.
  * A performance script that reports triangles, draw calls and frame times per environment.
  * Documentation in `docs/`.

### Fixed during development

* The ventilation model returned NaN on a zero-length frame, and its starting state had no breath fraction. Both left the diaphragm and ribs with invalid geometry on the first frame. Now guarded and tested.
* Specification references for the lungs and circulation were corrected from 4.2.2.1 to 4.2.2.2.
* The gas tracker printed “nullnull” where optional lines were absent.
* The sternum now fades with the rest of the thorax in the lungs-only view.
* Closing a hotspot card with Esc now returns keyboard focus to the hotspot that opened it, and a focused hotspot is never hidden by marker de-cluttering.
* The equation labels at the molecules stop no longer overlap, and the atom-count hotspot no longer covers the count.
