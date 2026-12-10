import test from 'node:test';
import assert from 'node:assert/strict';
import { checkSiteSync } from '../scripts/check-site-sync.mjs';

test('публикация: site-dist совпадает с файлами приложения', async () => {
  const { skipped, problems } = await checkSiteSync();
  if (skipped) {
    console.log('site-dist нет — проверка пропущена');
    return;
  }
  assert.deepEqual(problems, [], 'site-dist расходится с приложением');
});
