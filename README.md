# Respiratory Expedition: From Breath to ATP

**Follow a breath. Explore the lungs. Discover how cells transfer energy.**

This is an immersive 3D virtual biology expedition. It follows a breath of air from the atmosphere, through the airways and alveoli, across the air–blood barrier, round the double circulation to a working muscle, and into a mitochondrion, where aerobic respiration transfers energy. It is the fifth app in the *Biology Expeditions* series, after Bloodstream, Digestive, Cellular and Renal.

It is written for **AQA GCSE Biology (8461)** and is relevant to both Biology and Combined Science. It covers:

* 4.1.3.1 Diffusion: surface area to volume ratio and exchange surfaces.
* 4.2.2.2 The heart and blood vessels: the lungs, alveoli and double circulation.
* 4.2.2.3 Blood: red blood cells and plasma.
* 4.4.2.1 Aerobic and anaerobic respiration.
* 4.4.2.2 Response to exercise, including Higher Tier oxygen debt.
* Links to 4.1.1.2 (mitochondria), 4.2.2.6 and 4.3.1.6 (smoking).

A **KS3 pathway** covers the breathing mechanism and the bell-jar model. **Advanced exploration** goes beyond GCSE: partial pressures, haemoglobin saturation and lung volumes.

* Runs entirely in the browser: HTML, CSS, JavaScript and Three.js/WebGL, bundled with esbuild.
* No backend, no accounts, no paid APIs, no external downloads at run time.
* Progress is saved in the browser's localStorage under `respiratoryExpedition.*`.
* Deployable as-is on GitHub Pages, using relative paths only (see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)).
* Falls back to a clear message if WebGL is unavailable; `?quality=low` gives a lighter scene.

**Version 1.1** is a visual-fidelity upgrade benchmarked against Bloodstream Expedition, with the same 36 stops and the same content scope. Changes:

* anatomical lungs and an organic airway lumen;
* a ciliated epithelium and a continuous air–blood barrier;
* vessel interiors and striated muscle;
* soft lighting, narrative transitions and a simpler gas tracker;
* corrected science wording and an exam paper balanced to about 40/40/20 AO.

See the [changelog](CHANGELOG.md) and the [before/after gallery](docs/GALLERY.md).

## What pupils do

* **The route: 36 stops in 8 checkpoints.**
  1. Take a breath (whole body).
  2. How breathing works (KS3 mechanics).
  3. The airways (cilia, mucus and smoking).
  4. The alveoli.
  5. Crossing the barrier.
  6. Delivery to the muscles.
  7. Respiration (mitochondria, the equation, anaerobic respiration in muscle and yeast).
  8. The exercise lab.
* **Scale transitions.** The scale panel steps through room, body, organ, tissue, cell, organelle and molecular levels. It says what each view enlarges, and shows a calibrated scale bar where the view is calibrated.
* **Two pathways.** Follow **oxygen** in or **carbon dioxide** out. Switch between them (X) where they travel side by side: at the barrier, in the heart and in the muscle.
* **Gas tracker.** It shows the partial pressure of O₂ and CO₂ at each of nine stages from the atmosphere to the mitochondria, where each gas goes next, and the haemoglobin loading. Its detail view has a pressure profile, a one-minute body balance and a conservation check.
* **65 hotspots.** Each has:
  * a classification (Core, Higher Tier, Support or Beyond GCSE, plus a KS3 flag);
  * KS3 text where flagged;
  * a misconception;
  * read-aloud narration;
  * a quick check.
* **Four field tasks** in the 3D scenes:
  * three processes, three places;
  * take control of a breath;
  * meet the molecules;
  * spot the products.
* **Six virtual investigations**, none of which is an AQA required practical:
  1. modelling ventilation (KS3);
  2. alveolar diffusion;
  3. the effect of exercise, with repeats and an anomaly;
  4. yeast fermentation and temperature;
  5. oxygen debt and recovery (includes Higher Tier);
  6. lung volumes from a spirometer trace.
  Each has an aim, variables, a prediction, a method, results from the shared model, analysis questions, a conclusion and a “Limits of this model” section.
* **Exchange-surfaces comparison.** Lungs, villi, gills, roots and leaves, with a surface area to volume ratio calculator.
* **Assessment.** 159 items worth 236 marks, all tagged AO1, AO2 or AO3:
  * 8 checkpoint challenges;
  * exam practice in sections A–D, including **four 6-mark questions** (alveoli, exercise, aerobic vs anaerobic, analysing a fictional class data set). Each has levels of response, a model answer and common errors.
  * Written answers are self-assessed against the mark scheme. The app never awards marks by keyword matching.
* **Field journal.** Includes:
  * observations;
  * diagrams whose labels unlock as structures are discovered;
  * specimen comparisons;
  * vocabulary with syllables and word parts;
  * predictions, investigations, calculations and exam answers.
  It exports as an HTML report or prints. There are 8 badges and a certificate.
* **Expedition lengths.** Express (15–20 min), Core (40–50 min) or Full (80–110 min, can be split over lessons).
* **Curriculum pathways.** KS3, Foundation, Higher or Advanced Exploration.
* **Missions, from a link:**
  * `?mission=breathing`
  * `?mission=airways`
  * `?mission=gasexchange`
  * `?mission=diffusion`
  * `?mission=respiration`
  * `?mission=anaerobic`
  * `?mission=exercise`
  * `?mission=fermentation`
* **Other link options:**
  * `?stop=<stop id>`, for example `?stop=mi_cristae`, opens a stop directly.
  * `?pathway=ks3` sets the pathway.
  * `?intro=0` skips the briefing.
  * `?quality=low` lightens the graphics.

## Controls

| Key | Action | Key | Action |
|---|---|---|---|
| N / P | Next / previous stop (guided) | M | Route map |
| G | Guided ⇄ free explore | Q | Return to the whole body |
| X | Switch O₂ ⇄ CO₂ pathway | E / Enter | Examine the hotspot in view |
| J | Field journal | B | Pause the biology |
| V | Focus mode | H | Help |
| Esc | Close a card or dialog; skip the cinematic | | |

Mouse: drag to look around and click hotspots or particles. Every action also has an on-screen button, and every hotspot and field-task target can be reached from an accessible list.

## Accessibility

* Keyboard operable throughout, with visible focus.
* Modal dialogs are labelled and return focus when closed.
* Polite live announcements.
* Display options: high contrast, reduced motion, large text, and a dyslexia-friendly font with syllable splits and word parts.
* Read-aloud narration and a pause control for the biology.
* Low graphics quality.
* Focus mode hides the panels.
* Charts are direct-labelled and come with tables.
* Interface strings are in `src/i18n/strings.js`.

## For developers

```bash
npm install
```

```bash
npm run build
```

```bash
npm test
```

```bash
npm test -- --browser
```

```bash
npm run serve
```

```bash
node tests/visual/shots.mjs docs/screenshots/1366x768 1366 768
```

```bash
node scripts/gen-docs.mjs
```

| Path | Contents |
|---|---|
| `src/sim/respiration.js` | The shared model: equations, air composition, Boyle's-law ventilation, diffusion, blood gases, exercise, oxygen debt, yeast, lung volumes, the one-minute body balance |
| `src/content/` | Stops, checkpoints, hotspots, questions, field tasks, vocabulary, misconceptions, curriculum classification, expeditions |
| `src/world/envs/` | The eleven 3D environments (procedural Three.js geometry) |
| `src/ui/` | Gas tracker, controls, scale panel, investigations, journal, report, quiz engine |
| `tests/run.mjs`, `tests/browser.mjs` | Automated tests (model, content, curriculum, acceptance) |
| `tests/visual/shots.mjs` | Screenshots of every stop and interface state |
| `scripts/gen-docs.mjs` | Regenerates the misconception register and assessment coverage from the code |

## Documentation

* [Scientific design](docs/SCIENTIFIC_DESIGN.md), written before the build.
* [Curriculum matrix](docs/CURRICULUM_MATRIX.md) and [curriculum audit](docs/CURRICULUM_AUDIT.md).
* [Science notes](docs/SCIENCE_NOTES.md), with the sources of every number.
* [Misconceptions](docs/MISCONCEPTIONS.md) and [assessment coverage](docs/ASSESSMENT_COVERAGE.md), both generated from the code.
* [Visual acceptance](docs/VISUAL_ACCEPTANCE.md), [testing](docs/TESTING.md), [performance](docs/PERFORMANCE.md) and the [QA summary](docs/QA_SUMMARY.md).
* [Limitations](docs/LIMITATIONS.md), [attribution](docs/ATTRIBUTION.md) and [deployment](docs/DEPLOYMENT.md).
* V1.1: [audit against Bloodstream](docs/BLOODSTREAM_AUDIT.md), [shared asset library](docs/ASSET_LIBRARY.md) and [before/after gallery](docs/GALLERY.md).
* [Changelog](CHANGELOG.md).

## Licence

MIT. Three.js is MIT-licensed (see [docs/ATTRIBUTION.md](docs/ATTRIBUTION.md)). All 3D models, diagrams, data sets and questions were made for this app. Data sets are fictional or model-generated and labelled as such.
