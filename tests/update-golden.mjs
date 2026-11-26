/* Пересоздаёт tests/golden.json из текущего движка.
   Запускать только после осознанного изменения клинического контента:
   npm run golden:update, затем просмотреть diff. */

import fs from 'node:fs';
import { createEngine } from './harness.mjs';
import { CASES, answersFor } from './cases.mjs';

const { engine } = createEngine();
const { DISEASES, state, posterior, currentScore, topDiagnoses } = engine;

const round = n => Number(n.toFixed(12));
const golden = { note: 'Снимок расчётов; пересоздаётся командой npm run golden:update.', cases: {} };

for (const caseDef of CASES) {
  const d = DISEASES.find(x => x.id === caseDef.id);
  state.diseaseId = d.id;
  state.answers = answersFor(caseDef);
  state.patient = { ...caseDef.patient };
  const post = posterior(d);
  const score = currentScore(d);
  const ctx = engine.caseContext(d);
  const sev = d.severity(ctx);
  golden.cases[d.id] = {
    top: topDiagnoses(d, post, d.differential.length).map(x => ({ id: x.id, p: round(x.p) })),
    score: score ? { total: score.total, band: score.band.label } : null,
    severity: { level: sev.level, label: sev.label },
    planBlocks: d.plan(ctx).length
  };
}

fs.writeFileSync(new URL('./golden.json', import.meta.url), JSON.stringify(golden, null, 2) + '\n');
console.log('Записано tests/golden.json: ' + Object.keys(golden.cases).length + ' кейсов.');
