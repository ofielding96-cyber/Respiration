# Performance — Respiratory Expedition 1.1

V1.1 figures were measured on 7 December 2026 with `node tests/visual/perf.mjs high` and `node tests/visual/perf.mjs low` (1366 × 768, each environment's first stop), on the same machine and in the same way as the V1.0 figures, which are kept further down for reference.

## Important caveat

The test machine has **no GPU**. Chromium drew every frame with **SwiftShader**, a software (CPU) renderer. So:

* **Triangle counts, draw calls, geometries and textures** are exact. They do not depend on the renderer.
* **Frame times are not representative.** They show which scenes are relatively heavy, but a school laptop with even basic integrated graphics will be many times faster. No figure here is a frames-per-second claim for real devices.
* **No real device** (Chromebook, iPad, school PC) was tested for V1.0 or V1.1.

## V1.1: before → after

| Env | Tris High V1.0 | Tris High V1.1 | Tris Low V1.0 | Tris Low V1.1 | Calls High | Calls Low | Build ms (High) | Frame ms High, SwiftShader | Frame ms Low, SwiftShader |
|---|---|---|---|---|---|---|---|---|---|
| torso | 85 k | 373 k | 48 k | 181 k | 142 → 174 | 142 → 143 | 0 → 1 | 65 → 97 | 42 → 61 |
| airways | 177 k | 594 k | 111 k | 278 k | 19 → 184 | 19 → 103 | 715 → 1779 | 63 → 135 | 44 → 87 |
| epithelium | 112 k | 477 k | 68 k | 242 k | 19 → 24 | 19 → 24 | 766 → 2305 | 287 → 219 | 170 → 136 |
| alveoli | 41 k | 812 k | 19 k | 342 k | 29 → 33 | 29 → 30 | 1041 → 1623 | 216 → 316 | 82 → 198 |
| barrier | 95 k | 137 k | 64 k | 105 k | 25 → 22 | 25 → 22 | 1135 → 2143 | 196 → 190 | 156 → 146 |
| circulation | 147 k | 296 k | 93 k | 157 k | 52 → 54 | 52 → 54 | 858 → 1766 | 60 → 66 | 46 → 46 |
| muscle | 201 k | 189 k | 108 k | 101 k | 115 → 107 | 70 → 62 | 666 → 2090 | 453 → 246 | 306 → 133 |
| mito | 82 k | 67 k | 40 k | 33 k | 44 → 41 | 38 → 35 | 1166 → 1552 | 67 → 53 | 38 → 39 |
| molecules | 40 k | 41 k | 40 k | 41 k | 157 → 158 | 157 → 158 | 795 → 1309 | 23 → 28 | 20 → 24 |
| anaerobic | 29 k | 30 k | 26 k | 27 k | 20 → 21 | 20 → 21 | 722 → 1343 | 36 → 44 | 28 → 36 |
| lab | 3 k | 3 k | 3 k | 3 k | 36 → 34 | 36 → 34 | 1167 → 1786 | 65 → 54 | 48 → 41 |

| Measure | V1.0 | V1.1 |
|---|---|---|
| `dist/app.js` (minified) | 1.06 MB; 309 kB gzipped | 1.13 MB; 334 kB gzipped |
| Time to first environment (local server, SwiftShader) | 1.4 s High, 1.3 s Low | 2.2 s High, 1.8 s Low |
| JavaScript heap after visiting all 11 environments | 23 MB High, 21 MB Low | 73 MB High, 43 MB Low |
| External requests at run time | None | None |

### Reading the table

* **V1.1 draws more triangles where the anatomy became organic.** Lungs, airways, epithelium and alveoli are now meshed from signed distance fields instead of being made from spheres and cylinders. The alveoli went from 41 k to 812 k triangles at High. Fine detail (capillaries, cell borders) is drawn by the shader, so the mesh can stay coarser. During V1.1 the alveolar mesh was coarsened from 1.22 M to 812 k triangles at High and to 342 k at Low, with no visible change (see the gallery).
* **Where V1.1 removed overdraw, software frame time fell** even though triangles rose: epithelium 287 → 219 ms, muscle 453 → 246 ms, barrier 196 → 190 ms (High). Translucent fill boxes, see-through fibres and surplus particles were the cost, not triangles.
* **Airway draw calls rose** (19 → 184 at High, 103 at Low). This is because the lumen is meshed in chunks so that parts out of view are skipped.
* **Build times rose** to 1.3–2.5 s per environment on first visit, because of meshing. Each environment is built once and then cached.
* **Low quality now does more.** Low halves or better the triangles of every large V1.1 scene: torso 49 %, airways 47 %, epithelium 51 %, alveoli 42 %. It also uses a 0.85 pixel ratio and fewer cilia, red cells and particles.

## V1.1 changes that keep the app light

* **Rendering and simulation pause while the tab is hidden** (Page Visibility API). Audio is suspended and resumes, and there is no time jump on return (test AT-45).
* **Sparse SDF sampling.** 4³ blocks far from any surface are skipped, and meshing is chunked so that hidden chunks are not built.
* **Cilia are bent in the vertex shader** (one instanced draw), not on the CPU.
* **Hotspot markers are drawn only for the current stop.**
* **Lighter red-cell geometry inside vessels** (18 × 6 segments at High, 14 × 6 at Low).

---

# V1.0 reference figures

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
* The biology can be paused (B). (V1.0: the renderer did not stop when the tab was hidden. Fixed in V1.1.)
