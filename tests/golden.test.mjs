import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createEngine } from './harness.mjs';
import { CASES, answersFor } from './cases.mjs';

const { engine } = createEngine();
const { DISEASES, state, posterior, currentScore, topDiagnoses, actionSet, localizedAudit, setLanguage, openDisease, commitStage } = engine;

const golden = JSON.parse(fs.readFileSync(new URL('./golden.json', import.meta.url), 'utf8'));
const EPS = 1e-9;

test('golden: покрытие — по одному кейсу на каждое состояние', () => {
  const ids = [...DISEASES.map(d => d.id)];
  assert.equal(CASES.length, ids.length, 'кейсов должно быть столько же, сколько состояний');
  assert.deepEqual(CASES.map(c => c.id), ids, 'кейсы должны идти в порядке состояний');
  assert.deepEqual(Object.keys(golden.cases).sort(), [...ids].sort(), 'golden.json должен покрывать все состояния');
});

test('golden: апостериорные вероятности, шкала и тяжесть не изменились', () => {
  for (const caseDef of CASES) {
    const d = DISEASES.find(x => x.id === caseDef.id);
    const expected = golden.cases[d.id];
    state.diseaseId = d.id;
    state.answers = answersFor(caseDef);
    state.patient = { ...caseDef.patient };

    const post = posterior(d);
    const sum = Object.values(post).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(sum - 1) < 1e-12, d.id + ': сумма вероятностей ' + sum);

    const top = topDiagnoses(d, post, d.differential.length);
    assert.equal(top.length, expected.top.length, d.id + ': изменилось число вариантов дифференциала');
    for (const [i, exp] of expected.top.entries()) {
      assert.equal(top[i].id, exp.id, d.id + ': изменился порядок дифференциала на позиции ' + i);
      assert.ok(Math.abs(top[i].p - exp.p) <= EPS, d.id + ': вероятность ' + top[i].id + ' ' + top[i].p + ' ≠ ' + exp.p);
    }

    const score = currentScore(d);
    if (!expected.score) {
      assert.equal(score, null, d.id + ': у состояния не должно быть шкалы');
    } else {
      assert.ok(score, d.id + ': шкала пропала');
      assert.equal(score.total, expected.score.total, d.id + ': сумма шкалы');
      assert.equal(score.band.label, expected.score.band, d.id + ': диапазон шкалы');
    }

    const ctx = engine.caseContext(d);
    const sev = d.severity(ctx);
    assert.equal(sev.level, expected.severity.level, d.id + ': уровень тяжести');
    assert.equal(sev.label, expected.severity.label, d.id + ': подпись тяжести');
    assert.equal(d.plan(ctx).length, expected.planBlocks, d.id + ': число блоков плана');
  }
});

test('golden: типичная картина ведёт к профильному диагнозу', () => {
  for (const caseDef of CASES) {
    const d = DISEASES.find(x => x.id === caseDef.id);
    state.diseaseId = d.id;
    state.answers = answersFor(caseDef);
    state.patient = { ...caseDef.patient };
    const lead = topDiagnoses(d, posterior(d), 1)[0];
    assert.equal(lead.id, d.differential[0].id, d.id + ': ведущим должен быть профильный диагноз, получен ' + lead.id);
    assert.ok(lead.p > 0.5, d.id + ': уверенность типичного кейса ' + lead.p + ' ≤ 0.5');
  }
});

test('полный проход: этапы, журнал и заключение для всех 10 состояний', () => {
  for (const caseDef of CASES) {
    openDisease(caseDef.id);
    const d = engine.getDisease();
    assert.equal(d.id, caseDef.id);
    assert.equal(state.finalized, false);
    assert.equal(state.completed.length, 0);
    const answers = answersFor(caseDef);

    for (const st of d.stages) {
      assert.ok(!state.completed.includes(st.id), d.id + '/' + st.id + ': этап выполнен дважды');
      for (const requirement of st.requires || []) {
        assert.ok(state.completed.includes(requirement), d.id + '/' + st.id + ': нарушена зависимость ' + requirement);
      }
      for (const f of st.findings) {
        if (answers[f.id]) state.answers[f.id] = answers[f.id];
      }
      const opts = actionSet(d, posterior(d));
      assert.ok(opts.length > 0, d.id + '/' + st.id + ': нет вариантов действия');
      assert.ok(Math.abs(opts.reduce((a, o) => a + o.p, 0) - 1) < 1e-12, d.id + '/' + st.id + ': вероятности действий не нормированы');
      assert.ok(opts.every(o => o.p > 0), d.id + '/' + st.id + ': нулевая вероятность действия');
      state.activeStage = st.id;
      commitStage(d, opts);
    }

    assert.equal(state.finalized, true, d.id + ': заключение не сформировано');
    assert.equal(state.audit.length, d.stages.length + 1, d.id + ': в журнале должно быть этапов + заключение');
    assert.equal(state.audit[state.audit.length - 1].kind, 'diagnosis');

    for (const entry of state.audit) {
      const total = entry.options.reduce((a, o) => a + o.p, 0);
      if (entry.kind === 'action') {
        assert.ok(Math.abs(total - 1) < 1e-9, d.id + ': вероятности действий в журнале не нормированы');
      } else {
        // Заключение хранит только первые 4 варианта из дифференциала.
        assert.ok(total > 0.5 && total <= 1 + 1e-9, d.id + ': вероятности заключения вне (0.5, 1]');
        for (let i = 1; i < entry.options.length; i++) {
          assert.ok(entry.options[i - 1].p >= entry.options[i].p, d.id + ': варианты заключения не упорядочены');
        }
      }
    }

    setLanguage('ru', false);
    const ruEntries = localizedAudit(d);
    assert.equal(ruEntries.length, d.stages.length + 1);
    setLanguage('en', false);
    const enEntries = localizedAudit(engine.getDisease());
    assert.equal(enEntries.length, ruEntries.length);
    for (const [i, entry] of enEntries.entries()) {
      assert.ok(entry.executed && entry.executed.trim(), d.id + ': пустое действие в журнале');
      assert.ok(entry.options.every(o => o.label && o.label.trim()), d.id + ': пустая подпись варианта');
      if (entry.findings.length) {
        assert.ok(entry.findings.every(f => f.label && f.label.trim()), d.id + ': пустая подпись признака');
        assert.notEqual(entry.findings[0].label, ruEntries[i].findings[0]?.label, d.id + ': журнал не переводится');
      }
    }
    setLanguage('ru', false);
  }
});
