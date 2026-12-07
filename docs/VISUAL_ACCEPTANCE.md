# Visual acceptance criteria — Respiratory Expedition

Established before implementation (pre-development audit, step 6). Every guided stop is screenshotted in a real
(headless Chromium) browser and inspected by eye against these criteria. The outcome of each check is recorded in the
**Outcome** section at the end, which is filled in after testing. Screenshots are in `docs/screenshots/`.

## Criteria for every environment

* **G1** Nothing obscures the camera at the default viewpoint. No particle, cell or wall fragment sits within the near clipping range.
* **G2** Labels and hotspot markers do not overlap each other or the HUD panels at 1366 × 768 and at 1920 × 1080.
* **G3** No visible seams, holes, z-fighting or broken meshes in the default view.
* **G4** Lighting is soft and anatomical. The scene is not too dark (mean luminance of the 3D view is above about 0.18) and has no blown-out highlights.
* **G5** The scale panel states whether the view is calibrated or illustrative.
* **G6** Colour is never the only cue: particle types differ in shape too, and oxygenated and deoxygenated blood are labelled.

## Per environment

| Env | Must show | Must NOT show |
|---|---|---|
| torso | Right lung with 3 lobes (horizontal and oblique fissures), left lung with 2 lobes and a cardiac notch; heart between the lungs and tilted to the left; domed diaphragm under the lungs; trachea in front of the oesophagus; ribs and intercostals; nose and mouth connected to the pharynx | Spherical or symmetrical balloon lungs; heart below the diaphragm; trachea behind the oesophagus |
| torso (mechanics) | Diaphragm flattens and moves **down** on inhalation; ribs move **up and out**; lungs expand with the thorax; pressure and volume gauges agree | Diaphragm moving up on inhalation; lungs inflating on their own; internal intercostals contracting in quiet exhalation |
| airways | Connected branching; diameter falls at each generation; C-rings in the trachea open at the back; plates in the bronchi; no cartilage in the bronchioles; smooth-muscle bands in the bronchioles | Identical straight tubes; floating or disconnected branches; cartilage rings in bronchioles |
| epithelium | Ciliated columnar cells; goblet cells; mucus layer on top of a watery layer; trapped particles moving towards the pharynx | Mucus moving towards the lungs; cilia standing still with mucus still flowing |
| alveoli | Packed alveoli sharing walls; sacs opening off a duct; a dense capillary net in close contact with the walls; red blood cells only inside capillaries | Isolated balloons in empty space; red blood cells inside air spaces |
| barrier | Layers in the correct order; a continuous, thin barrier; random particle motion with a net direction; haemoglobin binding reversibly; a legend that says particles are symbols | Conveyor-belt diffusion; O₂ passing through red blood cells without binding; CO₂ shown only as free molecules |
| circulation | Pulmonary veins to the left atrium; left ventricle to the aorta; return through the right atrium and ventricle to the pulmonary artery; direction arrows | Lung-to-muscle shortcut; blue blood |
| muscle | Parallel striated fibres; capillaries between the fibres; tissue fluid; mitochondria visible in the cut fibre; glucose carried in the plasma | Glucose inside red blood cells; capillaries running through the fibres |
| mito | Continuous inner membrane folded into cristae; outer membrane; intermembrane space; matrix; glycolysis drawn outside the mitochondrion | Cristae as separate plates; every stage of respiration inside the mitochondrion |
| molecules | Correct atom counts and geometry; CPK legend; balanced equation | Arbitrary coloured blobs presented as real molecules |
| anaerobic | Muscle: glucose → lactic acid, no CO₂. Yeast: ethanol and CO₂, budding cells | CO₂ or ethanol from human muscle |
| lab | Participant on a bike; monitors; data labelled “simulated” | Clinical or diagnostic claims |

## Geometry budgets (set before implementation; measured values in PERFORMANCE.md)

| Env | Triangle budget (High) | Draw-call budget (High) | Low quality target |
|---|---|---|---|
| torso | 400 k | 120 | ≤ 50 % |
| airways | 450 k | 80 | ≤ 50 % |
| epithelium | 500 k (instanced cilia) | 60 | ≤ 40 % |
| alveoli | 600 k | 80 | ≤ 50 % |
| barrier | 250 k | 60 | ≤ 50 % |
| circulation | 250 k | 60 | ≤ 60 % |
| muscle | 500 k | 80 | ≤ 50 % |
| mito | 300 k | 60 | ≤ 60 % |
| molecules | 150 k | 120 | ≤ 70 % |
| anaerobic | 300 k | 60 | ≤ 50 % |
| lab | 150 k | 80 | ≤ 70 % |

A deliberate rule, learned from Renal Expedition’s proximal tubule: no environment may build more than 100 000 separate
instances of any single geometry. Cilia and microvilli-scale detail use instancing near the camera and textures further away.

## Outcome

See the “Visual acceptance outcome” table in [QA_SUMMARY.md](QA_SUMMARY.md). It records each environment against the
criteria above after the screenshots had been inspected.
