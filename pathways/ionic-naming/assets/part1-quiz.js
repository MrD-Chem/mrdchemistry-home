/*
  Part I quiz: three randomized questions, one point each.
    Q1 Vocabulary  — picked from a pool of ion/charge concept questions
    Q2 Write it    — type the formula for a random cation + anion pair
    Q3 Rule #1     — one of four question types, with its own random pair
  Unlocked by the rotating code in quiz-code.js. Student answers are only ever
  shown with textContent, never as HTML.
*/
(function () {
  'use strict';
  var QUIZ_ID = 'ionic-part1';
  var STORE_KEY = 'mrd-ionic-quiz:part1';
  var NAME_KEY = 'mrd-ionic:student';
  var LOCK_KEY = 'mrd-ionic-quiz:part1-lock';
  var RESUME_MS = 3 * 60 * 60 * 1000; /* an unfinished quiz can be resumed for 3 hours */
  var MAX_TRIES = 5;
  var LOCK_MS = 60 * 1000;

  /* The ions students used in Part I. */
  var IONS = {
    Li: { sym: 'Li', q: 1 }, Na: { sym: 'Na', q: 1 }, K: { sym: 'K', q: 1 },
    Mg: { sym: 'Mg', q: 2 }, Ca: { sym: 'Ca', q: 2 }, Zn: { sym: 'Zn', q: 2 },
    Al: { sym: 'Al', q: 3 },
    F: { sym: 'F', q: -1 }, Cl: { sym: 'Cl', q: -1 }, Br: { sym: 'Br', q: -1 },
    O: { sym: 'O', q: -2 }, S: { sym: 'S', q: -2 },
    N: { sym: 'N', q: -3 }, P: { sym: 'P', q: -3 }
  };
  var CATIONS = ['Li', 'Na', 'K', 'Mg', 'Ca', 'Zn', 'Al'];
  var ANIONS = ['F', 'Cl', 'Br', 'O', 'S', 'N', 'P'];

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

  /* ---------- Chemistry helpers ---------- */
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function counts(cat, an) {
    var qc = IONS[cat].q; var qa = -IONS[an].q; var g = gcd(qc, qa);
    return { nc: qa / g, na: qc / g };
  }
  function formula(cat, an, nc, na) {
    return IONS[cat].sym + (nc > 1 ? nc : '') + IONS[an].sym + (na > 1 ? na : '');
  }
  function correctFormula(cat, an) { var c = counts(cat, an); return formula(cat, an, c.nc, c.na); }
  function chargeText(q) {
    var size = Math.abs(q);
    return (size === 1 ? '' : size) + (q > 0 ? '+' : '−');
  }
  /* Always shows the number, for text answers: 1+, 2−. */
  function chargeLabel(q) { return Math.abs(q) + (q > 0 ? '+' : '−'); }
  function signed(q) { return q === 0 ? '0' : (q > 0 ? '+' : '−') + Math.abs(q); }
  /* Pairs whose charges differ, so the answer is never a simple 1:1. */
  function unequalPairs() {
    var out = [];
    CATIONS.forEach(function (c) { ANIONS.forEach(function (a) { if (IONS[c].q !== -IONS[a].q) out.push([c, a]); }); });
    return out;
  }
  function equalPairs() {
    var out = [];
    CATIONS.forEach(function (c) { ANIONS.forEach(function (a) { if (IONS[c].q === -IONS[a].q) out.push([c, a]); }); });
    return out;
  }

  /*
    Rich text is stored as an array of parts so a quiz in progress can be saved:
    'plain text' | { f: 'Al2O3' } (formula) | { ion: 'Al' } (ion with charge) | { b: 'bold' }
  */
  function balanceExplain(cat, an) {
    var c = counts(cat, an); var qc = IONS[cat].q; var qa = IONS[an].q;
    return [c.nc + ' × (' + signed(qc) + ') = ' + signed(c.nc * qc) + ' and ' + c.na + ' × (' + signed(qa) + ') = ' + signed(c.na * qa) + '. The charges cancel, so ',
      { f: correctFormula(cat, an) }, ' is neutral.'];
  }

  /* ---------- Question 1: vocabulary pool ---------- */
  function mc(topic, prompt, right, wrongs, explain) {
    var choices = shuffle([right].concat(wrongs));
    return { type: 'mc', topic: topic, prompt: prompt, choices: choices, answer: choices.indexOf(right), explain: explain };
  }
  /* mc() finds the answer by identity, so choices must be distinct objects/strings. */
  var VOCAB = [
    function () {
      return mc('Vocabulary', ['What is an ion?'], 'An atom or group of atoms that has an electric charge',
        ['An atom that has no charge', 'A neutral compound made of two elements', 'The smallest piece of a compound'],
        ['An ion is an atom (or group of atoms) that has gained or lost electrons, so it carries a charge.']);
    },
    function () {
      return mc('Vocabulary', ['What is a cation?'], 'A positively charged ion',
        ['A negatively charged ion', 'An atom with no charge', 'Any ion with a charge of 2 or more'],
        ['A cation is a positive ion. ', { ion: 'Na' }, ' and ', { ion: 'Ca' }, ' are cations.']);
    },
    function () {
      return mc('Vocabulary', ['What is an anion?'], 'A negatively charged ion',
        ['A positively charged ion', 'An atom with no charge', 'Any metal atom'],
        ['An anion is a negative ion. ', { ion: 'Cl' }, ' and ', { ion: 'O' }, ' are anions.']);
    },
    function () {
      var right = pick(CATIONS);
      var wrongs = shuffle(ANIONS).slice(0, 3);
      var choices = shuffle([right].concat(wrongs));
      return { type: 'mc', topic: 'Vocabulary', prompt: ['Which of these ions is a cation?'],
        choices: choices.map(function (id) { return [{ ion: id }]; }), answer: choices.indexOf(right),
        explain: ['Cations are positive. ', { ion: right }, ' is the only positive ion in the list.'] };
    },
    function () {
      var right = pick(ANIONS);
      var wrongs = shuffle(CATIONS).slice(0, 3);
      var choices = shuffle([right].concat(wrongs));
      return { type: 'mc', topic: 'Vocabulary', prompt: ['Which of these ions is an anion?'],
        choices: choices.map(function (id) { return [{ ion: id }]; }), answer: choices.indexOf(right),
        explain: ['Anions are negative. ', { ion: right }, ' is the only negative ion in the list.'] };
    },
    function () {
      return mc('Formula rules', ['In the formula of an ionic compound, which ion is written first?'], 'The cation (positive ion)',
        ['The anion (negative ion)', 'The ion with the bigger charge', 'The ion there is more of'],
        ['The cation always comes first, then the anion: ', { f: 'CaCl2' }, ', not ', { f: 'Cl2Ca' }, '.']);
    },
    function () {
      return mc('Formula rules', ['What is the total (net) charge of a correctly written ionic compound?'], 'Zero: it is neutral',
        ['Positive', 'Negative', 'The same as the cation’s charge'],
        ['Ionic compounds are neutral. The positive and negative charges cancel out to zero.']);
    },
    function () {
      var n = pick([1, 2, 3]);
      var right = 'A cation with a ' + chargeLabel(n) + ' charge';
      return mc('Vocabulary', ['A neutral atom loses ' + n + ' electron' + (n > 1 ? 's' : '') + '. What does it become?'], right,
        ['An anion with a ' + chargeLabel(-n) + ' charge', 'A neutral atom of a different element', 'A cation with a ' + chargeLabel(n + 1) + ' charge'],
        ['Electrons are negative. Losing ' + n + ' leaves ' + n + ' extra proton' + (n > 1 ? 's' : '') + ', so the charge is ' + chargeLabel(n) + '.']);
    },
    function () {
      var n = pick([1, 2, 3]);
      var right = 'An anion with a ' + chargeLabel(-n) + ' charge';
      return mc('Vocabulary', ['A neutral atom gains ' + n + ' electron' + (n > 1 ? 's' : '') + '. What does it become?'], right,
        ['A cation with a ' + chargeLabel(n) + ' charge', 'A neutral atom of a different element', 'An anion with a ' + chargeLabel(-(n + 1)) + ' charge'],
        ['Electrons are negative. Gaining ' + n + ' gives a charge of ' + chargeLabel(-n) + '.']);
    },
    function () {
      return mc('Rule #1', ['How do you know you have the right number of each ion in a formula?'], 'The total positive charge equals the total negative charge',
        ['There is the same number of cations and anions', 'There are always more cations than anions', 'The subscripts add up to an even number'],
        ['Rule #1: add ions until the total positive charge cancels the total negative charge. The number of each ion can be different.']);
    },
    function () {
      return mc('Puzzle pieces', ['On the yellow puzzle pieces, what did the number of teeth or notches on a piece show?'], 'The size of the ion’s charge',
        ['The mass of the ion', 'How many atoms are in the ion', 'Where the element is on the periodic table'],
        ['Each tooth is +1 and each notch is −1. Pieces fit with no gaps when the charges cancel.']);
    },
    function () {
      var p = pick(equalPairs());
      return mc('Rule #1', ['Why do ', { ion: p[0] }, ' and ', { ion: p[1] }, ' combine one-to-one, as ', { f: correctFormula(p[0], p[1]) }, '?'],
        'Their charges are the same size, so one of each cancels to zero',
        ['A metal and a nonmetal always combine one-to-one', 'The anion is always smaller than the cation', 'Subscripts are only used for gases'],
        [{ ion: p[0] }, ' and ', { ion: p[1] }, ': ' + signed(IONS[p[0]].q) + ' + (' + signed(IONS[p[1]].q) + ') = 0, so one of each is neutral.']);
    }
  ];

  /* ---------- Question 2: write the formula ---------- */
  function makeFormulaQ(pair) {
    return { type: 'formula', topic: 'Write the formula', cat: pair[0], an: pair[1],
      prompt: ['Write the formula of the neutral compound made from ', { ion: pair[0] }, ' and ', { ion: pair[1] }, '.'],
      answer: correctFormula(pair[0], pair[1]), explain: balanceExplain(pair[0], pair[1]) };
  }

  /* ---------- Question 3: apply Rule #1 (four types) ---------- */
  var RULE1 = [
    function countsQ(pair) {
      var c = counts(pair[0], pair[1]);
      return { type: 'counts', topic: 'Rule #1: balance the charges', cat: pair[0], an: pair[1], nc: c.nc, na: c.na,
        prompt: ['How many of each ion do you need to make a neutral compound from ', { ion: pair[0] }, ' and ', { ion: pair[1] }, '? Use the smallest whole numbers.'],
        explain: balanceExplain(pair[0], pair[1]) };
    },
    function pickFormulaQ(pair) {
      var cat = pair[0]; var an = pair[1]; var c = counts(cat, an);
      var right = correctFormula(cat, an);
      var options = [right, formula(cat, an, 1, 1), formula(cat, an, c.na, c.nc), IONS[an].sym + (c.na > 1 ? c.na : '') + IONS[cat].sym + (c.nc > 1 ? c.nc : '')];
      var unique = options.filter(function (f, i) { return options.indexOf(f) === i; });
      var choices = shuffle(unique);
      return { type: 'mc', topic: 'Rule #1: balance the charges',
        prompt: ['Which formula is correct for the compound made from ', { ion: cat }, ' and ', { ion: an }, '?'],
        choices: choices.map(function (f) { return [{ f: f }]; }), answer: choices.indexOf(right),
        explain: balanceExplain(cat, an).concat([' The cation is written first.']) };
    },
    function netChargeQ(pair) {
      var cat = pair[0]; var an = pair[1]; var qc = IONS[cat].q; var qa = IONS[an].q;
      var net = qc + qa;
      var pool = [net, 0, -net, qc, qa, net + (net > 0 ? 1 : -1)];
      var values = pool.filter(function (v, i) { return pool.indexOf(v) === i; }).slice(0, 4);
      var choices = shuffle(values);
      var wrong = formula(cat, an, 1, 1);
      return { type: 'mc', topic: 'Rule #1: check the charge',
        prompt: ['A student combined ', { ion: cat }, ' and ', { ion: an }, ' and wrote ', { f: wrong }, '. What is the total charge of that formula?'],
        choices: choices.map(function (v) { return [signed(v)]; }), answer: choices.indexOf(net),
        explain: [signed(qc) + ' + (' + signed(qa) + ') = ' + signed(net) + ', so ', { f: wrong }, ' is not neutral. The correct formula is ', { f: correctFormula(cat, an) }, '.'] };
    },
    function missingChargeQ(pair) {
      var cat = pair[0]; var an = pair[1]; var c = counts(cat, an); var qc = IONS[cat].q; var qa = IONS[an].q;
      var f = correctFormula(cat, an);
      var values = [-1, -2, -3, -qa];
      var choices = shuffle(values);
      return { type: 'mc', topic: 'Rule #1: work backward',
        prompt: ['In ', { f: f }, ', each ', IONS[cat].sym, ' ion has a charge of ' + chargeLabel(qc) + '. What is the charge on each ', IONS[an].sym, ' ion?'],
        choices: choices.map(function (v) { return [chargeLabel(v)]; }), answer: choices.indexOf(qa),
        explain: [c.nc + ' × (' + signed(qc) + ') = ' + signed(c.nc * qc) + ' total positive charge. ' + c.na + ' ' + IONS[an].sym + ' ion' + (c.na > 1 ? 's' : '') + ' must add up to ' + signed(-c.nc * qc) + ' to cancel it, so each is ' + signed(-c.nc * qc) + ' ÷ ' + c.na + ' = ' + chargeLabel(qa) + '.'] };
    }
  ];

  function buildQuiz() {
    var pairs = shuffle(unequalPairs());
    var q2Pair = pairs[0];
    /* Q3 uses a pair with a different cation and a different anion from Q2. */
    var q3Pair = pairs.filter(function (p) { return p[0] !== q2Pair[0] && p[1] !== q2Pair[1]; })[0];
    return [pick(VOCAB)(), makeFormulaQ(q2Pair), pick(RULE1)(q3Pair)];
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
  function grade(q, answer) {
    if (!answer) return false;
    if (q.type === 'mc') return answer.choice === q.answer;
    if (q.type === 'formula') return cleanFormula(answer.text) === q.answer;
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
