/* Teacher page: shows the current rotating quiz code after the PIN. */
(function () {
  'use strict';
  var quizId = document.body.getAttribute('data-quiz');
  var pinPanel = document.getElementById('pin-panel');
  var codePanel = document.getElementById('code-panel');
  var pinInput = document.getElementById('pin');
  var pinError = document.getElementById('pin-error');
  var timer = 0;

  function timeText(date) { return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
  function update() {
    var now = Date.now();
    var info = window.MRDQuizCode.current(quizId, now);
    document.getElementById('code').textContent = info.code;
    if (window.MRDQuizCode.fixed) {
      document.getElementById('code-window').textContent = 'This code doesn’t change. To make it rotate every 30 minutes again, set FIXED_CODE to \'\' in quiz-code.js.';
      document.querySelectorAll('[data-rotating]').forEach(function (node) { node.hidden = true; });
      return;
    }
    document.getElementById('code-window').textContent = 'Good from ' + timeText(info.start) + ' to ' + timeText(info.end);
    var left = Math.max(0, Math.ceil((info.end.getTime() - now) / 1000));
    document.getElementById('code-countdown').textContent = 'Changes in ' + Math.floor(left / 60) + ' min ' + String(left % 60).padStart(2, '0') + ' s';
    document.getElementById('next-code').textContent = info.next;
    document.getElementById('next-window').textContent = '(starts at ' + timeText(info.end) + ')';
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
