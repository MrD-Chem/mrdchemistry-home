/*
  Part IV quiz: three randomized questions, one point each.
    Q1 Concepts    — picked from a pool of Roman numeral / Rule #4 concept questions
    Q2 Name it     — type the name of a random compound with a multi-charge metal
    Q3 Rules 1–4   — one of four question types, with its own random pair
  Unlocked by the rotating code in quiz-code.js (its own code). Student answers
  are only ever shown with textContent, never as HTML.
*/
(function () {
  'use strict';
  var QUIZ_ID = 'ionic-part4';
  var STORE_KEY = 'mrd-ionic-quiz:part4';
  var NAME_KEY = 'mrd-ionic:student';
  var LOCK_KEY = 'mrd-ionic-quiz:part4-lock';
  var RESUME_MS = 3 * 60 * 60 * 1000; /* an unfinished quiz can be resumed for 3 hours */
  var MAX_TRIES = 5;
  var LOCK_MS = 60 * 1000;

  var ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  /* tm = metal that can form more than one ion, so its name needs a Roman numeral. */
  var IONS = {
    Cu1: { sym: 'Cu', q: 1, metal: 'copper', tm: true },
    Cu2: { sym: 'Cu', q: 2, metal: 'copper', tm: true },
    Fe2: { sym: 'Fe', q: 2, metal: 'iron', tm: true },
    Fe3: { sym: 'Fe', q: 3, metal: 'iron', tm: true },
    Co2: { sym: 'Co', q: 2, metal: 'cobalt', tm: true },
    Co3: { sym: 'Co', q: 3, metal: 'cobalt', tm: true },
    Sn2: { sym: 'Sn', q: 2, metal: 'tin', tm: true },
    Sn4: { sym: 'Sn', q: 4, metal: 'tin', tm: true },
    Pb2: { sym: 'Pb', q: 2, metal: 'lead', tm: true },
    Pb4: { sym: 'Pb', q: 4, metal: 'lead', tm: true },
    Li: { sym: 'Li', q: 1, name: 'lithium' },
    Na: { sym: 'Na', q: 1, name: 'sodium' },
    K: { sym: 'K', q: 1, name: 'potassium' },
    Mg: { sym: 'Mg', q: 2, name: 'magnesium' },
    Ca: { sym: 'Ca', q: 2, name: 'calcium' },
    Ba: { sym: 'Ba', q: 2, name: 'barium' },
    Al: { sym: 'Al', q: 3, name: 'aluminum', alt: ['aluminium'] },
    NH4: { sym: 'NH4', q: 1, name: 'ammonium', poly: true },
    F: { sym: 'F', q: -1, name: 'fluoride' },
    Cl: { sym: 'Cl', q: -1, name: 'chloride' },
    Br: { sym: 'Br', q: -1, name: 'bromide' },
    I: { sym: 'I', q: -1, name: 'iodide' },
    O: { sym: 'O', q: -2, name: 'oxide' },
    S: { sym: 'S', q: -2, name: 'sulfide', alt: ['sulphide'] },
    N: { sym: 'N', q: -3, name: 'nitride' },
    P: { sym: 'P', q: -3, name: 'phosphide' },
    OH: { sym: 'OH', q: -1, name: 'hydroxide', poly: true },
    NO3: { sym: 'NO3', q: -1, name: 'nitrate', poly: true },
    SO4: { sym: 'SO4', q: -2, name: 'sulfate', alt: ['sulphate'], poly: true },
    CO3: { sym: 'CO3', q: -2, name: 'carbonate', poly: true },
    PO4: { sym: 'PO4', q: -3, name: 'phosphate', poly: true }
  };
  Object.keys(IONS).forEach(function (id) { var ion = IONS[id]; if (ion.tm) ion.name = ion.metal + '(' + ROMAN[ion.q] + ')'; });
  var TMS = ['Cu1', 'Cu2', 'Fe2', 'Fe3', 'Co2', 'Co3', 'Sn2', 'Sn4', 'Pb2', 'Pb4'];
  var TM_ANIONS = ['Cl', 'Br', 'O', 'S', 'OH', 'NO3', 'SO4', 'CO3'];
  /* Rules 1–3 review (like Table 12): main-group metals and ammonium. */
  var MG_CATIONS = ['Li', 'Na', 'K', 'Mg', 'Ca', 'Ba', 'Al', 'NH4'];
  var MG_ANIONS = ['F', 'Cl', 'Br', 'I', 'O', 'S', 'N', 'P', 'OH', 'NO3', 'SO4', 'CO3', 'PO4'];
  var MAIN_METALS = ['Li', 'Na', 'K', 'Mg', 'Ca', 'Ba', 'Al'];
  var METALS = { copper: 'Cu', iron: 'Fe', cobalt: 'Co', tin: 'Sn', lead: 'Pb' };

  /* ---------- Storage ---------- */
  function load(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (error) { return fallback; }
  }
  function save(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (error) { /* quiz still works in this tab */ }
  }

  /* ---------- Random helpers ---------- */
  function rand(n) {
    if (window.crypto && window.crypto.getRandomValues) {
      var buf = new Uint32Array(1);
      window.crypto.getRandomValues(buf);
      return buf[0] % n;
    }
    return Math.floor(Math.random() * n);
  }
  function pick(list) { return list[rand(list.length)]; }
  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i -= 1) { var j = rand(i + 1); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function unique(list) { return list.filter(function (v, i) { return list.indexOf(v) === i; }); }
  function cap(text) { return text.charAt(0).toUpperCase() + text.slice(1); }

  /* ---------- Chemistry helpers ---------- */
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function counts(cat, an) {
    var qc = IONS[cat].q; var qa = -IONS[an].q; var g = gcd(qc, qa);
    return { nc: qa / g, na: qc / g };
  }
  function part(id, n) {
    if (n <= 1) return IONS[id].sym;
    return IONS[id].poly ? '(' + IONS[id].sym + ')' + n : IONS[id].sym + n;
  }
  function formula(cat, an, nc, na) { return part(cat, nc) + part(an, na); }
  function correctFormula(cat, an) { var c = counts(cat, an); return formula(cat, an, c.nc, c.na); }
  function chargeText(q) {
    var size = Math.abs(q);
    return (size === 1 ? '' : size) + (q > 0 ? '+' : '−');
  }
  function chargeLabel(q) { return Math.abs(q) + (q > 0 ? '+' : '−'); }
  function signed(q) { return q === 0 ? '0' : (q > 0 ? '+' : '−') + Math.abs(q); }
  function pairsOf(cats, ans) {
    var out = [];
    cats.forEach(function (c) { ans.forEach(function (a) { out.push([c, a]); }); });
    return out;
  }
  function tmPairs() { return pairsOf(TMS, TM_ANIONS); }
  function compoundName(cat, an) { return IONS[cat].name + ' ' + IONS[an].name; }
  function acceptedNames(cat, an) {
    var cats = [IONS[cat].name].concat(IONS[cat].alt || []);
    var ans = [IONS[an].name].concat(IONS[an].alt || []);
    var out = [];
    cats.forEach(function (c) { ans.forEach(function (a) { out.push(cleanName(c + ' ' + a)); }); });
    return out;
  }
  function romanName(cat, an, n) { return IONS[cat].metal + '(' + ROMAN[n] + ') ' + IONS[an].name; }

  /*
    Rich text is stored as an array of parts so a quiz in progress can be saved:
    'plain text' | { f: 'Al2O3' } (formula) | { ion: 'Al' } (ion with charge) | { b: 'bold' }
  */
  function balanceExplain(cat, an) {
    var c = counts(cat, an); var qc = IONS[cat].q; var qa = IONS[an].q;
    return [c.nc + ' × (' + signed(qc) + ') = ' + signed(c.nc * qc) + ' and ' + c.na + ' × (' + signed(qa) + ') = ' + signed(c.na * qa) + '. The charges cancel, so the formula is ',
      { f: correctFormula(cat, an) }, '.'];
  }
  /* Work backward from the anion to the metal's charge. */
  function chargeExplain(cat, an) {
    var c = counts(cat, an); var qa = IONS[an].q; var total = c.na * -qa; var each = total / c.nc;
    return ['In ', { f: correctFormula(cat, an) }, ', ' + c.na + ' ' + IONS[an].name + ' ion' + (c.na > 1 ? 's' : '') + ' × (' + signed(qa) + ') = ' + signed(-total) + '. ' +
      c.nc + ' ' + IONS[cat].metal + ' ion' + (c.nc > 1 ? 's' : '') + ' must add up to ' + signed(total) + ', so each is ' + chargeLabel(each) + '. The Roman numeral is the charge: ',
      { b: compoundName(cat, an) }, '.'];
  }

  /* ---------- Question 1: concept pool ---------- */
  function mc(topic, prompt, right, wrongs, explain) {
    var choices = shuffle([right].concat(wrongs));
    return { type: 'mc', topic: topic, prompt: prompt, choices: choices, answer: choices.indexOf(right), explain: explain };
  }
  /* mc() finds the answer by identity, so choices must be distinct strings. */
  var CONCEPTS = [
    function () {
      var cat = pick(TMS.filter(function (t) { return IONS[t].q > 1; })); var ion = IONS[cat]; var n = ion.q;
      return mc('Rule #4', ['What does the Roman numeral in “' + ion.name + ' chloride” tell you?'], 'Each ' + ion.metal + ' ion has a charge of ' + chargeLabel(n),
        ['There are ' + n + ' ' + ion.metal + ' atoms in the formula', 'There are ' + n + ' chloride ions in the formula', cap(ion.metal) + ' is in period ' + n + ' of the periodic table'],
        ['The Roman numeral is the metal ion’s charge. ', cap(ion.name) + ' is ', { ion: cat }, '.']);
    },
    function () {
      return mc('Rule #4', ['Why do metals like copper and iron need a Roman numeral in their names?'], 'They can form ions with different charges',
        ['They are nonmetals', 'They always have a 1+ charge', 'They are polyatomic ions'],
        ['Copper can be ', { ion: 'Cu1' }, ' or ', { ion: 'Cu2' }, ', and iron can be ', { ion: 'Fe2' }, ' or ', { ion: 'Fe3' }, '. The Roman numeral tells you which one.']);
    },
    function () {
      return mc('Rule #4', ['Where on the periodic table are most of the metals that need Roman numerals?'], 'In the middle (the transition metals)',
        ['In group 1 on the far left', 'In group 2', 'On the far right with the nonmetals'],
        ['Most metals with more than one possible charge are transition metals, in the middle block. Groups 1 and 2 and aluminum only form one ion each.']);
    },
    function () {
      var metal = pick(Object.keys(METALS));
      var wrongs = shuffle(MAIN_METALS).slice(0, 3).map(function (id) { return IONS[id].name + ' (' + IONS[id].sym + ')'; });
      return mc('Rule #4', ['Which metal needs a Roman numeral when you name its compounds?'], metal + ' (' + METALS[metal] + ')', wrongs,
        [cap(metal) + ' can form more than one ion, so its names need a Roman numeral. The others only form one ion each.']);
    },
    function () {
      var n = 1 + rand(10);
      var near = shuffle([n - 2, n - 1, n + 1, n + 2, 11 - n].filter(function (v, i, a) { return v >= 1 && v <= 10 && v !== n && a.indexOf(v) === i; })).slice(0, 3);
      if (rand(2)) {
        var choices = shuffle([n].concat(near)).map(function (v) { return ROMAN[v]; });
        return { type: 'mc', topic: 'Roman numerals', prompt: ['Which Roman numeral means ' + n + '?'], choices: choices, answer: choices.indexOf(ROMAN[n]),
          explain: [n + ' is ', { b: ROMAN[n] }, '. I = 1, V = 5, X = 10; a smaller numeral before a bigger one subtracts (IV = 4, IX = 9).'] };
      }
      var nums = shuffle([n].concat(near)).map(String);
      return { type: 'mc', topic: 'Roman numerals', prompt: ['What number is the Roman numeral ', { b: ROMAN[n] }, '?'], choices: nums, answer: nums.indexOf(String(n)),
        explain: [ROMAN[n] + ' is ', { b: String(n) }, '. I = 1, V = 5, X = 10; a smaller numeral before a bigger one subtracts (IV = 4, IX = 9).'] };
    },
    function () {
      var cat = pick(TMS); var ion = IONS[cat];
      var choices = [1, 2, 3, 4].map(chargeLabel);
      return { type: 'mc', topic: 'Rule #4', prompt: ['What is the charge on the ' + ion.name + ' ion?'], choices: choices, answer: ion.q - 1,
        explain: ['The Roman numeral ' + ROMAN[ion.q] + ' means ' + ion.q + ', so ' + ion.name + ' is ', { ion: cat }, '.'] };
    },
    function () {
      var right = pick(TMS);
      var same = TMS.filter(function (t) { return t !== right && IONS[t].metal === IONS[right].metal; });
      var others = shuffle(TMS.filter(function (t) { return IONS[t].metal !== IONS[right].metal; })).slice(0, 2);
      var ids = shuffle([right].concat(same, others));
      return { type: 'mc', topic: 'Rule #4', prompt: ['Which ion is ', { b: IONS[right].name }, '?'],
        choices: ids.map(function (id) { return [{ ion: id }]; }), answer: ids.indexOf(right),
        explain: [cap(IONS[right].name) + ' is ' + IONS[right].metal + ' with a ' + chargeLabel(IONS[right].q) + ' charge: ', { ion: right }, '.'] };
    },
    function () {
      var p = pick(tmPairs().filter(function (pr) { var c = counts(pr[0], pr[1]); return c.nc > 1 && c.nc !== IONS[pr[0]].q && c.nc <= 4; }));
      var cat = p[0]; var an = p[1]; var c = counts(cat, an);
      var wrongName = romanName(cat, an, c.nc);
      var right = 'The numeral is the metal’s charge, not how many metal ions there are. It is ' + compoundName(cat, an);
      var wrongs = ['Nothing. The name is correct', 'Roman numerals go after the anion’s name, not the metal’s'];
      wrongs.push(c.na !== IONS[cat].q && c.na <= 4 ? 'The numeral should match the number of ' + IONS[an].name + ' ions: ' + romanName(cat, an, c.na) : 'Roman numerals are only used for the anion');
      return mc('Rule #4', ['A student named ', { f: correctFormula(cat, an) }, ' “' + wrongName + '” because there are ' + c.nc + ' ' + IONS[cat].metal + ' ions. What is wrong?'], right, wrongs,
        chargeExplain(cat, an));
    },
    function () {
      var cat = pick(MAIN_METALS); var an = pick(['Cl', 'O', 'S', 'Br']);
      return mc('Rule #4', ['Why is ', { f: correctFormula(cat, an) }, ' named “' + compoundName(cat, an) + '” with no Roman numeral?'],
        cap(IONS[cat].name) + ' only forms one ion (' + chargeLabel(IONS[cat].q) + '), so no numeral is needed',
        ['Roman numerals are only used with oxygen', cap(IONS[cat].name) + ' is a transition metal', 'The anion already has a Roman numeral'],
        [cap(IONS[cat].name) + ' is always ', { ion: cat }, '. Roman numerals are only for metals that can form more than one ion.']);
    },
    function () {
      var cat = pick(TMS); var an = pick(['Cl', 'O', 'S', 'Br']); var ion = IONS[cat];
      var right = compoundName(cat, an);
      var anRoot = { Cl: 'chlorine', O: 'oxygen', S: 'sulfur', Br: 'bromine' }[an];
      return mc('Rule #4', ['Which name is written correctly?'], right,
        [ion.metal + ' ' + IONS[an].name + '(' + ROMAN[ion.q] + ')', ion.metal + '(' + ion.q + ') ' + IONS[an].name, ion.name + ' ' + anRoot],
        ['The Roman numeral goes in parentheses right after the metal, and the anion still ends in -ide: ', { b: right }, '.']);
    }
  ];

  /* ---------- Question 2: name the compound ---------- */
  function makeNameQ(pair) {
    return { type: 'name', topic: 'Name it', cat: pair[0], an: pair[1],
      prompt: ['Name the compound ', { f: correctFormula(pair[0], pair[1]) }, '. Include a Roman numeral.'],
      answer: compoundName(pair[0], pair[1]), accept: acceptedNames(pair[0], pair[1]), explain: chargeExplain(pair[0], pair[1]) };
  }

  /* ---------- Question 3: rules 1–4 (four types) ---------- */
  var RULE4 = [
    function formulaFromNameQ(pair) {
      var cat = pair[0]; var an = pair[1];
      return { type: 'formula', topic: 'Name → formula', cat: cat, an: an,
        prompt: ['Write the formula for ', { b: compoundName(cat, an) }, '.'],
        answer: correctFormula(cat, an),
        explain: [cap(IONS[cat].name) + ' is ', { ion: cat }, ' and ' + IONS[an].name + ' is ', { ion: an }, '. '].concat(balanceExplain(cat, an)) };
    },
    function pickNameQ(pair) {
      var cat = pair[0]; var an = pair[1]; var c = counts(cat, an); var ion = IONS[cat];
      var right = compoundName(cat, an);
      var partner = TMS.filter(function (t) { return t !== cat && IONS[t].metal === ion.metal; })[0];
      var options = unique([right, romanName(cat, an, c.nc), romanName(cat, an, c.na), romanName(cat, an, IONS[partner].q), ion.metal + ' ' + IONS[an].name]
        .filter(function (n, i) { return i === 0 || n.indexOf('()') < 0; })).slice(0, 4);
      var choices = shuffle(options);
      return { type: 'mc', topic: 'Rule #4: pick the name',
        prompt: ['Which is the correct name for ', { f: correctFormula(cat, an) }, '?'],
        choices: choices, answer: choices.indexOf(right), explain: chargeExplain(cat, an) };
    },
    function findChargeQ(pair) {
      var cat = pair[0]; var an = pair[1]; var ion = IONS[cat];
      var choices = [1, 2, 3, 4].map(chargeLabel);
      return { type: 'mc', topic: 'Rule #4: find the charge',
        prompt: ['In ', { f: correctFormula(cat, an) }, ', what is the charge on each ' + ion.metal + ' ion?'],
        choices: choices, answer: ion.q - 1, explain: chargeExplain(cat, an) };
    },
    function reviewQ() {
      var p = pick(pairsOf(MG_CATIONS, MG_ANIONS));
      var cat = p[0]; var an = p[1];
      return { type: 'formula', topic: 'Rules 1–3 review', cat: cat, an: an,
        prompt: ['Write the formula for ', { b: compoundName(cat, an) }, '.'],
        answer: correctFormula(cat, an),
        explain: [cap(IONS[cat].name) + ' is ', { ion: cat }, ' and ' + IONS[an].name + ' is ', { ion: an }, '. '].concat(balanceExplain(cat, an)) };
    }
  ];

  function buildQuiz() {
    var pairs = shuffle(tmPairs());
    var q2Pair = pairs[0];
    /* Q3 uses a different metal and a different anion from Q2. */
    var q3Pair = pairs.filter(function (p) { return IONS[p[0]].metal !== IONS[q2Pair[0]].metal && p[1] !== q2Pair[1]; })[0];
    return [pick(CONCEPTS)(), makeNameQ(q2Pair), pick(RULE4)(q3Pair)];
  }

  function nameHint(q, typed) {
    var ion = IONS[q.cat]; var c = counts(q.cat, q.an);
    if (typed.indexOf('(') < 0) return 'Include the Roman numeral in parentheses right after the metal: ' + ion.name + '.';
    if (c.nc !== ion.q && typed.indexOf('(' + ROMAN[c.nc].toLowerCase() + ')') >= 0) return 'The Roman numeral is the metal’s charge, not how many metal ions there are.';
    if (/\(\d\)/.test(typed)) return 'Use a Roman numeral (' + ROMAN[ion.q] + '), not a regular number.';
    return '';
  }
  function formulaHint(q, typed) {
    var c = counts(q.cat, q.an);
    var bare = IONS[q.cat].sym + (c.nc > 1 ? c.nc : '') + IONS[q.an].sym + (c.na > 1 ? c.na : '');
    if (typed !== q.answer && typed === bare) return 'Right numbers, but you need parentheses around the polyatomic ion when there are 2 or more.';
    return '';
  }

  /* ---------- Rendering ---------- */
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  /* Digits that follow a letter or ")" become subscripts. */
  function fx(text) {
    var span = el('span', 'fx');
    var run = '';
    var sub = '';
    var prev = '';
    function flushRun() { if (run) { span.appendChild(document.createTextNode(run)); run = ''; } }
    function flushSub() { if (sub) { span.appendChild(el('sub', '', sub)); sub = ''; } }
    for (var i = 0; i < text.length; i += 1) {
      var ch = text.charAt(i);
      var digit = ch >= '0' && ch <= '9';
      if (digit && (sub || /[A-Za-z)]/.test(prev))) { flushRun(); sub += ch; }
      else { flushSub(); run += ch; }
      prev = ch;
    }
    flushRun(); flushSub();
    return span;
  }
  function ionEl(id) {
    var ion = IONS[id];
    var span = el('span', 'ion');
    span.appendChild(fx(ion.sym));
    span.appendChild(el('sup', '', chargeText(ion.q)));
    return span;
  }
  function rich(parts) {
    var frag = document.createDocumentFragment();
    (parts || []).forEach(function (part) {
      if (typeof part === 'string') frag.appendChild(document.createTextNode(part));
      else if (part && part.f) frag.appendChild(fx(part.f));
      else if (part && part.ion && IONS[part.ion]) frag.appendChild(ionEl(part.ion));
      else if (part && part.b) frag.appendChild(el('strong', '', part.b));
    });
    return frag;
  }
  function choiceParts(choice) { return Array.isArray(choice) ? choice : [choice]; }

  /* ---------- Answer checking ---------- */
  var SUBS = '₀₁₂₃₄₅₆₇₈₉';
  function cleanFormula(text) {
    return String(text || '').replace(/[₀-₉]/g, function (c) { return String(SUBS.indexOf(c)); }).replace(/\s+/g, '');
  }
  function cleanNumber(text) { return String(text || '').replace(/\s+/g, ''); }
  function cleanName(text) { return String(text || '').toLowerCase().replace(/\s+/g, ' ').trim().replace(/\s*[.!]+$/, '').replace(/\s*\(\s*/g, '(').replace(/\s*\)\s*/g, ') ').trim(); }
  function grade(q, answer) {
    if (!answer) return false;
    if (q.type === 'mc') return answer.choice === q.answer;
    if (q.type === 'formula') return cleanFormula(answer.text) === q.answer;
    if (q.type === 'name') return q.accept.indexOf(cleanName(answer.text)) >= 0;
    if (q.type === 'counts') return cleanNumber(answer.nc) === String(q.nc) && cleanNumber(answer.na) === String(q.na);
    return false;
  }

  /* ---------- State ---------- */
  var gate = document.getElementById('gate');
  var gateForm = document.getElementById('gate-form');
  var gateError = document.getElementById('gate-error');
  var gateNote = document.getElementById('gate-note');
  var nameInput = document.getElementById('student-name');
  var codeInput = document.getElementById('unlock-code');
  var panel = document.getElementById('question-panel');
  var form = document.getElementById('quiz-form');
  var controls = document.getElementById('answer-controls');
  var title = document.getElementById('question-title');
  var nextBtn = document.getElementById('next-question');
  var quizError = document.getElementById('quiz-error');
  var results = document.getElementById('results');

  var record = load(STORE_KEY, null);
  if (!record || record.v !== 1 || !Array.isArray(record.questions) || record.questions.length !== 3) record = null;

  var savedName = load(NAME_KEY, '');
  if (typeof savedName === 'string') nameInput.value = savedName;
  else if (record && typeof record.name === 'string') nameInput.value = record.name;
  nameInput.addEventListener('input', function () { save(NAME_KEY, nameInput.value); });

  function persist() { save(STORE_KEY, record); }
  function show(which) {
    gate.hidden = which !== 'gate';
    panel.hidden = which !== 'quiz';
    results.hidden = which !== 'results';
  }
  function showError(node, message) { node.textContent = message; node.hidden = !message; }

  /* ---------- Unlock gate ---------- */
  function lockState() {
    var lock = load(LOCK_KEY, null);
    if (!lock || typeof lock !== 'object') lock = { tries: 0, until: 0 };
    return lock;
  }
  gateForm.addEventListener('submit', function (event) {
    event.preventDefault();
    var name = nameInput.value.trim();
    var lock = lockState();
    var now = Date.now();
    if (lock.until > now) {
      showError(gateError, 'Too many wrong codes. Wait ' + Math.ceil((lock.until - now) / 1000) + ' seconds, then try again.');
      return;
    }
    if (!name) { showError(gateError, 'Type your name first.'); nameInput.focus(); return; }
    if (!window.MRDQuizCode) { showError(gateError, 'The quiz didn’t load. Reload the page.'); return; }
    var windowIndex = window.MRDQuizCode.check(QUIZ_ID, codeInput.value, now);
    var usedPermanent = window.MRDQuizCode.isPermanent ? window.MRDQuizCode.isPermanent(QUIZ_ID, codeInput.value) : false;
    if (windowIndex < 0) {
      lock.tries = (lock.tries || 0) + 1;
      if (lock.tries >= MAX_TRIES) { lock.tries = 0; lock.until = now + LOCK_MS; }
      save(LOCK_KEY, lock);
      showError(gateError, lock.until > now ? 'Too many wrong codes. Wait a minute, then ask your teacher.' : 'That code didn’t work. Check with your teacher.');
      codeInput.select();
      return;
    }
    save(LOCK_KEY, { tries: 0, until: 0 });
    var attempt = record && record.attempt ? record.attempt + 1 : 1;
    record = { v: 1, attempt: attempt, name: name, window: windowIndex, permanent: usedPermanent, startedAt: now, finishedAt: 0, index: 0, questions: buildQuiz(), answers: [null, null, null] };
    persist();
    codeInput.value = '';
    showError(gateError, '');
    renderQuestion(true);
  });

  /* ---------- Questions ---------- */
  function addFormulaInput(q, saved) {
    var label = el('label', 'field-label', 'Formula');
    label.htmlFor = 'answer-formula';
    var input = el('input', 'formula-input');
    input.id = 'answer-formula';
    input.type = 'text';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('autocapitalize', 'off');
    input.setAttribute('autocorrect', 'off');
    input.maxLength = 20;
    input.setAttribute('aria-describedby', 'formula-help formula-preview');
    input.value = saved && saved.text ? saved.text : '';
    var preview = el('span', 'fx-preview');
    preview.id = 'formula-preview';
    preview.setAttribute('aria-live', 'polite');
    function update() {
      preview.replaceChildren();
      var text = cleanFormula(input.value);
      if (text) { preview.appendChild(document.createTextNode('Looks like: ')); preview.appendChild(fx(text)); }
    }
    input.addEventListener('input', update);
    update();
    var help = el('p', 'numeric-help', 'Type numbers normally (Al2O3) and they show as subscripts. Capital letters matter.');
    help.id = 'formula-help';
    controls.append(label, input, preview, help);
    return input;
  }
  function addNameInput(q, saved) {
    var label = el('label', 'field-label', 'Compound name');
    label.htmlFor = 'answer-name';
    var input = el('input', 'name-input');
    input.id = 'answer-name';
    input.type = 'text';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('autocapitalize', 'off');
    input.setAttribute('autocorrect', 'off');
    input.maxLength = 60;
    input.setAttribute('aria-describedby', 'name-help');
    input.value = saved && saved.text ? saved.text : '';
    var help = el('p', 'numeric-help', 'Spelling counts. Capital letters don’t.');
    help.id = 'name-help';
    controls.append(label, input, help);
    return input;
  }
  function addCountInputs(q, saved) {
    var wrap = el('div', 'count-row');
    var first = null;
    [['nc', q.cat], ['na', q.an]].forEach(function (pair) {
      var box = el('div', 'count-box');
      var input = el('input', 'count-input');
      input.id = 'answer-' + pair[0];
      input.type = 'text';
      input.inputMode = 'numeric';
      input.autocomplete = 'off';
      input.maxLength = 2;
      input.value = saved && saved[pair[0]] ? saved[pair[0]] : '';
      var label = el('label', 'count-label');
      label.htmlFor = input.id;
      label.appendChild(document.createTextNode('Number of '));
      label.appendChild(ionEl(pair[1]));
      label.appendChild(document.createTextNode(' ions'));
      box.append(label, input);
      wrap.appendChild(box);
      if (!first) first = input;
    });
    controls.appendChild(wrap);
    return first;
  }
  function addChoices(q, saved) {
    var fieldset = el('fieldset', 'quiz-options');
    fieldset.appendChild(el('legend', '', 'Choose one answer'));
    q.choices.forEach(function (choice, i) {
      var label = el('label', 'choice');
      var input = el('input');
      input.type = 'radio';
      input.name = 'choice';
      input.value = String(i);
      if (saved && saved.choice === i) input.checked = true;
      var text = el('span');
      text.appendChild(rich(choiceParts(choice)));
      label.append(input, text);
      fieldset.appendChild(label);
    });
    controls.appendChild(fieldset);
    return fieldset.querySelector('input');
  }
  function renderQuestion(focus) {
    var i = record.index;
    var q = record.questions[i];
    show('quiz');
    showError(quizError, '');
    document.getElementById('question-count').textContent = 'Question ' + (i + 1) + ' of 3';
    document.getElementById('question-topic').textContent = q.topic;
    title.replaceChildren(rich(q.prompt));
    controls.replaceChildren();
    var saved = record.answers[i];
    var first;
    if (q.type === 'formula') first = addFormulaInput(q, saved);
    else if (q.type === 'name') first = addNameInput(q, saved);
    else if (q.type === 'counts') first = addCountInputs(q, saved);
    else first = addChoices(q, saved);
    nextBtn.textContent = i === 2 ? 'Submit quiz' : 'Next question →';
    if (focus) { title.focus(); }
    return first;
  }
  function readAnswer(q) {
    if (q.type === 'formula') {
      var text = document.getElementById('answer-formula').value.trim();
      return text ? { text: text } : null;
    }
    if (q.type === 'name') {
      var typedName = document.getElementById('answer-name').value.trim();
      return typedName ? { text: typedName } : null;
    }
    if (q.type === 'counts') {
      var nc = cleanNumber(document.getElementById('answer-nc').value);
      var na = cleanNumber(document.getElementById('answer-na').value);
      return nc && na ? { nc: nc, na: na } : null;
    }
    var checked = controls.querySelector('input[name="choice"]:checked');
    return checked ? { choice: Number(checked.value) } : null;
  }
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var q = record.questions[record.index];
    var answer = readAnswer(q);
    if (!answer) {
      showError(quizError, q.type === 'counts' ? 'Fill in both numbers first.' : 'Answer the question before moving on.');
      return;
    }
    record.answers[record.index] = answer;
    if (record.index < 2) {
      record.index += 1;
      persist();
      renderQuestion(true);
      return;
    }
    record.finishedAt = Date.now();
    record.score = record.questions.reduce(function (sum, question, n) { return sum + (grade(question, record.answers[n]) ? 1 : 0); }, 0);
    persist();
    renderResults(true);
  });
  /* Save typed answers as the student goes, so a reload doesn't lose them. */
  controls.addEventListener('input', function () {
    if (!record || record.finishedAt) return;
    var q = record.questions[record.index];
    var answer = readAnswer(q);
    if (answer) { record.answers[record.index] = answer; persist(); }
  });
  controls.addEventListener('change', function () {
    if (!record || record.finishedAt) return;
    var answer = readAnswer(record.questions[record.index]);
    if (answer) { record.answers[record.index] = answer; persist(); }
  });

  /* ---------- Results ---------- */
  function timeText(ms) { return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
  function durationText(ms) {
    var s = Math.max(0, Math.round(ms / 1000));
    var m = Math.floor(s / 60);
    return m + ' min ' + String(s % 60).padStart(2, '0') + ' s';
  }
  function answerParts(q, answer) {
    if (!answer) return ['(no answer)'];
    if (q.type === 'mc') return choiceParts(q.choices[answer.choice] || '(no answer)');
    if (q.type === 'counts') return [answer.nc + ' ', { ion: q.cat }, ' and ' + answer.na + ' ', { ion: q.an }];
    return null; /* formula: shown as typed text below */
  }
  function correctParts(q) {
    if (q.type === 'mc') return choiceParts(q.choices[q.answer]);
    if (q.type === 'counts') return [q.nc + ' ', { ion: q.cat }, ' and ' + q.na + ' ', { ion: q.an }];
    if (q.type === 'name') return [{ b: q.answer }];
    return [{ f: q.answer }];
  }
  function metaRow(dl, term, value) {
    dl.append(el('dt', '', term), el('dd', '', value));
  }
  function renderResults(focus) {
    show('results');
    var score = record.score || 0;
    var heading = document.getElementById('results-title');
    heading.textContent = score === 3 ? 'Perfect score! Nice work, ' + record.name + '.' : 'Quiz submitted, ' + record.name + '.';
    document.getElementById('score').textContent = score + ' / 3';
    var meta = document.getElementById('result-meta');
    meta.replaceChildren();
    metaRow(meta, 'Name', record.name);
    metaRow(meta, 'Date', new Date(record.finishedAt).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }));
    metaRow(meta, 'Started – finished', timeText(record.startedAt) + ' – ' + timeText(record.finishedAt) + ' (' + durationText(record.finishedAt - record.startedAt) + ')');
    if (record.permanent) {
      metaRow(meta, 'Code used', 'the permanent code');
    } else if (window.MRDQuizCode && !window.MRDQuizCode.fixed) {
      metaRow(meta, 'Code used', 'the ' + timeText(window.MRDQuizCode.windowStart(record.window).getTime()) + '–' + timeText(window.MRDQuizCode.windowEnd(record.window).getTime()) + ' code');
    }
    metaRow(meta, 'Attempt', '#' + record.attempt + ' on this device');

    var list = document.getElementById('review-list');
    list.replaceChildren();
    record.questions.forEach(function (q, i) {
      var ok = grade(q, record.answers[i]);
      var li = el('li', 'review-item ' + (ok ? 'is-right' : 'is-wrong'));
      var head = el('p', 'review-head');
      head.append(el('span', 'review-mark', ok ? '✓ 1 / 1' : '✗ 0 / 1'), document.createTextNode(' Question ' + (i + 1) + ' · ' + q.topic));
      var prompt = el('p', 'review-prompt');
      prompt.appendChild(rich(q.prompt));
      var yours = el('p', 'review-line');
      yours.appendChild(el('strong', '', 'Your answer: '));
      var parts = answerParts(q, record.answers[i]);
      if (parts) yours.appendChild(rich(parts));
      else if (q.type === 'name') yours.appendChild(document.createTextNode(record.answers[i] && record.answers[i].text ? record.answers[i].text : ''));
      else {
        var typed = record.answers[i] && record.answers[i].text ? record.answers[i].text : '';
        yours.appendChild(fx(cleanFormula(typed)));
      }
      li.append(head, prompt, yours);
      if (!ok) {
        var right = el('p', 'review-line');
        right.appendChild(el('strong', '', 'Correct answer: '));
        right.appendChild(rich(correctParts(q)));
        li.appendChild(right);
        if (q.type === 'formula' && record.answers[i] && cleanFormula(record.answers[i].text).toLowerCase() === q.answer.toLowerCase()) {
          li.appendChild(el('p', 'review-line muted', 'So close! Check your capital letters: each element symbol starts with a capital.'));
        }
        if (q.type === 'formula' && record.answers[i]) {
          var fHint = formulaHint(q, cleanFormula(record.answers[i].text));
          if (fHint) li.appendChild(el('p', 'review-line muted', fHint));
        }
        if (q.type === 'name' && record.answers[i]) {
          var hint = nameHint(q, cleanName(record.answers[i].text));
          if (hint) li.appendChild(el('p', 'review-line muted', hint));
        }
        if (q.type === 'counts' && record.answers[i]) {
          var a = Number(record.answers[i].nc); var b = Number(record.answers[i].na);
          if (a && b && a * q.na === b * q.nc) li.appendChild(el('p', 'review-line muted', 'Your numbers balance, but they can be divided down. Use the smallest whole numbers.'));
        }
      }
      var why = el('p', 'review-line review-why');
      why.appendChild(el('strong', '', 'Why: '));
      why.appendChild(rich(q.explain));
      li.appendChild(why);
      list.appendChild(li);
    });
    if (focus) heading.focus();
  }

  document.getElementById('print-results').addEventListener('click', function () { window.print(); });
  document.getElementById('new-attempt').addEventListener('click', function () {
    gateNote.textContent = 'Starting a new attempt gives you new questions. Ask your teacher for the current code.';
    show('gate');
    nameInput.value = record && record.name ? record.name : nameInput.value;
    codeInput.focus();
  });

  if (window.MRDQuizCode && window.MRDQuizCode.fixed) gateNote.textContent = 'Your teacher will give you the unlock code.';

  /* ---------- Start ---------- */
  if (record && record.finishedAt) renderResults(false);
  else if (record && Date.now() - record.startedAt < RESUME_MS) renderQuestion(false);
  else show('gate');
}());
