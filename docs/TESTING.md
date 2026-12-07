# Testing — Respiratory Expedition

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

57 checks in five sections.

| Section | Checks | What is covered |
|---|---|---|
| 1. Shared model | 18 | Balanced aerobic and anaerobic equations; energy ratio; air composition; ventilation direction and pressure size; zero-length frame (no NaN); Boyle's law; diffusion proportionality; SA:V; partial-pressure gradients; haemoglobin saturation; exercise trends; lactic acid threshold; oxygen debt; one-minute conservation of O₂, CO₂ and carbon; yeast temperature optimum; lung volumes |
| 2. Content integrity | 15 | 36 unique stops in 8 checkpoints; reciprocal O₂/CO₂ twins; 55–70 hotspots, each classified with a one-correct quick check; unique item ids; MCQ, match, order and calculation well-formed; mark schemes as long as the marks; AO and spec reference on every item; missions and expeditions reference real things; tracker conservation; no leftover kidney content |
| 3. Curriculum | 10 | Non-required anatomy never Core; HT and Beyond rules; nothing marked Biology-only; pathway counting; six investigations with limits and none called a required practical; exactly one anomaly in the exercise data; AO1–3 and MS/WS skills covered; four 6-mark questions with levels; no keyword marking; every id in the curriculum matrix exists |
| 4. Progress and storage | 8 | 0 % → 100 % on Higher and KS3, every length and mission completable; 8 badges, none earned on empty progress; Beyond does not affect the GCSE percentage; `respiratoryExpedition` namespace; no dead CSS rules; 3D molecule models have correct formulae, bonding and geometry |
| 5. Build and deliverables | 2 | `dist/app.js` exists with no CDN or API keys; every required document exists |

## 3. Browser acceptance tests (`tests/browser.mjs`)

25 tests run against the built app (`index.html` + `dist/app.js`) served over HTTP.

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
| AT-22 | No runtime errors were logged during the whole walkthrough |

(Numbers are kept from the series' shared acceptance list, so some are absent: they test features this app does not have.)

## 4. Visual and keyboard checks

* **Every stop, 1366 × 768, High quality.** `tests/visual/shots.mjs` screenshots all 36 stops and 9 interface states (tracker collapsed, compact and expanded; focus mode; large text with the dyslexia font; isolate O₂; three investigations). Each was inspected by eye against [VISUAL_ACCEPTANCE.md](VISUAL_ACCEPTANCE.md). Results are in [QA_SUMMARY.md](QA_SUMMARY.md); images are in `docs/screenshots/1366x768/`.
* **Every stop, Low quality.** All 36 stops again with `quality=low`; a selection is in `docs/screenshots/low/`.
* **Keyboard only.** `tests/visual/keyboard.mjs` drives the app with key presses alone: Tab to a hotspot, Enter to open its card, Esc to close it, N, M, J, X and H. It records where focus is at each step (`docs/screenshots/keyboard/keyboard.log`).

## 5. Results (7 December 2026)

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
| Browser boot | A zero-length first frame gave NaN in the ventilation model, which broke the particle path and the diaphragm and rib geometry | `dt` guard and an initial breath fraction; a unit test for the zero-length frame |
| Screenshots | The gas tracker printed “nullnull” where optional lines were absent | Optional children filtered out |
| Screenshots | The sternum stayed opaque in the lungs-only view | It fades with the thorax |
| Screenshots | The glucose model at the equation stop was hidden under the left panel | New viewpoint |
| Screenshots (Low) | The “carbon dioxide” and “water” labels overlapped; a hotspot covered “O 18 → 18” | Labels shortened and spaced; hotspot moved below the count |
| Keyboard walkthrough | Closing a card with Esc sent focus to the 3D canvas instead of the hotspot that opened it. The button had been rebuilt on discovery and was hidden by marker de-cluttering | Focus returns to the opening control, found again by its label; a focused or just-closed hotspot now wins marker overlaps |
| Content tests | Missing syllable splits, wrong spec references (4.2.2.1 → 4.2.2.2), unused CSS rules | Fixed in content; the CSS audit now runs in the suite |
