/* Загружает настоящие скрипты приложения (data.js, data.en.js, i18n.js, app.js)
   в контекст Node с минимальной заглушкой DOM. Тесты вызывают тот же движок,
   который работает в браузере, — без копии формул. */

import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../', import.meta.url);

function makeElement() {
  return {
    innerHTML: '',
    textContent: '',
    hidden: false,
    value: '',
    checked: false,
    open: false,
    dataset: {},
    classList: { toggle() {}, add() {}, remove() {}, contains() { return false; } },
    setAttribute() {},
    getAttribute() { return null; },
    addEventListener() {},
    removeEventListener() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    scrollIntoView() {},
    appendChild() {},
    remove() {},
    click() {},
    focus() {}
  };
}

function makeDocument() {
  const elements = new Map();
  const element = key => {
    if (!elements.has(key)) elements.set(key, makeElement());
    return elements.get(key);
  };
  return {
    documentElement: { lang: '' },
    title: '',
    body: makeElement(),
    querySelector: sel => element(sel),
    querySelectorAll: () => [],
    getElementById: id => element('#' + id),
    createElement: () => makeElement(),
    addEventListener() {}
  };
}

export function createEngine() {
  const storage = new Map();
  const ctx = {
    console,
    setTimeout,
    clearTimeout,
    Math,
    Date,
    JSON,
    localStorage: {
      getItem: key => (storage.has(key) ? storage.get(key) : null),
      setItem: (key, value) => storage.set(key, String(value)),
      removeItem: key => storage.delete(key)
    },
    navigator: { languages: ['ru-RU', 'en-US'], language: 'ru-RU' },
    document: makeDocument(),
    window: { scrollTo() {}, print() {} },
    Blob,
    URL
  };
  vm.createContext(ctx);

  const shim = `
globalThis.__engine = {
  DISEASES, DISEASES_EN, UI, SOURCES, SOURCE_BY_ID, APP_VERSION, sourceIdsFor,
  TACS_CLASSES, tacsFor, tacsReason,
  get LANG() { return LANG; },
  get lang() { return LANG; },
  setLanguage, t, onLanguageChange, detectLanguage, state,
  posterior, entropy, currentScore, topDiagnoses, actionSet, availableStages,
  localizedAudit, openDisease, commitStage, finalize, caseContext, getDisease,
  renderReport, printCase
};`;

  for (const file of ['sources.js', 'data.js', 'data.en.js', 'i18n.js', 'tacs.js', 'app.js']) {
    const source = fs.readFileSync(new URL(file, ROOT), 'utf8') + '\n';
    vm.runInContext(source, ctx, { filename: file });
  }
  vm.runInContext(shim, ctx, { filename: 'test-shim.js' });

  return { engine: ctx.__engine, ctx, reset: () => createEngine() };
}

export const readFile = file => fs.readFileSync(new URL(file, ROOT), 'utf8');
export const projectRoot = fileURLToPath(ROOT);
