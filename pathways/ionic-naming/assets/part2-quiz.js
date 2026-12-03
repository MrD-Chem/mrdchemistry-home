/*
  Part II quiz: three randomized questions, one point each.
    Q1 Concepts    — picked from a pool of ion-name / Rule #2 concept questions
    Q2 Name it     — type the name of a random binary ionic compound
    Q3 Rule #2     — one of four question types, with its own random pair
  Unlocked by the rotating code in quiz-code.js (its own code, different from
  Part I). Student answers are only ever shown with textContent, never as HTML.
*/
(function () {
  'use strict';
  var QUIZ_ID = 'ionic-part2';
  var STORE_KEY = 'mrd-ionic-quiz:part2';
  var NAME_KEY = 'mrd-ionic:student';
  var LOCK_KEY = 'mrd-ionic-quiz:part2-lock';
  var RESUME_MS = 3 * 60 * 60 * 1000; /* an unfinished quiz can be resumed for 3 hours */
  var MAX_TRIES = 5;
  var LOCK_MS = 60 * 1000;

  /* The ions on the blue cards in Part II. el = element name, stem = for wrong-answer choices. */
  var IONS = {
    Li: { sym: 'Li', q: 1, name: 'lithium', stem: 'lith' },
    Na: { sym: 'Na', q: 1, name: 'sodium', stem: 'sod' },
    K: { sym: 'K', q: 1, name: 'potassium', stem: 'potass' },
    Mg: { sym: 'Mg', q: 2, name: 'magnesium', stem: 'magnes' },
    Ca: { sym: 'Ca', q: 2, name: 'calcium', stem: 'calc' },
    Ba: { sym: 'Ba', q: 2, name: 'barium', stem: 'bar' },
    Al: { sym: 'Al', q: 3, name: 'aluminum', alt: ['aluminium'], stem: 'alumin' },
    F: { sym: 'F', q: -1, name: 'fluoride', el: 'fluorine', stem: 'fluor' },
    Cl: { sym: 'Cl', q: -1, name: 'chloride', el: 'chlorine', stem: 'chlor' },
    Br: { sym: 'Br', q: -1, name: 'bromide', el: 'bromine', stem: 'brom' },
    I: { sym: 'I', q: -1, name: 'iodide', el: 'iodine', stem: 'iod' },
    O: { sym: 'O', q: -2, name: 'oxide', el: 'oxygen', stem: 'ox' },
    S: { sym: 'S', q: -2, name: 'sulfide', alt: ['sulphide'], el: 'sulfur', stem: 'sulf' },
    N: { sym: 'N', q: -3, name: 'nitride', el: 'nitrogen', stem: 'nitr' },
    P: { sym: 'P', q: -3, name: 'phosphide', el: 'phosphorus', stem: 'phosph' }
  };
  var CATIONS = ['Li', 'Na', 'K', 'Mg', 'Ca', 'Ba', 'Al'];
  var ANIONS = ['F', 'Cl', 'Br', 'I', 'O', 'S', 'N', 'P'];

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
  function signed(q) { return q === 0 ? '0' : (q > 0 ? '+' : '−') + Math.abs(q); }
  function allPairs() {
    var out = [];
    CATIONS.forEach(function (c) { ANIONS.forEach(function (a) { out.push([c, a]); }); });
    return out;
  }
  function hasSubscript(pair) { var c = counts(pair[0], pair[1]); return c.nc > 1 || c.na > 1; }
  function compoundName(cat, an) { return IONS[cat].name + ' ' + IONS[an].name; }
  /* Every accepted spelling, e.g. aluminium sulphide. */
  function acceptedNames(cat, an) {
    var cats = [IONS[cat].name].concat(IONS[cat].alt || []);
    var ans = [IONS[an].name].concat(IONS[an].alt || []);
    var out = [];
    cats.forEach(function (c) { ans.forEach(function (a) { out.push(c + ' ' + a); }); });
    return out;
  }
  var PREFIX = { 1: 'mono', 2: 'di', 3: 'tri' };
  function withPrefix(n, name, always) {
    if (n === 1 && !always) return name;
    var p = PREFIX[n];
    return (p.slice(-1) === 'o' && name.charAt(0) === 'o') ? p.slice(0, -1) + name : p + name;
  }
  /* The wrong "molecular-style" name: calcium dichloride, dialuminum trioxide. */
  function prefixedName(cat, an) {
    var c = counts(cat, an);
    if (c.nc === 1 && c.na === 1) return IONS[cat].name + ' ' + withPrefix(1, IONS[an].name, true);
    return withPrefix(c.nc, IONS[cat].name) + ' ' + withPrefix(c.na, IONS[an].name);
  }
  function elementName(cat, an) { return IONS[cat].name + ' ' + IONS[an].el; }
  function reversedName(cat, an) { return IONS[an].name + ' ' + IONS[cat].name; }

  /*
    Rich text is stored as an array of parts so a quiz in progress can be saved:
    'plain text' | { f: 'Al2O3' } (formula) | { ion: 'Al' } (ion with charge) | { b: 'bold' }
  */
  function nameExplain(cat, an) {
    return [{ f: correctFormula(cat, an) }, ' is made of ', { ion: cat }, ' (' + IONS[cat].name + ') and ', { ion: an },
      ' (' + IONS[an].name + '). Rule #2: name the cation first, keeping the element’s name, then the anion with its -ide ending. No prefixes, so the name is ',
      { b: compoundName(cat, an) }, '.'];
  }
  function balanceExplain(cat, an) {
    var c = counts(cat, an); var qc = IONS[cat].q; var qa = IONS[an].q;
    return [c.nc + ' × (' + signed(qc) + ') = ' + signed(c.nc * qc) + ' and ' + c.na + ' × (' + signed(qa) + ') = ' + signed(c.na * qa) + '. The charges cancel, so ',
      { f: correctFormula(cat, an) }, ' is neutral.'];
  }

  /* ---------- Question 1: concept pool ---------- */
  function mc(topic, prompt, right, wrongs, explain) {
    var choices = shuffle([right].concat(wrongs));
    return { type: 'mc', topic: topic, prompt: prompt, choices: choices, answer: choices.indexOf(right), explain: explain };
  }
  /* mc() finds the answer by identity, so choices must be distinct strings. */
  var CONCEPTS = [
    function () {
      return mc('Rule #2', ['In the name of a compound like ', { f: 'KBr' }, ', what ending does the anion’s name get?'], '-ide',
        ['-ine', '-ate', '-ium'],
        ['The anion takes its element name and changes the ending to -ide: bromine becomes ', { b: 'bromide' }, ', so ', { f: 'KBr' }, ' is potassium bromide.']);
    },
    function () {
      var cat = pick(CATIONS);
      return mc('Rule #2', ['How is the cation (', { ion: cat }, ') named in a compound?'], 'It keeps the element’s name: ' + IONS[cat].name,
        ['Its ending changes to -ide: ' + IONS[cat].stem + 'ide', 'It gets a prefix that shows how many there are', 'Its ending changes to -ate: ' + IONS[cat].stem + 'ate'],
        ['Cations keep the element’s name. ', { ion: cat }, ' is just ', { b: IONS[cat].name }, '.']);
    },
    function () {
      return mc('Rule #2', ['In the name of an ionic compound, which ion is named first?'], 'The cation (positive ion)',
        ['The anion (negative ion)', 'The ion with the bigger charge', 'The ion there is more of'],
        ['The cation is named first, just like it is written first: ', { f: 'MgO' }, ' is magnesium oxide.']);
    },
    function () {
      var p = pick(allPairs().filter(hasSubscript));
      var f = correctFormula(p[0], p[1]);
      return mc('Rule #2', ['Why isn’t ', { f: f }, ' called “' + prefixedName(p[0], p[1]) + '”?'],
        'Ionic names don’t use prefixes; the charges already tell you how many of each ion',
        ['Because the subscripts are too small to count', 'Because prefixes are only used for the cation', 'Because the anion is always named first'],
        ['Rule #2 has no prefixes. Once you know the charges (', { ion: p[0] }, ' and ', { ion: p[1] }, '), there is only one neutral formula, so the name is just ',
          { b: compoundName(p[0], p[1]) }, '.']);
    },
    function () {
      var an = pick(ANIONS); var ion = IONS[an];
      var choices = shuffle([ion.name, ion.el, ion.stem + 'ate', ion.stem + 'ite']);
      return { type: 'mc', topic: 'Ion names', prompt: ['What is the name of the ', { ion: an }, ' ion?'],
        choices: choices, answer: choices.indexOf(ion.name),
        explain: ['The element is ' + ion.el + '. As an anion its ending changes to -ide: ', { b: ion.name }, '.'] };
    },
    function () {
      var cat = pick(CATIONS); var ion = IONS[cat];
      var choices = shuffle([ion.name, ion.stem + 'ide', ion.stem + 'ate', ion.stem + 'ite']);
      return { type: 'mc', topic: 'Ion names', prompt: ['What is the name of the ', { ion: cat }, ' ion?'],
        choices: choices, answer: choices.indexOf(ion.name),
        explain: ['Cations keep the element’s name, so ', { ion: cat }, ' is ', { b: ion.name }, '.'] };
    },
    function () {
      var right = pick(ANIONS);
      var choices = shuffle([right].concat(shuffle(ANIONS.filter(function (a) { return a !== right; })).slice(0, 3)));
      return { type: 'mc', topic: 'Ion names', prompt: ['Which ion is ', { b: IONS[right].name }, '?'],
        choices: choices.map(function (id) { return [{ ion: id }]; }), answer: choices.indexOf(right),
        explain: [IONS[right].name.charAt(0).toUpperCase() + IONS[right].name.slice(1) + ' comes from ' + IONS[right].el + ', so it is ', { ion: right }, '.'] };
    },
    function () {
      var right = pick(ANIONS);
      var wrongs = shuffle(CATIONS).slice(0, 3);
      var choices = shuffle([IONS[right].name].concat(wrongs.map(function (c) { return IONS[c].name; })));
      return { type: 'mc', topic: 'Ion names', prompt: ['Which of these is the name of an anion?'],
        choices: choices, answer: choices.indexOf(IONS[right].name),
        explain: ['Anion names end in -ide. ', { b: IONS[right].name }, ' is ', { ion: right }, '; the others are cations, which keep their element names.'] };
    },
    function () {
      return mc('Rule #2', ['In the name “calcium chloride”, what does the -ide ending tell you?'], 'That part of the name is the anion (negative ion)',
        ['That part of the name is the cation', 'The compound contains oxygen', 'There are two of that ion'],
        ['The -ide ending marks the anion. Calcium is the cation, ', { b: 'chloride' }, ' is the anion.']);
    },
    function () {
      var p = pick(allPairs().filter(hasSubscript));
      return mc('Rule #2', ['Does the name ', { b: compoundName(p[0], p[1]) }, ' tell you the subscripts in ', { f: correctFormula(p[0], p[1]) }, '?'],
        'No. You work them out from the charges, using Rule #1',
        ['Yes, the subscripts are spelled out in the name', 'Yes, the number of letters in each name gives the subscript', 'No, ionic compounds never have subscripts'],
        ['The name only tells you which ions are in it. Balance their charges (Rule #1) to get the subscripts: ', balanceExplain(p[0], p[1])[0]].concat(balanceExplain(p[0], p[1]).slice(1)));
    }
  ];

  /* ---------- Question 2: name the compound ---------- */
  function makeNameQ(pair) {
    return { type: 'name', topic: 'Name it', cat: pair[0], an: pair[1],
      prompt: ['Name the compound ', { f: correctFormula(pair[0], pair[1]) }, '.'],
      answer: compoundName(pair[0], pair[1]), accept: acceptedNames(pair[0], pair[1]), explain: nameExplain(pair[0], pair[1]) };
  }

  /* ---------- Question 3: apply Rule #2 (four types) ---------- */
  var RULE2 = [
    function formulaFromNameQ(pair) {
      var cat = pair[0]; var an = pair[1];
      return { type: 'formula', topic: 'Name → formula', cat: cat, an: an,
        prompt: ['Write the formula for ', { b: compoundName(cat, an) }, '.'],
        answer: correctFormula(cat, an),
        explain: [IONS[cat].name.charAt(0).toUpperCase() + IONS[cat].name.slice(1) + ' is ', { ion: cat }, ' and ' + IONS[an].name + ' is ', { ion: an }, '. '].concat(balanceExplain(cat, an)) };
    },
    function pickNameQ(pair) {
      var cat = pair[0]; var an = pair[1];
      var right = compoundName(cat, an);
      var options = unique([right, elementName(cat, an), prefixedName(cat, an), reversedName(cat, an)]);
      var choices = shuffle(options);
      return { type: 'mc', topic: 'Rule #2: pick the name',
        prompt: ['Which is the correct name for ', { f: correctFormula(cat, an) }, '?'],
        choices: choices, answer: choices.indexOf(right), explain: nameExplain(cat, an) };
    },
    function spotErrorQ(pair) {
      var cat = pair[0]; var an = pair[1];
      var OPTS = ['The anion’s name should end in -ide', 'The cation should be named first', 'Ionic names don’t use prefixes like mono-, di- or tri-', 'Nothing. The name is correct'];
      var kinds = ['element', 'reversed', 'prefix', 'correct'];
      var kind = pick(kinds);
      var shown = kind === 'element' ? elementName(cat, an) : kind === 'reversed' ? reversedName(cat, an) : kind === 'prefix' ? prefixedName(cat, an) : compoundName(cat, an);
      var right = OPTS[kinds.indexOf(kind)];
      var choices = shuffle(OPTS);
      var explain = kind === 'correct'
        ? ['“' + shown + '” follows Rule #2: cation first, anion with -ide, no prefixes.']
        : ['“' + shown + '” breaks Rule #2. ' + right + '. The correct name is ', { b: compoundName(cat, an) }, '.'];
      return { type: 'mc', topic: 'Rule #2: check the name',
        prompt: ['A student named ', { f: correctFormula(cat, an) }, ' “' + shown + '”. What, if anything, is wrong?'],
        choices: choices, answer: choices.indexOf(right), explain: explain };
    },
    function countsFromNameQ(pair) {
      var c = counts(pair[0], pair[1]);
      return { type: 'counts', topic: 'Name → formula', cat: pair[0], an: pair[1], nc: c.nc, na: c.na,
        prompt: ['How many of each ion do you need to make ', { b: compoundName(pair[0], pair[1]) }, '? Use the smallest whole numbers.'],
        explain: balanceExplain(pair[0], pair[1]) };
    }
  ];

  function buildQuiz() {
    var pairs = shuffle(allPairs());
    var q2Pair = pairs[0];
    /* Q3 uses a pair with a different cation and a different anion from Q2. */
    var q3Pair = pairs.filter(function (p) { return p[0] !== q2Pair[0] && p[1] !== q2Pair[1]; })[0];
    return [pick(CONCEPTS)(), makeNameQ(q2Pair), pick(RULE2)(q3Pair)];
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
  function cleanName(text) { return String(text || '').toLowerCase().replace(/\s+/g, ' ').trim().replace(/\s*[.!]+$/, ''); }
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
  function nameHint(q, typed) {
    if (typed === elementName(q.cat, q.an)) return 'Close! The anion needs its -ide ending: ' + IONS[q.an].el + ' becomes ' + IONS[q.an].name + '.';
    if (typed === cleanName(reversedName(q.cat, q.an))) return 'Right ions, wrong order. Name the cation first.';
    if (/\b(mono|di|tri)/.test(typed)) return 'Ionic names don’t use prefixes like di- or tri-.';
    return '';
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
