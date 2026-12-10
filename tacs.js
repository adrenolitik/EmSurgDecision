/* EmSurgDecision — приоритет операции по new TACS.
   Классы, сроки и клинические сценарии воспроизведены по консенсусу WSES:
   De Simone B, et al. World J Emerg Surg. 2023;18:32. doi:10.1186/s13017-023-00499-3.
   Класс для текущего случая выбирается по ответам этапов и степени тяжести. */

const TACS_CLASSES = [
  {
    id: 'red',
    colour: '#b91c1c',
    hours: 0,
    ru: {
      label: 'Красный',
      time: 'Немедленная операция',
      scenario: 'Гемодинамическая нестабильность и сосудистая компрометация.',
      diseases: 'Тупая и проникающая травма; послеоперационное кровотечение; послеродовое кровотечение; другие гинекологические кровотечения у нестабильной пациентки; разрыв аневризмы.'
    },
    en: {
      label: 'Red',
      time: 'Immediate surgery',
      scenario: 'Haemodynamic instability and vascular compromise.',
      diseases: 'Blunt and penetrating trauma; postoperative haemorrhage; postpartum haemorrhage; other gynaecological bleeding in an unstable patient; ruptured aneurysm.'
    }
  },
  {
    id: 'orange',
    colour: '#c2410c',
    hours: 1,
    ru: {
      label: 'Оранжевый',
      time: 'Операция в течение 1 часа',
      scenario: 'Гемодинамика стабильна после быстрой целенаправленной реанимации, но высок риск дестабилизации; признаки септического шока; перитонит.',
      diseases: 'Острая мезентериальная ишемия; ущемлённая грыжа с ишемией кишки; острая ишемия конечности; перекрут яичка; перекрут яичника с ишемией; тяжёлые инфекции кожи и мягких тканей; аппендицит с шоком; перфорация матки с шоком; перфорация ЖКТ; инфицированный панкреонекроз с шоком; гангрена Фурнье; токсический мегаколон; несостоятельность анастомоза; некротизирующий фасциит; разрыв тубоовариального абсцесса с септическим шоком; осложнённый аппендицит с перитонитом; осложнённый дивертикулит с перитонитом и септическим шоком (Hinchey III–IV); неполный аборт; абсцессы с септическим шоком.'
    },
    en: {
      label: 'Orange',
      time: 'Surgery preferably within 1 hour',
      scenario: 'Haemodynamically stable after target-guided rapid resuscitation but at high risk to become unstable; signs of septic shock; peritonitis.',
      diseases: 'Acute mesenteric ischaemia; strangulated abdominal wall hernia with bowel ischaemia; acute limb ischaemia; testicular torsion; ovarian torsion with ovarian ischaemia; severe skin and soft tissue infections; appendicitis with shock; perforated uterus with shock; gastrointestinal perforation; infected pancreatic necrosis with shock; Fournier’s gangrene; toxic megacolon; anastomotic dehiscence; necrotizing fasciitis; ruptured tubo-ovarian abscess with septic shock; complicated appendicitis with peritonitis; complicated diverticulitis with peritonitis and septic shock (Hinchey III–IV); incomplete abortion; abscesses with septic shock.'
    }
  },
  {
    id: 'yellow',
    colour: '#a16207',
    hours: 6,
    ru: {
      label: 'Жёлтый',
      time: 'Операция в течение 6 часов',
      scenario: 'Гемодинамика стабильна, высокий риск полиорганной недостаточности, признаки сепсиса.',
      diseases: 'Контаминированный открытый перелом; компрессия спинного мозга с синдромом конского хвоста; гангрена Фурнье; гангрена; токсический мегаколон; некротизирующий фасциит; перфорация ЖКТ; разрыв тубоовариального абсцесса; осложнённый аппендицит с местным перитонитом; осложнённый дивертикулит (Hinchey III–IV) без септического шока; послеоперационная грыжа с непроходимостью и сепсисом; абсцессы с сепсисом; компартмент-синдром любой этиологии; гангренозный холецистит; инфицированный панкреатит с сепсисом.'
    },
    en: {
      label: 'Yellow',
      time: 'Surgery preferably within 6 hours',
      scenario: 'Haemodynamically stable, at high risk to develop multi-organ failure, with signs of sepsis.',
      diseases: 'Contaminated open fracture; spinal cord compression with cauda equina syndrome; Fournier’s gangrene; gangrene; toxic megacolon; necrotizing fasciitis; gastrointestinal perforation; ruptured tubo-ovarian abscess; complicated appendicitis with localized peritonitis; complicated diverticulitis (Hinchey III–IV) without septic shock; incisional hernia with bowel obstruction and sepsis; abscesses with sepsis; compartment syndrome of any aetiology; gangrenous cholecystitis; infected pancreatitis with sepsis.'
    }
  },
  {
    id: 'green',
    colour: '#15803d',
    hours: 12,
    ru: {
      label: 'Зелёный',
      time: 'Операция в течение 12 часов',
      scenario: 'Местный процесс с лёгкой обратимой органной дисфункцией и высоким риском системного заболевания.',
      diseases: 'Аппендицит; эмпиема плевры.'
    },
    en: {
      label: 'Green',
      time: 'Surgery preferably within 12 hours',
      scenario: 'Local disorder with mild (reversible) organ dysfunction at high risk of developing a systemic disease.',
      diseases: 'Appendicitis; thoracic empyema.'
    }
  },
  {
    id: 'blue',
    colour: '#1d4ed8',
    hours: 24,
    ru: {
      label: 'Синий',
      time: 'Операция в течение 24–48 часов',
      scenario: 'Местный процесс с лёгкой обратимой дисфункцией и низким риском системного заболевания.',
      diseases: 'Повторная лапаротомия («second look»); холецистэктомия после ЭРХПГ по поводу миграции камня или рецидива жёлчной колики; абсцессы; холецистит; травма таза; фиксация перелома.'
    },
    en: {
      label: 'Blue',
      time: 'Surgery preferably within 24–48 hours',
      scenario: 'Local disorder with mild (reversible) dysfunction and low risk of developing a systemic disease.',
      diseases: 'Second-look laparotomy; cholecystectomy after ERCP for stone migration or recurrent biliary colic; abscesses; cholecystitis; pelvic trauma; fracture fixation.'
    }
  },
  {
    id: 'white',
    colour: '#6b7280',
    hours: 72,
    ru: {
      label: 'Белый',
      time: 'В течение 3–4 дней, в пределах недели',
      scenario: 'Планирование вмешательств: отменённые и срочные диагностические процедуры, которые нельзя перенести в плановое русло.',
      diseases: 'Диагностическая биопсия или лапароскопия для срочной онкологической оценки; отложенные короткие плановые вмешательства.'
    },
    en: {
      label: 'White',
      time: 'Within 3–4 days, within a week',
      scenario: 'Scheduling surgical procedures: cancelled and urgent diagnostic interventions that cannot be moved to the elective schedule.',
      diseases: 'Diagnostic biopsy or laparoscopy for urgent oncological assessment; postponed short elective procedures.'
    }
  }
];

/* Основания называют только то, что есть в ответах этапов. */
const TACS_REASONS = {
  ru: {
    instability: 'Гемодинамическая нестабильность',
    shock: 'Шок или гипотензия',
    peritonitis: 'Перитонеальные симптомы',
    lactate: 'Повышенный лактат (> 2 ммоль/л)',
    organ: 'Органная дисфункция',
    ctSevere: 'КТ: отёк, некроз или жидкость',
    ct: 'КТ: перивезикальное воспаление, абсцесс или перфорация',
    mass: 'Пальпируемый желчный пузырь или симптом Кера',
    skin: 'Гиперемия или истончение кожи над выпячиванием',
    delayed: 'Длительность симптомов > 24 ч',
    closedLoop: 'КТ: закрытая петля или неконтрастирующаяся стенка',
    incarceration: 'Ущемлённое грыжевое выпячивание',
    ischaemia: 'Ишемия кишки',
    perforation: 'Перфорация полого органа',
    obstruction: 'Кишечная непроходимость',
    abscess: 'Абсцесс или флегмона',
    notListed: 'Состояние не входит в список 51 заболевания new TACS: класс присвоен по критериям классификации.',
    noSurgery: 'Хирургическая тактика по текущим данным не показана: new TACS не применяется.'
  },
  en: {
    instability: 'Haemodynamic instability',
    shock: 'Shock or hypotension',
    peritonitis: 'Peritoneal signs',
    lactate: 'Raised lactate (> 2 mmol/L)',
    organ: 'Organ dysfunction',
    ctSevere: 'CT: oedema, necrosis or fluid',
    ct: 'CT: perivesical inflammation, abscess or perforation',
    mass: 'Palpable gallbladder or Kehr sign',
    skin: 'Erythema or thinned skin over the hernia',
    delayed: 'Symptoms for more than 24 hours',
    closedLoop: 'CT: closed loop or non-enhancing wall',
    incarceration: 'Incarcerated hernia on examination',
    ischaemia: 'Bowel ischaemia',
    perforation: 'Hollow viscus perforation',
    obstruction: 'Bowel obstruction',
    abscess: 'Abscess or phlegmon',
    notListed: 'The condition is not in the 51-item new TACS list: the class follows the criteria of the classification.',
    noSurgery: 'There is no surgical indication on the current data: new TACS does not apply.'
  }
};

const tacsYes = (s, id) => s.ans[id] === 'yes';

/* Правила читают ответы этапов: только они меняют тактику. */
const TACS_RULES = {
  appendicitis(s) {
    const complicated = tacsYes(s, 'diffuse') || tacsYes(s, 'abscess') || tacsYes(s, 'freeair');
    if (!complicated) return { id: 'green', reasons: [] };
    const reasons = [
      ...(tacsYes(s, 'diffuse') ? ['peritonitis'] : []),
      ...(tacsYes(s, 'abscess') ? ['abscess'] : []),
      ...(tacsYes(s, 'freeair') ? ['perforation'] : []),
      ...(tacsYes(s, 'lact') ? ['lactate'] : [])
    ];
    return { id: tacsYes(s, 'lact') || tacsYes(s, 'diffuse') ? 'orange' : 'yellow', reasons };
  },
  cholecystitis(s) {
    const reasons = [
      ...(tacsYes(s, 'ct') ? ['ct'] : []),
      ...(tacsYes(s, 'mass') ? ['mass'] : [])
    ];
    if (reasons.length) return { id: 'yellow', reasons };
    return { id: 'blue', reasons: [] };
  },
  pancreatitis(s) {
    if (tacsYes(s, 'organ') && tacsYes(s, 'ct')) {
      return { id: 'yellow', reasons: ['organ', 'ctSevere'] };
    }
    return { id: null, reasons: ['noSurgery'] };
  },
  diverticulitis(s) {
    if (tacsYes(s, 'diffuse') && tacsYes(s, 'lact')) {
      return { id: 'orange', reasons: ['peritonitis', 'lactate'] };
    }
    if (tacsYes(s, 'diffuse')) return { id: 'yellow', reasons: ['peritonitis'] };
    if (tacsYes(s, 'abscess')) return { id: 'blue', reasons: ['abscess'] };
    return { id: null, reasons: ['noSurgery'] };
  },
  hernia(s) {
    const reasons = [
      ...(tacsYes(s, 'perit') ? ['peritonitis'] : []),
      ...(tacsYes(s, 'skin') ? ['skin'] : []),
      ...(tacsYes(s, 'lact') ? ['lactate'] : [])
    ];
    if (reasons.length) return { id: 'orange', reasons };
    if (tacsYes(s, 'obst') || tacsYes(s, 'obstexam')) {
      return { id: 'yellow', reasons: ['obstruction'] };
    }
    return { id: null, reasons: ['notListed'] };
  },
  perforation(s) {
    if (tacsYes(s, 'shock')) return { id: 'orange', reasons: ['shock', 'perforation'] };
    const reasons = [
      ...(tacsYes(s, 'rigid') ? ['peritonitis'] : []),
      ...(tacsYes(s, 'lact') ? ['lactate'] : []),
      ...(tacsYes(s, 'late') ? ['delayed'] : [])
    ];
    if (reasons.length) return { id: 'yellow', reasons: ['perforation', ...reasons] };
    return { id: null, reasons: ['notListed'] };
  },
  bleeding(s) {
    if (tacsYes(s, 'sbp')) return { id: 'red', reasons: ['instability', 'notListed'] };
    return { id: null, reasons: ['notListed'] };
  },
  ischemia() {
    return { id: 'orange', reasons: ['ischaemia'] };
  },
  obstruction(s) {
    const reasons = [
      ...(tacsYes(s, 'perit') ? ['peritonitis'] : []),
      ...(tacsYes(s, 'closedloop') ? ['closedLoop'] : []),
      ...(tacsYes(s, 'herniaex') ? ['incarceration'] : []),
      ...(tacsYes(s, 'ischemia') ? ['ischaemia'] : []),
      ...(tacsYes(s, 'lact') ? ['lactate'] : []),
      ...(tacsYes(s, 'shock') ? ['shock'] : [])
    ];
    if (reasons.length) return { id: 'orange', reasons };
    return { id: null, reasons: ['notListed'] };
  },
  trauma(s) {
    if (tacsYes(s, 'shock')) return { id: 'red', reasons: ['instability'] };
    const reasons = [
      ...(tacsYes(s, 'perit') ? ['peritonitis'] : []),
      ...(tacsYes(s, 'freeair') ? ['perforation'] : [])
    ];
    if (reasons.length) return { id: 'orange', reasons };
    return { id: null, reasons: ['notListed'] };
  }
};

/* Возвращает класс и причины, по которым принято решение. */
function tacsFor(d, ctx) {
  const rule = TACS_RULES[d.id];
  if (!rule) return null;
  const result = rule(ctx);
  return {
    cls: result.id ? TACS_CLASSES.find(c => c.id === result.id) : null,
    reasons: result.reasons
  };
}

const tacsReason = (id, lang) => TACS_REASONS[lang][id];
