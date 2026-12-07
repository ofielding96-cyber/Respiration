# Shared asset library — Respiratory Expedition 1.1

V1.1 moved reusable 3D assets into `src/world/lib/`, so later apps in the *Biology Expeditions* series can share them. Each asset records where it came from (source app, version, file) and what was changed. Every asset is procedural code in this repository: **no third-party models, meshes or images are used.**

## 1. Third-party and licensed models (brief §4)

Licensed anatomy models (e.g. Sketchfab, BodyParts3D, Z-Anatomy) were considered. None is used, because their redistribution terms in a pupil-facing, freely copied ZIP could not be verified from this environment. Every shape is generated at run time from code in this repository (MIT licence, see [ATTRIBUTION.md](ATTRIBUTION.md)). If a licensed model is added later, record its licence, author, URL and the exact redistribution permission in ATTRIBUTION.md before it ships.

## 2. Assets

| Asset (module → export) | Source app and version | Source file | Changes for Respiratory 1.1 | Used in |
|---|---|---|---|---|
| Biconcave red blood cell `lib/blood.js → rbcGeometry` | Bloodstream Expedition 1.0.0 (`Circulatory-system-`, `f92f396`) | `src/world/cells.js` (`makeRBCGeometry`) | Unchanged shape (Evans–Fung, one closed surface); radial and profile resolution are parameters, for LOD. `parts.js → redBloodCellGeo` is the same surface | alveoli, circulation, epithelium, muscle (via `flowingRBCs` or `redBloodCellGeo`) |
| Red-cell material `lib/blood.js → rbcMaterial` | Bloodstream 1.0.0 | `src/world/cells.js` (`makeRBCMaterial`) | Per-instance oxygenation colour (bright → dark red, never blue) | as above |
| Flowing cells `lib/blood.js → flowingRBCs` | Bloodstream 1.0.0 | `src/world/cells.js` (flow loop) | Single-file "squeeze" mode for capillaries; `clearOf` keeps cells out of hotspot markers; LOD parameters | alveoli, circulation, epithelium |
| Endothelium texture `lib/blood.js → endotheliumTexture` | Bloodstream 1.0.0 | `src/world/textures.js` (`makeLiningTexture`) | Grey-scale so it tints any wall; cells elongated along the flow | circulation, muscle |
| Striation texture `lib/blood.js → striationTexture` | Bloodstream 1.0.0 | `src/world/textures.js` (`makeStriationTexture`) | Finer, softer A/I bands and Z-lines; nuclei optional | muscle, mito, anaerobic |
| Lighting looks `lib/lighting.js → LOOKS, applyLook` | Derived from Bloodstream 1.0.0 | `src/world/world.js` (scene lighting) | Named presets (anatomy, airway, alveolar, lumen, tissue, cell, studio) | torso, airways, epithelium, alveoli, barrier (other scenes use the same values through `addLights` and `backdrop`) |
| Gradient backdrop `lib/lighting.js → backdrop` | New in Respiratory 1.1 | — | Dithered vertical gradient with a soft glow; no black voids | torso, circulation, mito, molecules, anaerobic |
| SDF toolkit `lib/sdf.js` (`SDFGrid`, `meshField`, `meshCones`, `sampleSparse`, `smin`, `smax`, `sdRoundCone`, `filterTris`) | New in Respiratory 1.1 | — | Naive Surface Nets, chunked narrow-band sampling, sparse block skipping | torso, airways, alveoli |
| Thorax anatomy `lib/thorax.js` (`buildLung`, `growTree`, `heartGeometry`, `withThoraxDeform`, …) | New in Respiratory 1.1 | — | Lungs from the thoracic cavity; lobes and fissures; one shared breathing deformation | torso |
| Tissue materials `lib/tissue.js` (`alveolarWallMat`, `ghostMat`, `lungSurfaceMat`) | New in Respiratory 1.1 | — | World-space (triplanar) cellular detail for UV-less SDF surfaces | torso, alveoli |
| Tissue base material `materials.js → bioMat` | Digestive Expedition 1.3.0 | `src/world/materials.js` | Unchanged approach (world-space mottle, soft rim) | all scenes |
| Flow symbols `kit.js` (`subGeo`, `flowAlong`, `randomWalkers`, …) | Renal Expedition 1.2.0 | `src/world/kit.js` | Respiratory symbols (O₂, CO₂, glucose, water, lactic acid, ethanol); `clear` option for walkers | all cell- and molecule-scale scenes |

## 3. Using an asset in another app

Copy the module with its header comment, which carries the source line, and keep the `SOURCE:` note. Assets depend only on `three` (0.187) and, for `bioMat`, on `materials.js`.
