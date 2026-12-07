# Curriculum audit — Respiratory Expedition

This audit was carried out after the build. It checks the finished app against the AQA GCSE Biology 8461 specification statements listed in [CURRICULUM_MATRIX.md](CURRICULUM_MATRIX.md), which was written before the build. The specification was retrieved on 7 December 2026. Counts below come from the code, using `node scripts/gen-docs.mjs` and the test suite. They are not estimates.

## 1. Method

1. **Every statement.** For each specification statement, we confirmed that it has:
   * at least one stop where it is taught;
   * at least one hotspot;
   * at least one counted assessment item on the right tier.
2. **Every item classified.** We confirmed that every hotspot and every assessment item has a classification: Core, HT, Support or Beyond, plus a KS3 flag. The classifications are in `src/content/curriculum.js`.
3. **Completion rules.** We confirmed what counts on each pathway:
   * HT items never count on Foundation or KS3.
   * Beyond items never count anywhere.
   * Support items never count towards GCSE completion.
4. **Automatic checks.** `tests/run.mjs` checks items 2 and 3 automatically. It also checks that every id named in the matrix exists.

## 2. Corrections made during the build

| # | Finding | Action |
|---|---|---|
| 1 | The draft content cited **4.2.2.1** for the lungs and the double circulation. In 8461, 4.2.2.1 is *the human digestive system*; the heart, blood vessels and lungs are in **4.2.2.2**. | Every reference was changed to 4.2.2.2 (curriculum, matrix, checkpoints and cards). |
| 2 | Breathing mechanics (the diaphragm, intercostal muscles, volume and pressure) are **not in 8461**. | Checkpoint 2 and Investigation 1 are classed **Support (KS3)**. They count only on the KS3 pathway and never towards GCSE completion. Cards say so. |
| 3 | The balanced symbol equation is not required by 4.4.2.1; only the word equations are. | The molecules stop (`mo_equation`) teaches the symbol equation as Support. The counted questions use word equations. |
| 4 | The definition of oxygen debt and the liver's role are **Higher Tier only**. | `h_lab_liver`, `ex_q5`, `xb6`, `inv5_ht` and `inv5_liver` are HT. On Foundation they are shown and marked optional. |
| 5 | ATP is named in 8461 only incidentally. Glycolysis, the Krebs cycle, the electron transport chain, partial pressures and haemoglobin dissociation are beyond GCSE. | Classed **Beyond**. The gas tracker shows partial pressures as “concentration here”. The kPa values and saturation are labelled advanced. |
| 6 | 4.4.2 has **no required practical**. | Every investigation is headed “Virtual investigation … NOT an AQA required practical”. A test fails if any source text calls an activity a required practical without negating it. |
| 7 | All sections used are also in Combined Science. | No item carries a “Biology only” tag. A test checks this. |
| 8 | Cilia and mucus belong to 4.3.1.6 (non-specific defence); smoking belongs to 4.2.2.6. | Classed Support, with a cross-reference on the card. |

## 3. Coverage by specification statement

Every row of the matrix table *Specification statement → where it is taught and assessed* was checked in the built app. All Core and HT statements have:

* a stop;
* a hotspot;
* at least one counted question.

The questions are listed in the matrix and in [ASSESSMENT_COVERAGE.md](ASSESSMENT_COVERAGE.md).

| Area | Statements | Taught at | Counted items (Higher pathway) |
|---|---|---|---|
| 4.1.3.1 diffusion, exchange surfaces, SA:V | 4 | Checkpoints 3–5, exchange comparison | `cr_q1–3`, `al_q1–4`, `xa3`, `xa9`, `xb2`, `xs_q1–3`, `x6_alv`, Investigation 2 |
| 4.2.2.2 lungs, double circulation, capillaries | 3 | Checkpoints 1, 3, 4, 6 | `br1_q1`, `ai_q1`, `xa1`, `de_q1–4`, `xc1` |
| 4.2.2.3 red blood cells, plasma | 1 | Checkpoints 4–6 | `cr_q3`, `de_q5`, `xa8` |
| 4.1.1.2 mitochondria | 1 | Checkpoint 7 | `mi_q1` |
| 4.4.2.1 aerobic and anaerobic respiration | 5 | Checkpoints 1, 7 | `br1_q3`, `mi_q2–4`, `an_q1–4`, `xa2`, `xa5–7`, `xb3`, `x6_compare`, Investigation 4 |
| 4.4.2.2 response to exercise (Core) | 4 | Checkpoints 2 (context), 8 | `ex_q1–4`, `xb1`, `xb4`, `xb5`, `xc2`, `xc3`, `x6_exercise`, `x6_analyse`, Investigations 3 and 5 |
| 4.4.2.2 HT oxygen debt and the liver | 1 | Checkpoint 8 | `ex_q5`, `xb6`, `inv5_ht`, `inv5_liver` |

## 4. Classification totals (from the code)

| | Core | HT | Support | Beyond | KS3 flag |
|---|---|---|---|---|---|
| Hotspots (main class) | 43 | 1 | 15 | 6 | 50 |

Assessment items: 159 in total, worth 236 marks.

* By class: Core 119, Support 33, Beyond 7.
* By tier: 5 Higher Tier only; the rest are both tiers.
* KS3 pathway: 109 items count.

Hotspots required for completion on each pathway:

| Pathway | Required hotspots |
|---|---|
| KS3 | 50 |
| Foundation | 43 |
| Higher | 44 |
| Advanced | 44 (Beyond tracked separately) |

## 5. Assessment objectives

Across all 159 items, the marks are:

| AO | Marks | Share |
|---|---|---|
| AO1 | 133 | 56 % |
| AO2 | 79 | 33 % |
| AO3 | 24 | 10 % |

The overall split is weighted to AO1. This is because the 65 hotspot quick checks are deliberately short recall checks.

The **exam-practice section** is the part designed to resemble an AQA paper, and its balance is much closer to the published AQA weightings (about 40 / 40 / 20). Its 54 marks split:

| AO | Exam-practice marks |
|---|---|
| AO1 | 24 |
| AO2 | 24 |
| AO3 | 6 |

The six investigations add a further 17 AO3 marks. This imbalance is recorded honestly as a limitation in [LIMITATIONS.md](LIMITATIONS.md).

## 6. Six-mark questions

There are four 6-mark questions. Each has:

* three levels plus 0;
* indicative content;
* a model answer of more than 400 characters;
* at least three “common errors that lose marks”;
* self-assessment by the pupil, with no keyword marking.

| Id | Focus | AO | Tier |
|---|---|---|---|
| `x6_alv` | How the alveoli are adapted for gas exchange | AO1 | F + H |
| `x6_exercise` | Explaining changes during exercise from a data table | AO2 | F + H |
| `x6_compare` | Comparing aerobic and anaerobic respiration | AO1 | F + H |
| `x6_analyse` | Evaluating a fictional class data set with an anomaly | AO3 | F + H |

## 7. Outcome

Every Core and HT statement in the scope of the brief is taught and assessed on the correct tier. Content outside 8461 is clearly labelled and never changes the GCSE percentage. The automated checks that keep it that way are in [TESTING.md](TESTING.md).
