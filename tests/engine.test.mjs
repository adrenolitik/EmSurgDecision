import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createEngine, readFile } from './harness.mjs';
import { CASES, answersFor } from './cases.mjs';

const { engine, ctx } = createEngine();
const { DISEASES, DISEASES_EN, UI, state, t, setLanguage, posterior, currentScore, caseContext, actionSet, commitStage } = engine;

const close = (a, b, eps = 1e-12) => Math.abs(a - b) <= eps;
const nonEmptyString = (value, where) => {
  assert.equal(typeof value, 'string', where + ' должен быть строкой');
  assert.ok(value.trim().length > 0, where + ' не должен быть пустым');
};

test('данные: 10 состояний с уникальными id и обязательными полями', () => {
  assert.equal(DISEASES.length, 10);
  const ids = DISEASES.map(d => d.id);
  assert.equal(new Set(ids).size, ids.length, 'id состояний должны быть уникальны');
  for (const d of DISEASES) {
    for (const field of ['name', 'short', 'icd', 'accent']) nonEmptyString(d[field], d.id + '.' + field);
    assert.ok(Array.isArray(d.pearls) && d.pearls.length >= 2, d.id + ': нужны жемчужины');
    assert.ok(Array.isArray(d.redFlags) && d.redFlags.length >= 2, d.id + ': нужны красные флаги');
    d.pearls.forEach((p, i) => nonEmptyString(p, d.id + '.pearls[' + i + ']'));
    d.redFlags.forEach((p, i) => nonEmptyString(p, d.id + '.redFlags[' + i + ']'));
    assert.equal(typeof d.severity, 'function', d.id + ': severity()');
    assert.equal(typeof d.plan, 'function', d.id + ': plan()');
    assert.ok(d.differential.length >= 4, d.id + ': дифференциал слишком короткий');
    assert.ok(d.stages.length >= 3, d.id + ': нужно не менее трёх этапов');
  }
});

test('приоры: положительны и нормированы на 1 для каждого состояния', () => {
  for (const d of DISEASES) {
    const diffIds = d.differential.map(x => x.id);
    assert.deepEqual(Object.keys(d.priors).sort(), [...diffIds].sort(), d.id + ': ключи приоров должны совпадать с дифференциалом');
    let sum = 0;
    for (const id of diffIds) {
      const p = d.priors[id];
      assert.ok(typeof p === 'number' && p > 0 && p < 1, d.id + ': приор ' + id + ' вне (0,1)');
      sum += p;
    }
    assert.ok(close(sum, 1, 1e-9), d.id + ': сумма приоров ' + sum);
  }
});

test('отношения правдоподобия: адресаты существуют, пары положительны и правдоподобны', () => {
  for (const d of DISEASES) {
    const diffIds = new Set(d.differential.map(x => x.id));
    const stageIds = new Set(d.stages.map(st => st.id));
    const findingIds = new Set();
    for (const st of d.stages) {
      assert.ok(stageIds.has(st.id), d.id + ': этап ' + st.id + ' не найден');
      assert.ok(Array.isArray(st.findings) && st.findings.length > 0, d.id + '/' + st.id + ': нет признаков');
      for (const required of st.requires || []) {
        assert.ok(stageIds.has(required), d.id + '/' + st.id + ': requires ссылается на ' + required);
        assert.notEqual(required, st.id, d.id + '/' + st.id + ': этап требует сам себя');
      }
      for (const f of st.findings) {
        assert.ok(!findingIds.has(f.id), d.id + ': признак ' + f.id + ' встречается дважды');
        findingIds.add(f.id);
        nonEmptyString(f.t, d.id + '/' + f.id + '.t');
        assert.ok(f.lr && typeof f.lr === 'object', d.id + '/' + f.id + ': нет таблицы LR');
        let entries = 0;
        for (const [target, pair] of Object.entries(f.lr)) {
          assert.ok(diffIds.has(target), d.id + '/' + f.id + ': LR для неизвестного ' + target);
          assert.ok(Array.isArray(pair) && pair.length === 2, d.id + '/' + f.id + '/' + target + ': нужна пара LR+/LR−');
          for (const lr of pair) {
            assert.ok(typeof lr === 'number' && Number.isFinite(lr), d.id + '/' + f.id + ': LR не число');
            assert.ok(lr > 0.05 && lr <= 20, d.id + '/' + f.id + ': LR ' + lr + ' вне разумных границ (0.05–20]');
          }
          entries++;
        }
        assert.ok(entries > 0, d.id + '/' + f.id + ': ни одного LR');
      }
    }
    const firstStage = d.stages[0];
    assert.equal((firstStage.requires || []).length, 0, d.id + ': первый этап не должен требовать предыдущих');
  }
});

test('шкалы: границы, непрерывность диапазонов и максимум', () => {
  for (const d of DISEASES) {
    if (!d.score) continue;
    const s = d.score;
    nonEmptyString(s.name, d.id + '.score.name');
    assert.ok(Number.isInteger(s.max) && s.max > 0, d.id + ': max шкалы');
    const findingIds = new Set(d.stages.flatMap(st => st.findings.map(f => f.id)));
    for (const item of s.items) {
      assert.ok(Number.isInteger(item.points) && item.points >= 0, d.id + ': баллы должны быть целыми');
      if (item.finding) assert.ok(findingIds.has(item.finding), d.id + ': шкала ссылается на признак ' + item.finding);
      else assert.equal(typeof item.auto, 'function', d.id + ': пункт шкалы без finding и auto');
    }
    assert.ok(s.bands.length >= 2, d.id + ': нужны диапазоны шкалы');
    let expectedMin = 0;
    for (const [i, band] of s.bands.entries()) {
      assert.equal(band.min, expectedMin, d.id + ': разрыв или перекрытие диапазонов на позиции ' + i);
      assert.ok(band.max >= band.min, d.id + ': пустой диапазон ' + i);
      expectedMin = band.max + 1;
      nonEmptyString(band.label, d.id + '.bands[' + i + '].label');
      nonEmptyString(band.note, d.id + '.bands[' + i + '].note');
    }
    assert.equal(expectedMin - 1, s.max, d.id + ': диапазоны должны покрывать 0…max');
  }
});

test('шкалы: сумма баллов не выходит за 0…max при любых ответах', () => {
  const diseasesById = new Map(DISEASES.map(d => [d.id, d]));
  for (const caseDef of CASES) {
    const d = diseasesById.get(caseDef.id);
    const allFindings = d.stages.flatMap(st => st.findings.map(f => f.id));
    const sets = [{}, answersFor(caseDef)];
    for (const v of ['yes', 'no']) sets.push(Object.fromEntries(allFindings.map(id => [id, v])));
    for (const answers of sets) {
      state.diseaseId = d.id;
      state.answers = answers;
      state.patient = { ...caseDef.patient };
      if (!d.score) { assert.equal(currentScore(d), null); continue; }
      const score = currentScore(d);
      assert.ok(score.total >= 0 && score.total <= d.score.max, d.id + ': сумма ' + score.total + ' вне 0…' + d.score.max);
      assert.ok(score.band && score.band.label, d.id + ': диапазон не найден для ' + score.total);
      assert.ok(score.total >= score.band.min && score.total <= score.band.max, d.id + ': диапазон не соответствует сумме');
    }
  }
});

test('апостериорные вероятности: сумма 1, пустые ответы = приоры', () => {
  for (const d of DISEASES) {
    state.diseaseId = d.id;
    state.answers = {};
    const prior = posterior(d);
    for (const x of d.differential) {
      assert.ok(close(prior[x.id], d.priors[x.id], 1e-9), d.id + ': приор ' + x.id + ' искажён');
    }
    const sum = Object.values(prior).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(sum - 1) < 1e-12, d.id + ': сумма апостериорных ' + sum);
    for (const caseDef of CASES.filter(c => c.id === d.id)) {
      state.answers = answersFor(caseDef);
      const post = posterior(d);
      assert.ok(Math.abs(Object.values(post).reduce((a, b) => a + b, 0) - 1) < 1e-12, d.id + ': сумма после ответов');
      for (const p of Object.values(post)) assert.ok(p > 0 && p <= 1, d.id + ': вероятность вне (0,1]');
    }
  }
});

test('полнота RU/EN: одинаковые структуры и непустые переводы', () => {
  assert.equal(DISEASES_EN.length, DISEASES.length);
  for (const [i, ru] of DISEASES.entries()) {
    const en = DISEASES_EN[i];
    assert.equal(en.id, ru.id, 'порядок состояний RU/EN должен совпадать');
    assert.notEqual(en.name, ru.name, en.id + ': английское название не переведено');
    for (const field of ['name', 'short', 'icd']) nonEmptyString(en[field], en.id + '.' + field);
    en.pearls.forEach((p, k) => nonEmptyString(p, en.id + '.pearls[' + k + ']'));
    en.redFlags.forEach((p, k) => nonEmptyString(p, en.id + '.redFlags[' + k + ']'));
    assert.equal(en.pearls.length, ru.pearls.length);
    assert.equal(en.redFlags.length, ru.redFlags.length);
    assert.deepEqual(en.differential.map(x => x.id), ru.differential.map(x => x.id));
    en.differential.forEach(x => nonEmptyString(x.label, en.id + '.differential.' + x.id));
    assert.deepEqual(en.stages.map(s => s.id), ru.stages.map(s => s.id));
    for (const [k, enStage] of en.stages.entries()) {
      const ruStage = ru.stages[k];
      nonEmptyString(enStage.title, en.id + '/' + enStage.id + '.title');
      assert.notEqual(enStage.title, ruStage.title, en.id + '/' + enStage.id + ': заголовок этапа не переведён');
      assert.deepEqual(enStage.findings.map(f => f.id), ruStage.findings.map(f => f.id));
      for (const [j, f] of enStage.findings.entries()) {
        nonEmptyString(f.t, en.id + '/' + enStage.id + '/' + f.id + '.t');
        assert.notEqual(f.t, ruStage.findings[j].t, en.id + '/' + enStage.id + '/' + f.id + ': признак не переведён');
        assert.deepEqual(f.lr, ruStage.findings[j].lr, 'LR не должны дублироваться в data.en.js');
      }
    }
    assert.equal(!!en.score, !!ru.score, en.id + ': наличие шкалы должно совпадать');
    if (ru.score) {
      assert.equal(en.score.items.length, ru.score.items.length);
      assert.equal(en.score.bands.length, ru.score.bands.length);
      assert.equal(en.score.max, ru.score.max);
      en.score.items.forEach((it, k) => {
        nonEmptyString(it.label, en.id + '.score.items[' + k + ']');
        assert.equal(it.finding, ru.score.items[k].finding);
        assert.equal(it.points, ru.score.items[k].points);
      });
      en.score.bands.forEach((b, k) => {
        nonEmptyString(b.label, en.id + '.score.bands[' + k + '].label');
        nonEmptyString(b.note, en.id + '.score.bands[' + k + '].note');
        assert.equal(b.min, ru.score.bands[k].min);
        assert.equal(b.max, ru.score.bands[k].max);
      });
    }
  }
});

test('интерфейс RU/EN: совпадают ключи и подстановки', () => {
  const ruKeys = Object.keys(UI.ru).sort();
  const enKeys = Object.keys(UI.en).sort();
  assert.deepEqual(enKeys, ruKeys, 'наборы ключей интерфейса должны совпадать');
  for (const key of ruKeys) {
    nonEmptyString(UI.ru[key], 'ru.' + key);
    nonEmptyString(UI.en[key], 'en.' + key);
    const vars = text => (text.match(/\{[a-zA-Z]+\}/g) || []).sort();
    assert.deepEqual(vars(UI.en[key]), vars(UI.ru[key]), 'подстановки не совпадают в ' + key);
  }
});

test('переключение языка меняет тексты и сохраняется', () => {
  setLanguage('en', true);
  assert.equal(engine.lang, 'en');
  assert.equal(t('nav.print'), 'Print');
  state.diseaseId = 'appendicitis';
  assert.equal(engine.getDisease().name, 'Acute appendicitis');
  setLanguage('ru', true);
  assert.equal(t('nav.print'), 'Печать');
  assert.equal(engine.getDisease().name, 'Острый аппендицит');
  assert.equal(ctx.localStorage.getItem('emsurgdecision.lang'), 'ru');
});

test('доказательная база: дата пересмотра, источники и ограничения у каждого модуля', () => {
  const sourceIds = new Set(engine.SOURCES.map(s => s.id));
  const today = new Date().toISOString().slice(0, 10);
  for (const [i, d] of DISEASES.entries()) {
    const ev = d.evidence;
    assert.ok(ev, d.id + ': нет блока evidence');
    assert.match(ev.reviewed, /^\d{4}-\d{2}-\d{2}$/, d.id + ': дата пересмотра в формате ISO');
    const date = new Date(ev.reviewed + 'T00:00:00Z');
    assert.ok(!Number.isNaN(date.getTime()), d.id + ': невалидная дата пересмотра');
    assert.ok(ev.reviewed <= today, d.id + ': дата пересмотра в будущем');
    assert.ok(Number(ev.reviewed.slice(0, 4)) >= 2024, d.id + ': дата пересмотра слишком старая');
    for (const group of ['findings', 'score', 'plan', 'triage']) {
      assert.ok(Array.isArray(ev[group]), d.id + ': evidence.' + group + ' должен быть массивом');
      for (const id of ev[group]) assert.ok(sourceIds.has(id), d.id + ': неизвестный источник ' + id);
      assert.equal(new Set(ev[group]).size, ev[group].length, d.id + ': повтор источника в evidence.' + group);
    }
    assert.ok(ev.findings.length >= 1, d.id + ': у признаков нет источников');
    assert.ok(ev.plan.length >= 1, d.id + ': у плана нет источников');
    assert.equal(ev.score.length > 0, !!d.score, d.id + ': источники шкалы должны быть ровно при наличии шкалы');
    assert.deepEqual([...ev.triage], ['tacs-2023'], d.id + ': класс приоритета должен ссылаться на new TACS');
    nonEmptyString(ev.caveat, d.id + ': ограничение модуля');

    const moduleIds = [...engine.sourceIdsFor(ev)];
    assert.equal(moduleIds[moduleIds.length - 1], 'tacs-2023', d.id + ': new TACS должен быть последним источником модуля');

    const en = DISEASES_EN[i];
    assert.equal(en.evidence.reviewed, ev.reviewed, d.id + ': дата пересмотра RU/EN');
    assert.deepEqual([...en.evidence.findings], [...ev.findings], d.id + ': источники признаков RU/EN');
    assert.deepEqual([...en.evidence.score], [...ev.score], d.id + ': источники шкалы RU/EN');
    assert.deepEqual([...en.evidence.plan], [...ev.plan], d.id + ': источники плана RU/EN');
    assert.deepEqual([...engine.sourceIdsFor(en.evidence)], moduleIds, d.id + ': источники модуля RU/EN');
    assert.notEqual(en.evidence.caveat, ev.caveat, d.id + ': ограничение модуля не переведено');
    nonEmptyString(en.evidence.caveat, d.id + ': ограничение модуля EN');
  }
});

test('библиография: уникальные id, https-ссылки, годы и использование', () => {
  const { SOURCES } = engine;
  assert.ok(SOURCES.length >= 10, 'слишком короткая библиография');
  assert.equal(new Set(SOURCES.map(s => s.id)).size, SOURCES.length, 'id источников должны быть уникальны');
  for (const s of SOURCES) {
    assert.match(s.id, /^[a-z0-9-]+$/, 'id источника: ' + s.id);
    for (const field of ['authors', 'title', 'journal']) nonEmptyString(s[field], s.id + '.' + field);
    assert.ok(Number.isInteger(s.year) && s.year >= 1980 && s.year <= 2026, s.id + ': год вне 1980–2026');
    assert.ok(/^https:\/\//.test(s.url), s.id + ': ссылка должна быть https');
    assert.ok(['guideline', 'score', 'classification'].includes(s.kind), s.id + ': неизвестный тип источника');
    nonEmptyString(engine.t('source.' + s.kind), s.id + ': тип источника не переведён');
  }
  const used = new Set(DISEASES.flatMap(d => [
    ...d.evidence.findings, ...d.evidence.score, ...d.evidence.plan, ...(d.evidence.triage || [])
  ]));
  for (const s of SOURCES) assert.ok(used.has(s.id), s.id + ': источник не используется ни одним модулем');
});

test('библиография: устаревшее издание указывает на новое', () => {
  const { SOURCES, SOURCE_BY_ID } = engine;
  const linked = SOURCES.filter(s => s.supersededBy);
  assert.ok(linked.length >= 2, 'должны быть помечены заменённые издания');
  for (const s of linked) {
    const newer = SOURCE_BY_ID.get(s.supersededBy);
    assert.ok(newer, s.id + ': неизвестный преемник ' + s.supersededBy);
    assert.ok(newer.year > s.year, s.id + ': преемник должен быть новее');
    assert.equal(newer.kind, s.kind, s.id + ': преемник должен быть того же типа');
  }
});

test('установка на телефон: манифест, иконки и service worker', () => {
  const index = readFile('index.html');
  const method = readFile('method.html');
  for (const page of [index, method]) {
    assert.match(page, /<link rel="manifest" href="manifest\.webmanifest">/);
    assert.match(page, /<script src="pwa\.js"><\/script>/);
    assert.match(page, /rel="apple-touch-icon"/);
  }
  const manifest = JSON.parse(readFile('manifest.webmanifest'));
  assert.ok(manifest.name && manifest.short_name, 'имя приложения');
  assert.equal(manifest.start_url, './', 'приложение должно работать в подкаталоге');
  assert.equal(manifest.display, 'standalone');
  assert.deepEqual(manifest.icons.map(i => i.sizes).sort(), ['192x192', '512x512']);
  for (const icon of manifest.icons) {
    assert.equal(icon.type, 'image/png', icon.src + ': тип иконки');
    assert.ok(fs.statSync(new URL('../' + icon.src, import.meta.url)).size > 0, icon.src + ': файл иконки');
  }
  const sw = readFile('sw.js');
  assert.match(readFile('pwa.js'), /serviceWorker\.register\('sw\.js'\)/);
  const cache = sw.match(/const CACHE = 'emsurgdecision-([^']+)';/);
  assert.ok(cache, 'имя кеша в service worker');
  assert.equal(cache[1], engine.APP_VERSION, 'версия кеша должна совпадать с APP_VERSION');
  for (const asset of ['index.html', 'method.html', 'styles.css', 'app.js', 'tacs.js', 'manifest.webmanifest']) {
    assert.ok(sw.includes("'" + asset + "'"), 'service worker не кеширует ' + asset);
  }
});

test('страницы: методика подключена, модальное окно удалено', () => {
  const index = readFile('index.html');
  const method = readFile('method.html');
  assert.match(index, /href="method\.html"/, 'ссылка на страницу методики');
  assert.match(index, /<script src="sources\.js"><\/script>/, 'каталог источников подключён до движка');
  assert.ok(index.indexOf('sources.js') < index.indexOf('app.js'), 'sources.js должен загружаться до app.js');
  assert.doesNotMatch(index, /id="modal"/, 'модальное окно методики должно быть заменено страницей');
  assert.match(method, /id="bibliography"/);
  assert.match(method, /id="modules"/);
  assert.match(method, /<script src="sources\.js"><\/script>/);
  assert.match(method, /<script src="method\.js"><\/script>/);
  assert.ok(!('modal.title' in UI) && !('modal.p1' in UI), 'ключи модального окна должны быть перенесены в method.*');
  for (const key of ['method.pageTitle', 'method.evidenceTitle', 'method.limitsTitle', 'method.bibTitle', 'evidence.title', 'evidence.reviewed']) {
    nonEmptyString(t(key), 'UI.' + key);
  }
  assert.ok(engine.APP_VERSION, 'версия приложения');
});

test('план лечения и степень тяжести заполнены на обоих языках', () => {
  const patients = [
    { age: 55, sex: 'm', pregnant: false, penAllergy: false, egfr: 90, anticoag: false, immuno: false },
    { age: 30, sex: 'f', pregnant: true, penAllergy: true, egfr: 20, anticoag: true, immuno: true }
  ];
  for (const lang of ['ru', 'en']) {
    setLanguage(lang, false);
    for (const d of DISEASES) {
      const caseDef = CASES.find(c => c.id === d.id);
      for (const patient of patients) {
        state.diseaseId = d.id;
        state.answers = answersFor(caseDef);
        state.patient = { ...patient };
        const ctx = caseContext(d);
        const sev = d.severity(ctx);
        assert.ok(['low', 'moderate', 'high'].includes(sev.level), d.id + ': уровень тяжести');
        nonEmptyString(sev.label, lang + '/' + d.id + ': severity.label');
        nonEmptyString(sev.note, lang + '/' + d.id + ': severity.note');
        assert.ok(Array.isArray(sev.drivers));
        const blocks = d.plan(ctx);
        assert.ok(Array.isArray(blocks) && blocks.length >= 3, lang + '/' + d.id + ': блоки плана');
        for (const block of blocks) {
          nonEmptyString(block.tone, lang + '/' + d.id + ': tone');
          nonEmptyString(block.title, lang + '/' + d.id + ': plan.title');
          assert.ok(block.items.length > 0, lang + '/' + d.id + ': пустой блок плана');
          block.items.forEach((item, k) => nonEmptyString(item, lang + '/' + d.id + ': plan item ' + k));
        }
      }
    }
  }
  setLanguage('ru', false);
});

test('печатный отчёт: пациент, ответы, вероятности, шкала, план, журнал и дисклеймер', () => {
  const caseDef = CASES.find(c => c.id === 'appendicitis');
  engine.openDisease(caseDef.id);
  state.patient = { ...caseDef.patient };
  const d = engine.getDisease();
  const answers = answersFor(caseDef);
  for (const st of d.stages) {
    for (const f of st.findings) if (answers[f.id]) state.answers[f.id] = answers[f.id];
    state.activeStage = st.id;
    commitStage(d, actionSet(d, posterior(d)));
  }
  assert.equal(state.finalized, true);
  engine.renderReport(d);
  const html = ctx.document.querySelector('#report').innerHTML;

  assert.match(html, /Отчёт о случае/);
  assert.ok(html.includes(t('triage.report')), 'приоритет new TACS');
  assert.ok(html.includes(t('triage.reasons')), 'основания класса в отчёте');
  assert.ok(html.includes(t('triage.primary')), 'основание класса берётся из карточки');
  assert.ok(html.includes(d.name), 'название модуля');
  assert.ok(html.includes(d.icd), 'код МКБ-10');
  assert.ok(html.includes('24') && html.includes('Мужской'), 'пациент: возраст и пол');
  assert.ok(html.includes('Alvarado') && html.includes('10 / 10'), 'шкала и сумма баллов');
  assert.ok(html.includes(t('plan.title')), 'план лечения');
  assert.ok(html.includes(t('report.answersTitle')), 'раздел ответов');
  assert.ok(html.includes(t('audit.title')), 'журнал решений');
  assert.ok(html.includes(t('report.disclaimerTitle')), 'дисклеймер');
  for (const st of d.stages) assert.ok(html.includes(st.title), 'этап в отчёте: ' + st.title);
  for (const x of d.differential) assert.ok(html.includes(x.label), 'вариант дифференциала: ' + x.label);
  for (const block of d.plan(engine.caseContext(d))) assert.ok(html.includes(block.title), 'блок плана: ' + block.title);
  const entries = (html.match(/class="rpt-entry"/g) || []).length;
  assert.equal(entries, state.audit.length, 'в отчёте столько же решений, сколько в журнале');
  assert.ok(!/<button/i.test(html), 'в отчёте не должно быть кнопок');
  assert.ok(!/class="side"|class="topbar"|id="step"/.test(html), 'в отчёт не должны попадать панели интерфейса');

  setLanguage('en', false);
  engine.renderReport(engine.getDisease());
  const enHtml = ctx.document.querySelector('#report').innerHTML;
  assert.match(enHtml, /Case report/);
  assert.match(enHtml, /Answers by stage/);
  assert.match(enHtml, /Disclaimer/);
  assert.ok(!enHtml.includes('Отчёт о случае'), 'отчёт переводится вместе с интерфейсом');
  setLanguage('ru', false);
});

test('отчёт: время постановки диагноза и целевой срок по классу new TACS', () => {
  const caseDef = CASES.find(c => c.id === 'appendicitis');
  engine.openDisease(caseDef.id);
  const d = engine.getDisease();
  const answers = answersFor(caseDef);
  for (const st of d.stages) {
    for (const f of st.findings) if (answers[f.id]) state.answers[f.id] = answers[f.id];
    state.activeStage = st.id;
    commitStage(d, actionSet(d, posterior(d)));
  }
  assert.equal(state.finalized, true);
  const assessment = engine.tacsFor(d, engine.caseContext(d));
  assert.ok(assessment && assessment.cls, 'у случая должен быть класс');
  state.diagnosisAt = '2026-12-10T08:00:00.000Z';
  const format = lang => new Date(new Date(state.diagnosisAt).getTime() + assessment.cls.hours * 3600000)
    .toLocaleString(lang === 'en' ? 'en-GB' : 'ru-RU', { dateStyle: 'short', timeStyle: 'short' });

  engine.renderReport(d);
  let html = ctx.document.querySelector('#report').innerHTML;
  assert.ok(html.includes(t('triage.diagnosisAt')), 'время диагноза в отчёте');
  assert.ok(html.includes(t('triage.target')), 'целевой срок в отчёте');
  assert.ok(html.includes(format('ru')), 'целевой срок = диагноз + часы класса: ' + format('ru'));

  setLanguage('en', false);
  engine.renderReport(engine.getDisease());
  html = ctx.document.querySelector('#report').innerHTML;
  assert.ok(html.includes(format('en')), 'срок пересчитывается с языком: ' + format('en'));
  setLanguage('ru', false);
});

test('приоритет new TACS: шесть классов, причины и контрольные случаи', () => {
  const { TACS_CLASSES, tacsFor, tacsReason } = engine;
  assert.equal(TACS_CLASSES.length, 6);
  assert.deepEqual([...TACS_CLASSES.map(c => c.id)], ['red', 'orange', 'yellow', 'green', 'blue', 'white']);
  for (const c of TACS_CLASSES) {
    assert.match(c.colour, /^#[0-9a-f]{6}$/, c.id + ': цвет');
    for (const field of ['label', 'time', 'scenario', 'diseases']) {
      nonEmptyString(c.ru[field], c.id + '.ru.' + field);
      nonEmptyString(c.en[field], c.id + '.en.' + field);
    }
    assert.notEqual(c.en.label, c.ru.label, c.id + ': класс не переведён');
    assert.ok(Number.isInteger(c.hours) && c.hours >= 0, c.id + ': срок в часах');
  }
  assert.equal(TACS_CLASSES.map(c => c.hours).join(','), '0,1,6,12,24,72', 'сроки классов');
  assert.notEqual(tacsReason('instability', 'en'), tacsReason('instability', 'ru'), 'причины должны переводиться');

  const patient = { age: 55, sex: 'm', pregnant: false, penAllergy: false, egfr: 90, anticoag: false, immuno: false };
  const assess = (id, answers) => {
    const d = DISEASES.find(x => x.id === id);
    state.diseaseId = id;
    state.answers = answers;
    state.patient = { ...patient };
    return tacsFor(d, caseContext(d));
  };
  const classOf = (id, answers) => {
    const a = assess(id, answers);
    return a.cls ? a.cls.id : null;
  };

  assert.equal(classOf('ischemia', {}), 'orange', 'мезентериальная ишемия — оранжевый класс');
  assert.equal(classOf('appendicitis', {}), 'green', 'неосложнённый аппендицит — зелёный класс');
  assert.deepEqual([...assess('appendicitis', { diffuse: 'yes' }).reasons], ['peritonitis'],
    'разлитой перитонит без лактата не даёт основания «шок»');
  assert.deepEqual([...assess('appendicitis', { diffuse: 'yes', lact: 'yes' }).reasons], ['peritonitis', 'lactate'],
    'лактат даёт основание «повышенный лактат», а не «септический шок»');
  assert.deepEqual([...assess('appendicitis', { abscess: 'yes' }).reasons], ['abscess'], 'абсцесс — своё основание');
  assert.deepEqual([...assess('appendicitis', { freeair: 'yes' }).reasons], ['perforation'], 'свободный газ — перфорация');
  assert.equal(classOf('appendicitis', { diffuse: 'yes', lact: 'yes' }), 'orange', 'осложнённый аппендицит с перитонитом и лактатом');
  assert.equal(classOf('appendicitis', { abscess: 'yes' }), 'yellow', 'осложнённый аппендицит без шока');
  assert.equal(classOf('trauma', { shock: 'yes' }), 'red', 'нестабильная травма — красный класс');
  assert.equal(classOf('trauma', { perit: 'yes' }), 'orange', 'травма с перитонитом — оранжевый класс');
  assert.equal(classOf('bleeding', { sbp: 'yes' }), 'red', 'нестабильное кровотечение — красный класс');
  assert.equal(classOf('pancreatitis', {}), null, 'лёгкий панкреатит вне TACS');
  assert.ok(assess('pancreatitis', {}).reasons.includes('noSurgery'), 'причина отсутствия класса');
  assert.ok(assess('diverticulitis', {}).reasons.includes('noSurgery'), 'неосложнённый дивертикулит вне TACS');
  assert.ok(assess('hernia', {}).reasons.includes('notListed'), 'грыжа без странгуляции вне списка');

  for (const caseDef of CASES) {
    const a = assess(caseDef.id, answersFor(caseDef));
    assert.ok(a, caseDef.id + ': нет оценки приоритета');
    if (!a.cls) assert.ok(a.reasons.length > 0, caseDef.id + ': вне классификации нужна причина');
    for (const r of a.reasons) nonEmptyString(tacsReason(r, 'ru'), caseDef.id + ': причина ' + r);
    const answers = answersFor(caseDef);
    if (a.reasons.includes('shock')) assert.equal(answers.shock, 'yes', caseDef.id + ': основание «шок» без ответа о шоке');
    if (a.reasons.includes('lactate')) assert.equal(answers.lact, 'yes', caseDef.id + ': основание «лактат» без ответа о лактате');
  }

  // Все основания, которые может выдать любое правило, должны иметь перевод.
  const allYes = { ans: new Proxy({}, { get: () => 'yes' }) };
  for (const d of DISEASES) {
    for (const r of tacsFor(d, allYes).reasons) {
      nonEmptyString(tacsReason(r, 'ru'), d.id + ': перевод основания ' + r + ' (ru)');
      nonEmptyString(tacsReason(r, 'en'), d.id + ': перевод основания ' + r + ' (en)');
      assert.notEqual(tacsReason(r, 'en'), tacsReason(r, 'ru'), d.id + ': основание ' + r + ' не переведено');
    }
  }
});
