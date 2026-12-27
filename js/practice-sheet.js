/* DUGOUTLAB: PRACTICE SHEET
   One landscape page: timed schedule on the left, two scrimmage teams with batting orders and a rotation on the right.
   Then a scorekeeper for the scrimmage, where every inning is its own game. All on this phone (dl_sheet_v1). */
(function () {
  var E = window.GameEngine, K = window.BoardKit, esc = K.esc, KEY = 'dl_sheet_v1';
  function $(id) { return document.getElementById(id); }
  var PLANS = {
    60: [['Fun opener', 10], ['Short throwing', 5], ['Run through the bag', 10], ['Scrimmage', 30], ['Huddle', 5]],
    75: [['Fun opener', 10], ['Short throwing', 5], ['Run through the bag', 10], ['Stations', 15], ['Scrimmage', 30], ['Huddle', 5]],
    90: [['Fun opener', 10], ['Short throwing', 5], ['Run through the bag', 10], ['Stations', 20], ['Scrimmage', 40], ['Huddle', 5]],
    120: [['Fun opener', 10], ['Short throwing', 5], ['Run through the bag', 10], ['Stations', 30], ['Scrimmage', 50], ['Last game', 10], ['Huddle', 5]]
  };
  /* One coach's scrimmage rules, tuned by feel. Same idea as the Stress Dial note. */
  var DIAL = {
    easy: ['A coach pitches from the first pitch.', 'Four batters, then switch.'],
    normal: ['A kid throws two or three pitches, then a coach finishes the at-bat. Strikes carry over. Nobody walks.', 'Three outs or six batters, then switch.', 'Hitters: one extra point for a ball in play off a kid. Fielders: one for a first-pitch strike.'],
    hard: ['A ball past the catcher scores two.', 'Take a first-pitch strike and your at-bat is over.']
  };
  var COACH = { easy: ['Tees or soft toss.', 'Four batters, then switch.'], normal: ['A coach pitches. Nobody walks.', 'Three outs or six batters, then switch.', 'Fielders: one extra point for a clean out at first.'], hard: ['Start every inning with a runner on first.'] };

  DIAL.hard = DIAL.normal.concat(DIAL.hard); COACH.hard = COACH.normal.concat(COACH.hard);

  function blank() { return { team: '', names: [], out: {}, level: {}, a: [], b: [], na: 'Green', nb: 'Gold', inn: 4, pitch: 'kids', catcher: 'yes', len: '60', plan: PLANS[60].map(function (x) { return x.slice(); }), start: '', made: null }; }
  var S = Object.assign(blank(), K.load(KEY, {})), sample = false, before = null, tab = 'sheet';
  function save() { if (!sample) K.store(KEY, S); }
  function here() { return S.names.filter(function (n) { return !S.out[n]; }); }
  function opts() { return { coachPitch: S.pitch === 'coach', noCatcher: S.catcher === 'no' }; }

  function sync() {
    var h = here();
    S.a = S.a.filter(function (n) { return h.indexOf(n) >= 0; }); S.b = S.b.filter(function (n) { return h.indexOf(n) >= 0 && S.a.indexOf(n) < 0; });
    h.forEach(function (n) { if (S.a.indexOf(n) < 0 && S.b.indexOf(n) < 0) (S.a.length <= S.b.length ? S.a : S.b).push(n); });
  }
  function mixTeams() { var t = E.evenTeams(here().map(function (n) { return { id: n, level: S.level[n] || 2 }; })); S.a = t[0].map(function (k) { return k.id; }); S.b = t[1].map(function (k) { return k.id; }); }
  function clock(m) {
    if (!S.start) return Math.floor(m / 60) + ':' + (m % 60 < 10 ? '0' : '') + (m % 60);
    var p = S.start.split(':'), t = (+p[0]) * 60 + (+p[1]) + m, h = Math.floor(t / 60) % 24; return ((h + 11) % 12 + 1) + ':' + (t % 60 < 10 ? '0' : '') + (t % 60);
  }
  function total() { return S.plan.reduce(function (n, x) { return n + (+x[1] || 0); }, 0); }
  function savedPractice() { var a = K.load('dl_practices_v1', []); return a && a.length ? a[0] : null; }

  function renderPlan() {
    $('ps-plan').innerHTML = S.plan.map(function (x, i) {
      return '<li><input type="text" maxlength="60" value="' + esc(x[0]) + '" data-pn="' + i + '" aria-label="Block ' + (i + 1) + '" placeholder="What are you doing?"><input type="number" inputmode="numeric" min="1" max="120" value="' + esc(x[1]) + '" data-pm="' + i + '" aria-label="Minutes for block ' + (i + 1) + '"><button type="button" class="x-btn" data-px="' + i + '" aria-label="Remove block ' + (i + 1) + '">&#x2715;</button></li>';
    }).join('');
    totalLine();
  }
  function totalLine() { $('ps-total').textContent = total() + ' minutes' + (S.start ? ', done at ' + clock(total()) : '') + '.'; }
  function render() {
    sync(); var h = here();
    $('ps-here').hidden = !S.names.length; $('ps-count').textContent = h.length + (h.length === 1 ? ' kid' : ' kids') + ' here';
    $('ps-chips').innerHTML = S.names.map(function (n, i) { return K.chip(n, !S.out[n], 'data-here="' + i + '"', 0, S.out[n] ? 'out' : ''); }).join('');
    $('ps-teams').innerHTML = [['a', 'na'], ['b', 'nb']].map(function (t) {
      return '<div class="field"><input type="text" maxlength="16" value="' + esc(S[t[1]]) + '" data-tn="' + t[1] + '" aria-label="Team name"><div class="bd-chips">' + S[t[0]].map(function (n) { return K.chip(n, false, 'data-go="' + esc(n) + '" aria-label="' + esc(n) + ', move to the other team"'); }).join('') + '</div></div>';
    }).join('');
    $('ps-teamhint').textContent = h.length ? 'Tap a name to send them to the other side.' : 'Add names first.';
    $('ps-lv').hidden = !h.length;
    $('ps-levels').innerHTML = h.map(function (n) { return K.chip(n, true, 'data-lv="' + esc(n) + '"', S.level[n] || 2); }).join('');
    $('ps-inn').textContent = S.inn; K.segs($('setup'), S);
    var r = E.ring(Math.max(S.a.length, S.b.length) || 6, opts());
    $('ps-ring').textContent = 'Everyone moves one spot each inning: ' + r.filter(function (x) { return x !== 'sit'; }).join(', ') + '.' + (S.catcher === 'no' ? ' Set a bucket behind the plate as the strike zone.' : '');
    $('ps-savedrow').hidden = !savedPractice();
    renderPlan(); save();
  }
  function setNames(l, keep) { S.names = l; if (!keep) $('ps-names').value = l.join('\n'); render(); }
  function fill() { $('ps-team').value = S.team; $('ps-names').value = S.names.join('\n'); $('ps-start').value = S.start; }

  function useSaved() {
    var p = savedPractice(); if (!p) return;
    var LABEL = { arr: 'Arrival', sta: 'Skill stations', fix: 'One focused fix', ssg: 'Small-sided and live', clo: 'The closer' };
    function go() {
      var ix = typeof DRILL_INDEX !== 'undefined' ? DRILL_INDEX : {}; /* global from js/drills-data.js */
      S.plan = (p.blocks || []).map(function (b) { var n = (b.ids || []).map(function (id) { return ix[id] && ix[id].name; }).filter(Boolean); return [n.length ? n.join(' and ').slice(0, 60) : LABEL[b.key] || 'Block', b.min || 10]; });
      S.len = ''; render();
    }
    if (typeof DRILL_INDEX !== 'undefined') { go(); return; }
    var a = document.createElement('script'); a.src = 'js/drills-data.js'; a.onload = a.onerror = go; document.head.appendChild(a);
  }

  function build() {
    sync();
    if (S.a.length < 3 || S.b.length < 3) { $('ps-err').textContent = 'You need at least three kids on each side.'; return; }
    $('ps-err').textContent = ''; S.plan = S.plan.filter(function (x) { return String(x[0]).trim(); });
    S.made = { date: K.today(), t: 0, ga: E.ringGrid(S.a, S.inn, opts()).grid, gb: E.ringGrid(S.b, S.inn, opts()).grid, pa: [], pb: [], dial: 'normal', at: [0, 0] };
    save(); tab = 'sheet'; show(); window.scrollTo(0, 0);
  }

  /* ---- finished sheet and scorekeeper ---- */
  function grid(names, g) {
    var h = '<div class="bd-scroll"><table class="bd-grid"><thead><tr><th class="nm">Bats</th>'; for (var t = 0; t < S.inn; t++) h += '<th>' + (t + 1) + '</th>'; h += '</tr></thead><tbody>';
    names.forEach(function (n, i) { h += '<tr><td class="nm">' + (i + 1) + '. ' + esc(n) + '</td>' + g.map(function (r) { return '<td class="' + (r[n] === 'sit' ? 'off' : '') + '" style="height:40px">' + r[n] + '</td>'; }).join('') + '</tr>'; });
    return h + '</tbody></table></div>';
  }
  function sheetTab() {
    var m = 0, M = S.made, h = '<button type="button" class="btn btn-primary btn-full" data-act="print">Print the sheet ' + K.ARROW + '</button><p class="bd-fine">Prints sideways on one page. Fold it down the middle.</p>';
    h += '<div class="bd-sec"><h2 class="bd-h">Schedule</h2><ol class="bd-sched">' + S.plan.map(function (x) { var c = clock(m); m += +x[1] || 0; return '<li><span>' + c + '</span><b>' + esc(x[0]) + '</b><i>' + esc(x[1]) + ' min</i></li>'; }).join('') + '</ol></div>';
    h += '<div class="bd-sec"><h2 class="bd-h">' + esc(S.na) + '</h2>' + grid(S.a, M.ga) + '</div><div class="bd-sec"><h2 class="bd-h">' + esc(S.nb) + '</h2>' + grid(S.b, M.gb) + '</div>';
    return h;
  }
  function wins() { var M = S.made, a = 0, b = 0, done = Math.floor(M.t / 2); for (var i = 0; i < done; i++) { var x = M.pa[i] || 0, y = M.pb[i] || 0; if (x > y) a++; else if (y > x) b++; } return [a, b]; }
  function scoreTab() {
    var M = S.made, w = wins(), inn = Math.floor(M.t / 2), over = inn >= S.inn;
    var h = '<div class="bd-score">' + [[S.na, w[0]], [S.nb, w[1]]].map(function (x) { return '<div><span class="bd-label">' + esc(x[0]) + '</span><span class="big">' + x[1] + '</span><span class="bd-fine">' + (x[1] === 1 ? 'inning won' : 'innings won') + '</span></div>'; }).join('') + '</div>';
    if (over) return h + '<p class="bd-say">' + (w[0] === w[1] ? 'It ends even. One more inning?' : esc(w[0] > w[1] ? S.na : S.nb) + ' won the most innings.') + '</p><div class="bd-acts"><button type="button" class="btn btn-secondary" data-act="back">Back one</button><button type="button" class="btn btn-secondary" data-act="again">Start the score over</button></div>';
    var aHits = M.t % 2 === 0, fld = aHits ? S.b : S.a, g = (aHits ? M.gb : M.ga)[inn], hit = aHits ? S.a : S.b, side = aHits ? 0 : 1, up = M.at[side] % hit.length;
    var spots = {}, rest = []; fld.forEach(function (n) { if (g[n] === 'sit') rest.push(n); else spots[g[n]] = n; });
    h += '<div class="bd-sec" style="margin-top:20px"><p class="bd-label">Inning ' + (inn + 1) + ' of ' + S.inn + '</p><h2 class="bd-h">' + esc(aHits ? S.na : S.nb) + ' hits, ' + esc(aHits ? S.nb : S.na) + ' in the field</h2><p class="bd-hint">Up: ' + esc(hit[up]) + '. On deck: ' + esc(hit[(up + 1) % hit.length]) + '.</p></div>';
    h += '<div class="bd-field on-dark">' + K.LINES + Object.keys(spots).map(function (s) { return '<div class="bd-spot" style="left:' + K.XY[s][0] + '%;top:' + K.XY[s][1] + '%;cursor:default"><i>' + s + '</i><b>' + esc(spots[s]) + '</b></div>'; }).join('') + (S.pitch === 'coach' ? '<div class="bd-spot open" style="left:50%;top:59%;cursor:default"><i>P</i><b>Coach</b></div>' : '') + '</div>';
    if (rest.length) h += '<p class="bd-fine">Waiting: ' + esc(K.list(rest)) + '. Give them a job: chase balls, call the play.</p>';
    h += '<div class="bd-sec" style="margin-top:20px"><h2 class="bd-h">Points this inning</h2><div class="bd-score" style="margin-top:10px">' + [['pa', S.na], ['pb', S.nb]].map(function (x) { return '<div><span class="bd-label">' + esc(x[1]) + '</span><span class="big" aria-live="polite">' + (M[x[0]][inn] || 0) + '</span><div class="ctl"><button type="button" class="bd-rnd" data-pt="' + x[0] + '" data-by="-1" aria-label="Take a point off ' + esc(x[1]) + '">&minus;</button><button type="button" class="bd-rnd" data-pt="' + x[0] + '" data-by="1" aria-label="Add a point for ' + esc(x[1]) + '">+</button></div></div>'; }).join('') + '</div></div>';
    h += '<div class="bd-acts"><button type="button" class="btn btn-secondary" data-act="batter">Next batter</button></div><div class="bd-acts"><button type="button" class="btn btn-primary" data-act="next" style="flex-basis:100%">' + (aHits ? 'Switch sides' : inn + 1 >= S.inn ? 'Finish' : 'Next inning') + ' ' + K.ARROW + '</button></div>' + (M.t ? '<button type="button" class="bd-quiet" data-act="back">Back one</button>' : '');
    h += '<div class="bd-sec"><h2 class="bd-h">Turn the dial</h2><p class="bd-hint">Too easy or too hard? Change the rules and don\'t say why.</p><div class="dl-tabs bd-tabs">' + [['easy', 'Easier'], ['normal', 'Normal'], ['hard', 'Harder']].map(function (d) { return '<button type="button" class="' + (M.dial === d[0] ? 'on' : '') + '" aria-pressed="' + (M.dial === d[0]) + '" data-dial="' + d[0] + '">' + d[1] + '</button>'; }).join('') + '</div><ul class="bd-flags" style="margin-top:0">' + (S.pitch === 'coach' ? COACH : DIAL)[M.dial].map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul><p class="bd-fine">One coach\'s rules, not research. Your league\'s pitch count still applies. <a href="articles/stress-dial.html">Why we use a dial</a></p></div>';
    h += '<details class="bd-set"><summary>Keep it moving</summary><ul class="bd-flags"><li>Start every count at 1 ball, 1 strike.</li><li>The next catcher bats first, so they have time to gear up.</li><li>Three warm-up pitches, then play.</li></ul></details>';
    return h;
  }
  function live() {
    $('live').innerHTML = '<div class="bd-top"><div><p>' + esc(K.fmtDate(S.made.date)) + '</p><h1>' + esc(S.team || 'Practice') + '</h1></div><button type="button" class="btn btn-secondary btn-sm" data-act="edit">' + (sample ? 'Use my team' : 'Change it') + '</button></div><div class="dl-tabs bd-tabs">' + [['sheet', 'The sheet'], ['score', 'Run the scrimmage']].map(function (x) { return '<button type="button" class="' + (tab === x[0] ? 'on' : '') + '" aria-pressed="' + (tab === x[0]) + '" data-tab="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' + (tab === 'sheet' ? sheetTab() : scoreTab());
  }
  function show() { var on = !!S.made; $('setup').hidden = on; $('ps-hero').hidden = on; $('live').hidden = !on; $('main').classList.toggle('live', on); if (on) live(); else { fill(); render(); } }

  function printIt() {
    var M = S.made, m = 0, out = S.names.filter(function (n) { return S.out[n]; });
    function team(nm, names, g) { return '<h3>' + esc(nm) + '</h3><table><tr><th class="n">#</th><th class="l w">Bats</th>' + g.map(function (_, i) { return '<th>' + (i + 1) + '</th>'; }).join('') + '</tr>' + names.map(function (n, i) { return '<tr><td>' + (i + 1) + '</td><td class="l">' + esc(n) + '</td>' + g.map(function (r) { return '<td class="' + (r[n] === 'sit' ? 'off' : '') + '">' + r[n] + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>'; }
    var h = '<div class="ps" style="--fs:' + K.fit(Math.max(S.a.length + S.b.length + 8, Math.round(S.plan.length * 1.3) + 10)) + '"><div><h2>' + esc(S.team || 'Practice') + '</h2><p class="sm">' + esc(K.fmtDate(M.date)) + ', ' + total() + ' minutes</p><table>' + S.plan.map(function (x) { var c = clock(m); m += +x[1] || 0; return '<tr><td style="width:3.6em;font-weight:700">' + c + '</td><td style="text-align:left;padding:6pt">' + esc(x[0]) + '</td><td style="width:64pt;white-space:nowrap">' + esc(x[1]) + ' min</td></tr>'; }).join('') + '</table>'
      + (out.length ? '<p style="margin-top:8pt"><b>Out today:</b> ' + esc(out.join(', ')) + '</p>' : '') + '<h3>Scrimmage rules</h3><ul>' + (S.pitch === 'coach' ? COACH : DIAL).normal.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '<li>Each inning is its own game. Most innings won, wins.</li></ul></div><div>'
      + team(S.na, S.a, M.ga) + team(S.nb, S.b, M.gb) + '<h3>Who won the inning</h3><table class="blank"><tr>' + M.ga.map(function (_, i) { return '<th>' + (i + 1) + '</th>'; }).join('') + '</tr><tr>' + M.ga.map(function () { return '<td></td>'; }).join('') + '</tr></table></div></div>';
    K.print(h);
  }

  $('setup').addEventListener('click', function (ev) {
    var b = ev.target.closest('button'), x; if (!b) return;
    if ((x = b.getAttribute('data-here')) != null) { var n = S.names[+x]; if (S.out[n]) delete S.out[n]; else S.out[n] = 1; render(); }
    else if ((x = b.getAttribute('data-go'))) { var f = S.a.indexOf(x) >= 0 ? 'a' : 'b', t = f === 'a' ? 'b' : 'a'; S[f].splice(S[f].indexOf(x), 1); S[t].push(x); render(); }
    else if ((x = b.getAttribute('data-lv'))) { S.level[x] = (S.level[x] || 2) % 3 + 1; mixTeams(); render(); }
    else if ((x = b.getAttribute('data-inn'))) { S.inn = Math.max(2, Math.min(7, S.inn + (+x))); render(); }
    else if (b.parentNode.hasAttribute('data-seg')) { var k = b.parentNode.getAttribute('data-seg'); S[k] = b.getAttribute('data-v'); if (k === 'len') S.plan = PLANS[S.len].map(function (y) { return y.slice(); }); render(); }
    else if ((x = b.getAttribute('data-px')) != null) { S.plan.splice(+x, 1); renderPlan(); save(); }
    else if (b.id === 'ps-add') { S.plan.push(['', 10]); renderPlan(); save(); $('ps-plan').lastChild.querySelector('input').focus(); }
    else if (b.id === 'ps-mix') { mixTeams(); render(); }
    else if (b.id === 'ps-saved') useSaved();
    else if (b.id === 'ps-build') build();
    else if (b.id === 'ps-demo') { before = JSON.parse(JSON.stringify(S)); sample = true; S = blank(); S.team = 'Sample team'; S.names = ['Sam', 'Maya', 'Theo', 'Nora', 'Eli', 'Ivy', 'Owen', 'Ruby', 'Max', 'Lena', 'Kai', 'Zoe']; mixTeams(); build(); }
  });
  $('setup').addEventListener('input', function (ev) {
    var e = ev.target, x;
    if (e.id === 'ps-names') setNames(K.readNames(e.value), true);
    else if (e.id === 'ps-team') S.team = e.value.trim();
    else if (e.id === 'ps-start') { S.start = e.value; totalLine(); }
    else if ((x = e.getAttribute('data-tn'))) S[x] = e.value.trim() || (x === 'na' ? 'Green' : 'Gold');
    else if ((x = e.getAttribute('data-pn')) != null) S.plan[+x][0] = e.value;
    else if ((x = e.getAttribute('data-pm')) != null) { S.plan[+x][1] = Math.max(0, Math.min(240, parseInt(e.value, 10) || 0)); totalLine(); }
    save();
  });
  $('live').addEventListener('click', function (ev) {
    var b = ev.target.closest('button'), x, M = S.made; if (!b) return; var a = b.getAttribute('data-act');
    if ((x = b.getAttribute('data-tab'))) tab = x;
    else if ((x = b.getAttribute('data-dial'))) M.dial = x;
    else if ((x = b.getAttribute('data-pt'))) { var i = Math.floor(M.t / 2); M[x][i] = Math.max(0, (M[x][i] || 0) + (+b.getAttribute('data-by'))); }
    else if (a === 'batter') M.at[M.t % 2]++;
    else if (a === 'next') { M.t++; window.scrollTo(0, 0); }
    else if (a === 'back') M.t--;
    else if (a === 'again') { M.t = 0; M.pa = []; M.pb = []; M.at = [0, 0]; }
    else if (a === 'print') { printIt(); return; }
    else if (a === 'edit') { if (sample) { S = before || blank(); sample = false; } S.made = null; save(); show(); window.scrollTo(0, 0); return; }
    save(); live();
  });
  if (window.RosterImport) RosterImport.mount($('roster-import'), function (names) { setNames(K.readNames(names.join('\n'))); }, { noPaste: true, auto: { key: 'sheet', isEmpty: function () { return !S.names.length; }, onTeamName: function (n) { if (!S.team) { S.team = n; $('ps-team').value = n; save(); } } } });
  show();
})();
