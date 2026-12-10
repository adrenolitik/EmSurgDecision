#!/usr/bin/env node
/* Проверка: папка публикации site-dist должна совпадать с файлами приложения в корне.
   Запуск: node scripts/check-site-sync.mjs (или npm run check:site). */

import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'EmSurgDecision', 'site-dist');

export const APP_FILES = [
  'app.js', 'data.js', 'data.en.js', 'i18n.js', 'index.html',
  'method.html', 'method.js', 'sources.js', 'styles.css', 'tacs.js',
  'manifest.webmanifest', 'pwa.js', 'sw.js', 'icon-192.png', 'icon-512.png'
];

/* Возвращает расхождения. Отсутствие site-dist — не ошибка: приложение работает и без него. */
export async function checkSiteSync() {
  if (!existsSync(dist)) return { skipped: true, problems: [] };
  const present = await readdir(dist);
  const problems = [
    ...present.filter(f => !APP_FILES.includes(f)).map(f => f + ': лишний файл в site-dist'),
    ...APP_FILES.filter(f => !present.includes(f)).map(f => f + ': нет в site-dist')
  ];
  for (const file of APP_FILES.filter(f => present.includes(f))) {
    const [app, published] = await Promise.all([readFile(join(root, file)), readFile(join(dist, file))]);
    if (!app.equals(published)) problems.push(file + ': содержимое отличается от корня');
  }
  return { skipped: false, problems };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { skipped, problems } = await checkSiteSync();
  if (skipped) {
    console.log('site-dist нет — проверка пропущена');
  } else if (problems.length) {
    console.error('site-dist расходится с приложением:\n- ' + problems.join('\n- '));
    process.exitCode = 1;
  } else {
    console.log('site-dist совпадает с приложением (' + APP_FILES.length + ' файлов)');
  }
}
