# Testing — Respiratory Expedition (1.1)

All testing was done on Linux in this repository's build environment, using headless **Chromium** (Playwright) with software WebGL (SwiftShader). No other browser, operating system, GPU, tablet or screen reader was tested. See [QA_SUMMARY.md](QA_SUMMARY.md) for what that leaves unverified.

## 1. How to run

```bash
npm test
```

```bash
npm test -- --browser
```

```bash
node tests/visual/shots.mjs docs/screenshots/1366x768 1366 768
```

```bash
node tests/visual/shots.mjs docs/screenshots/low 1366 768 quality=low
```

```bash
node tests/visual/keyboard.mjs docs/screenshots/keyboard
```

```bash
node tests/visual/perf.mjs high
```

```bash
node tests/visual/perf.mjs low
```

`npm test` runs the unit, content and curriculum checks (sections 1–5 below) in Node, in about two seconds. `--browser` also builds the app and runs the acceptance tests in a real browser, which takes several minutes with software WebGL.

## 2. Automated checks (`tests/run.mjs`)

59 checks in five sections (57 from V1.0, plus 2 added in V1.1).

| Section | Checks | What is covered |
|---|---|---|
| 1. Shared model | 18 | Balanced aerobic and anaerobic equations; energy ratio; air composition; ventilation direction and pressure size; zero-length frame (no NaN); Boyle's law; diffusion proportionality; SA:V; partial-pressure gradients; haemoglobin saturation; exercise trends; lactic acid threshold; oxygen debt; one-minute conservation of O₂, CO₂ and carbon; yeast temperature optimum; lung volumes |
| 2. Content integrity | 17 | 36 unique stops in 8 checkpoints; reciprocal O₂/CO₂ twins; 55–70 hotspots, each classified with a one-correct quick check; unique item ids; MCQ, match, order and calculation well-formed; mark schemes as long as the marks; AO and spec reference on every item; missions and expeditions reference real things; tracker conservation; no leftover kidney content. **V1.1:** exam practice is 40/40/20 AO1/AO2/AO3 (±5 %) with genuine AO3 items; every change of environment along the trip has a narrative bridge |
| 3. Curriculum | 10 | Non-required anatomy never Core; HT and Beyond rules; nothing marked Biology-only; pathway counting; six investigations with limits and none called a required practical; exactly one anomaly in the exercise data; AO1–3 and MS/WS skills covered; four 6-mark questions with levels; no keyword marking; every id in the curriculum matrix exists. |
| 4. Progress and storage | 8 | 0 % → 100 % on Higher and KS3, every length and mission completable; 8 badges, none earned on empty progress; Beyond does not affect the GCSE percentage; `respiratoryExpedition` namespace; no dead CSS rules; 3D molecule models have correct formulae, bonding and geometry |
| 5. Build and deliverables | 2 | `dist/app.js` exists with no CDN or API keys; every required document exists |

## 3. Browser acceptance tests (`tests/browser.mjs`)

32 tests run against the built app (25 from V1.0, plus 7 V1.1 regression tests) (`index.html` + `dist/app.js`) served over HTTP.

| Id | Test |
|---|---|
| AT-01 | Loads from static files with no console errors |
| AT-02 | The opening cinematic plays and can be skipped |
| AT-03 | Every one of the 36 stops can be reached and builds its environment without errors |
| AT-04 | Every hotspot anchor exists in its environment |
| AT-05 | The O₂ ⇄ CO₂ switch moves `br_o2` to `br_co2` and records the switch |
| AT-06 | The gas tracker shows partial pressures from the shared model |
| AT-07 | Holding the breath fully in flattens the diaphragm and completes the field task |
| AT-08 | Higher intensity in the exercise lab gives a higher heart rate and breathing rate |
| AT-09 | Every investigation produces results and a graph or table from the shared model |
| AT-10 | `?stop=mi_cristae` opens at that stop |
| AT-11 | All investigations open and each says it is NOT an AQA required practical |
| AT-12 | A 6-mark question shows level descriptors and is self-assessed |
| AT-13 | Every journal tab renders; the report downloads as HTML |
| AT-14 | High contrast applies |
| AT-15 | The map opens from its button and with M |
| AT-16 | Dialogs are labelled modal dialogs; a polite live region exists |
| AT-17 | Progress is saved under `respiratoryExpedition.progress.v1` and survives a reload |
| AT-18 | `?mission=fermentation` starts that mission at `cy_muscle` |
| AT-19 | `?quality=low` loads and renders |
| AT-20 | Foundation hides HT questions from the score but keeps them available |
| AT-21 | Tablet portrait (820 × 1100): the navbar stays in view |
| AT-23 | 1920 × 1080: no fixed panels overlap |
| AT-25 | Focus mode hides the panels |
| AT-32 | Scale notifications are small and dismissible |
| AT-40 | V1.1: a breath held at 60 % is described as held by CONTRACTED muscles, never as relaxed |
| AT-41 | V1.1: the camera stays inside the airway lumen at all four airway stops (sampled for 4 s each, < 0.75 of the local radius) |
| AT-42 | V1.1: only the current stop's hotspot markers are shown |
| AT-43 | V1.1: the gas tracker opens in its simple view (two bars, no detail) and is under 40 % of the window height |
| AT-44 | V1.1: `c_body` and `c_right` are seen from inside a vessel (camera in the vessel interior, lumen haze) |
| AT-45 | V1.1: rendering pauses while the tab is hidden and resumes when it is shown |
| AT-46 | V1.1: a change of environment shows its narrative bridge during the transition |
| AT-22 | No runtime errors were logged during the whole walkthrough |

(Numbers are kept from the series' shared acceptance list, so some are absent: they test features this app does not have.)

## 4. Visual and keyboard checks

* **Every stop, 1366 × 768, High quality.** `tests/visual/shots.mjs` screenshots all 36 stops and 9 interface states (tracker collapsed, compact and expanded; focus mode; large text with the dyslexia font; isolate O₂; three investigations). Each was inspected by eye against [VISUAL_ACCEPTANCE.md](VISUAL_ACCEPTANCE.md). Results are in [QA_SUMMARY.md](QA_SUMMARY.md); images are in `docs/screenshots/1366x768/`.
* **Every stop, Low quality.** All 36 stops again with `quality=low`; a selection is in `docs/screenshots/low/`.
* **Keyboard only.** `tests/visual/keyboard.mjs` drives the app with key presses alone: Tab to a hotspot, Enter to open its card, Esc to close it, N, M, J, X and H. It records where focus is at each step (`docs/screenshots/keyboard/keyboard.log`).

## 5. Results

### V1.1 (7 December 2026) — tests performed

| Run | Result |
|---|---|
| `npm test` | 59 / 59 passed |
| `npm test -- --browser` | 91 / 91 passed (59 + 32 browser, including AT-40 to AT-46) |
| Screenshots, High, 1366 × 768, 36 stops + UI states | Recaptured into `docs/screenshots/1366x768/` with the final build |
| Screenshots, Low, 1366 × 768 | Recaptured into `docs/screenshots/low/` |
| Keyboard walkthrough | Re-run (`docs/screenshots/keyboard/keyboard.log`) |
| All 36 cameras, 1280 × 800 | Inspected by eye; reframed where needed (see QA_SUMMARY) |
| Before/after gallery | 36 pairs in `docs/gallery/` |
| Performance, High and Low | Before and after in PERFORMANCE.md (software renderer) |

### V1.1 — tests still outstanding

* Real devices (school PCs, Chromebooks, iPads) with real GPUs: frame rates and build times are unknown.
* Firefox and Safari.
* A screen reader (NVDA, JAWS or VoiceOver) and touch input.
* A classroom trial with pupils and teachers.
* A review of the new anatomy by a subject specialist (lobe proportions, epithelium, septum).

### V1.0 (7 December 2026)

| Run | Result |
|---|---|
| `npm test` | 57 / 57 passed |
| `npm test -- --browser` | 82 / 82 passed (57 + 25 browser) |
| Screenshots, High, 36 stops + 9 UI states | Captured with no page errors |
| Screenshots, Low, 36 stops + 9 UI states | Captured with no page errors |
| Keyboard walkthrough | All steps worked; focus visible at every step; no errors |

## 6. Bugs found by testing and fixed

| Found by | Bug | Fix |
|---|---|---|
| V1.1 screenshots | Backdrop sphere rendered black | Colour-space conversion added to the shader |
| V1.1 flight test | Camera flights between airway stops cut through the wall | Flights follow the airway centre line (AT-41) |
| V1.1 flight test | Flight end triggered arrival twice | Flights end through `teleportToStop` |
| V1.1 screenshots | Hotspot sprites far too large inside narrow airways | Marker range set from the local airway radius |
| V1.1 screenshots | The epithelium fill box hid the cells | Inset |
| V1.1 screenshots | Vessel interiors showed black open ends; texture ran the wrong way | End caps in lumen colour; UVs corrected |
| V1.1 screenshots | Muscle striations ran along the fibre instead of across it | Cylinder UVs swapped |
| V1.1 screenshots | Lamellar bodies stuck out of the type II cell | Placed inside the cell volume |
| V1.1 screenshots | A lab hotspot sat on the wall sign | Anchor moved beside the monitor |
| V1.1 performance | Alveoli 1.2 M triangles at High | Coarser field sampling; no visible change |
| Browser boot | A zero-length first frame gave NaN in the ventilation model, which broke the particle path and the diaphragm and rib geometry | `dt` guard and an initial breath fraction; a unit test for the zero-length frame |
| Screenshots | The gas tracker printed “nullnull” where optional lines were absent | Optional children filtered out |
| Screenshots | The sternum stayed opaque in the lungs-only view | It fades with the thorax |
| Screenshots | The glucose model at the equation stop was hidden under the left panel | New viewpoint |
| Screenshots (Low) | The “carbon dioxide” and “water” labels overlapped; a hotspot covered “O 18 → 18” | Labels shortened and spaced; hotspot moved below the count |
| Keyboard walkthrough | Closing a card with Esc sent focus to the 3D canvas instead of the hotspot that opened it. The button had been rebuilt on discovery and was hidden by marker de-cluttering | Focus returns to the opening control, found again by its label; a focused or just-closed hotspot now wins marker overlaps |
| Content tests | Missing syllable splits, wrong spec references (4.2.2.1 → 4.2.2.2), unused CSS rules | Fixed in content; the CSS audit now runs in the suite |
