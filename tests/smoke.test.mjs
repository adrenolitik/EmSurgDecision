/* Smoke-тест страницы в headless Chrome: приложение открывается, отдаёт
   10 карточек, считает дифференциал, фиксирует этап и переключает язык. */

import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };

function startServer() {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent((req.url || '/').split('?')[0]);
    const rel = url === '/' ? 'index.html' : url.replace(/^\/+/, '');
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => {
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

test('smoke: страница рендерится и считает случай без ошибок консоли', async t => {
  const { server, port } = await startServer();
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });
  t.after(async () => {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  });

  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', err => errors.push('pageerror: ' + err.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
  page.on('requestfailed', req => errors.push('requestfailed: ' + req.url()));

  const base = 'http://127.0.0.1:' + port + '/';
  const response = await page.goto(base, { waitUntil: 'networkidle0' });
  assert.equal(response.status(), 200);

  const picker = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    cards: document.querySelectorAll('#disease-grid .dcard').length,
    firstTitle: document.querySelector('#disease-grid .dcard h3')?.textContent,
    title: document.title
  }));
  assert.equal(picker.cards, 10, 'должно быть 10 карточек состояний');
  assert.equal(picker.firstTitle, 'Острый аппендицит');
  assert.match(picker.title, /EmSurgDecision/);

  await page.click('#disease-grid .dcard');
  await page.waitForSelector('#case:not([hidden]) #step .options .opt');

  const caseView = await page.evaluate(() => ({
    bars: document.querySelectorAll('#ddx .bar-row').length,
    options: document.querySelectorAll('#step .options .opt').length,
    findings: document.querySelectorAll('#step .findings .frow').length,
    progress: document.querySelectorAll('#progress-card .stage-line').length,
    lead: document.querySelector('#ddx .bar-row.lead .bl')?.textContent
  }));
  assert.ok(caseView.bars >= 4, 'дифференциал должен показывать варианты');
  assert.ok(caseView.options >= 1, 'должен быть хотя бы один вариант действия');
  assert.ok(caseView.findings >= 1, 'должны быть признаки активного этапа');
  assert.equal(caseView.progress, 4);
  assert.equal(caseView.lead, 'Острый аппендицит');

  // Отмечаем все признаки активного этапа как «Да» и фиксируем шаг.
  await page.evaluate(() => {
    document.querySelectorAll('#step .frow').forEach(row => {
      const yes = row.querySelector('.seg button[data-v="yes"]');
      if (yes) yes.click();
    });
  });
  await page.click('#step [data-do="commit"]');
  await page.waitForSelector('#audit .audit-entry');

  const afterCommit = await page.evaluate(() => ({
    entries: document.querySelectorAll('#audit .audit-entry').length,
    done: document.querySelectorAll('#progress-card .stage-line.done').length,
    leadProb: document.querySelector('#ddx .bar-row.lead .bp')?.textContent
  }));
  assert.equal(afterCommit.entries, 1, 'этап должен попасть в журнал');
  assert.equal(afterCommit.done, 1);
  assert.match(afterCommit.leadProb, /%$/);

  await page.click('.lang-switch button[data-lang="en"]');
  await page.waitForFunction(() => document.documentElement.lang === 'en');

  const english = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    card: document.querySelector('#disease-grid .dcard h3')?.textContent,
    stepTitle: document.querySelector('#step .section-head h2')?.textContent,
    audit: document.querySelector('#audit .audit-entry .what')?.textContent,
    stored: localStorage.getItem('emsurgdecision.lang')
  }));
  assert.equal(english.lang, 'en');
  assert.equal(english.card, 'Acute appendicitis');
  assert.match(english.stepTitle, /Decision/);
  assert.match(english.audit, /History and symptoms/);
  assert.equal(english.stored, 'en');

  const evidence = await page.evaluate(() => ({
    title: document.querySelector('#evidence .section-head h2')?.textContent,
    reviewed: document.querySelector('#evidence time')?.getAttribute('datetime'),
    sources: document.querySelectorAll('#evidence .src-list li').length,
    groups: document.querySelectorAll('#evidence .src-group').length,
    caveat: document.querySelector('#evidence .caveat')?.textContent,
    findings: document.querySelectorAll('#step .frow').length,
    rowsWithCitation: [...document.querySelectorAll('#step .frow')].filter(row => row.querySelector('.ref')).length,
    citations: [...document.querySelectorAll('#step .frow .ref')].map(a => a.getAttribute('href'))
  }));
  assert.match(evidence.title, /Sources and review/);
  assert.match(evidence.reviewed, /^\d{4}-\d{2}-\d{2}$/, 'у карточки должна быть дата пересмотра');
  assert.ok(evidence.sources >= 2, 'в карточке должен быть список источников');
  assert.ok(evidence.groups >= 2, 'источники должны быть сгруппированы по признакам/шкале/плану');
  assert.match(evidence.caveat, /Limitation/);
  assert.equal(evidence.rowsWithCitation, evidence.findings, 'каждый признак должен иметь ссылку на источник');
  assert.ok(evidence.citations.every(href => /^method\.html#ref-[a-z0-9-]+$/.test(href)));

  // Завершаем случай, чтобы в отчёт попали заключение и план лечения.
  for (let completed = 1; completed < 4; completed++) {
    if (await page.$('#step .opt[data-act="final"]')) break;
    await page.evaluate(() => document.querySelectorAll('#step .frow .seg button[data-v="yes"]').forEach(b => b.click()));
    await page.click('#step [data-do="commit"]');
    await page.waitForFunction(n => document.querySelectorAll('#progress-card .stage-line.done').length >= n, {}, completed + 1);
  }
  await page.click('#step .opt[data-act="final"]');
  await page.waitForSelector('#conclusion .concl-name');

  const triage = await page.evaluate(() => ({
    badge: document.querySelector('#triage .tacs-badge')?.textContent,
    time: document.querySelector('#triage .tacs-time')?.textContent,
    reasons: document.querySelectorAll('#triage .tacs-reasons li').length,
    classes: document.querySelectorAll('#triage .tacs-table tbody tr').length,
    source: document.querySelector('#triage .src-line .ref')?.getAttribute('href'),
    dxInput: document.querySelector('#tacs-dx-at')?.value,
    deadline: document.querySelector('#tacs-deadline')?.textContent
  }));
  assert.ok(triage.badge, 'после заключения должен быть класс new TACS');
  assert.ok(triage.time, 'у класса должен быть срок до операции');
  assert.ok(triage.reasons >= 1, 'у класса должны быть основания');
  assert.equal(triage.classes, 6, 'в карточке должны быть все шесть классов');
  assert.equal(triage.source, 'method.html#ref-tacs-2023', 'ссылка на источник new TACS');
  assert.match(triage.dxInput || '', /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'в карточке должно быть время диагноза');
  assert.ok(triage.deadline, 'в карточке должен быть целевой срок');

  const deadline = await page.evaluate(() => {
    const input = document.querySelector('#tacs-dx-at');
    input.value = '2026-01-02T09:00';
    input.dispatchEvent(new Event('change'));
    return document.querySelector('#tacs-deadline').textContent;
  });
  assert.notEqual(deadline, triage.deadline, 'срок пересчитывается от изменённого времени');
  assert.match(deadline, /02[./]01[./]2026/, 'срок относится к изменённой дате');

  // Печать: подменяем диалог, чтобы проверить сам отчёт и его разметку.
  await page.evaluate(() => { window.print = () => { window.__printed = true; }; });
  await page.click('#btn-print');
  const printed = await page.evaluate(() => ({
    printed: window.__printed === true,
    printing: document.body.classList.contains('printing'),
    hasReport: !!document.querySelector('#report .rpt-head'),
    entries: document.querySelectorAll('#report .rpt-entry').length,
    auditEntries: document.querySelectorAll('#audit .audit-entry').length,
    panels: document.querySelectorAll('#report .side, #report .topbar, #report #step, #report button').length,
    text: document.querySelector('#report')?.innerText || ''
  }));
  assert.equal(printed.printed, true, 'кнопка печати должна вызывать window.print');
  assert.equal(printed.printing, true, 'к отчёту должен применяться печатный режим');
  assert.equal(printed.hasReport, true, 'отчёт должен быть сформирован');
  assert.equal(printed.entries, printed.auditEntries, 'журнал решений должен попасть в отчёт');
  assert.equal(printed.panels, 0, 'в отчёте не должно быть панелей и кнопок интерфейса');
  assert.match(printed.text, /new TACS priority/, 'в отчёте должен быть приоритет new TACS');
  for (const section of ['Case report', 'Patient', 'Answers by stage', 'Treatment plan', 'Decision log', 'Disclaimer']) {
    assert.ok(printed.text.includes(section), 'раздел отчёта: ' + section);
  }

  // Печатный отчёт должен укладываться в 1–2 страницы A4: высота контента
  // сравнивается с полосой набора 271 мм (297 − поля 12/14 мм) при 96 dpi.
  await page.emulateMediaType('print');
  const printHeight = await page.evaluate(() => {
    document.body.classList.add('printing');
    const report = document.querySelector('#report');
    return report ? report.getBoundingClientRect().height : 0;
  });
  await page.emulateMediaType(null);
  const PAGE_CONTENT_PX = (271 / 25.4) * 96;
  const pages = Math.ceil(printHeight / PAGE_CONTENT_PX);
  assert.ok(pages >= 1 && pages <= 2, 'отчёт должен занимать 1–2 страницы A4, получено ' + pages + ' (' + Math.round(printHeight) + ' px)');

  await page.evaluate(() => document.body.classList.remove('printing'));

  // Номера источников в карточке доказательной базы должны совпадать с таблицей модулей.
  const cardSources = await page.evaluate(() => [...document.querySelectorAll('#evidence .src-list li')].map(li => ({
    id: (li.querySelector('a').getAttribute('href') || '').replace('method.html#ref-', ''),
    n: li.querySelector('.n').textContent
  })));
  assert.ok(cardSources.some(s => s.id === 'tacs-2023'), 'в карточке должен быть источник new TACS');

  await page.goto(base + 'method.html', { waitUntil: 'networkidle0' });
  const methodPage = await page.evaluate(hashes => ({
    biblio: [...document.querySelectorAll('#bibliography > li')].map(li => li.id),
    modules: document.querySelectorAll('#modules tr').length,
    tacsRows: document.querySelectorAll('#tacs-classes tr').length,
    reviewed: [...document.querySelectorAll('#modules time')].map(t => t.getAttribute('datetime')),
    moduleRefs: [...document.querySelectorAll('#modules .module-src .ref')].map(a => a.getAttribute('href')),
    allRefsResolve: [...document.querySelectorAll('#modules .module-src .ref')]
      .every(a => !!document.getElementById(a.getAttribute('href').slice(1))),
    citationTargetsResolve: hashes.every(href => !!document.getElementById(href.split('#')[1])),
    externalLinks: [...document.querySelectorAll('#bibliography .src-link')].every(a => a.href.startsWith('https://')),
    moduleSources: [...document.querySelectorAll('#modules tr[data-module="appendicitis"] .module-src .ref')]
      .map(a => ({ id: a.getAttribute('href').replace('#ref-', ''), n: a.textContent })),
    title: document.querySelector('.method-intro h2')?.textContent
  }), evidence.citations);

  assert.ok(methodPage.biblio.length >= 10, 'библиография должна быть отрисована');
  assert.equal(new Set(methodPage.biblio).size, methodPage.biblio.length, 'якоря библиографии должны быть уникальны');
  assert.equal(methodPage.modules, 10, 'в таблице должен быть один строка на модуль');
  assert.equal(methodPage.tacsRows, 6, 'на странице методики должны быть все шесть классов new TACS');
  assert.ok(methodPage.reviewed.every(date => /^\d{4}-\d{2}-\d{2}$/.test(date)), 'у каждого модуля есть дата пересмотра');
  assert.ok(methodPage.moduleRefs.length >= 10);
  assert.equal(methodPage.allRefsResolve, true, 'ссылки модулей должны вести к записям библиографии');
  assert.equal(methodPage.citationTargetsResolve, true, 'ссылки из модулей должны существовать на странице методики');
  assert.equal(methodPage.externalLinks, true, 'внешние ссылки должны быть https');
  assert.deepEqual(methodPage.moduleSources, cardSources, 'номера источников модуля должны совпадать с карточкой');
  assert.match(methodPage.title, /Methodology/);

  await page.click('.lang-switch button[data-lang="ru"]');
  await page.waitForFunction(() => document.documentElement.lang === 'ru');
  const methodRu = await page.evaluate(() => ({
    title: document.querySelector('.method-intro h2')?.textContent,
    module: document.querySelector('#modules tr b')?.textContent,
    biblio: document.querySelectorAll('#bibliography > li').length
  }));
  assert.match(methodRu.title, /Методика/);
  assert.equal(methodRu.module, 'Острый аппендицит');
  assert.equal(methodRu.biblio, methodPage.biblio.length);

  assert.deepEqual(errors, [], 'в консоли и сети не должно быть ошибок');
});
