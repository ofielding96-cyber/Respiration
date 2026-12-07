# Curriculum coverage matrix — Respiratory Expedition

Written **before** the educational content was implemented (pre-development audit, step 4), then checked against the
finished app by `npm test` (section 3) and in [CURRICULUM_AUDIT.md](CURRICULUM_AUDIT.md).

## Source

The official AQA GCSE Biology 8461 specification pages were retrieved on 7 December 2026:

* `aqa.org.uk/subjects/biology/gcse/biology-8461/specification/subject-content/cell-biology` (4.1.1.2, 4.1.3.1)
* `…/subject-content/organisation` (4.2.2.1–4.2.2.3, 4.2.2.6)
* `…/subject-content/bioenergetics` (4.4.2.1–4.4.2.3)
* `…/subject-content/infection-and-response` (4.3.1.6) and `…/homeostasis-and-response` (4.5.3.3)

Key audit findings that shaped the design:

1. **The mechanics of breathing are not in AQA 8461.** No section mentions the diaphragm, the intercostal muscles or
   pressure changes. The nearest wording is “being ventilated” (4.1.3.1) and “breathing rate and breath volume” (4.4.2.2).
   Checkpoint 2 is therefore **KS3 content and Supporting context** for GCSE. It never counts towards GCSE completion.
2. **Lung structure at GCSE is limited** to the trachea, bronchi, alveoli and the capillary network around the alveoli
   (4.2.2.2). Bronchioles, lobes, the cardiac notch, the pharynx, the larynx, goblet cells and pneumocytes are Supporting
   or Beyond GCSE.
3. **Cilia and mucus** are examined in 4.3.1.6 (non-specific defence: “the trachea and bronchi”). Here they are
   Supporting context with a cross-reference.
4. **ATP, glycolysis, the Krebs cycle, the electron transport chain, partial pressures, haemoglobin dissociation,
   bicarbonate transport and surfactant** do not appear in 8461. They are Beyond GCSE.
5. **4.4.2 has no required practical.** The exercise investigation is listed as a skills opportunity (AT 1, 3, 4).
   Yeast fermentation is not an AQA required practical. The only required practical in 4.4 is RP6 (photosynthesis).
6. The **balanced symbol equation** for respiration is not required in 4.4.2.1. The word equations are required. The
   symbol equation is Supporting context: pupils recognise these chemical symbols in 4.4.1.1.
7. **Oxygen debt.** That lactic acid builds up and creates an oxygen debt is Core. The definition of oxygen debt and the
   conversion of lactic acid to glucose in the liver are **Higher Tier only**.
8. None of the sections used is Separate Biology only. All of them are also in Combined Science, so no item carries a
   “Biology only” tag.

## Classification framework

| Class | Meaning | Counts towards GCSE completion |
|---|---|---|
| **Core** | GCSE Core: examinable at Foundation and Higher | Foundation, Higher, Advanced |
| **HT** | GCSE Higher Tier only | Higher, Advanced |
| **Support** | Supporting scientific context, or content examined in another AQA section | No |
| **Beyond** | Beyond GCSE enrichment | Never (tracked separately on Advanced) |

**KS3 suitability** is a separate flag (`ks3: true`), aligned with the KS3 National Curriculum statements on gas exchange,
breathing, cellular respiration and the effect of exercise and smoking. On the KS3 pathway, KS3-flagged items count and
hotspot cards show a simpler explanation first.

Curriculum class, expedition length (Express / Core / Full) and navigation mode (guided / free) are independent of
one another.

## Specification statement → where it is taught and assessed

| Spec | Statement (summarised) | Class | Checkpoint / stops | Hotspots | Assessment |
|---|---|---|---|---|---|
| 4.1.3.1 | Diffusion is net movement down a concentration gradient; factors: gradient, temperature, surface area | Core | 5 `br_o2`, `br_co2` | h_br_diffuse, h_br_co2 | br_q1–3, inv alveolar diffusion, xa3 |
| 4.1.3.1 | Exchange surfaces: large SA, thin membrane, efficient blood supply, ventilated | Core | 4 `al_*`, 3 `a_terminal` | h_al_sa, h_al_thin, h_al_cap, h_a_ventilate | al_q1–4, x6_alv, inv2 |
| 4.1.3.1 | Calculate and compare SA:V ratios (MS 1c, 5c) | Core | 4 `al_duct` | h_al_sa | al_q3 (calc), xb2 |
| 4.1.3.1 | Lungs, gills, small intestine, roots and leaves are adapted for exchange | Core | Exchange comparison tool | — | ex_q1–3, xa9 |
| 4.2.2.2 | Structure of the lungs: trachea, bronchi, alveoli, capillary network | Core | 1, 3, 4 | h_system, h_trachea_bronchi, h_a_trachea, h_a_bronchi, h_al_cluster | br1_q1, ai_q1, xa1 |
| 4.2.2.2 | Right ventricle → lungs (gas exchange); left ventricle → body; double circulation; named vessels | Core | 6 `c_left`, `c_right`, `c_body` | h_gasx, h_c_pv, h_c_lv, h_c_arteries, h_c_vc | de_q1–3, xc1 |
| 4.2.2.2 | Capillaries: exchange with tissues | Core | 6 `mu_tissue` | h_mu_caps | de_q4 |
| 4.2.2.3 | Red blood cells carry oxygen; plasma carries CO₂ and glucose | Core | 4, 5, 6 | h_al_rbc, h_br_hb, h_mu_glucose, h_mu_co2 | cr_q3, de_q5 |
| 4.1.1.2 | Mitochondria are where aerobic respiration happens | Core | 7 `mu_fibre`, `mi_*` | h_mf_mito | mi_q1 |
| 4.4.2.1 | Respiration is an exothermic reaction happening continuously in living cells | Core | 1 `t_three`, 7 | h_resp, h_mo_atoms | br1_q3, mi_q4 |
| 4.4.2.1 | Organisms need energy for building larger molecules, movement and keeping warm | Core | 7 `mi_cristae` | h_mi_uses | mi_q3, xa6 |
| 4.4.2.1 | Aerobic: glucose + oxygen → carbon dioxide + water | Core | 7 `mi_cristae`, `mo_equation` | h_mi_aerobic, h_mo_atoms | mi_q2, xa5 |
| 4.4.2.1 | Anaerobic in muscles: glucose → lactic acid; much less energy | Core | 7 `cy_muscle` | h_cy_lactic, h_cy_less | an_q1–2, x6_compare |
| 4.4.2.1 | Plants and yeast: glucose → ethanol + CO₂; fermentation; bread and alcoholic drinks | Core | 7 `cy_yeast` | h_cy_ferment, h_cy_uses | an_q3–4, inv yeast, xa7 |
| 4.4.2.1 | Compare aerobic and anaerobic respiration (oxygen, products, energy) | Core | 7 | h_cy_less | x6_compare |
| 4.4.2.2 | Heart rate, breathing rate and breath volume increase in exercise | Core | 2 `m_exercise`, 8 | h_m_exercise, h_lab_hr, h_lab_breath | ex_q1–2, inv exercise, x6_exercise |
| 4.4.2.2 | Insufficient oxygen → anaerobic respiration → lactic acid → oxygen debt | Core | 8 | h_lab_anaer, h_lab_debt | ex_q3, inv oxygen debt |
| 4.4.2.2 | Muscles become fatigued during long periods of vigorous activity | Core | 8 `lab_recover` | h_lab_fatigue | ex_q4 |
| 4.4.2.2 HT | Lactic acid → liver → glucose; definition of oxygen debt | HT | 8 `lab_recover` | h_lab_debt, h_lab_liver | ex_q5, xb6, inv5 |
| 4.4.2.2 | Investigation of the effect of exercise (AT 1, 3, 4) | Core | 8 | — | inv exercise, x6_analyse |
| 4.4.2.3 | Metabolism uses energy from respiration (e.g. glycogen and protein synthesis) | Support | 7 | h_mi_uses (deep) | — |
| 4.3.1.6 | Trachea and bronchi: mucus and cilia (non-specific defence) | Support | 3 `e_cilia`, `e_clear` | h_e_cilia, h_e_clear | ai_q3 (support) |
| 4.2.2.6 | Smoking as a lifestyle risk factor | Support | 3 `e_clear` | h_e_smoke | — |
| 4.5.3.3 | Water leaves the body via the lungs | Support | 1 `t_three` | h_air | — |
| KS3 only | Mechanism of breathing: diaphragm, intercostals, volume and pressure | Support (KS3) | 2 | h_m_inhale, h_m_pressure, h_m_exhale | mech_q1–3, inv ventilation, inv spirometry |
| — | Lobes, cardiac notch, larynx, pharynx, epiglottis, bronchioles, pneumocytes, surfactant, partial pressures, bicarbonate, ATP, glycolysis, Krebs cycle, ETC, EPOC | Beyond | all | h_lobes, h_a_terminal, h_al_type1, h_al_type2, h_br_pp, h_br_bicarb, h_mi_atp, h_mi_cristae | none count towards GCSE |

## Working scientifically and maths skills

| Skill | Where |
|---|---|
| MS 1a, 1c (ratios, percentages, rates) | SA:V calculation; minute ventilation; fermentation rate; % change in heart rate |
| MS 2b (means), MS 4a (tables ↔ graphs), MS 4c (plot) | Alveolar diffusion repeats; yeast investigation; exercise graphs |
| WS 2.2 (plan), WS 2.7 (variables), WS 3.5 (interpret), WS 3.7 (evaluate) | All six virtual investigations |
| WS 1.2 (models) | Every investigation has a “limits of this model” section; diffusion and ventilation models |

## Pathways

| Pathway | Counts | Notes |
|---|---|---|
| KS3 | items flagged `ks3` | simpler card text; HT and Beyond hidden from completion; breathing mechanics included |
| GCSE Foundation | Core | HT items shown and marked optional |
| GCSE Higher | Core + HT | |
| Advanced Exploration | Core + HT; Beyond tracked separately | Beyond never changes the GCSE percentage, certificate or scores |
