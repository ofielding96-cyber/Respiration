# Audit against Bloodstream Expedition — Respiratory Expedition 1.1

The V1.1 brief named **Bloodstream Expedition** as the visual benchmark (`ofielding96-cyber/Circulatory-system-`, `bloodstream-field-trip` 1.0.0, commit `f92f396`, 6 December 2026). Before any rebuild, both apps were run side by side in the same headless Chromium (SwiftShader, 1280 × 800). Every Respiratory stop was compared with the nearest Bloodstream scene. This document records what that comparison found and what V1.1 did about it.

The brief's rule was **"Do not make Respiratory Expedition bigger. Make it better."** V1.1 keeps the same 36 stops, 8 checkpoints, investigations, assessments, journal, accessibility settings, pathways and saved-progress format.

## 1. What Bloodstream does better (findings from V1.0)

| # | Area | Bloodstream 1.0 | Respiratory 1.0 | Severity |
|---|---|---|---|---|
| 1 | Atmosphere | Every scene is lit as if from inside a fluid: plasma-red or tissue-straw haze, warm hemisphere light, headlamp | Near-black fog everywhere; structures looked like models floating in space | High |
| 2 | Vessel interiors | Endothelium-lined lumen with biconcave cells tumbling in plasma | Circulation shown only as a schematic tube map | High |
| 3 | Red blood cells | One closed Evans–Fung biconcave surface, matte "light-through" material | Lathe-built cell with pole pin-holes and a seam | Medium |
| 4 | Organic forms | Vessels branch with smooth, flared junctions | Lungs were ellipsoids, airways were joined cylinders, alveoli were spheres | High |
| 5 | Camera | Stays inside the lumen; flights follow the vessel | Airway cameras could leave the lumen; flights cut straight through walls | High |
| 6 | Surface detail | Tileable cobblestone lining, striated muscle texture | Flat colours with mottle only | Medium |
| 7 | Overlays | Few labels, hotspot markers only near the subject | Markers from every stop visible at once; an arrow overlapped a marker in the epithelium | Medium |
| 8 | Particle load | Particles used sparingly | Muscle and barrier scenes crowded with symbols | Medium |

Where Respiratory 1.0 was already ahead, it was kept: the shared numerical model and gas tracker, the six investigations, AO-tagged assessment, the O₂/CO₂ pathway switch, and the accessibility settings.

## 2. Stop-by-stop comparison and response

| Stops | Nearest Bloodstream scene | V1.1 response |
|---|---|---|
| `t_body`, `t_head`, `t_lungs`, `t_three` | Heart and great vessels specimen | Lungs rebuilt from the thoracic cavity (SDF): lobes, oblique and horizontal fissures, cardiac notch, cardiac impression. Selective isolation (whole body / lungs and heart / airway tree / breathing muscles) replaces transparency. Soft studio backdrop. |
| `m_inhale`, `m_exhale`, `m_exercise` | — | One shared GPU deformation moves lungs, heart, vessels, airway tree and rings with the diaphragm and ribs, so nothing separates. The muscle-state text says "held contracted" while a breath is held, never "relaxed". |
| `a_trachea` … `a_terminal` | Inside the aorta | Organic airway lumen (C-rings with a flat posterior wall, trachealis muscle, mucosal folds) meshed from one field. The camera is confined to the lumen and flights follow the centre line (maximum 0.32 r off-axis in the flight test). |
| `e_cilia`, `e_clear` | — | Pseudostratified epithelium: ciliated, goblet and basal cells, basement membrane, capillary. Cilia beat in metachronal waves on the GPU. Periciliary liquid and mucus are separate layers, and mucus moves towards the pharynx. The arrow no longer overlaps a hotspot marker. |
| `al_duct`, `al_inside`, `al_net`, `al_section` | Capillary bed | Alveolar duct and sac meshed as shared septa, with a world-space capillary pattern that matches near and far. `al_section` is now a continuous curved septum with capillaries in section, not a flat slab. |
| `br_layers`, `br_o2`, `br_co2`, `br_hb` | Capillary wall close-up | The barrier is joined to the real wall, thin and continuous. Every layer is coloured differently and labelled with leader lines. |
| `c_left` | Route map | Kept as the schematic overview: the navigation aid. |
| `c_body`, `c_right` | Inside the aorta / vena cava | Now seen from INSIDE an artery and the vena cava: endothelium lining, biconcave red cells (bright or dark red by oxygenation), dissolved glucose or CO₂, warm lumen haze. |
| `mu_tissue`, `mu_o2`, `mu_co2`, `mu_fibre` | Muscle capillary bed | Fibres are opaque, with striations ACROSS the fibre. Myofibrils have bands in register, with mitochondria between them. Capillaries have an endothelium texture. About half as many particles; cameras reframed. |
| `mi_outer`, `mi_cristae` | — | Warm cytoplasm backdrop, striated myofibrils, smaller symbols. Glycolysis is shown in the cytoplasm. Inner-membrane (ETC / ATP synthase) detail is Beyond GCSE and hidden by default. |
| `mo_equation`, `cy_muscle`, `cy_yeast`, `lab_*` | — | Soft gradient backdrops replace black voids; the lab has a ceiling. |

## 3. What was deliberately not copied

* Bloodstream's heartbeat vertex animation on vessel walls: it would compete with the breathing animation.
* Bloodstream's free-roam pilot controls: Respiratory keeps its guided-stop navigation.
* No Bloodstream content, text or questions: only rendering techniques and asset code (see [ASSET_LIBRARY.md](ASSET_LIBRARY.md)).

The before/after evidence for every stop is in [GALLERY.md](GALLERY.md).
