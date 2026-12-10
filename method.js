/* EmSurgDecision — страница методики: классы new TACS, даты пересмотра, модули и библиография.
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
  return sourceIdsFor(d.evidence);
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
    return '<tr id="module-' + esc(d.id) + '" data-module="' + esc(d.id) + '">' +
      '<td><b>' + esc(d.name) + '</b><span class="src-meta">' + esc(d.icd) + '</span></td>' +
      '<td><time datetime="' + esc(reviewed) + '">' + esc(formatDate(reviewed)) + '</time></td>' +
      '<td class="module-src">' + refs + '</td>' +
      '<td class="module-caveat">' + esc((d.evidence && d.evidence.caveat) || '') + '</td>' +
    '</tr>';
  }).join('');
}

function renderTacs() {
  const body = $('#tacs-classes');
  if (!body) return;
  body.innerHTML = TACS_CLASSES.map(c => {
    const text = c[LANG] || c.ru;
    return '<tr>' +
      '<th><span class="tacs-dot" style="--tacs:' + c.colour + '"></span>' + esc(text.label) + '</th>' +
      '<td>' + esc(text.time) + '</td>' +
      '<td>' + esc(text.scenario) + '</td>' +
      '<td>' + esc(text.diseases) + '</td>' +
    '</tr>';
  }).join('');
}

/* Где источник используется: модули и его номер в карточке каждого модуля. */
function modulesUsing(id) {
  return currentModules()
    .map(d => ({ name: d.name, id: d.id, n: moduleSourceIds(d).indexOf(id) + 1 }))
    .filter(x => x.n > 0);
}

function renderBibliography() {
  $('#bibliography').innerHTML = SOURCES.map(s => {
    const external = s.url.includes('doi.org') ? 'DOI' : 'PubMed';
    const used = modulesUsing(s.id)
      .map(x => '<a href="#module-' + esc(x.id) + '">' + esc(x.name) + '</a> · ' + x.n)
      .join('; ');
    const newer = s.supersededBy ? SOURCE_BY_ID.get(s.supersededBy) : null;
    const superseded = newer
      ? '<span class="biblio-superseded">' + esc(t('method.superseded')) +
        ' <a href="#ref-' + esc(newer.id) + '">' + esc(newer.title) + '</a> (' + newer.year + ')</span>'
      : '';
    return '<li id="ref-' + esc(s.id) + '">' +
      '<span class="source-kind">' + esc(t('source.' + s.kind)) + '</span>' +
      '<b>' + esc(s.title) + '</b>' +
      '<span class="src-meta">' + esc(s.authors) + ' ' + esc(s.journal) +
        (s.ref ? ' ' + esc(s.ref) : '') + ', ' + s.year + '.</span>' +
      (used ? '<span class="biblio-used">' + esc(t('method.usedIn')) + ': ' + used + '</span>' : '') +
      superseded +
      '<a class="src-link" href="' + esc(s.url) + '" target="_blank" rel="noopener">' + external + '</a>' +
    '</li>';
  }).join('');
}

function renderMethod() {
  document.documentElement.lang = LANG;
  document.title = t('method.pageTitle') + ' — EmSurgDecision';
  applyStaticI18n();
  renderStamp();
  renderTacs();
  renderModules();
  renderBibliography();
}

onLanguageChange(renderMethod);

document.querySelectorAll('.lang-switch button').forEach(b => {
  b.addEventListener('click', () => setLanguage(b.dataset.lang, true));
});

renderMethod();
