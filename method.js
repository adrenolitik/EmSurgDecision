/* SurgDecision — страница методики: даты пересмотра, модули и библиография.
   Тексты берутся из i18n.js, источники — из sources.js, ограничения — из data.js. */

const $ = sel => document.querySelector(sel);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function formatDate(iso) {
  if (!iso) return '';
  const date = new Date(iso + 'T00:00:00Z');
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(LANG === 'en' ? 'en-GB' : 'ru-RU', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
  });
}

function currentModules() {
  return LANG === 'en' ? DISEASES_EN : DISEASES;
}

function reviewDate(d) {
  return d.evidence && d.evidence.reviewed ? d.evidence.reviewed : '';
}

function moduleSourceIds(d) {
  const ev = d.evidence || {};
  return [...new Set([...(ev.findings || []), ...(ev.score || []), ...(ev.plan || [])])];
}

function renderStamp() {
  const dates = DISEASES.map(reviewDate).filter(Boolean).sort();
  const latest = dates.length ? dates[dates.length - 1] : '';
  $('#stamp').textContent = t('method.stamp', { version: APP_VERSION, date: formatDate(latest) });
  $('#stamp').dataset.reviewed = latest;
}

function renderModules() {
  $('#modules').innerHTML = currentModules().map(d => {
    const ids = moduleSourceIds(d);
    const reviewed = reviewDate(d);
    const refs = ids.map((id, i) =>
      '<a class="ref" href="#ref-' + esc(id) + '">' + (i + 1) + '</a>'
    ).join('');
    return '<tr data-module="' + esc(d.id) + '">' +
      '<td><b>' + esc(d.name) + '</b><span class="src-meta">' + esc(d.icd) + '</span></td>' +
      '<td><time datetime="' + esc(reviewed) + '">' + esc(formatDate(reviewed)) + '</time></td>' +
      '<td class="module-src">' + refs + '</td>' +
      '<td class="module-caveat">' + esc((d.evidence && d.evidence.caveat) || '') + '</td>' +
    '</tr>';
  }).join('');
}

function renderBibliography() {
  $('#bibliography').innerHTML = SOURCES.map(s => {
    const external = s.url.includes('doi.org') ? 'DOI' : 'PubMed';
    return '<li id="ref-' + esc(s.id) + '">' +
      '<span class="source-kind">' + esc(t('source.' + s.kind)) + '</span>' +
      '<b>' + esc(s.title) + '</b>' +
      '<span class="src-meta">' + esc(s.authors) + ' ' + esc(s.journal) +
        (s.ref ? ' ' + esc(s.ref) : '') + ', ' + s.year + '.</span>' +
      '<a class="src-link" href="' + esc(s.url) + '" target="_blank" rel="noopener">' + external + '</a>' +
    '</li>';
  }).join('');
}

function renderMethod() {
  document.documentElement.lang = LANG;
  document.title = t('method.pageTitle') + ' — SurgDecision';
  applyStaticI18n();
  renderStamp();
  renderModules();
  renderBibliography();
}

onLanguageChange(renderMethod);

document.querySelectorAll('.lang-switch button').forEach(b => {
  b.addEventListener('click', () => setLanguage(b.dataset.lang, true));
});

renderMethod();
