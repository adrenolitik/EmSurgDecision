/* EmSurgDecision — каталог источников.
   Каждая запись используется в data.js (evidence) и выводится на method.html.
   DOI проверены по издательским страницам; где DOI не подтверждён, ссылка ведёт
   на поиск публикации в PubMed. */

const SOURCES = [
  {
    id: 'wses-appendicitis-2020',
    kind: 'guideline',
    year: 2020,
    authors: 'Di Saverio S, Podda M, De Simone B, et al.',
    title: 'Diagnosis and treatment of acute appendicitis: 2020 update of the WSES Jerusalem guidelines',
    journal: 'World Journal of Emergency Surgery',
    ref: '15:27',
    url: 'https://doi.org/10.1186/s13017-020-00306-3'
  },
  {
    id: 'alvarado-1986',
    kind: 'score',
    year: 1986,
    authors: 'Alvarado A.',
    title: 'A practical score for the early diagnosis of acute appendicitis',
    journal: 'Annals of Emergency Medicine',
    ref: '15(5):557–564',
    url: 'https://doi.org/10.1016/S0196-0644(86)80993-3'
  },
  {
    id: 'tokyo-2018',
    kind: 'guideline',
    year: 2018,
    authors: 'Yokoe M, Hata J, Takada T, et al.',
    title: 'Tokyo Guidelines 2018: diagnostic criteria and severity grading of acute cholecystitis',
    journal: 'Journal of Hepato-Biliary-Pancreatic Sciences',
    ref: '25(1):41–54',
    url: 'https://doi.org/10.1002/jhbp.515'
  },
  {
    id: 'wses-cholecystitis-2020',
    kind: 'guideline',
    year: 2020,
    authors: 'Pisano M, Allievi N, Gurusamy K, et al.',
    title: '2020 World Society of Emergency Surgery updated guidelines for the diagnosis and treatment of acute calculus cholecystitis',
    journal: 'World Journal of Emergency Surgery',
    ref: '15:61',
    url: 'https://pubmed.ncbi.nlm.nih.gov/?term=2020+World+Society+of+Emergency+Surgery+updated+guidelines+acute+calculus+cholecystitis'
  },
  {
    id: 'iap-apa-2013',
    kind: 'guideline',
    year: 2013,
    authors: 'Working Group IAP/APA Acute Pancreatitis Guidelines',
    title: 'IAP/APA evidence-based guidelines for the management of acute pancreatitis',
    journal: 'Pancreatology',
    ref: '13(4 Suppl 2)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/?term=IAP%2FAPA+evidence-based+guidelines+for+the+management+of+acute+pancreatitis'
  },
  {
    id: 'atlanta-2012',
    kind: 'classification',
    year: 2013,
    authors: 'Banks PA, Bollen TL, Dervenis C, et al.',
    title: 'Classification of acute pancreatitis—2012: revision of the Atlanta classification and definitions by international consensus',
    journal: 'Gut',
    ref: '62(1):102–111',
    url: 'https://doi.org/10.1136/gutjnl-2012-302779'
  },
  {
    id: 'bisap-2008',
    kind: 'score',
    year: 2008,
    authors: 'Wu BU, Johannes RS, Sun X, et al.',
    title: 'The early prediction of mortality in acute pancreatitis: a large population-based study',
    journal: 'Gut',
    ref: '57(12):1698–1703',
    url: 'https://doi.org/10.1136/gut.2008.152702'
  },
  {
    id: 'wses-diverticulitis-2020',
    kind: 'guideline',
    year: 2020,
    authors: 'Sartelli M, Weber DG, Kluger Y, et al.',
    title: '2020 update of the WSES guidelines for the management of acute colonic diverticulitis in the emergency setting',
    journal: 'World Journal of Emergency Surgery',
    ref: '15',
    url: 'https://doi.org/10.1186/s13017-020-00313-4'
  },
  {
    id: 'ascrs-2020',
    kind: 'guideline',
    year: 2020,
    authors: 'Hall J, Hardiman K, Lee S, et al.',
    title: 'The American Society of Colon and Rectal Surgeons Clinical Practice Guidelines for the Treatment of Left-Sided Colonic Diverticulitis',
    journal: 'Diseases of the Colon & Rectum',
    ref: '63(6):728–747',
    url: 'https://doi.org/10.1097/DCR.0000000000001679'
  },
  {
    id: 'wses-hernia-2017',
    kind: 'guideline',
    year: 2017,
    authors: 'Birindelli A, Sartelli M, Di Saverio S, et al.',
    title: '2017 update of the WSES guidelines for emergency repair of complicated abdominal wall hernias',
    journal: 'World Journal of Emergency Surgery',
    ref: '12:37',
    url: 'https://doi.org/10.1186/s13017-017-0149-y'
  },
  {
    id: 'wses-ppu-2020',
    kind: 'guideline',
    year: 2020,
    authors: 'Tarasconi A, Coccolini F, Biffl WL, et al.',
    title: 'Perforated and bleeding peptic ulcer: WSES guidelines',
    journal: 'World Journal of Emergency Surgery',
    ref: '15:3',
    url: 'https://doi.org/10.1186/s13017-019-0283-9'
  },
  {
    id: 'boey-1987',
    kind: 'score',
    year: 1987,
    authors: 'Boey J, Choi SK, Poon A, Alagaratnam TT.',
    title: 'Risk stratification in perforated duodenal ulcers. A prospective validation of predictive factors',
    journal: 'Annals of Surgery',
    ref: '205(1):22–26',
    url: 'https://doi.org/10.1097/00000658-198701000-00005'
  },
  {
    id: 'esge-2021',
    kind: 'guideline',
    year: 2021,
    authors: 'Gralnek IM, Stanley AJ, Morris AJ, et al.',
    title: 'Endoscopic diagnosis and management of nonvariceal upper gastrointestinal hemorrhage (NVUGIH): ESGE Guideline – Update 2021',
    journal: 'Endoscopy',
    ref: '53(3):300–332',
    url: 'https://doi.org/10.1055/a-1369-5274'
  },
  {
    id: 'blatchford-2000',
    kind: 'score',
    year: 2000,
    authors: 'Blatchford O, Murray WR, Blatchford M.',
    title: 'A risk score to predict need for treatment for upper-gastrointestinal haemorrhage',
    journal: 'The Lancet',
    ref: '356(9238):1318–1321',
    url: 'https://doi.org/10.1016/S0140-6736(00)02816-6'
  },
  {
    id: 'wses-ami-2017',
    kind: 'guideline',
    year: 2017,
    authors: 'Bala M, Kashuk J, Moore EE, et al.',
    title: 'Acute mesenteric ischemia: guidelines of the World Society of Emergency Surgery',
    journal: 'World Journal of Emergency Surgery',
    ref: '12:38',
    url: 'https://doi.org/10.1186/s13017-017-0150-5'
  },
  {
    id: 'bologna-2018',
    kind: 'guideline',
    year: 2018,
    authors: 'ten Broek RPG, Krielen P, Di Saverio S, et al.',
    title: 'Bologna guidelines for diagnosis and management of adhesive small bowel obstruction (ASBO): 2017 update',
    journal: 'World Journal of Emergency Surgery',
    ref: '13:24',
    url: 'https://doi.org/10.1186/s13017-018-0185-2'
  },
  {
    id: 'wses-spleen-2017',
    kind: 'guideline',
    year: 2017,
    authors: 'Coccolini F, Montori G, Catena F, et al.',
    title: 'Splenic trauma: WSES classification and guidelines for adult and pediatric patients',
    journal: 'World Journal of Emergency Surgery',
    ref: '12:40',
    url: 'https://doi.org/10.1186/s13017-017-0151-4'
  },
  {
    id: 'wses-liver-2020',
    kind: 'guideline',
    year: 2020,
    authors: 'Coccolini F, Coimbra R, Ordonez C, et al.',
    title: 'Liver trauma: WSES 2020 guidelines',
    journal: 'World Journal of Emergency Surgery',
    ref: '15:24',
    url: 'https://doi.org/10.1186/s13017-020-00302-7'
  },
  {
    id: 'tacs-2023',
    kind: 'classification',
    year: 2023,
    authors: 'De Simone B, Kluger Y, Moore EE, et al.',
    title: 'The new timing in acute care surgery (new TACS) classification: a WSES Delphi consensus study',
    journal: 'World Journal of Emergency Surgery',
    ref: '18:32',
    url: 'https://doi.org/10.1186/s13017-023-00499-3'
  }
];

const SOURCE_BY_ID = new Map(SOURCES.map(s => [s.id, s]));

/* Источники модуля в порядке нумерации ссылок: признаки → шкала → план → приоритет.
   Карточка доказательной базы и таблица модулей строят номера из этого списка. */
function sourceIdsFor(evidence) {
  const ev = evidence || {};
  return [...new Set([...(ev.findings || []), ...(ev.score || []), ...(ev.plan || []), ...(ev.triage || [])])]
    .filter(id => SOURCE_BY_ID.has(id));
}

/* Версия содержимого приложения: повышается вместе с датой пересмотра. */
const APP_VERSION = '2.0.0';
