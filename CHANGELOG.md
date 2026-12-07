# Changelog

## 1.1.1 – 2026-12-07: answer positions

### Fixed
- Exam practice review (all 25 questions checked):
  - Q A1 said the trachea is “found in the lungs”; it now asks what is found *inside* the lungs (bronchi, bronchioles and alveoli).
  - The six-mark pulse question said each pulse was counted for 15 s and multiplied by 4, but some values (e.g. 74, 101) are not multiples of 4. The table now uses values that method can produce, and the model answer no longer says *every* pulse fell (student D's did not).
  - Q E2 said the yeast results were measured once, but the table was captioned “mean values”. It now has its own table captioned as one trial at each temperature.
  - Three wrong-answer feedback messages that just said “No.” now explain why.
- Multiple-choice answers: the correct option was always **A**, because every question is written with the right answer first. The quiz now shows the options in a fixed order per question, with the correct answer spread across A–D (109 questions: A 22, B 35, C 30, D 22). The order is the same on every visit, so saved answers are unaffected. A unit test checks the spread.

## 1.1.0 – 2026-12-07: visual fidelity and immersive experience upgrade

Benchmarked against Bloodstream Expedition ([docs/BLOODSTREAM_AUDIT.md](docs/BLOODSTREAM_AUDIT.md)). Same 36 stops, 8 checkpoints, investigations, assessments, journal, accessibility settings, pathways and saved-progress format: **not bigger, better.** Before/after images of every stop are in [docs/GALLERY.md](docs/GALLERY.md).

### Changed — 3D environments

* **Torso and lungs.**
  * The lungs are carved from the thoracic cavity: lobes, oblique and horizontal fissures, a cardiac notch and the cardiac impression.
  * There is a heart with vessels, SDF vertebrae, flattened ribs, intercostals and a diaphragm with a central tendon.
  * Selective isolation (Whole body / Lungs and heart / Airway tree / Breathing muscles) replaces see-through layers.
* **Breathing.**
  * One GPU deformation moves the lungs, heart, vessels, airway tree and cartilage rings together with the diaphragm and ribs.
  * The muscle-state text matches the breath: held breaths are "held contracted", and forced breathing out names the internal intercostal and abdominal muscles.
* **Airways.**
  * An organic lumen with C-rings, a flat posterior wall with trachealis muscle, and mucosal folds.
  * The camera is confined to the lumen and flights follow the centre line.
  * Respiratory bronchiole, alveolar duct and sac at the end of the route.
* **Airway lining.**
  * Pseudostratified epithelium (ciliated, goblet and basal cells), a basement membrane and a capillary.
  * GPU-bent cilia in metachronal waves; separate periciliary liquid and mucus layers, with mucus moving towards the pharynx.
  * The arrow no longer overlaps a hotspot marker. Overdraw is reduced and Low has fewer cilia.
* **Alveoli.**
  * Shared septa with a capillary pattern that matches near and far.
  * The wall section (`al_section`) is a continuous curved septum with capillaries in section; it was a flat slab.
* **Barrier.** Joined to the real wall, thin and continuous, with every layer distinguished and labelled with leader lines.
* **Circulation.** `c_body` and `c_right` are now inside an artery and the vena cava: endothelium lining, biconcave red cells and dissolved glucose or CO₂. The schematic map (`c_left`) stays as the navigation aid.
* **Muscle.** Opaque fibres with cross-striations, myofibrils in register with mitochondria between them, endothelium-textured capillaries, about half the particles, and reframed exchange views.
* **Mitochondrion.** Warm cytoplasm, striated myofibrils and smaller symbols. Glycolysis is shown in the cytoplasm. Inner-membrane (ETC / ATP synthase) detail is Beyond GCSE and **off by default**, and ATP is off by default.
* **Lighting.** Soft, consistent looks with no black voids: gradient backdrops (torso, circulation, mitochondrion, molecules, anaerobic) and a ceiling in the lab.
* **Hotspot markers** are shown only for the current stop.
* **Cameras.** All 36 viewpoints were checked and several reframed (muscle exchange, mitochondrion overview, airways, barrier).
* **Transitions.** A one-line narrative bridge for every change of environment along the trip, e.g. "Oxygen is now in the blood…".

### Changed — science (§14)

* Recognising the chemical symbols C₆H₁₂O₆, O₂ and CO₂ is GCSE **Core** (4.4.2.1). The balanced symbol equation stays Support.
* ATP is described as an energy carrier whose counts are only an approximate guide to energy transferred.
* Anaerobic respiration releases less energy because the oxidation of glucose is incomplete (kept and checked).
* Air is "about 21 % oxygen; nearly all the rest is nitrogen and other gases".
* Plant cells respire all the time, day and night.
* The HT oxygen-debt and liver content is unchanged.

### Changed — interface and assessment

* **Gas tracker.** A simple default view (route, stage, two bars and where the gas goes next) plus an Advanced view with the detail, which scrolls instead of covering the scene.
* **Exam practice.** New section E, "Evaluating evidence", with three genuine AO3 items. The paper is now 24 / 24 / 11 marks (≈ 40 / 40 / 20 AO1 / AO2 / AO3).

### Performance

* Rendering, simulation and audio pause while the tab is hidden.
* Sparse SDF sampling; chunked meshing; shader-bent cilia; lighter red cells in vessels; coarser meshes at Low.
* Before/after figures (software renderer, no real-device claims) are in [docs/PERFORMANCE.md](docs/PERFORMANCE.md).

### Added

* `src/world/lib/`: the shared asset library (blood, lighting, SDF, thorax, tissue), documented with sources in [docs/ASSET_LIBRARY.md](docs/ASSET_LIBRARY.md).
* Regression tests:
  * unit: AO balance and narrative-bridge coverage;
  * browser: AT-40 to AT-46 (held-breath text, camera inside the airway lumen, current-stop markers, simple tracker, vessel interiors, hidden-tab pause, narrative bridge).
* Docs: BLOODSTREAM_AUDIT, ASSET_LIBRARY, GALLERY, plus updates to PERFORMANCE, LIMITATIONS, TESTING and QA_SUMMARY.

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
