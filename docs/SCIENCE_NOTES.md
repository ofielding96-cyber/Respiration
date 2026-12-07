# Science notes — Respiratory Expedition

These notes explain the science behind each part of the app and where its numbers come from.

All numbers are produced by one module, `src/sim/respiration.js`. The design reasoning is in [SCIENTIFIC_DESIGN.md](SCIENTIFIC_DESIGN.md); simplifications are in [LIMITATIONS.md](LIMITATIONS.md).

Values are rounded, typical figures for a healthy young adult. They come from standard undergraduate physiology texts and GCSE/A-level textbooks:

* Guyton & Hall, *Textbook of Medical Physiology*;
* West, *Respiratory Physiology: The Essentials*;
* McArdle, Katch & Katch, *Exercise Physiology*;
* AQA-endorsed GCSE Biology textbooks.

They are labelled in the app as model values for learning, not for medical or training use.

## Air and breathing

* **Air composition.**
  * Inhaled air: 21 % O₂, 0.04 % CO₂; the rest (about 79 %) is nitrogen and other gases (mainly argon).
  * Exhaled air: about 16 % O₂ and 4 % CO₂, saturated with water vapour.
  * Exhaled air still contains most of its oxygen. At rest only about a quarter of the inhaled oxygen is absorbed. The minute model reproduces this; the test checks a fraction between 0.15 and 0.35.
* **Ventilation (KS3).**
  * The breathing muscles change the volume of the thorax. The lungs follow the chest wall, held by the pleural fluid.
  * The air pressure in the alveoli follows Boyle's law. Air flows from higher to lower pressure through the airways: flow = (P_atm − P_alv) ÷ R.
  * In quiet breathing the alveolar pressure swings by only about ±0.1 kPa (about 1 cmH₂O), because air flows in as the chest expands.
  * The sealed-syringe model in Investigation 1 exaggerates the pressure change. The investigation says so.
  * Quiet breathing out is passive (elastic recoil). Forced breathing out (internal intercostals, abdominal muscles) appears only in the exercise mode and is labelled Beyond GCSE.
* **Lung volumes.**
  * Tidal volume 0.5 dm³; inspiratory reserve 3.0 dm³; expiratory reserve 1.2 dm³; residual volume 1.2 dm³.
  * These give a vital capacity of 4.7 dm³ and a total lung capacity of 5.9 dm³: typical adult values.
* **Breathing rate.** 12 breaths per minute at rest, giving a minute ventilation of 6 dm³.

## Gas exchange

* **Alveoli.**
  * About 300–500 million alveoli, each about 0.2–0.25 mm across.
  * Total surface area about 50–100 m². The app says “about 70 m²” where a single number is needed, and labels it approximate.
  * The air–blood barrier is about 0.2–0.6 µm thick.
  * Alveoli are drawn as closely packed polyhedral spaces sharing walls, not as separate balloons.
* **Diffusion.**
  * The investigation uses a simplified Fick relationship: rate ∝ area × concentration difference ÷ distance.
  * Normal = 1, in relative units.
  * The partial pressures along the route are:

    | Point | O₂ | CO₂ |
    |---|---|---|
    | Atmosphere | 21.2 kPa | |
    | Alveolar air | 13.3 kPa | 5.3 kPa |
    | Arterial blood | 13 kPa | 5.3 kPa |
    | Resting muscle capillary | 5.3 kPa | 6.1 kPa |

  * In exercise the tissue O₂ falls and CO₂ rises, which steepens both gradients.
  * At GCSE these are presented as “concentration”. kPa values are Advanced.
* **Haemoglobin.**
  * Saturation follows the Hill equation, with P50 = 3.5 kPa and n = 2.7.
  * This gives about 97 % saturation in the lungs and about 75 % in resting venous blood.
  * About 98 % of the oxygen in arterial blood is carried by haemoglobin.
* **Carbon dioxide transport.** About 70 % as hydrogencarbonate ions in the plasma, about 22 % bound to proteins, and about 8 % dissolved. The app never says that CO₂ is carried mainly by haemoglobin.

## Respiration

* **Aerobic respiration.** C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O. The atoms are counted and tested for C, H and O.
* **Anaerobic respiration in muscle.** C₆H₁₂O₆ → 2C₃H₆O₃ (lactic acid).
* **Anaerobic respiration in yeast and plants.** C₆H₁₂O₆ → 2C₂H₅OH + 2CO₂.
* **Energy.**
  * The model uses about 32 ATP per glucose for aerobic respiration and 2 for anaerobic, a ratio of 16.
  * Real yields are about 30–32 versus 2.
  * The app says aerobic respiration transfers “much more” energy, “about 15–16 times as much”.
  * Energy is always described as *transferred*, never as made.
* **The 3D molecules.**
  * Glucose is a β-D-glucopyranose chair, with all 24 atoms bonded.
  * CO₂ is linear (180°).
  * Water is bent (104.5°).
  * Ethanol and lactic acid are shown for comparison.
  * Tests check the atoms and angles.
* **Mitochondria.** Aerobic respiration happens mostly in mitochondria. Glycolysis is in the cytoplasm and is labelled Beyond GCSE.

## Exercise and oxygen debt

* **Intensities.**

  | | Rest | Light | Moderate | Vigorous |
  |---|---|---|---|---|
  | Heart rate / beats per min | 70 | 105 | 135 | 175 |
  | Breathing rate / breaths per min | 12 | 18 | 26 | 40 |
  | Tidal volume / dm³ | 0.5 | 1.1 | 1.7 | 2.4 |
  | O₂ demand / dm³ per min | 0.3 | 1.05 | 1.8 | 3.0 |

  * These are typical for a fit young adult.
  * The fictional participant's maximum O₂ uptake is 2.7 dm³ per minute.
* **Kinetics.**
  * Responses are first order, with a time constant of about 0.6 minutes at the onset of exercise and about 1 minute in recovery.
  * Lactate rises in proportion to the oxygen shortfall and is removed slowly, with a time constant of about 8 minutes.
  * Vigorous exercise for 5–6 minutes brings lactate to about 4.5 mmol dm⁻³.
* **Oxygen debt.**
  * In the model, the debt is the area of extra oxygen uptake above resting during recovery.
  * About 0.9 dm³ after light exercise, 1.7 dm³ after moderate and 3.7 dm³ after vigorous: values in the published range for EPOC after short exercise.
  * The GCSE HT definition is “the amount of extra oxygen the body needs after exercise to react with the accumulated lactic acid and remove it from the cells”. It is taught as written.
  * The fuller picture (restoring oxygen stores and phosphocreatine; raised temperature, heart rate and breathing) is Beyond GCSE.
* **The liver (HT).** Blood carries lactic acid to the liver, where it is converted back into glucose. The Cori cycle is named only in Beyond-GCSE text.

## Yeast fermentation

* **Temperature.**
  * The rate roughly doubles for every 10 °C rise up to an optimum of about 35 °C.
  * It falls steeply above 40 °C as the enzymes are denatured, to almost nothing at 50 °C.
  * The CO₂ collected in 10 minutes at 5 % glucose is:

    | Temperature | CO₂ in 10 min |
    |---|---|
    | 10 °C | 6.4 cm³ |
    | 20 °C | 12.8 cm³ |
    | 30 °C | 25.5 cm³ |
    | 35 °C | 36 cm³ |
    | 40 °C | 32.2 cm³ |
    | 50 °C | 0.7 cm³ |

  * These are model means for a 10 cm³ yeast suspension.
* **Glucose.** The glucose dependence is saturating: G ÷ (G + 2 %).
* **Uses.** Bread rises because of CO₂; the alcohol in drinks is ethanol. The ethanol in bread evaporates during baking.

## Sizes used by the scale panel

| Object | Size |
|---|---|
| Lung | ≈ 25 cm tall |
| Trachea | ≈ 11 cm long, ≈ 2 cm wide |
| Alveolus | ≈ 0.2–0.25 mm |
| Muscle fibre | ≈ 50–100 µm |
| Red blood cell | ≈ 7.5 µm |
| Yeast cell | ≈ 5 µm |
| Mitochondrion | ≈ 1–2 µm long |
| Haemoglobin | ≈ 5.5 nm |
| Glucose | ≈ 0.9 nm |
| CO₂ | ≈ 0.4 nm |
| O₂ | ≈ 0.3 nm |

Views marked “calibrated” draw a true scale bar; the others say what is enlarged.
