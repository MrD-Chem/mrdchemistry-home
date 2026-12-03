/* Teacher page: shows each quiz's current rotating code after the PIN. */
(function () {
  'use strict';
  var pinPanel = document.getElementById('pin-panel');
  var codePanel = document.getElementById('code-panel');
  var pinInput = document.getElementById('pin');
  var pinError = document.getElementById('pin-error');
  var timer = 0;

  function timeText(date) { return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
  function update() {
    var now = Date.now();
    var info = null;
    document.querySelectorAll('[data-quiz-card]').forEach(function (card) {
      info = window.MRDQuizCode.current(card.getAttribute('data-quiz-card'), now);
      card.querySelector('[data-code]').textContent = info.code;
      card.querySelector('[data-next]').textContent = info.next;
      var perm = window.MRDQuizCode.permanentFor ? window.MRDQuizCode.permanentFor(card.getAttribute('data-quiz-card')) : '';
      var permRow = card.querySelector('[data-permanent-row]');
      card.querySelector('[data-permanent]').textContent = perm;
      permRow.hidden = !perm;
    });
    if (!info) return;
    if (window.MRDQuizCode.fixed) {
      document.getElementById('code-window').textContent = 'These codes don’t change (every quiz uses the same one). To make them rotate every 30 minutes again, set FIXED_CODE to \'\' in quiz-code.js.';
      document.querySelectorAll('[data-rotating]').forEach(function (node) { node.hidden = true; });
      return;
    }
    document.getElementById('code-window').textContent = 'Good from ' + timeText(info.start) + ' to ' + timeText(info.end) + '. Next codes start at ' + timeText(info.end) + '.';
    var left = Math.max(0, Math.ceil((info.end.getTime() - now) / 1000));
    document.getElementById('code-countdown').textContent = 'Changes in ' + Math.floor(left / 60) + ' min ' + String(left % 60).padStart(2, '0') + ' s';
  }
  function start() {
    stop();
    update();
    timer = window.setInterval(update, 1000);
  }
  function stop() { if (timer) { window.clearInterval(timer); timer = 0; } }

  document.getElementById('pin-form').addEventListener('submit', function (event) {
    event.preventDefault();
    if (!window.MRDQuizCode || !window.MRDQuizCode.checkPin(pinInput.value)) {
      pinError.textContent = 'That PIN didn’t work.';
      pinError.hidden = false;
      pinInput.select();
      return;
    }
    pinError.hidden = true;
    pinInput.value = '';
    pinPanel.hidden = true;
    codePanel.hidden = false;
    start();
  });
  document.getElementById('hide-code').addEventListener('click', function () {
    stop();
    codePanel.hidden = true;
    pinPanel.hidden = false;
    pinInput.focus();
  });
  /* Don't leave the clock ticking in a background tab. */
  document.addEventListener('visibilitychange', function () {
    if (codePanel.hidden) return;
    if (document.hidden) stop(); else start();
  });
}());
