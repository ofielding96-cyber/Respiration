# Performance — Respiratory Expedition

Measured on 7 December 2026 with `node tests/visual/perf.mjs high` and `node tests/visual/perf.mjs low`, at 1366 × 768, at each environment's first stop. Budgets were set before the build in [VISUAL_ACCEPTANCE.md](VISUAL_ACCEPTANCE.md).

## Important caveat

The test machine has **no GPU**. Chromium drew every frame with **SwiftShader**, a software (CPU) renderer. So:

* **Triangle counts, draw calls, geometries and textures** are exact. They do not depend on the renderer.
* **Frame times are not representative.** They show which scenes are relatively heavy, but a school laptop with even basic integrated graphics will be many times faster. No figure here is a frames-per-second claim for real devices.
* No real device (Chromebook, iPad, school PC) was tested.

## Download and start-up

| Measure | Value |
|---|---|
| `dist/app.js` (Three.js and all content, minified) | 1.06 MB; 309 kB gzipped |
| External requests at run time | None. All textures are generated in the browser |
| Time to first environment (local server, SwiftShader) | 1.4 s High, 1.3 s Low |
| JavaScript heap after visiting all 11 environments | 23 MB High, 21 MB Low |

## Per environment

Triangles and draw calls are from `renderer.info` for one frame. Build is the time to create the environment on its first visit (including the camera flight's start).

| Env | Tris High | Budget | Tris Low | Low ÷ High | Low target | Calls High | Budget | Calls Low | Build ms (High) | Frame ms, SwiftShader (High / Low) |
|---|---|---|---|---|---|---|---|---|---|---|
| torso | 84 878 | 400 k ✓ | 48 026 | 57 % | ≤ 50 % ✗ | 142 | 120 ✗ | 142 | 0 (built at start) | 65 / 42 |
| airways | 177 482 | 450 k ✓ | 111 156 | 63 % | ≤ 50 % ✗ | 19 | 80 ✓ | 19 | 715 | 63 / 44 |
| epithelium | 112 488 | 500 k ✓ | 67 816 | 60 % | ≤ 40 % ✗ | 19 | 60 ✓ | 19 | 766 | 287 / 170 |
| alveoli | 40 798 | 600 k ✓ | 19 182 | 47 % | ≤ 50 % ✓ | 29 | 80 ✓ | 29 | 1 041 | 216 / 82 |
| barrier | 94 824 | 250 k ✓ | 63 544 | 67 % | ≤ 50 % ✗ | 25 | 60 ✓ | 25 | 1 135 | 196 / 156 |
| circulation | 146 834 | 250 k ✓ | 92 738 | 63 % | ≤ 60 % ✗ | 52 | 60 ✓ | 52 | 858 | 60 / 46 |
| muscle | 200 796 | 500 k ✓ | 108 100 | 54 % | ≤ 50 % ✗ | 115 | 80 ✗ | 70 | 666 | 453 / 306 |
| mito | 82 120 | 300 k ✓ | 40 492 | 49 % | ≤ 60 % ✓ | 44 | 60 ✓ | 38 | 1 166 | 67 / 38 |
| molecules | 39 822 | 150 k ✓ | 39 822 | 100 % | ≤ 70 % ✗ | 157 | 120 ✗ | 157 | 795 | 23 / 20 |
| anaerobic | 29 336 | 300 k ✓ | 25 904 | 88 % | ≤ 50 % ✗ | 20 | 60 ✓ | 20 | 722 | 36 / 28 |
| lab | 3 036 | 150 k ✓ | 3 036 | 100 % | ≤ 70 % ✗ | 36 | 80 ✓ | 36 | 1 167 | 65 / 48 |

## Assessment against the budgets

* **Triangles: every environment is within its High budget**, most by a wide margin. The largest scene (muscle, about 200 k) is at 40 % of its budget.
* **Draw calls: three environments exceed their budget.**
  * *Torso* (142 against 120): the ribs, intercostals and organs are separate meshes so that each can fade or move with the breathing model.
  * *Molecules* (157 against 120): each atom and bond is its own mesh so that pupils can click individual molecules.
  * *Muscle* (115 against 80, at High only).
  * About 150 draw calls is well within what integrated graphics handle at 60 frames per second, so this is recorded rather than fixed. Merging the rib and atom meshes is the obvious next step if real devices struggle.
* **Low-quality reduction: the ratio targets are mostly missed.** Low quality reduces triangles by 33–53 % in the larger scenes, not the 50–60 % planned. Molecules and lab do not change at Low because they are already small (40 k and 3 k triangles). Every Low scene is under 112 k triangles, so the absolute load is small. The targets were stricter than needed, but they were set in advance and are reported as missed.
* **The heaviest scenes for a software renderer are muscle, epithelium, alveoli and barrier.** Their cost is in overdraw from overlapping transparent layers and particles, not in triangles. This is where a slow device would struggle first; Low quality cuts their software frame time by 20–62 %.
* **No environment builds more than 100 000 instances of one geometry** (the rule from Renal Expedition). The largest instanced set is the 1 246 cilia in the epithelium (fewer at Low); no other is above 500.
* **Memory is steady.** Geometries and textures rise as environments are visited and kept cached for quick return (410 geometries and 35 textures after all 11). Nothing grows while a scene runs.

## Things that keep the app light

* All textures (cell sheets, membranes, labels) are drawn on canvases in the browser; none is downloaded. The largest (the alveolar cell sheet) is halved at Low.
* Environments are built only when first visited.
* Particle counts, tube segments and sphere detail fall at Low quality.
* The biology can be paused (B). The renderer does not yet stop when the tab is hidden; browsers throttle hidden tabs anyway.
