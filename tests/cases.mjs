/* Золотые кейсы: типичная картина для каждого из 10 состояний.
   yes — признаки, которые есть; no — значимые отрицательные находки;
   остальные остаются «нет данных». Ответы задаются по id признаков из data.js. */

export const CASES = [
  {
    id: 'appendicitis',
    yes: ['migration', 'anorexia', 'nausea', 'fever', 'mb', 'rebound', 'guard', 'wbc', 'shift', 'crp', 'us', 'ct'],
    no: ['dysuria', 'leu', 'stone', 'nodes', 'ileitis', 'gyn'],
    patient: { age: 24, sex: 'm', pregnant: false, penAllergy: false, egfr: 95, anticoag: false, immuno: false }
  },
  {
    id: 'cholecystitis',
    yes: ['pain', 'food', 'nausea', 'fever', 'late', 'murphy', 'ruq', 'guard', 'wbc', 'crp', 'alp', 'us', 'stones'],
    no: ['jaundice', 'ulcerhx', 'lipase', 'bili', 'alt', 'organ', 'portal', 'cbd', 'ct'],
    patient: { age: 54, sex: 'f', pregnant: false, penAllergy: false, egfr: 88, anticoag: false, immuno: false }
  },
  {
    id: 'pancreatitis',
    yes: ['band', 'lean', 'etio', 'recur', 'nausea', 'epi', 'distend', 'sirs', 'lipase', 'amylase', 'alt', 'hct', 'lact', 'us', 'effusion', 'ct'],
    no: ['diarrhea', 'cullen', 'jaundice', 'trop', 'freeair', 'cta'],
    patient: { age: 47, sex: 'm', pregnant: false, penAllergy: false, egfr: 92, anticoag: false, immuno: false }
  },
  {
    id: 'diverticulitis',
    yes: ['llq', 'fever', 'stool', 'prior', 'tender', 'guard', 'wbc', 'crp', 'ct'],
    no: ['blood', 'weight', 'diffuse', 'anemia', 'abscess', 'tumor', 'us'],
    patient: { age: 63, sex: 'f', pregnant: false, penAllergy: false, egfr: 76, anticoag: false, immuno: false }
  },
  {
    id: 'hernia',
    yes: ['sudden', 'irreducible', 'obst', 'tender', 'cough', 'perit', 'wbc', 'lact', 'crp', 'ct'],
    no: ['chronic', 'syncope', 'skin', 'pulse', 'renal', 'angio'],
    patient: { age: 71, sex: 'm', pregnant: false, penAllergy: false, egfr: 70, anticoag: false, immuno: false }
  },
  {
    id: 'perforation',
    yes: ['sudden', 'epi', 'ulcerhx', 'priorpain', 'vomit', 'rigid', 'liver', 'epiT', 'shock', 'distend', 'wbc', 'lact', 'xray', 'ct'],
    no: ['divert', 'af', 'lipase', 'bili', 'cta'],
    patient: { age: 58, sex: 'm', pregnant: false, penAllergy: false, egfr: 84, anticoag: false, immuno: false }
  },
  {
    id: 'bleeding',
    yes: ['hematemesis', 'melena', 'ulcerhx', 'syncope', 'sbp', 'hr', 'pale', 'epiSoft', 'hb', 'urea', 'endoActive'],
    no: ['cirrhosis', 'retch', 'varices', 'mw', 'tumor', 'liverlabs'],
    patient: { age: 66, sex: 'm', pregnant: false, penAllergy: false, egfr: 68, anticoag: false, immuno: false }
  },
  {
    id: 'ischemia',
    yes: ['disproportion', 'af', 'athero', 'blood', 'soft', 'perit', 'aperist', 'shock', 'lact', 'acid', 'wbc', 'cta', 'pneumatosis', 'wall'],
    no: ['venrisk', 'venous', 'levels'],
    patient: { age: 78, sex: 'f', pregnant: false, penAllergy: false, egfr: 55, anticoag: false, immuno: false }
  },
  {
    id: 'obstruction',
    yes: ['cramps', 'vomit', 'nostool', 'priorsurg', 'distend', 'perist', 'splash', 'wbc', 'lact', 'xray', 'ctlevels'],
    no: ['herniahx', 'herniaex', 'tumor', 'herniact', 'ischemia', 'closedloop'],
    patient: { age: 61, sex: 'f', pregnant: false, penAllergy: false, egfr: 80, anticoag: false, immuno: false }
  },
  {
    id: 'trauma',
    yes: ['mech', 'seatbelt', 'pain', 'shock', 'belt', 'perit', 'hb', 'lact', 'ast', 'fast', 'ct'],
    no: ['hematuriahx', 'flank', 'pelvis', 'abwall', 'breath', 'urethra', 'freeair', 'pelvisx', 'cysto', 'diaphragm', 'hematuria'],
    patient: { age: 34, sex: 'm', pregnant: false, penAllergy: false, egfr: 100, anticoag: false, immuno: false }
  }
];

export function answersFor(caseDef) {
  const answers = {};
  for (const id of caseDef.yes) answers[id] = 'yes';
  for (const id of caseDef.no) answers[id] = 'no';
  return answers;
}
