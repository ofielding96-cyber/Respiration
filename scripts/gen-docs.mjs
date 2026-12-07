// Regenerates the data-driven parts of docs/MISCONCEPTIONS.md and docs/ASSESSMENT_COVERAGE.md from the source.
// Run: node scripts/gen-docs.mjs   (the hand-written introductions live in this file; counts come from the code)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.localStorage = { getItem() { return null; }, setItem() {}, removeItem() {} };
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const S = (p) => import(path.join(ROOT, 'src', p));
const { HOTSPOTS } = await S('content/hotspots.js');
const { EXAM, CHALLENGES } = await S('content/questions.js');
const CUR = await S('content/curriculum.js');
const { FIELD_TASKS } = await S('content/fieldtasks.js');
const { INVS } = await S('ui/investigations.js');
const { MISCONCEPTIONS } = await S('content/misconceptions.js');
const { EXCHANGE_QUESTIONS } = await S('content/questions.js');
const { STOPS, CHECKPOINTS } = await S('content/stops.js');

const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const stopName = (id) => STOPS.find(s => s.id === id)?.name || id;
const cpOf = (stop) => CHECKPOINTS.find(c => c.stops.includes(stop));

// ------------------------------------------------------------------ misconception register
let mis = `# Misconception register\n\nGenerated from the source by \`node scripts/gen-docs.mjs\` (from \`src/content/misconceptions.js\`, the hotspot cards and the 6-mark mark schemes), so it always matches the app. \`tests/run.mjs\` checks that every linked id exists.\n\n`;
mis += `Totals: **${MISCONCEPTIONS.length}** required misconceptions in the register, **${HOTSPOTS.filter(h => h.misconception).length}** hotspot misconceptions (one per card, shown as “Common misconception” and used for wrong-answer feedback), and **${EXAM.flatMap(s => s.questions).filter(q => q.misconceptions).reduce((a, q) => a + q.misconceptions.length, 0)}** “common errors that lose marks” in the 6-mark mark schemes.\n\n`;
mis += `## A. Required misconceptions and where the app confronts them\n\n| ID | Misconception | Correct idea | Where it is tackled |\n|---|---|---|---|\n`;
MISCONCEPTIONS.forEach(m => { mis += `| ${m.id} | ${cell(m.text)} | ${cell(m.correct)} | ${(m.links || []).map(x => '`' + x + '`').join(', ')} |\n`; });
mis += `\n## B. Hotspot misconceptions (one per card)\n\n| # | Hotspot | Checkpoint / stop | Class | Misconception and correction (as shown in the app) |\n|---|---|---|---|---|\n`;
HOTSPOTS.forEach((h, i) => { mis += `| ${i + 1} | \`${h.id}\` ${cell(h.title)} | ${cpOf(h.stop)?.n}. ${cell(stopName(h.stop))} | ${CUR.hotspotMainClass(h.id)} | ${cell(h.misconception)} |\n`; });
mis += `\n## C. 6-mark questions: common errors that lose marks\n\n`;
EXAM.flatMap(s => s.questions).filter(q => q.misconceptions).forEach(q => { mis += `**\`${q.id}\`**\n\n${q.misconceptions.map(m => `* ${m}`).join('\n')}\n\n`; });
fs.writeFileSync(path.join(ROOT, 'docs/MISCONCEPTIONS.md'), mis);

// ------------------------------------------------------------------ assessment coverage
const groups = [
  ['Checkpoint challenges', Object.values(CHALLENGES).flat()],
  ['Exam practice', EXAM.flatMap(s => s.questions)],
  ['Hotspot quick checks', HOTSPOTS.map(h => ({ ...h.q, id: h.id + '_q' }))],
  ['Field-task questions', FIELD_TASKS.map(t => t.q)],
  ['Virtual investigations', Object.entries(INVS).filter(([k]) => k !== 'exchange').flatMap(([, i]) => i.qs)],
  ['Exchange-surfaces comparison', EXCHANGE_QUESTIONS]
];
const all = groups.flatMap(g => g[1]);
const mk = (q) => q.marks || 1;
let ac = `# Assessment coverage\n\nGenerated from the source by \`node scripts/gen-docs.mjs\`. Marks are the maximum marks of each item. AO = AQA assessment objective (AO1 knowledge, AO2 application, AO3 analysis / evaluation). Tier H = Higher Tier only. Class from \`src/content/curriculum.js\` (\`qMeta\`).\n\n`;
ac += `## Summary\n\n| Source | Items | Marks | AO1 marks | AO2 marks | AO3 marks |\n|---|---|---|---|---|---|\n`;
const aoSum = (qs, a) => qs.filter(q => q.ao === a).reduce((s, q) => s + mk(q), 0);
groups.forEach(([n, qs]) => { ac += `| ${n} | ${qs.length} | ${qs.reduce((s, q) => s + mk(q), 0)} | ${aoSum(qs, 'AO1')} | ${aoSum(qs, 'AO2')} | ${aoSum(qs, 'AO3')} |\n`; });
const tot = all.reduce((s, q) => s + mk(q), 0);
ac += `| **Total** | **${all.length}** | **${tot}** | **${aoSum(all, 'AO1')}** (${Math.round(aoSum(all, 'AO1') / tot * 100)} %) | **${aoSum(all, 'AO2')}** (${Math.round(aoSum(all, 'AO2') / tot * 100)} %) | **${aoSum(all, 'AO3')}** (${Math.round(aoSum(all, 'AO3') / tot * 100)} %) |\n\n`;
const types = {}; all.forEach(q => types[q.type] = (types[q.type] || 0) + 1);
ac += `Item types: ${Object.entries(types).map(([k, v]) => `${k} ${v}`).join(', ')}.\n\n`;
const tierH = all.filter(q => CUR.qMeta(q).tier === 'H').length, cls = {}; all.forEach(q => { const c = CUR.qMeta(q).cls; cls[c] = (cls[c] || 0) + 1; });
ac += `Higher Tier only: ${tierH} items; both tiers: ${all.length - tierH}. By class: ${Object.entries(cls).map(([k, v]) => `${k} ${v}`).join(', ')}. Items classed *beyond* never count towards progress; HT items do not count on the Foundation or KS3 pathways. KS3 pathway: ${all.filter(q => CUR.questionCounts(q, CUR.PATHWAYS.ks3)).length} items count.\n\n`;
ac += `## Skills coverage\n\n| Skill | Items |\n|---|---|\n`;
for (const k of ['MS 1a', 'MS 1c', 'MS 4a', 'WS 1.2', 'WS 2.2', 'WS 2.7', 'WS 3.5']) { const ids = all.filter(q => CUR.qMeta(q).spec.includes(k)).map(q => '`' + q.id + '`'); ac += `| ${k} | ${ids.length}: ${ids.join(', ')} |\n`; }
ac += `\n## Six-mark questions\n\n| Id | Topic | AO | Tier | Levels | Indicative points | Model answer | Common errors |\n|---|---|---|---|---|---|---|---|\n`;
EXAM.flatMap(s => s.questions).filter(q => q.marks === 6).forEach(q => { ac += `| \`${q.id}\` | ${cell(q.prompt.slice(0, 90))}… | ${q.ao} | ${CUR.qMeta(q).tier === 'H' ? 'HT' : 'F + H'} | ${q.levels.map(l => `L${l.level} (${l.marks})`).join(', ')} | ${q.points.length} | ${q.model.split(/\s+/).length} words | ${q.misconceptions.length} |\n`; });
ac += `\nWritten answers (short and extended) are **self-assessed** against the mark scheme, level descriptors and model answer. The app never awards marks by matching keywords in a pupil's text.\n\n`;
ac += `## Every item\n\n| Source | Id | Type | Marks | AO | Tier | Class | KS3 | Spec |\n|---|---|---|---|---|---|---|---|---|\n`;
groups.forEach(([n, qs]) => qs.forEach(q => { const m = CUR.qMeta(q); ac += `| ${n} | \`${q.id}\` | ${q.type} | ${mk(q)} | ${q.ao} | ${m.tier === 'H' ? 'HT' : 'F+H'} | ${m.cls} | ${m.ks3 ? 'yes' : ''} | ${m.spec} |\n`; }));
fs.writeFileSync(path.join(ROOT, 'docs/ASSESSMENT_COVERAGE.md'), ac);
console.log(`docs regenerated: ${HOTSPOTS.length} hotspot misconceptions; ${all.length} assessment items, ${tot} marks`);
