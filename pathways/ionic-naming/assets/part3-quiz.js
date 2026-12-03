/*
  Part III quiz: three randomized questions, one point each.
    Q1 Concepts    — picked from a pool of polyatomic-ion / Rule #3 concept questions
    Q2 Name it     — type the name of a random compound with a polyatomic ion
    Q3 Rule #3     — one of four question types (parentheses), with its own random pair
  Unlocked by the rotating code in quiz-code.js (its own code). Student answers
  are only ever shown with textContent, never as HTML.
*/
(function () {
  'use strict';
  var QUIZ_ID = 'ionic-part3';
  var STORE_KEY = 'mrd-ionic-quiz:part3';
  var NAME_KEY = 'mrd-ionic:student';
  var LOCK_KEY = 'mrd-ionic-quiz:part3-lock';
  var RESUME_MS = 3 * 60 * 60 * 1000; /* an unfinished quiz can be resumed for 3 hours */
  var MAX_TRIES = 5;
  var LOCK_MS = 60 * 1000;

  /* The ions on the blue and pink cards in Part III. wrong = look-alike names for wrong choices; o = oxygen atoms. */
  var IONS = {
    Na: { sym: 'Na', q: 1, name: 'sodium' },
    K: { sym: 'K', q: 1, name: 'potassium' },
    Mg: { sym: 'Mg', q: 2, name: 'magnesium' },
    Ca: { sym: 'Ca', q: 2, name: 'calcium' },
    Ba: { sym: 'Ba', q: 2, name: 'barium' },
    Al: { sym: 'Al', q: 3, name: 'aluminum', alt: ['aluminium'] },
    NH4: { sym: 'NH4', q: 1, name: 'ammonium', poly: true, wrong: ['ammonia', 'nitride', 'nitrogen tetrahydride'] },
    Cl: { sym: 'Cl', q: -1, name: 'chloride' },
    O: { sym: 'O', q: -2, name: 'oxide' },
    S: { sym: 'S', q: -2, name: 'sulfide', alt: ['sulphide'] },
    OH: { sym: 'OH', q: -1, name: 'hydroxide', poly: true, o: 1, wrong: ['oxide', 'hydride', 'hydrogen oxide'] },
    NO3: { sym: 'NO3', q: -1, name: 'nitrate', poly: true, o: 3, wrong: ['nitrite', 'nitride', 'nitrogen trioxide'] },
    HCO3: { sym: 'HCO3', q: -1, name: 'hydrogen carbonate', alt: ['bicarbonate'], poly: true, o: 3, wrong: ['hydrogen carbonite', 'carbonate', 'hydrogen carbide'] },
    SO4: { sym: 'SO4', q: -2, name: 'sulfate', alt: ['sulphate'], poly: true, o: 4, wrong: ['sulfite', 'sulfide', 'sulfur tetroxide'] },
    CO3: { sym: 'CO3', q: -2, name: 'carbonate', poly: true, o: 3, wrong: ['carbonite', 'carbide', 'carbon trioxide'] },
    PO4: { sym: 'PO4', q: -3, name: 'phosphate', poly: true, o: 4, wrong: ['phosphite', 'phosphide', 'phosphorus tetroxide'] }
  };
  var CATIONS = ['Na', 'K', 'Mg', 'Ca', 'Ba', 'Al', 'NH4'];
  var ANIONS = ['Cl', 'O', 'S', 'OH', 'NO3', 'HCO3', 'SO4', 'CO3', 'PO4'];
  var POLY_ANIONS = ANIONS.filter(function (a) { return IONS[a].poly; });
  var POLYS = ['NH4'].concat(POLY_ANIONS);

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
  /* Rule #3: parentheses only around a polyatomic ion when there are 2 or more of it. */
  function part(id, n) {
    if (n <= 1) return IONS[id].sym;
    return IONS[id].poly ? '(' + IONS[id].sym + ')' + n : IONS[id].sym + n;
  }
  function formula(cat, an, nc, na) { return part(cat, nc) + part(an, na); }
  function correctFormula(cat, an) { var c = counts(cat, an); return formula(cat, an, c.nc, c.na); }
  /* The common mistake: CaNO32 instead of Ca(NO3)2. */
  function noParens(cat, an) {
    var c = counts(cat, an);
    return IONS[cat].sym + (c.nc > 1 ? c.nc : '') + IONS[an].sym + (c.na > 1 ? c.na : '');
  }
  /* The other mistake: parentheses with only one, like Na(NO3). */
  function extraParens(cat, an) {
    var c = counts(cat, an);
    function p(id, n) { return IONS[id].poly && n === 1 ? '(' + IONS[id].sym + ')' : part(id, n); }
    return p(cat, c.nc) + p(an, c.na);
  }
  function needsParens(pair) { return correctFormula(pair[0], pair[1]).indexOf('(') >= 0; }
  function anionParens(pair) { return IONS[pair[1]].poly && counts(pair[0], pair[1]).na > 1; }
  function chargeText(q) {
    var size = Math.abs(q);
    return (size === 1 ? '' : size) + (q > 0 ? '+' : '−');
  }
  function signed(q) { return q === 0 ? '0' : (q > 0 ? '+' : '−') + Math.abs(q); }
  /* Every Part III pair has at least one polyatomic ion. */
  function allPairs() {
    var out = [];
    CATIONS.forEach(function (c) { ANIONS.forEach(function (a) { if (IONS[c].poly || IONS[a].poly) out.push([c, a]); }); });
    return out;
  }
  function compoundName(cat, an) { return IONS[cat].name + ' ' + IONS[an].name; }
  function acceptedNames(cat, an) {
    var cats = [IONS[cat].name].concat(IONS[cat].alt || []);
    var ans = [IONS[an].name].concat(IONS[an].alt || []);
    var out = [];
    cats.forEach(function (c) { ans.forEach(function (a) { out.push(cleanName(c + ' ' + a)); }); });
    return out;
  }
  function polyIn(pair) { return IONS[pair[1]].poly ? pair[1] : pair[0]; }

  /*
    Rich text is stored as an array of parts so a quiz in progress can be saved:
    'plain text' | { f: 'Al2O3' } (formula) | { ion: 'Al' } (ion with charge) | { b: 'bold' }
  */
  function balanceExplain(cat, an) {
    var c = counts(cat, an); var qc = IONS[cat].q; var qa = IONS[an].q;
    return [c.nc + ' × (' + signed(qc) + ') = ' + signed(c.nc * qc) + ' and ' + c.na + ' × (' + signed(qa) + ') = ' + signed(c.na * qa) + '. The charges cancel. '];
  }
  function parensExplain(cat, an) {
    var c = counts(cat, an); var f = correctFormula(cat, an);
    var polys = [cat, an].filter(function (id) { return IONS[id].poly; });
    var out = [];
    polys.forEach(function (id) {
      var n = id === cat ? c.nc : c.na;
      if (n > 1) out.push('There are ' + n + ' ' + IONS[id].name + ' ions, so ' + IONS[id].sym + ' goes in parentheses with the ' + n + ' outside. ');
      else out.push('There is only one ' + IONS[id].name + ' ion, so no parentheses. ');
    });
    return out.concat(['The formula is ', { f: f }, '.']);
  }
  function fullExplain(cat, an) { return balanceExplain(cat, an).concat(parensExplain(cat, an)); }
  function nameExplain(cat, an) {
    return [{ f: correctFormula(cat, an) }, ' is made of ', { ion: cat }, ' (' + IONS[cat].name + ') and ', { ion: an },
      ' (' + IONS[an].name + '). Name the cation, then the anion. Polyatomic ion names don’t change, and there are no prefixes, so it is ',
      { b: compoundName(cat, an) }, '.'];
  }

  /* ---------- Question 1: concept pool ---------- */
  function mc(topic, prompt, right, wrongs, explain) {
    var choices = shuffle([right].concat(wrongs));
    return { type: 'mc', topic: topic, prompt: prompt, choices: choices, answer: choices.indexOf(right), explain: explain };
  }
  function ionChoices(topic, prompt, right, others, explain) {
    var choices = shuffle([right].concat(others));
    return { type: 'mc', topic: topic, prompt: prompt, choices: choices.map(function (id) { return [{ ion: id }]; }), answer: choices.indexOf(right), explain: explain };
  }
  /* mc() finds the answer by identity, so choices must be distinct strings. */
  var CONCEPTS = [
    function () {
      return mc('Vocabulary', ['What is a polyatomic ion?'], 'A group of atoms bonded together that has one overall charge',
        ['Any ion with a charge bigger than 1', 'A compound made of many different ions', 'A single atom that has gained several electrons'],
        ['“Poly” means many. ', { ion: 'NO3' }, ' is one ion made of 1 nitrogen and 3 oxygen atoms, with one shared charge of 1−.']);
    },
    function () {
      return mc('Rule #3', ['When do you put parentheses around a polyatomic ion in a formula?'], 'When the formula needs 2 or more of that polyatomic ion',
        ['Every time a polyatomic ion is in the formula', 'Only when the polyatomic ion has a 2− or 3− charge', 'Only when the cation is a metal'],
        ['Rule #3: parentheses only when you need 2 or more. ', { f: 'Ca(NO3)2' }, ' has two nitrate ions; ', { f: 'NaNO3' }, ' has one, so no parentheses.']);
    },
    function () {
      var id = pick(POLYS); var ion = IONS[id];
      var choices = shuffle([ion.name].concat(ion.wrong));
      return { type: 'mc', topic: 'Polyatomic ion names', prompt: ['What is the name of the ', { ion: id }, ' ion?'],
        choices: choices, answer: choices.indexOf(ion.name),
        explain: [{ ion: id }, ' is ', { b: ion.name }, '. Learn the polyatomic ion names from your reference sheet; they don’t follow the -ide rule.'] };
    },
    function () {
      var right = pick(POLY_ANIONS);
      return ionChoices('Polyatomic ion names', ['Which ion is ', { b: IONS[right].name }, '?'], right,
        shuffle(POLY_ANIONS.filter(function (a) { return a !== right; })).slice(0, 3),
        [cap(IONS[right].name) + ' is ', { ion: right }, '.']);
    },
    function () {
      return ionChoices('Polyatomic ions', ['Which of these is a polyatomic cation?'], 'NH4', shuffle(['Na', 'K', 'Mg', 'Ca', 'Ba', 'Al']).slice(0, 3),
        [{ ion: 'NH4' }, ' (ammonium) is a group of 5 atoms with a 1+ charge. The others are single-atom cations.']);
    },
    function () {
      var p = pick(allPairs().filter(function (pr) { return anionParens(pr); }));
      var c = counts(p[0], p[1]); var o = IONS[p[1]].o; var right = c.na * o;
      var values = unique([right, o, c.na + o, right + c.na, right - 1, right + 2]).filter(function (v) { return v > 0; }).slice(0, 4);
      var choices = shuffle(values);
      return { type: 'mc', topic: 'Reading formulas', prompt: ['How many oxygen atoms are in one ', { f: correctFormula(p[0], p[1]) }, '?'],
        choices: choices.map(String), answer: choices.indexOf(right),
        explain: ['Each ' + IONS[p[1]].name + ' ion has ' + o + ' oxygen atom' + (o > 1 ? 's' : '') + ', and the ' + c.na + ' outside the parentheses means ' + c.na + ' ions. ' + c.na + ' × ' + o + ' = ' + right + '.'] };
    },
    function () {
      var p = pick(allPairs().filter(function (pr) { return anionParens(pr); }));
      var c = counts(p[0], p[1]); var an = IONS[p[1]];
      return mc('Rule #3', ['In ', { f: correctFormula(p[0], p[1]) }, ', what does the ' + c.na + ' after the parentheses tell you?'],
        'There are ' + c.na + ' ' + an.name + ' ions',
        ['There are ' + c.na + ' oxygen atoms in the whole compound', cap(an.name) + ' has a charge of ' + c.na + '−', 'There are ' + c.na + ' ' + IONS[p[0]].name + ' ions'],
        ['A subscript after parentheses multiplies the whole polyatomic ion: ', { f: correctFormula(p[0], p[1]) }, ' has ' + c.na + ' ' + an.name + ' ions (', { ion: p[1] }, ').']);
    },
    function () {
      var p = pick(allPairs().filter(function (pr) { return anionParens(pr); }));
      return mc('Rule #3', ['Why does ', { f: correctFormula(p[0], p[1]) }, ' need parentheses?'],
        'The subscript applies to the whole ' + IONS[p[1]].sym + ' ion, not just its last atom',
        ['Parentheses show that the ion is negative', 'Every formula with a 2+ or 3+ cation needs parentheses', 'Parentheses show which ion is named first'],
        ['Without parentheses, ', { f: noParens(p[0], p[1]) }, ' would look like one ion with extra atoms. The parentheses show there are ' + counts(p[0], p[1]).na + ' whole ', { ion: p[1] }, ' ions.']);
    },
    function () {
      var p = pick(allPairs().filter(function (pr) { return !needsParens(pr); }));
      var id = polyIn(p);
      return mc('Rule #3', ['Why doesn’t ', { f: correctFormula(p[0], p[1]) }, ' need parentheses?'],
        'There is only one ' + IONS[id].name + ' ion',
        [cap(IONS[id].name) + ' is not a polyatomic ion', 'Parentheses are only used around cations', 'Parentheses are optional, so most people leave them out'],
        ['The charges cancel with just one ', { ion: id }, ', so there is no subscript outside it and no need for parentheses.']);
    },
    function () {
      return mc('Rule #3', ['When you name a compound that has a polyatomic ion, what happens to the polyatomic ion’s name?'], 'It stays the same: nitrate stays nitrate',
        ['Its ending changes to -ide: nitrate becomes nitride', 'It gets a prefix for how many there are: dinitrate', 'It is always named first'],
        ['Polyatomic ions keep their names. ', { f: 'Ca(NO3)2' }, ' is ', { b: 'calcium nitrate' }, ', not calcium nitride or calcium dinitrate.']);
    }
  ];

  /* ---------- Question 2: name the compound ---------- */
  function makeNameQ(pair) {
    return { type: 'name', topic: 'Name it', cat: pair[0], an: pair[1],
      prompt: ['Name the compound ', { f: correctFormula(pair[0], pair[1]) }, '.'],
      answer: compoundName(pair[0], pair[1]), accept: acceptedNames(pair[0], pair[1]), explain: nameExplain(pair[0], pair[1]) };
  }

  /* ---------- Question 3: apply Rule #3 (four types) ---------- */
  var RULE3 = [
    function formulaFromNameQ(pair) {
      var cat = pair[0]; var an = pair[1];
      return { type: 'formula', topic: 'Name → formula', cat: cat, an: an,
        prompt: ['Write the formula for ', { b: compoundName(cat, an) }, '.'],
        answer: correctFormula(cat, an),
        explain: [cap(IONS[cat].name) + ' is ', { ion: cat }, ' and ' + IONS[an].name + ' is ', { ion: an }, '. '].concat(fullExplain(cat, an)) };
    },
    function pickFormulaQ(pair) {
      var cat = pair[0]; var an = pair[1]; var c = counts(cat, an);
      var right = correctFormula(cat, an);
      var options = unique([right, noParens(cat, an), extraParens(cat, an), formula(cat, an, c.na, c.nc), formula(cat, an, 1, 1),
        IONS[cat].sym + IONS[an].sym + (c.nc * c.na > 1 ? c.nc * c.na : 2)]).slice(0, 4);
      var choices = shuffle(options);
      return { type: 'mc', topic: 'Rule #3: pick the formula',
        prompt: ['Which is the correct formula for ', { b: compoundName(cat, an) }, '?'],
        choices: choices.map(function (f) { return [{ f: f }]; }), answer: choices.indexOf(right), explain: fullExplain(cat, an) };
    },
    function spotErrorQ(pair) {
      var cat = pair[0]; var an = pair[1]; var c = counts(cat, an);
      var OPTS = ['It needs parentheses around the polyatomic ion', 'It has parentheses it doesn’t need', 'The charges don’t cancel', 'Nothing. The formula is correct'];
      var kinds = ['missing', 'extra', 'unbalanced', 'correct'];
      var valid = kinds.filter(function (k) {
        if (k === 'missing') return needsParens(pair);
        if (k === 'extra') return extraParens(cat, an) !== correctFormula(cat, an);
        if (k === 'unbalanced') return !(c.nc === 1 && c.na === 1);
        return true;
      });
      var kind = pick(valid);
      var shown = kind === 'missing' ? noParens(cat, an) : kind === 'extra' ? extraParens(cat, an) : kind === 'unbalanced' ? formula(cat, an, 1, 1) : correctFormula(cat, an);
      var right = OPTS[kinds.indexOf(kind)];
      var choices = shuffle(OPTS);
      var qc = IONS[cat].q; var qa = IONS[an].q;
      var explain = kind === 'correct' ? ['The charges cancel and the parentheses follow Rule #3. '].concat(parensExplain(cat, an))
        : kind === 'unbalanced' ? ['In ', { f: shown }, ', ' + signed(qc) + ' + (' + signed(qa) + ') = ' + signed(qc + qa) + ', so the charges don’t cancel. Correct: '].concat(fullExplain(cat, an))
        : ['The numbers are right. '].concat(parensExplain(cat, an));
      return { type: 'mc', topic: 'Rule #3: check the formula',
        prompt: ['A student wrote ', { f: shown }, ' for ', { b: compoundName(cat, an) }, '. What, if anything, is wrong?'],
        choices: choices, answer: choices.indexOf(right), explain: explain };
    },
    function countsFromNameQ(pair) {
      var c = counts(pair[0], pair[1]);
      return { type: 'counts', topic: 'Name → formula', cat: pair[0], an: pair[1], nc: c.nc, na: c.na,
        prompt: ['How many of each ion do you need to make ', { b: compoundName(pair[0], pair[1]) }, '? Use the smallest whole numbers.'],
        explain: fullExplain(pair[0], pair[1]) };
    }
  ];

  function buildQuiz() {
    var pairs = shuffle(allPairs());
    var q2Pair = pairs[0];
    /* Q3 uses a pair with a different cation and a different anion from Q2. */
    var q3Pair = pairs.filter(function (p) { return p[0] !== q2Pair[0] && p[1] !== q2Pair[1]; })[0];
    return [pick(CONCEPTS)(), makeNameQ(q2Pair), pick(RULE3)(q3Pair)];
  }

  function nameHint(q, typed) {
    var poly = IONS[q.an].poly ? IONS[q.an] : IONS[q.cat];
    if (poly.wrong && poly.wrong.some(function (w) { return typed.indexOf(w) >= 0 && typed.indexOf(poly.name) < 0; })) return 'Check the polyatomic ion’s name: ' + poly.sym + ' is ' + poly.name + '.';
    if (/\b(mono|di|tri)/.test(typed)) return 'Ionic names don’t use prefixes like di- or tri-.';
    if (typed === cleanName(IONS[q.an].name + ' ' + IONS[q.cat].name)) return 'Right ions, wrong order. Name the cation first.';
    return '';
  }
  function formulaHint(q, typed) {
    if (typed === noParens(q.cat, q.an) && needsParens([q.cat, q.an])) return 'Right numbers, but you need parentheses around the polyatomic ion when there are 2 or more.';
    if (typed === extraParens(q.cat, q.an) && typed !== q.answer) return 'Right numbers, but parentheses are only needed when there are 2 or more of a polyatomic ion.';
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
