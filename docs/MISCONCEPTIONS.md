# Misconception register

Generated from the source by `node scripts/gen-docs.mjs` (from `src/content/misconceptions.js`, the hotspot cards and the 6-mark mark schemes), so it always matches the app. `tests/run.mjs` checks that every linked id exists.

Totals: **19** required misconceptions in the register, **65** hotspot misconceptions (one per card, shown as “Common misconception” and used for wrong-answer feedback), and **20** “common errors that lose marks” in the 6-mark mark schemes.

## A. Required misconceptions and where the app confronts them

| ID | Misconception | Correct idea | Where it is tackled |
|---|---|---|---|
| mc_breath_resp | Breathing and respiration are the same process. | Breathing (ventilation) moves air in and out of the lungs. Respiration is a chemical reaction in every living cell that transfers energy. | `h_breathing`, `h_resp`, `br1_q2`, `ft_three`, `xa2` |
| mc_resp_lungs | Respiration only occurs in the lungs. | Respiration happens in all living cells, including lung cells. The lungs are where gas exchange happens. | `h_resp`, `h_gasx`, `ft_three`, `br1_q2` |
| mc_resp_exercise | Respiration only happens during exercise. | Respiration happens continuously in every living cell, all the time. Exercise increases its rate in muscle. | `h_resp`, `h_mi_uses`, `br1_q3`, `env:lab rest state` |
| mc_pure_o2 | Inhaled air is pure oxygen. | Inhaled air is about 21 % oxygen and about 79 % nitrogen, with a tiny amount of carbon dioxide (0.04 %). | `h_air`, `br1_q4` |
| mc_exhale_no_o2 | Exhaled air contains no oxygen. | Exhaled air still contains about 16 % oxygen: only part of the oxygen is absorbed. | `h_air`, `br1_q4`, `xa4` |
| mc_o2_energy | Oxygen is converted directly into energy. | Oxygen reacts with glucose. Energy is transferred from the chemical store in glucose. Oxygen becomes part of water molecules. | `h_mi_aerobic`, `h_mo_atoms`, `mi_q4`, `ft_atoms` |
| mc_co2_used_o2 | Carbon dioxide is simply oxygen that has been used up. | The carbon in CO₂ comes from glucose. Atoms are rearranged; the oxygen atoms end up in both CO₂ and water. | `h_mo_atoms`, `ft_atoms`, `mi_q4` |
| mc_lungs_pump | The lungs actively pump air. | The lungs have no muscle to pump air. The diaphragm and intercostal muscles change the volume of the thorax; air moves because of the pressure difference. | `h_m_inhale`, `h_m_pressure`, `me_q1`, `inv:ventilation` |
| mc_diaphragm_up | The diaphragm moves upwards during inhalation. | During inhalation the diaphragm contracts, flattens and moves DOWN, increasing the volume of the thorax. | `h_m_inhale`, `me_q2`, `ft_breathe` |
| mc_active_gas | Gas exchange requires active transport. | Oxygen and carbon dioxide move by diffusion, which is passive: no energy from respiration is needed. | `h_br_diffuse`, `cr_q1`, `xa3` |
| mc_direct_route | Oxygen travels directly from the lungs to the muscles. | Oxygen is carried in the blood: lungs → pulmonary vein → left side of the heart → aorta → arteries → capillaries in the muscle. | `h_c_pv`, `h_c_lv`, `h_c_vc`, `de_q1`, `env:circulation route` |
| mc_rbc_alveoli | Red blood cells enter the alveoli. | Red blood cells stay inside the capillaries. Only gas molecules cross the thin barrier. | `h_al_rbc`, `h_br_layers`, `cr_q3` |
| mc_all_mito | All respiration occurs inside mitochondria. | Aerobic respiration happens mostly in mitochondria, but its first stage (glycolysis) and all anaerobic respiration happen in the cytoplasm. | `h_mi_atp`, `h_cy_lactic`, `an_q1` |
| mc_anaer_none | Anaerobic respiration transfers no energy. | It transfers energy, but much less per glucose molecule than aerobic respiration, because glucose is only partly broken down. | `h_cy_less`, `an_q2`, `x6_compare` |
| mc_muscle_ethanol | Anaerobic respiration in muscles produces ethanol. | In human muscle, anaerobic respiration makes lactic acid only. Ethanol and CO₂ are made by yeast and plant cells. | `h_cy_lactic`, `h_cy_ferment`, `an_q3`, `ft_anaer` |
| mc_same_way | All organisms respire in the same way. | All living cells respire, but the products of anaerobic respiration differ: lactic acid in animals; ethanol and CO₂ in plants and yeast. | `h_cy_ferment`, `an_q3`, `ft_anaer` |
| mc_exercise_stops_aer | Exercise stops aerobic respiration. | During vigorous exercise aerobic respiration continues at its maximum rate; anaerobic respiration ADDS to it when oxygen supply cannot meet demand. | `h_lab_anaer`, `ex_q3`, `inv:exercise` |
| mc_lactic_fatigue | Lactic acid is the sole cause of muscle fatigue. | Fatigue has several causes (e.g. fuel stores running low, changes in ions in the muscle). Lactic acid build-up is linked with it, but is not the only cause. | `h_lab_fatigue`, `ex_q4` |
| mc_energy_created | Energy is created during respiration. | Energy cannot be created. Respiration TRANSFERS energy from the chemical store in glucose; some is transferred to the surroundings by heating (exothermic). | `h_mo_atoms`, `h_mi_uses`, `mi_q4`, `xa6` |

## B. Hotspot misconceptions (one per card)

| # | Hotspot | Checkpoint / stop | Class | Misconception and correction (as shown in the app) |
|---|---|---|---|---|
| 1 | `h_system` The breathing system | 1. The breathing system | core | “The lungs are hollow bags.” Each lung is spongy: it is full of branching tubes and hundreds of millions of tiny air sacs called alveoli. |
| 2 | `h_air` What is in the air you breathe? | 1. The breathing system | support | “We breathe in pure oxygen and breathe out only carbon dioxide.” Both inhaled and exhaled air are mostly nitrogen. Exhaled air still contains about 16 % oxygen. |
| 3 | `h_nose` Nose, mouth and throat | 1. Nose, mouth and throat | support | “Air and food go down the same tube.” They share the throat, but food goes down the oesophagus (behind the trachea) to the stomach. |
| 4 | `h_trachea_bronchi` Trachea and bronchi | 1. Nose, mouth and throat | core | “The trachea goes to the stomach.” The trachea goes to the lungs; the oesophagus goes to the stomach. |
| 5 | `h_lobes` Lobes and the cardiac notch | 1. The lungs (isolated) | beyond | “The two lungs are mirror images.” The right lung has three lobes and the left has two, with a notch for the heart. |
| 6 | `h_heart` The heart between the lungs | 1. The lungs (isolated) | core | “The heart takes in oxygen.” The heart pumps blood; gas exchange happens in the lungs. |
| 7 | `h_breathing` 1. Breathing (ventilation) | 1. Breathing, gas exchange, respiration | core | “Breathing and respiration are the same thing.” Breathing moves air. Respiration is a chemical reaction in cells. |
| 8 | `h_gasx` 2. Gas exchange | 1. Breathing, gas exchange, respiration | core | “Respiration happens in the lungs.” The lungs are where GAS EXCHANGE happens. Respiration happens in every cell. |
| 9 | `h_resp` 3. Respiration | 1. Breathing, gas exchange, respiration | core | “Respiration only happens in the lungs”, or “only during exercise”. It happens in every living cell, all the time – even when you are asleep. |
| 10 | `h_m_inhale` Breathing in (inhalation) | 2. Breathing in | support | “The diaphragm moves up when we breathe in.” It contracts, flattens and moves DOWN. |
| 11 | `h_m_pressure` Volume, pressure and air flow | 2. Breathing in | support | “The lungs suck air in.” The lungs cannot move by themselves. Air is pushed in by the higher pressure of the atmosphere. |
| 12 | `h_m_exhale` Breathing out (exhalation) | 2. Breathing out | support | “Breathing out always needs muscles.” Quiet breathing out is passive – the muscles relax. Only forced breathing out uses other muscles. |
| 13 | `h_m_exercise` Breathing during exercise | 2. Breathing during exercise | core | “During exercise you only breathe faster.” Breath volume (depth) increases too. |
| 14 | `h_a_trachea` Rings of cartilage | 3. The trachea | core | “The trachea is a soft tube like a hose.” It is reinforced by rings of cartilage. |
| 15 | `h_e_cilia` Cilia and mucus | 3. The airway lining: cilia | support | “Cilia filter the air like a sieve.” The MUCUS traps particles; the cilia MOVE the mucus. |
| 16 | `h_e_clear` Which way does the mucus go? | 3. Clearing mucus | support | “Mucus is moved down into the lungs.” It is moved UP and out of the airways. |
| 17 | `h_e_smoke` Smoking and the airway lining | 3. Clearing mucus | support | “Coughing means the lungs are working well.” Smoker’s cough is a sign that the cilia are not clearing the mucus. |
| 18 | `h_a_bronchi` The bronchi | 3. The bronchi | core | “Gas exchange happens in the bronchi.” Their walls are thick; they only carry air. |
| 19 | `h_a_bronchiole` Bronchioles | 3. Bronchioles | support | “Bronchioles are just small bronchi with cartilage.” Bronchioles have no cartilage rings. |
| 20 | `h_a_terminal` The end of the airways | 3. The end of the airways | support | “The air sacs are at the end of the trachea.” They are at the end of about 23 generations of branching. |
| 21 | `h_a_ventilate` Why ventilation matters | 3. The end of the airways | core | “The alveoli fill and empty completely with every breath.” Only part of the air is replaced in each breath; a lot of air always stays in the lungs. |
| 22 | `h_al_cluster` A cluster of alveoli | 4. A cluster of alveoli | core | “Alveoli are separate balloons on stalks.” They are packed together, opening onto ducts, with shared walls. |
| 23 | `h_al_sa` A huge surface area | 4. A cluster of alveoli | core | “The lungs are big, so they have a big surface area.” It is the division into tiny alveoli that gives the huge area. |
| 24 | `h_al_thin` Very thin walls | 4. Inside an alveolus | core | “The membrane has holes for oxygen to go through.” Oxygen and carbon dioxide are small molecules that diffuse through the cells and their membranes. |
| 25 | `h_al_moist` A moist lining | 4. Inside an alveolus | support | “Oxygen goes straight from the air into the blood as a gas.” It dissolves in the moist lining first. |
| 26 | `h_al_cap` A dense capillary network | 4. The capillary network | core | “Once the blood is full of oxygen, gas exchange stops.” The blood keeps moving, so fresh low-oxygen blood keeps arriving. |
| 27 | `h_al_rbc` Red blood cells in the capillaries | 4. The capillary network | core | “Red blood cells go into the alveoli to collect oxygen.” Blood cells never leave the capillaries here; oxygen diffuses to them. And blood is never blue – deoxygenated blood is dark red. |
| 28 | `h_al_type1` Type I cells: very flat | 4. The alveolar wall, magnified | beyond | “Thin walls mean there are no cells.” The wall is made of living cells – just very flat ones. |
| 29 | `h_al_type2` Type II cells make surfactant | 4. The alveolar wall, magnified | beyond | “All the cells in the alveolar wall are the same.” There are different cell types with different jobs. |
| 30 | `h_al_macro` Alveolar macrophage | 4. The alveolar wall, magnified | support | “Nothing gets past the mucus.” Some tiny particles do reach the alveoli; macrophages deal with them. |
| 31 | `h_br_layers` Layers between air and blood | 5. The gas exchange barrier | core | “Red blood cells pass into the alveoli.” Cells cannot cross: only small gas molecules diffuse across. |
| 32 | `h_br_diffuse` Oxygen diffuses into the blood | 5. Oxygen diffuses into the blood | core | “Molecules know which way to go”, or “gas exchange needs active transport.” Individual molecules move randomly; the NET movement is down the gradient, with no energy needed. |
| 33 | `h_br_pp` Partial pressure | 5. Oxygen diffuses into the blood | beyond | “Partial pressure is the pressure of breathing.” It describes how much of ONE gas is present. |
| 34 | `h_br_co2` Carbon dioxide diffuses out | 5. Carbon dioxide diffuses out | core | “Carbon dioxide is pushed out by oxygen.” Each gas diffuses independently, down its own gradient. |
| 35 | `h_br_bicarb` How the plasma carries carbon dioxide | 5. Carbon dioxide diffuses out | core | “Red blood cells carry all the carbon dioxide.” Most is carried in the plasma. |
| 36 | `h_br_hb` Haemoglobin picks up oxygen | 5. Haemoglobin picks up oxygen | core | “Deoxygenated blood is blue.” It is dark red; oxygenated blood is bright red. Veins only look blue through skin. |
| 37 | `h_c_pv` Pulmonary vein to the left atrium | 6. Lungs → left side of the heart | core | “Oxygen goes straight from the lungs to the muscles.” The blood returns to the heart first. |
| 38 | `h_c_lv` The left ventricle and aorta | 6. Lungs → left side of the heart | core | “The heart adds oxygen to the blood.” The heart only pumps it. The lungs add oxygen. |
| 39 | `h_c_arteries` Arteries to the muscles | 6. The aorta to the muscles | core | “Glucose is carried by red blood cells.” Glucose is dissolved in the plasma. |
| 40 | `h_mu_caps` Capillaries between muscle fibres | 6. Capillaries between muscle fibres | core | “Blood flows into the muscle cells.” Blood stays in the capillaries; substances diffuse out through the tissue fluid. |
| 41 | `h_mu_o2` Oxygen enters the muscle fibre | 6. Oxygen and glucose enter the muscle | core | “Oxygen is pumped into the muscle.” It diffuses, because the respiring cells keep its concentration low. |
| 42 | `h_mu_glucose` Glucose enters too | 6. Oxygen and glucose enter the muscle | core | “Muscles get energy from oxygen.” Energy is transferred from GLUCOSE; oxygen is needed to react with it. |
| 43 | `h_mu_co2` Carbon dioxide leaves the muscle | 6. Carbon dioxide leaves the muscle | core | “Carbon dioxide is made in the lungs.” It is made in respiring cells all over the body and carried to the lungs. |
| 44 | `h_c_vc` Back to the heart | 6. Back to the right side of the heart | core | “Veins carry blue blood.” Deoxygenated blood is dark red. It still contains some oxygen. |
| 45 | `h_c_double` The right side pumps to the lungs | 6. Back to the right side of the heart | core | “The pulmonary artery carries oxygenated blood because it is an artery.” Arteries carry blood AWAY from the heart; the pulmonary artery carries deoxygenated blood. |
| 46 | `h_mf_mito` Mitochondria in a muscle fibre | 7. Inside a muscle fibre | core | “Mitochondria make energy.” Energy cannot be made; mitochondria are where energy is TRANSFERRED by respiration. |
| 47 | `h_mi_struct` Inside a mitochondrion | 7. Mitochondria | beyond | “Cristae are separate shelves inside.” They are folds of one continuous inner membrane. |
| 48 | `h_mi_atp` The first stage happens in the cytoplasm | 7. Mitochondria | support | “All respiration takes place inside mitochondria.” The first stage, and anaerobic respiration, happen in the cytoplasm. |
| 49 | `h_mi_aerobic` Aerobic respiration | 7. Aerobic respiration | core | “Oxygen turns into energy”, or “oxygen turns into carbon dioxide.” Oxygen reacts with glucose. The oxygen atoms from O₂ end up in water. |
| 50 | `h_mi_uses` What is the energy used for? | 7. Aerobic respiration | core | “Energy is made in respiration.” Energy cannot be created or destroyed – it is transferred from the chemical store in glucose. |
| 51 | `h_mi_cristae` Why are the cristae folded? | 7. Aerobic respiration | beyond | “Mitochondria are all the same size and shape.” Very active cells such as heart and flight muscle have mitochondria packed with cristae. |
| 52 | `h_mo_atoms` Atoms are rearranged | 7. The balanced equation | core | “Carbon dioxide is just used-up oxygen.” The carbon comes from glucose. The oxygen atoms from O₂ end up in water molecules. |
| 53 | `h_mo_balance` The glucose molecule | 7. The balanced equation | support | “Energy is stored in bonds and released when bonds break.” Breaking bonds takes in energy; the overall reaction is exothermic because more energy is released forming the new bonds. |
| 54 | `h_cy_lactic` Anaerobic respiration in muscle | 7. Anaerobic respiration in muscle | core | “Anaerobic respiration in muscles makes ethanol and carbon dioxide.” In human muscle the only product is lactic acid. |
| 55 | `h_cy_less` Much less energy | 7. Anaerobic respiration in muscle | core | “Anaerobic respiration releases no energy.” It does transfer energy – just much less per glucose. |
| 56 | `h_cy_ferment` Fermentation in yeast | 7. Fermentation in yeast | core | “All organisms respire in the same way.” Anaerobic respiration makes lactic acid in animals, but ethanol and carbon dioxide in plants and yeast. |
| 57 | `h_cy_uses` Bread and brewing | 7. Fermentation in yeast | core | “Bread contains a lot of alcohol.” The ethanol evaporates when the bread is baked. |
| 58 | `h_lab_rest` At rest: still respiring | 8. The exercise lab | core | “Respiration only happens during exercise.” It happens continuously; exercise increases its rate in muscle. |
| 59 | `h_lab_model` Simulated data | 8. The exercise lab | support | “The model gives the exact numbers for everyone.” Real results vary between people and between repeats. |
| 60 | `h_lab_hr` Heart rate rises | 8. Vigorous exercise | core | “The heart beats faster to make more oxygen.” It increases the delivery of oxygen; the lungs take in oxygen. |
| 61 | `h_lab_breath` Breathing rate and breath volume rise | 8. Vigorous exercise | core | “The body breathes faster because it has run out of oxygen.” The main trigger is the extra carbon dioxide from respiring muscles. |
| 62 | `h_lab_anaer` When oxygen runs short | 8. Vigorous exercise | core | “During exercise, aerobic respiration stops.” It continues; anaerobic respiration is added to it. |
| 63 | `h_lab_debt` Oxygen debt | 8. Recovery and oxygen debt | core | “Oxygen debt means you stopped breathing.” It is the EXTRA oxygen needed after exercise. |
| 64 | `h_lab_liver` Lactic acid goes to the liver | 8. Recovery and oxygen debt | ht | “Lactic acid stays in the muscles for days and causes soreness.” It is cleared from the blood within about an hour; soreness days later has other causes. |
| 65 | `h_lab_fatigue` Muscle fatigue | 8. Recovery and oxygen debt | core | “Lactic acid is the only cause of fatigue.” Several factors are involved, such as fuel stores running low and changes to ions in the muscle. |

## C. 6-mark questions: common errors that lose marks

**`x6_alv`**

* Saying the walls are “thin” without saying this gives a SHORT DIFFUSION DISTANCE.
* Saying “large surface area” without linking it to MORE diffusion.
* Saying gases move by active transport.
* Saying red blood cells enter the alveoli.
* Saying the blood supply “brings oxygen” to the lungs – it carries oxygen AWAY.

**`x6_exercise`**

* Saying the heart beats faster “to make more oxygen”.
* Saying “more energy is made” – energy is transferred, not made.
* Saying aerobic respiration stops during vigorous exercise.
* Saying anaerobic respiration in muscles makes ethanol or carbon dioxide.
* Describing the data without explaining it.

**`x6_compare`**

* Saying anaerobic respiration transfers NO energy.
* Saying muscle cells make ethanol, or that yeast makes lactic acid.
* Writing separate descriptions without comparing (“whereas”, “but”, “both”).
* Saying anaerobic respiration makes carbon dioxide in muscles.
* Saying anaerobic respiration happens in mitochondria.

**`x6_analyse`**

* Saying “the results are wrong” without identifying WHICH result is anomalous and why.
* Suggesting “do it again” without saying how it improves the investigation.
* Ignoring that students start at different resting rates.
* Saying a pulse monitor makes the results “more fair” – it makes them more accurate.
* Saying the pulse fell because the muscles stopped respiring.

