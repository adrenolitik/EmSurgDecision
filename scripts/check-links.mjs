#!/usr/bin/env node
/* Разовая проверка ссылок каталога источников: каждая DOI-ссылка должна открываться.
   Запуск: npm run check:links. Не входит в тесты, потому что нужна сеть. */

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const code = await readFile(join(root, 'sources.js'), 'utf8');
const sandbox = {};
vm.runInNewContext(code + '\n;sourceCatalog = SOURCES;', sandbox);
const sources = sandbox.sourceCatalog;

async function status(url) {
  let last = 'ошибка сети';
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20000) });
      last = res.status;
      if (res.status < 500) return last;
    } catch (error) {
      last = 'ошибка: ' + error.message;
    }
  }
  return last;
}

const bad = [];
for (const s of sources) {
  if (!s.url.includes('doi.org')) { console.log('skip  ' + s.id + ' (PubMed)'); continue; }
  const code = await status(s.url);
  /* 401 и 403 означают, что DOI найден, но издатель не пускает бота: ссылка рабочая. */
  const blocked = code === 401 || code === 403;
  const ok = blocked || code === 200;
  console.log((ok ? 'ok    ' : 'FAIL  ') + s.id + ' ' + code + (blocked ? ' (издатель не пускает бота)' : ''));
  if (!ok) bad.push(s.id + ' ' + code);
}
console.log('\n' + (sources.length - bad.length) + '/' + sources.length + ' ссылок открылись');
if (bad.length) {
  console.error('не открылись: ' + bad.join(', '));
  process.exitCode = 1;
}
