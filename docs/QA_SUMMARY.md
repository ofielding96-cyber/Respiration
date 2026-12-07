# QA summary — Respiratory Expedition 1.1.0

Date: 7 December 2026. Details of each test are in [TESTING.md](TESTING.md); measurements are in [PERFORMANCE.md](PERFORMANCE.md); before/after images of every stop are in [GALLERY.md](GALLERY.md).

## V1.1 — what was checked

| Area | Method | Result |
|---|---|---|
| Model, content, curriculum, progress, build | `npm test`: automated checks, including two new V1.1 checks (AO balance, narrative bridges) | 59 / 59 pass |
| Behaviour in a browser | `npm test -- --browser`: acceptance tests in headless Chromium, including seven new V1.1 regression tests (AT-40 to AT-46) | 32 / 32 pass (91 / 91 overall) |
| All 36 cameras (§18) | Every stop screenshotted at 1280 × 800 High and inspected by eye; reframed where needed | Done: muscle exchange views, mitochondrion overview, alveolar section, lab hotspot moved off the sign |
| Low quality | Alveoli, airways and other heavy scenes captured at `quality=low` and inspected | Renders correctly; triangles about half of High |
| Before/after | Every V1.0 stop screenshot paired with its V1.1 screenshot | 36 pairs in `docs/gallery/` |
| Performance | `tests/visual/perf.mjs` High and Low, before and after | Recorded in PERFORMANCE.md. Software renderer only; no real-device claim |

### V1.0 known issues: status in V1.1

| V1.0 issue | V1.1 status |
|---|---|
| The e_cilia arrow passed close to a hotspot marker | **Fixed.** The arrow was raised and the anchor moved |
| Large gas symbols near the camera at mu_o2 / mu_co2 | **Fixed.** New oblique viewpoints and about half the particles |
| A hotspot over the lab sign's subtitle | **Fixed.** The anchor was moved beside the monitor |
| Renderer kept running in a hidden tab | **Fixed.** It pauses (AT-45) |
| Exam practice AO balance 44 / 44 / 11 % | **Fixed.** Now 41 / 41 / 19 % with genuine AO3 items |
| Draw calls above budget (torso, molecules, muscle) | Unchanged for molecules (157). Airways now uses 184 at High because of chunked meshing. Recorded, not fixed |

### V1.1 known issues

1. **Heavier meshes.** The organic anatomy raises triangle counts (alveoli 812 k at High, 342 k at Low) and first-visit build time (up to about 2.5 s with a software renderer). This should be checked on real school devices.
2. **The al_duct far wall** shows the capillary pattern as a regular texture. It reads well at the guided viewpoint but looks repetitive if the pupil flies far away.
3. **c_left stays schematic** by design: it is the navigation aid, and the vessel interiors are at c_body and c_right.

### Not tested (unchanged from V1.0)

The V1.0 list in §5 below still applies to V1.1:

* only Chromium was used;
* only software WebGL was used;
* there was no screen reader, no touch input and no classroom trial.

---

# QA summary — Respiratory Expedition 1.0.0 (for reference)

Date: 7 December 2026. Details of each test are in [TESTING.md](TESTING.md); measurements are in [PERFORMANCE.md](PERFORMANCE.md).

## 1. What was tested, and how

| Area | Method | Result |
|---|---|---|
| Model, content, curriculum, progress, build | `npm test`: 57 automated checks | 57 / 57 pass |
| Behaviour in a browser | `npm test -- --browser`: 25 acceptance tests in headless Chromium | 25 / 25 pass (82 / 82 overall) |
| Every stop, High quality, 1366 × 768 | 36 screenshots + 9 interface states, inspected by eye | All render; see §2 |
| Every stop, Low quality, 1366 × 768 | 36 screenshots + 9 interface states, inspected by eye | All render; no page errors |
| Keyboard only | Scripted walkthrough with key presses alone | Works; one focus bug found and fixed |
| Performance | `renderer.info` per environment at High and Low | Triangles within budget; 3 draw-call budgets and most Low ratio targets missed (see PERFORMANCE.md) |
| 1920 × 1080 and tablet portrait | AT-21 and AT-23 | No panel overlaps; navbar in view |

## 2. Visual acceptance outcome

Each environment was checked against the criteria in [VISUAL_ACCEPTANCE.md](VISUAL_ACCEPTANCE.md) using the screenshots in `docs/screenshots/`. G1–G6 are the general criteria.

| Env | Must show | Must not show | G1 camera clear | G2 no overlaps | G3 mesh | G4 light | G5 scale | G6 not colour only | Notes |
|---|---|---|---|---|---|---|---|---|---|
| torso | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Lobes, cardiac notch, domed diaphragm visible in the lungs-only view |
| torso (mechanics) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Diaphragm down and ribs up and out at full breath in (AT-07) |
| airways | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | C-rings, plates, then smooth-muscle bands only |
| epithelium | ✓ | ✓ | ✓ | Partial | ✓ | ✓ | ✓ | ✓ | At `e_cilia` the “mucus is moved towards the throat” arrow passes close to a hotspot marker |
| alveoli | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Red blood cells only in capillaries |
| barrier | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Legend: “particles are symbols, hugely enlarged” |
| circulation | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Direction arrows on the vessels; no blue blood |
| muscle | ✓ | ✓ | Partial | ✓ | ✓ | ✓ | ✓ | ✓ | At `mu_o2` and `mu_co2`, gas symbols drifting in the capillary sometimes pass close to the camera and look large |
| mito | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | At `mi_outer` a neighbouring mitochondrion is out of focus in the lower-left corner; it reads as context, not a fault |
| molecules | ✓ | ✓ | ✓ | ✓ (after fix) | ✓ | ✓ | ✓ | ✓ | Label overlap and a hotspot over the atom count were fixed |
| anaerobic | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Muscle: lactic acid only, “no carbon dioxide” label. Yeast: budding cells, bubbles |
| lab | ✓ | ✓ | ✓ | Partial | ✓ | ✓ | ✓ | ✓ | “Simulated data – fictional participant” on the monitor; a hotspot marker sits on the end of the wall sign's subtitle |

**Overall:** every environment meets its “must show” and “must not show” criteria. Three minor composition issues remain (marked Partial). None hides content needed for the lesson.

## 3. Interface states

| State | Outcome |
|---|---|
| Gas tracker collapsed, compact, expanded | ✓ Expanded view shows pressure profile, one-minute balance and conservation check |
| Focus mode | ✓ Panels hidden; 3D view and navbar remain |
| Large text + dyslexia font | ✓ All panels reflow; side panels scroll |
| Isolate O₂ | ✓ |
| Investigations (oxygen debt, lung volumes, yeast) | ✓ Graphs direct-labelled, tables present, “NOT an AQA required practical” badge |
| Keyboard: Tab, Enter, Esc, N, M, J, X, H | ✓ Focus visible at every step; focus returns to the hotspot after a card closes |

## 4. Known issues

1. **Three minor visual overlaps** (§2): the e_cilia arrow and a hotspot; large gas symbols near the camera at mu_o2/mu_co2; a hotspot over the lab sign's subtitle.
2. **Draw calls above budget** in torso (142), molecules (157) and muscle (115 at High). Fine on any GPU, but not what was planned.
3. **Low-quality reductions** are smaller than the targets set in advance in most scenes.
4. **The AO balance across all items is weighted to AO1** (56 %) because of the 65 short hotspot checks. The exam-practice section alone is 44 / 44 / 11 %.
5. **The renderer keeps running in a hidden tab** (the browser throttles it).

## 5. What has NOT been tested

Be aware of these before relying on the app in class:

* **Only Chromium.** Firefox, Safari (including iPad) and Edge were not tested. Edge uses the same engine as Chromium, so it is lower risk; Safari is the main unknown.
* **Only software WebGL.** No real GPU, Chromebook, iPad or school PC. Frame rates on real devices are unknown.
* **No screen reader.** Labels, roles, live regions and focus order were checked in code and by script, but not with NVDA, JAWS or VoiceOver.
* **No touch input.** Buttons are large enough, but dragging the 3D view and sliders by touch was not tried.
* **No pupils or teachers** have used it yet. Timings for Express, Core and Full are estimates.
* **Read-aloud narration** depends on the browser's speech voices, which headless Chromium does not have.
* **Printing** the journal report was not checked on paper.

## 6. Sign-off

All automated checks pass. Every one of the 36 stops was seen in a real browser at High and Low quality and judged acceptable against criteria written before the build. The remaining issues are minor and recorded above. The limits of testing in §5 are real and should be closed with a trial on school devices before wide use.
