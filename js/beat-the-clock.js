/* DUGOUTLAB: BEAT THE CLOCK
   One team number, never a kid's number. No names are asked for or stored.
   Runs are only kept until the average is worked out for the day. Saved days (dl_clock_v1) hold the date, base distance, average and how many runs. */
(function () {
  var K = window.BoardKit, KEY = 'dl_clock_v1', RUNS = 'dl_clock_now';
  function $(id) { return document.getElementById(id); }
  var S = Object.assign({ base: 60, days: [] }, K.load(KEY, {})), now = K.load(RUNS, null), tab = 'run', from = 0, raf = 0, note = '', B = { d: 0, c: 0, slow: 0, on: false }, ac = null, timer = 0;
  if (!now || now.date !== K.today()) now = { date: K.today(), runs: [] };
  function keep() { K.store(KEY, S); K.store(RUNS, now); }
  function avg() { return now.runs.length ? now.runs.reduce(function (a, b) { return a + b; }, 0) / now.runs.length : 0; }
  function lastDay() { return S.days.filter(function (d) { return d.base === S.base; })[0]; }
  function target() { var a = now.runs.length ? avg() : lastDay() ? lastDay().avg : 0; return a ? a + B.slow : 0; }

  function runTab() {
    var a = avg(), n = now.runs.length;
    var h = '<div class="bd-line" style="margin:0 0 16px"><label class="bd-label" for="bc-base">Bases</label><div class="field"><select id="bc-base" style="min-height:48px;padding:8px 14px">' + [45, 50, 60, 65, 70, 80, 90].map(function (x) { return '<option value="' + x + '"' + (x === S.base ? ' selected' : '') + '>' + x + ' feet</option>'; }).join('') + '</select></div></div>';
    h += '<div class="bc-box on-dark"><p>' + (n ? 'Team average, ' + n + (n === 1 ? ' run' : ' runs') : 'Team average') + '</p><div class="bc-num" id="bc-avg">' + (n ? a.toFixed(2) : '0.00') + '</div><p>seconds, home to first</p></div>';
    h += '<button type="button" class="btn btn-primary bc-tap" id="bc-go">Start</button><p class="bd-say" id="bc-note" role="status">' + (note || 'Tap when the bat hits the ball. Tap again when the runner touches first.') + '</p>';
    if (n) h += '<div class="bd-acts"><button type="button" class="btn btn-secondary" data-act="undo">Undo last run</button><button type="button" class="btn btn-secondary" data-act="save">Save today</button></div>';
    h += '<div class="bd-sec card"><h2 class="bd-h">How to run it</h2><ol style="margin-left:20px"><li>Half the team hits a soft toss and runs through first. Helmets on.</li><li>The other half plays defense and throws to a coach at first. Use a soft ball.</li><li>Everyone runs twice, then switch.</li><li>Say the team number out loud. Never say who was fastest or slowest.</li></ol><p class="bd-fine">A thumb on a phone is off by a tenth or two, so small changes don\'t mean much. <a href="articles/white-rabbit.html">Why this game works for us</a></p></div>';
    if (S.days.length) h += '<div class="bd-sec"><h2 class="bd-h">Your Clock so far</h2><ul class="pd-cards">' + S.days.slice(0, 12).map(function (d, i) { return '<li><span><b>' + d.avg.toFixed(2) + '</b> seconds<br><span class="bd-fine">' + K.fmtDate(d.date) + ', ' + d.base + ' feet, ' + d.n + ' runs</span></span><button type="button" class="bd-quiet" data-del="' + i + '" aria-label="Delete ' + K.fmtDate(d.date) + '">Delete</button></li>'; }).join('') + '</ul></div>';
    return h;
  }
  function beatTab() {
    var t = target();
    if (!t) return '<div class="card"><h2 class="bd-h">Time a few runs first</h2><p class="bd-hint">The defense needs a number to beat.</p><button type="button" class="btn btn-primary btn-full" data-tab="run">Time the runs</button></div>';
    return '<div class="bc-box on-dark"><p>' + (now.runs.length ? 'Your team gets to first in' : 'Last time your team got to first in') + (B.slow ? ' (slowed down)' : '') + '</p><div class="bc-num" id="bc-t">' + t.toFixed(2) + '</div><div class="bc-bar"><i id="bc-fill"></i></div></div>'
      + '<button type="button" class="btn btn-primary bc-tap" id="bc-ball">Ball hit</button><p class="bd-say" id="bc-note" role="status">Tap when you hit the ground ball. The beep is the runner touching first. Get the out before it.</p>'
      + '<div class="bd-score">' + [['Defense', B.d], ['The Clock', B.c]].map(function (x) { return '<div><span class="bd-label">' + x[0] + '</span><span class="big">' + x[1] + '</span></div>'; }).join('') + '</div>'
      + '<div class="bd-acts"><button type="button" class="btn btn-secondary" data-act="slow">' + (B.slow ? 'Back to real speed' : 'Slow it down a little') + '</button><button type="button" class="btn btn-secondary" data-act="zero">Start over</button></div>'
      + '<p class="bd-fine">If they never beat it, slow it down once so they feel a win. Turn your sound up.</p>';
  }
  function render() {
    document.querySelectorAll('.bd-tabs [data-tab]').forEach(function (b) { var on = b.getAttribute('data-tab') === tab; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $('app').innerHTML = tab === 'run' ? runTab() : beatTab();
  }
  function beep(f, ms) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); var o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.value = .35; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + ms / 1000); } catch (e) {} if (navigator.vibrate) navigator.vibrate(ms); }

  function tapRun(t) {
    var b = $('bc-go');
    if (!from) { from = t; note = ''; b.textContent = 'Touched first'; $('bc-note').textContent = 'Running.'; (function tick() { if (!from) return; $('bc-avg').textContent = ((performance.now() - from) / 1000).toFixed(1); raf = requestAnimationFrame(tick); })(); return; }
    var s = (t - from) / 1000; from = 0; cancelAnimationFrame(raf);
    if (s < 1.5 || s > 12) note = 'That was ' + s.toFixed(1) + ' seconds, so it looks like a mis-tap. Not counted.';
    else { now.runs.push(Math.round(s * 100) / 100); note = 'Got it. Next runner.'; }
    keep(); render(); $('bc-go').focus({ preventScroll: true });
  }
  function tapBall(t) {
    if (B.on) { clearTimeout(timer); B.on = false; B.d++; cancelAnimationFrame(raf); beep(880, 90); var left = target() - (t - B.at) / 1000; render(); $('bc-note').textContent = 'Out, with ' + Math.max(0, left).toFixed(1) + ' to spare.'; $('bc-ball').focus({ preventScroll: true }); return; }
    B.on = true; B.at = t; beep(660, 40); $('bc-ball').textContent = 'Out!'; $('bc-note').textContent = 'Tap when the throw is caught at first.';
    var T = target() * 1000;
    timer = setTimeout(function () { B.on = false; B.c++; cancelAnimationFrame(raf); beep(320, 450); if (tab !== 'beat') return; render(); $('bc-note').textContent = 'Safe. The runner got there first.'; $('bc-ball').focus({ preventScroll: true }); }, Math.max(0, T - (performance.now() - t)));
    (function tick() { if (!B.on || !$('bc-fill')) return; $('bc-fill').style.width = Math.min(100, (performance.now() - t) / T * 100) + '%'; raf = requestAnimationFrame(tick); })();
  }
  /* Time on the press, not the release: a click fires late. Keyboard still works through click. */
  var pressed = 0;
  $('app').addEventListener('pointerdown', function (ev) { var b = ev.target.closest('#bc-go, #bc-ball'); if (!b || (ev.button && ev.button !== 0)) return; pressed = Date.now(); ev.preventDefault(); (b.id === 'bc-go' ? tapRun : tapBall)(performance.now()); });
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('#main button'); if (!b) return; var a = b.getAttribute('data-act'), x;
    if (b.id === 'bc-go' || b.id === 'bc-ball') { if (Date.now() - pressed > 700) (b.id === 'bc-go' ? tapRun : tapBall)(performance.now()); return; }
    if (Date.now() - pressed < 350) return; /* the tail of a press that redrew the screen */
    if ((x = b.getAttribute('data-tab'))) { if (B.on) { clearTimeout(timer); B.on = false; } from = 0; note = ''; tab = x; render(); return; }
    if ((x = b.getAttribute('data-del')) != null) S.days.splice(+x, 1);
    else if (a === 'undo') { now.runs.pop(); from = 0; note = 'Taken back.'; }
    else if (a === 'save') { S.days = S.days.filter(function (d) { return !(d.date === now.date && d.base === S.base); }); S.days.unshift({ date: now.date, base: S.base, avg: Math.round(avg() * 100) / 100, n: now.runs.length }); S.days = S.days.slice(0, 60); note = 'Saved. Tell the team: the Clock today is ' + avg().toFixed(2) + '.'; }
    else if (a === 'slow') B.slow = B.slow ? 0 : 0.5;
    else if (a === 'zero') { B.d = 0; B.c = 0; }
    else return;
    keep(); render();
  });
  document.addEventListener('change', function (ev) { if (ev.target.id === 'bc-base') { S.base = +ev.target.value; if (now.runs.length) { now.runs = []; note = 'New distance, so the runs start over.'; } keep(); render(); } });
  render();
})();
