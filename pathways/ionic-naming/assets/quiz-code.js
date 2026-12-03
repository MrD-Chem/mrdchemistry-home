/*
  Rotating unlock code for the Ionic Naming quizzes.
  FIXED_CODE: when set (e.g. '0001'), students always type that code and it never changes.
  Set it to '' to go back to a code that changes every 30 minutes (:00 and :30).
  The teacher page (formulas/quiz/teacher/) shows the current code.

  PERMANENT_CODES: each quiz also has a 6-digit code that never changes and always
  works, alongside the rotating one. Change a value to give that quiz a new
  permanent code, or set it to '' to turn that quiz's permanent code off.

  TEACHER: change SECRET to any phrase you like to get a brand-new code sequence.
  Change TEACHER_PIN to change the PIN that opens the teacher page.
  Note: this is a static site, so a determined student who reads this file could
  work the code out. It keeps honest students honest; it is not bank security.
*/
(function () {
  'use strict';
  var FIXED_CODE = '';
  var SECRET = 'professor-mole-ionic-2026';
  var TEACHER_PIN = '0019';
  var PERMANENT_CODES = {
    'ionic-part1': '907704',
    'ionic-part2': '953114',
    'ionic-part3': '647057',
    'ionic-part4': '351773'
  };
  var WINDOW_MS = 30 * 60 * 1000;
  var GRACE_MS = 5 * 60 * 1000; /* the old code still works for 5 minutes after it changes */

  /* FNV-1a with an extra avalanche step: small, synchronous, works offline. */
  function hash(text) {
    var h = 0x811c9dc5;
    for (var i = 0; i < text.length; i += 1) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return h >>> 0;
  }
  function windowIndex(time) { return Math.floor(time / WINDOW_MS); }
  function codeFor(quizId, index) {
    if (FIXED_CODE) return FIXED_CODE;
    return String(hash(SECRET + '|' + quizId + '|' + index) % 10000).padStart(4, '0');
  }
  function windowStart(index) { return new Date(index * WINDOW_MS); }
  function windowEnd(index) { return new Date((index + 1) * WINDOW_MS); }
  function current(quizId, now) {
    var t = now === undefined ? Date.now() : now;
    var index = windowIndex(t);
    return { code: codeFor(quizId, index), index: index, start: windowStart(index), end: windowEnd(index), next: codeFor(quizId, index + 1) };
  }
  function clean(typed) { return String(typed || '').replace(/\s+/g, ''); }
  function permanentFor(quizId) { return PERMANENT_CODES[quizId] || ''; }
  function isPermanent(quizId, typed) { var code = permanentFor(quizId); return !!code && clean(typed) === code; }
  /* Returns the window index the code belongs to (the current one for a permanent code), or -1 if it is not valid right now. */
  function check(quizId, typed, now) {
    var t = now === undefined ? Date.now() : now;
    var value = clean(typed);
    var index = windowIndex(t);
    if (isPermanent(quizId, value)) return index;
    if (value === codeFor(quizId, index)) return index;
    if (t - index * WINDOW_MS < GRACE_MS && value === codeFor(quizId, index - 1)) return index - 1;
    return -1;
  }
  function checkPin(typed) { return String(typed || '').trim() === TEACHER_PIN; }

  window.MRDQuizCode = { current: current, check: check, checkPin: checkPin, isPermanent: isPermanent, permanentFor: permanentFor, windowStart: windowStart, windowEnd: windowEnd, WINDOW_MS: WINDOW_MS, fixed: !!FIXED_CODE };
}());
