/* DUGOUTLAB: GAME BOARD
   Set up once, then run the game: who is where, who sits, who bats, next inning.
   Everything is on this phone (dl_board_v1). "Save to Lineup History" uses the same record as the other lineup tools.
   The thinking is in js/game-engine.js. */
(function () {
  var E = window.GameEngine, H = window.LineupHistory, KEY = 'dl_board_v1';
  var ALL = ['P', 'C', '1B', '2B', 'SS', '3B', 'LF', 'LC', 'CF', 'RC', 'RF'];
  var FILL = ['P', 'C', '1B', '2B', 'SS', '3B', 'LF', 'RF', 'CF', 'LC', 'RC']; /* short a kid? The last ones stay open */
  function fillOrder(a) { return a.slice().sort(function (x, y) { return FILL.indexOf(x) - FILL.indexOf(y); }); }
  var F9 = ['P', 'C', '1B', '2B', 'SS', '3B', 'LF', 'CF', 'RF'], F10 = ['P', 'C', '1B', '2B', 'SS', '3B', 'LF', 'LC', 'RC', 'RF'];
  var RULES = [
    ['noDoubleSit', 'Nobody sits two innings in a row', ''],
    ['sitOnce', 'Everyone sits once before anyone sits twice', 'Counted across both games on a two-game day.'],
    ['newSpot', 'A new spot every inning', 'Pitchers and catchers can stay.'],
    ['mix', 'Every kid gets infield and outfield', ''],
    ['notBoth', 'No pitching and catching in the same game', ''],
    ['noReturn', 'A pitcher who comes out stays out', 'For that game.'],
    ['loosen', 'The next pitcher sits the inning before', 'So they can get loose. Only when you have extra kids.']
  ];
  var K = window.BoardKit, esc = K.esc, chip = K.chip, readNames = K.readNames, list = K.list, XY = K.XY, LINES = K.LINES, ARROW = K.ARROW;
  function $(id) { return document.getElementById(id); }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }

  function blank() {
    return { setup: { team: '', names: [], out: {}, inn: 6, games: '1', field: '9', spots: F9.slice(), move: 'all', bat: 'list', pitchFor: '1', catchFor: '1', p: [], c: [], rules: copy(E.DEFAULT_RULES) }, game: null };
  }
  var S = blank(), undo = [], tab = 'field', pick = null, say = '', sample = false;
  try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.setup) { S = d; S.setup = Object.assign(blank().setup, d.setup); S.setup.rules = Object.assign(copy(E.DEFAULT_RULES), d.setup.rules); } } catch (e) {}
  function save() { if (sample) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* ---------------- Set up ---------------- */
  function hereNames() { return S.setup.names.filter(function (n) { return !S.setup.out[n]; }); }
  function history() { try { return H ? H.stats(H.list()) : { kids: [] }; } catch (e) { return { kids: [] }; } }
  function pastMap() { var m = {}; history().kids.forEach(function (k) { m[k.name.toLowerCase()] = { off: k.off, innings: k.innings, pos: k.pos, bat: k.batGames ? k.batSum / k.batGames : null }; }); return m; }

  function renderSetup() {
    var s = S.setup, here = hereNames();
    s.p = s.p.filter(function (n) { return here.indexOf(n) >= 0; }); s.c = s.c.filter(function (n) { return here.indexOf(n) >= 0; });
    $('gb-here').hidden = !s.names.length;
    $('gb-count').textContent = here.length + (here.length === 1 ? ' kid' : ' kids') + ' here';
    $('gb-chips').innerHTML = s.names.map(function (n, i) { return chip(n, !s.out[n], 'data-here="' + i + '"', 0, s.out[n] ? 'out' : ''); }).join('');
    $('gb-inn').textContent = s.inn; $('l-inn').textContent = s.games === '2' ? 'Innings each game' : 'Innings';
    K.segs($('setup'), s);
    $('gb-spots').hidden = s.field !== 'x';
    $('gb-spots').innerHTML = ALL.map(function (x) { return chip(x, s.spots.indexOf(x) >= 0, 'data-spot="' + x + '"'); }).join('');
    var bench = here.length - s.spots.length;
    $('gb-fieldnote').textContent = !here.length ? (s.field === '10' ? 'Four outfielders.' : 'Three outfielders.') : bench > 0 ? bench + (bench === 1 ? ' kid sits' : ' kids sit') + ' each inning.' : bench < 0 ? 'You are ' + (-bench) + ' short, so ' + list(fillOrder(s.spots).slice(bench)) + (bench === -1 ? ' stays open.' : ' stay open.') : 'Nobody sits.';
    $('gb-movenote').textContent = s.move === 'side' ? 'Each kid stays on the right or left side for a game, then flips in game two. Fewer new places to learn.' : 'Each kid moves around the whole field.';
    var past = pastMap(), known = here.filter(function (n) { return past[n.toLowerCase()] && past[n.toLowerCase()].bat; }).length;
    $('gb-batnote').textContent = s.bat === 'even' ? (known ? 'Kids who have hit low in your saved games go first today.' : 'Save games to Lineup History and kids who hit low go first. Until then this shuffles.') : s.bat === 'mix' ? 'Drawn from a hat.' : 'Same order as your list.';
    ['p', 'c'].forEach(function (w) { $('gb-' + w).innerHTML = here.map(function (n) { var i = s[w].indexOf(n); return chip(n, i >= 0, 'data-' + w + '="' + esc(n) + '"', i >= 0 ? i + 1 : 0); }).join(''); });
    $('gb-rules').innerHTML = RULES.map(function (r) { return '<label class="bd-tick"><input type="checkbox" data-rule="' + r[0] + '"' + (s.rules[r[0]] ? ' checked' : '') + '><div>' + r[1] + (r[2] ? '<span>' + r[2] + '</span>' : '') + '</div></label>'; }).join('');
    save();
  }
  function setNames(list, keepText) { S.setup.names = list; if (!keepText) $('gb-names').value = list.join('\n'); renderSetup(); }

  function build() {
    var s = S.setup, here = hereNames();
    if (here.length < 6) { $('gb-err').textContent = 'Add at least six kids who are here today.'; $('gb-names').focus(); return; }
    if (s.spots.length < 4) { $('gb-err').textContent = 'Pick at least four spots on the field.'; return; }
    $('gb-err').textContent = '';
    var id = {}, kids = here.map(function (n, i) { id[n] = 'k' + i; return { id: 'k' + i, name: n, away: {} }; });
    /* A kid who is out in setup can still show up late. */
    s.names.forEach(function (n) { if (!s.out[n]) return; var k = { id: 'k' + kids.length, name: n, away: {}, late: 1 }; for (var t = 0; t < 30; t++) k.away[t] = 1; id[n] = k.id; kids.push(k); });
    var two = s.games === '2', G = {
      team: s.team, date: today(), kids: kids, spots: ALL.filter(function (x) { return s.spots.indexOf(x) >= 0; }), innings: two ? s.inn * 2 : s.inn, first2: two ? s.inn : -1,
      pitchers: s.p.map(function (n) { return id[n]; }), pitchFor: +s.pitchFor, catchers: s.c.map(function (n) { return id[n]; }), catchFor: +s.catchFor,
      move: s.move, rules: copy(s.rules), grid: [], locks: [], cur: 0, order: [], at: 0, us: [], them: [], lead2: null, saved: {}
    };
    /* Outfield empties before the infield when a team is short. */
    G.spots = fillOrder(G.spots);
    G.side = E.splitSides({ kids: kids, spots: G.spots });
    var past = pastMap(), ids = kids.map(function (k) { return k.id; });
    if (s.bat !== 'list') {
      var key = {}; kids.forEach(function (k) { var h = past[k.name.toLowerCase()]; key[k.id] = (s.bat === 'even' && h && h.bat ? -h.bat : -5) + Math.random() * (s.bat === 'even' ? .5 : 1); });
      ids.sort(function (a, b) { return key[a] - key[b]; });
    }
    G.order = ids; S.game = G; undo = []; tab = 'field'; pick = null; say = '';
    solveFrom(0); save(); show(); window.scrollTo(0, 0);
  }
  function today() { return H ? H.today() : new Date().toISOString().slice(0, 10); }

  /* ---------------- The game ---------------- */
  function G() { return S.game; }
  function withPast(fn) { var g = G(); g.past = sample ? {} : pastMap(); try { fn(g); } finally { delete g.past; } }
  function solveFrom(t) { withPast(function (g) { if (t < g.innings) E.solve(g, t, 80); }); }
  function name(id) { var k = G().kids.filter(function (x) { return x.id === id; })[0]; return k ? k.name : ''; }
  function mark() { undo.push(JSON.stringify(G())); if (undo.length > 30) undo.shift(); }
  function gameNo(t) { return E.gameOf(G(), t); }
  function innNo(t) { return t - E.gameStart(G(), t) + 1; }
  function gameEnd(t) { var g = G(); return gameNo(t) === 1 && g.first2 > 0 ? g.first2 : g.innings; }
  function at(t, spot) { var r = G().grid[t] || {}; for (var k in r) if (r[k] === spot) return k; return null; }
  function sitters(t) { var r = G().grid[t] || {}; return G().kids.filter(function (k) { return r[k.id] === 'sit'; }).map(function (k) { return k.id; }); }
  function batters() { var g = G(); return g.order.filter(function (id) { var k = g.kids.filter(function (x) { return x.id === id; })[0]; return !(k.away && k.away[g.cur]); }); }
  function title(t) { return G().first2 > 0 ? 'Game ' + gameNo(t) + ', inning ' + innNo(t) : 'Inning ' + innNo(t); }

  function doSwap(t, a, b) {
    var g = G(), row = g.grid[t]; mark();
    var openA = a.charAt(0) === '@', openB = b.charAt(0) === '@';
    withPast(function () {
      if (openA && openB) { undo.pop(); return; }
      if (openA || openB) { var id = openA ? b : a, sp = (openA ? a : b).slice(1); if (t < g.cur) { row[id] = sp; E.solve(g, g.cur + 1); } else E.moveTo(g, t, id, sp); say = name(id) + ' is at ' + sp + ' now.'; }
      else if (t < g.cur) { var x = row[a]; row[a] = row[b]; row[b] = x; if (g.cur + 1 < g.innings) E.solve(g, g.cur + 1); say = 'Fixed ' + title(t).toLowerCase() + '.'; }
      else { E.swap(g, t, a, b); say = 'Swapped ' + name(a) + ' and ' + name(b) + '.' + (t + 1 < g.innings ? ' The innings after this are worked out again.' : ''); }
    });
    pick = null; save(); render();
  }
  function tapKid(t, id) {
    if (!pick || pick.t !== t) { pick = { t: t, id: id }; say = (id.charAt(0) === '@' ? id.slice(1) : name(id)) + ' picked. Now tap who to swap with.'; render(); return; }
    if (pick.id === id) { pick = null; say = ''; render(); return; }
    doSwap(t, pick.id, id);
  }
  function next() {
    var g = G(); if (g.cur + 1 >= g.innings) { finish(); return; }
    mark(); var was = gameNo(g.cur); g.cur++; pick = null; say = '';
    if (gameNo(g.cur) !== was) { g.at2 = g.at; say = 'Game 2. The batting order keeps rolling, so ' + (name(batters()[g.at % batters().length]) || 'the next kid') + ' leads off.'; }
    save(); render(); window.scrollTo(0, 0);
  }
  function shiftAway(from, by) {
    G().kids.forEach(function (k) {
      var a = [], n = {}, t; for (t = 0; t < 40; t++) a.push(!!(k.away && k.away[t]));
      if (by > 0) a.splice(from, 0, a[from - 1]); else a.splice(from, -by);
      a.forEach(function (x, i) { if (x) n[i] = 1; }); k.away = n;
    });
  }
  function addInning() {
    var g = G(), e = gameEnd(g.cur); mark();
    g.grid.splice(e, 0, {}); g.locks.splice(e, 0, {}); g.us.splice(e, 0, 0); g.them.splice(e, 0, 0); shiftAway(e, 1);
    g.innings++; if (g.first2 > 0 && gameNo(g.cur) === 1) g.first2++;
    solveFrom(g.cur + 1); say = 'Added an inning.'; pick = null; save(); render();
  }
  function endGame() {
    var g = G(), e = gameEnd(g.cur), cut = e - g.cur - 1; closeSheet();
    if (cut > 0) {
      mark(); var one = g.first2 > 0 && gameNo(g.cur) === 1;
      [g.grid, g.locks, g.us, g.them].forEach(function (a) { a.splice(g.cur + 1, cut); }); shiftAway(g.cur + 1, -cut);
      g.innings -= cut; if (one) g.first2 -= cut;
      if (g.cur + 1 < g.innings) solveFrom(g.cur + 1);
      save();
    }
    if (g.cur + 1 < g.innings) { next(); if (cut > 0) undo.pop(); } else finish();
  }
  function finish() { say = ''; tab = 'all'; pick = null; render(); var s = $('gb-hist'); if (s) s.scrollIntoView({ block: 'center' }); }

  function toHistory() {
    var g = G(), jobs = [];
    [1, 2].forEach(function (n) {
      if (n === 2 && g.first2 < 0) return;
      var a = n === 1 ? 0 : g.first2, b = Math.min(n === 1 && g.first2 > 0 ? g.first2 : g.innings, g.cur + 1); if (b <= a) return;
      var rows = []; g.order.forEach(function (id) {
        var cells = []; for (var t = a; t < b; t++) cells.push(g.grid[t][id] || 'away');
        if (cells.every(function (c) { return c === 'away'; })) return;
        rows.push({ name: name(id), bat: rows.length + 1, cells: cells });
      });
      jobs.push(H.save({ id: g.saved[n], tool: 'compete', team: g.team || 'My Team', date: g.date, opp: '', innings: b - a, title: 'Game Board' + (g.first2 > 0 ? ', game ' + n : ''),
        rows: rows, players: rows.map(function (r) { return { name: r.name, tier: '2' }; }), config: {} }).then(function (r) { g.saved[n] = r.id; }));
    });
    Promise.all(jobs).then(function () { save(); say = ''; render(); var m = $('gb-saved'); if (m) { m.innerHTML = 'Saved. <a href="lineups.html">See where every kid has played</a>'; m.className = 'hs-msg ok'; } })
      .catch(function (e) { var m = $('gb-saved'); if (m) { m.textContent = e.message; m.className = 'hs-msg err'; } });
  }

  /* ---------------- Screens ---------------- */
  function field(t) {
    var g = G(), row = g.grid[t], h = '<div class="bd-field on-dark">' + LINES;
    g.spots.forEach(function (s) {
      var id = at(t, s), key = id || '@' + s, sel = pick && pick.t === t && pick.id === key;
      h += '<button type="button" class="bd-spot' + (id ? '' : ' open') + (sel ? ' sel' : '') + '" style="left:' + XY[s][0] + '%;top:' + XY[s][1] + '%" data-kid="' + key + '" data-t="' + t + '" aria-pressed="' + !!sel + '"><i>' + s + '</i><b>' + esc(id ? name(id) : 'Open') + '</b></button>';
    });
    return h + '</div>';
  }
  function benchHTML(t) {
    var s = sitters(t);
    return '<div class="bd-bench"><p class="bd-label">' + (s.length ? 'Sitting' : 'Nobody sits this inning') + '</p><div class="bd-chips">' + s.map(function (id) { var sel = pick && pick.t === t && pick.id === id; return '<button type="button" class="bd-seat' + (sel ? ' sel' : '') + '" data-kid="' + id + '" data-t="' + t + '" aria-pressed="' + !!sel + '">' + esc(name(id)) + '</button>'; }).join('') + '</div></div>';
  }
  function flags() {
    var f = []; withPast(function (g) { f = E.checks(g).filter(function (x) { return x.t == null || x.t >= g.cur; }); });
    var open = f.filter(function (x) { return x.msg.indexOf('No one at') === 0; });
    if (open.length > 2) f = [{ msg: 'You are short today, so some spots stay open every inning.' }].concat(f.filter(function (x) { return open.indexOf(x) < 0; }));
    if (!f.length) return '<p class="bd-fine">Sits and spots are even for the rest of the day.</p>';
    return '<ul class="bd-flags">' + f.slice(0, 5).map(function (x) { return '<li>' + esc(x.msg) + '</li>'; }).join('') + (f.length > 5 ? '<li>And ' + (f.length - 5) + ' more.</li>' : '') + '</ul>';
  }
  function fieldTab() {
    var g = G(), t = g.cur, h = field(t) + benchHTML(t) + '<p class="bd-say" role="status">' + esc(say || 'Tap two kids to swap them.') + '</p>';
    var last = t + 1 >= g.innings, over = t + 1 >= gameEnd(t);
    h += '<button type="button" class="btn btn-primary btn-full" data-act="next">' + (last ? 'Finish the game' : over ? 'Start game 2' : 'Next inning') + ' ' + ARROW + '</button>';
    if (!last) {
      var p = at(t + 1, 'P'), c = at(t + 1, 'C'), s = sitters(t + 1).map(name);
      h += '<div class="bd-next"><p class="bd-label">Coming up: ' + title(t + 1).toLowerCase() + '</p>' + (p ? '<p>Pitching: <b>' + esc(name(p)) + '</b></p>' : '') + (c ? '<p>Catching: <b>' + esc(name(c)) + '</b></p>' : '') + (s.length ? '<p>Sitting: <b>' + esc(list(s)) + '</b></p>' : '') + '</div>';
    }
    h += '<div class="bd-acts"><button type="button" class="btn btn-secondary" data-act="undo"' + (undo.length ? '' : ' disabled') + '>Undo</button><button type="button" class="btn btn-secondary" data-act="who">Who is here</button></div>'
      + '<div class="bd-acts"><button type="button" class="btn btn-secondary" data-act="add">Add an inning</button><button type="button" class="btn btn-secondary" data-act="end">End this game</button></div>';
    return h + '<div class="bd-sec"><h2 class="bd-h">Playing time check</h2>' + flags() + '</div>';
  }
  function batTab() {
    var g = G(), b = batters(), i = g.at % b.length, t = g.cur, a = E.gameStart(g, t), e = gameEnd(t);
    function sum(x) { var n = 0; for (var k = a; k < e; k++) n += x[k] || 0; return n; }
    var h = '<p class="bd-label">Up now</p><h2 class="bd-h" style="font-size:2rem;margin-bottom:4px">' + esc(name(b[i])) + '</h2><p class="bd-hint">On deck: ' + esc(name(b[(i + 1) % b.length])) + '. Then ' + esc(name(b[(i + 2) % b.length])) + '.</p>'
      + '<button type="button" class="btn btn-primary btn-full" data-act="batter">Next batter ' + ARROW + '</button>'
      + '<div class="bd-sec"><h2 class="bd-h">Order</h2><p class="bd-hint">Tap a name if they are the one up. Game two picks up where game one stopped.</p><ol class="bd-order">';
    b.forEach(function (id, n) {
      var v = g.grid[t][id];
      h += '<li class="' + (n === i ? 'up' : '') + '"><span class="no">' + (n + 1) + '</span><button type="button" class="nm bd-nm" data-up="' + n + '" style="border:0;background:none;color:inherit;text-align:left;min-height:48px;font:inherit;font-weight:600">' + esc(name(id)) + '<span>' + (v === 'sit' ? 'Sitting this inning' : 'At ' + v + ' this inning') + '</span></button>'
        + '<button type="button" class="mv" data-mv="-1" data-id="' + id + '" aria-label="Move ' + esc(name(id)) + ' up"' + (n ? '' : ' disabled') + '><svg viewBox="0 0 20 20"><path d="M5 12l5-5 5 5"/></svg></button><button type="button" class="mv" data-mv="1" data-id="' + id + '" aria-label="Move ' + esc(name(id)) + ' down"' + (n < b.length - 1 ? '' : ' disabled') + '><svg viewBox="0 0 20 20"><path d="M5 8l5 5 5-5"/></svg></button></li>';
    });
    h += '</ol></div><div class="bd-sec"><h2 class="bd-h">Score</h2><p class="bd-hint">Runs in ' + title(t).toLowerCase() + '.</p><div class="bd-score">';
    [['us', 'Us'], ['them', 'Them']].forEach(function (x) { h += '<div><span class="bd-label">' + x[1] + '</span><span class="big" aria-live="polite">' + sum(g[x[0]]) + '</span><div class="ctl"><button type="button" class="bd-rnd" data-run="' + x[0] + '" data-by="-1" aria-label="Take a run off ' + x[1] + '">&minus;</button><button type="button" class="bd-rnd" data-run="' + x[0] + '" data-by="1" aria-label="Add a run for ' + x[1] + '">+</button></div></div>'; });
    return h + '</div></div>';
  }
  function allTab() {
    var g = G(), T = E.totals(g), h = '<p class="bd-hint">Tap a spot, then another in the same inning, to swap.</p>' + (say ? '<p class="bd-say" role="status">' + esc(say) + '</p>' : '') + '<div class="bd-scroll"><table class="bd-grid"><thead><tr><th class="nm">Kid</th>';
    for (var t = 0; t < g.innings; t++) { if (t === g.first2) h += '<th class="gap"></th>'; h += '<th class="' + (t === g.cur ? 'now' : '') + '">' + innNo(t) + '</th>'; }
    h += '<th>Sat</th></tr></thead><tbody>';
    g.order.forEach(function (id) {
      if (g.grid.every(function (r) { return r[id] == null; })) return;
      h += '<tr><td class="nm">' + esc(name(id)) + '</td>';
      for (var t = 0; t < g.innings; t++) {
        if (t === g.first2) h += '<td class="gap"></td>';
        var v = g.grid[t][id], sel = pick && pick.t === t && pick.id === id;
        h += '<td class="' + (t === g.cur ? 'now ' : t < g.cur ? 'past ' : '') + (v === 'sit' || !v ? 'off' : v === 'P' || v === 'C' ? 'bat' : '') + '">' + (v ? '<button type="button" class="' + (sel ? 'sel' : '') + '" data-kid="' + id + '" data-t="' + t + '" aria-label="' + esc(name(id)) + ', ' + title(t).toLowerCase() + ', ' + (v === 'sit' ? 'sits' : v) + '">' + v + '</button>' : '') + '</td>';
      }
      h += '<td>' + T[id].sits + '</td></tr>';
    });
    h += '</tbody></table></div>' + (g.first2 > 0 ? '<p class="bd-fine">The gap splits game one from game two.</p>' : '');
    h += '<div class="bd-acts"><button type="button" class="btn btn-secondary" data-act="undo"' + (undo.length ? '' : ' disabled') + '>Undo</button><button type="button" class="btn btn-secondary" data-act="mixup">Mix up the rest</button><button type="button" class="btn btn-secondary" data-act="print">Print the sheet</button></div>';
    h += '<div class="bd-sec" id="gb-hist"><h2 class="bd-h">Keep it</h2><p class="bd-hint">Saves the innings played so far. Next game, kids who sat more get on the field first.</p>'
      + (sample ? '<p class="bd-fine">This is a made-up team, so there is nothing to save.</p>' : '<button type="button" class="btn btn-primary btn-full" data-act="hist">Save to Lineup History</button>') + '<p class="hs-msg" id="gb-saved" role="status"></p></div>';
    return h + '<div class="bd-sec"><h2 class="bd-h">Playing time check</h2>' + flags() + '</div>';
  }
  function render() {
    var g = G(), t = g.cur, h = '<div class="bd-top"><div><p>' + esc([g.team, g.first2 > 0 ? 'Game ' + gameNo(t) + ' of 2' : ''].filter(Boolean).join('. ') || 'Game Board') + '</p><h1>Inning ' + innNo(t) + '<span style="font-weight:500;color:var(--ink-soft)"> of ' + (gameEnd(t) - E.gameStart(g, t)) + '</span></h1></div><button type="button" class="btn btn-secondary btn-sm" data-act="dugout">Dugout view</button></div>'
      + '<div class="dl-tabs bd-tabs" role="tablist">' + [['field', 'Field'], ['bat', 'Batting'], ['all', 'Whole game']].map(function (x) { return '<button type="button" role="tab" aria-selected="' + (tab === x[0]) + '" class="' + (tab === x[0] ? 'on' : '') + '" data-tab="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>'
      + (tab === 'field' ? fieldTab() : tab === 'bat' ? batTab() : allTab())
      + '<div class="bd-sec" style="border-top:1px solid var(--rule);padding-top:8px"><button type="button" class="bd-quiet" data-act="new">' + (sample ? 'Set up my own team' : 'Set up a new game') + '</button></div>';
    $('live').innerHTML = h; if (!$('gb-dugout').hidden) dugout();
  }
  function show() {
    var live = !!G(); $('setup').hidden = live; $('gb-hero').hidden = live; $('live').hidden = !live; $('main').classList.toggle('live', live);
    if (live) render(); else renderSetup();
  }

  /* Dugout view: big type, screen stays on */
  var lock = null;
  function dugout() {
    var g = G(), t = g.cur, b = batters(), i = g.at % b.length, d = $('gb-dugout'), s = sitters(t).map(name);
    d.innerHTML = '<div class="hd"><h2>' + title(t) + '</h2><button type="button" class="btn btn-secondary btn-sm" data-act="dclose">Close</button></div><div class="cols"><div><h3>' + (s.length ? 'Sitting' : 'Nobody sits') + '</h3><p class="sit">' + s.map(esc).join('<br>') + '</p><h3 style="margin-top:20px">Batting</h3><p class="sit">' + esc(name(b[i])) + '</p><p>Then ' + esc(name(b[(i + 1) % b.length])) + ', ' + esc(name(b[(i + 2) % b.length])) + '</p></div>'
      + '<div><h3>On the field</h3><div class="on">' + g.spots.map(function (x) { var k = at(t, x); return '<div><i>' + x + '</i><span>' + esc(k ? name(k) : 'Open') + '</span></div>'; }).join('') + '</div></div></div>'
      + '<div class="bd-acts" style="margin-top:0"><button type="button" class="btn btn-secondary" data-act="batter">Next batter</button>' + (t + 1 < g.innings ? '<button type="button" class="btn btn-primary" data-act="next">Next inning ' + ARROW + '</button>' : '') + '</div>';
  }
  function openDugout() { $('gb-dugout').hidden = false; document.body.style.overflow = 'hidden'; dugout(); $('gb-dugout').querySelector('[data-act=dclose]').focus(); if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { lock = l; }).catch(function () {}); }
  function closeDugout() { $('gb-dugout').hidden = true; document.body.style.overflow = ''; if (lock) { lock.release().catch(function () {}); lock = null; } render(); }

  /* Sheets */
  function sheet(head, body) { $('gb-sheet-in').innerHTML = '<div class="modal-header"><h2 class="bd-h" id="gb-sheet-h">' + head + '</h2><button type="button" class="modal-close" data-act="sclose" aria-label="Close">&#x2715;</button></div><div class="modal-body">' + body + '</div>'; $('gb-sheet').classList.add('open'); $('gb-sheet').querySelector('.modal-close').focus(); }
  function closeSheet() { $('gb-sheet').classList.remove('open'); }
  function who() {
    var g = G();
    sheet('Who is here right now', '<p>Changes start with ' + title(g.cur).toLowerCase() + '. The rest of the day is worked out again.</p><ul class="bd-who">' + g.kids.map(function (k) { var gone = k.away && k.away[g.cur]; return '<li><b>' + esc(k.name) + '</b><button type="button" class="btn btn-secondary btn-sm" data-here2="' + k.id + '">' + (gone ? 'Here now' : 'Went home') + '</button></li>'; }).join('') + '</ul>');
  }

  /* One landscape sheet that folds in half */
  function printSheet() {
    var g = G(), h = '';
    function table(a, b) {
      var s = '<table><tr><th class="n">#</th><th class="l w">Batting</th>'; for (var t = a; t < b; t++) s += '<th>' + (t - a + 1) + '</th>'; s += '</tr>';
      var n = 0;
      g.order.forEach(function (id) { var row = ''; for (var t = a; t < b; t++) { var v = g.grid[t][id]; row += '<td class="' + (v === 'P' || v === 'C' ? 'pc' : v === 'sit' ? 'off' : '') + '">' + (v || '') + '</td>'; } if (g.grid.slice(a, b).some(function (r) { return r[id] != null; })) s += '<tr><td class="n">' + (++n) + '</td><td class="l">' + esc(name(id)) + '</td>' + row + '</tr>'; });
      return s + '</table>';
    }
    function plan(a, b) {
      var s = '<table><tr><th style="width:2.6em">Inn</th><th>Pitch</th><th>Catch</th><th style="width:45%">Sit</th></tr>';
      for (var t = a; t < b; t++) s += '<tr><td>' + (t - a + 1) + '</td><td>' + esc(name(at(t, 'P'))) + '</td><td>' + esc(name(at(t, 'C'))) + '</td><td>' + esc(sitters(t).map(name).join(', ')) + '</td></tr>';
      return s + '</table>';
    }
    function score(n) { var s = '<table class="blank"><tr><th class="w"></th>'; for (var i = 1; i <= n; i++) s += '<th>' + i + '</th>'; s += '<th>R</th></tr>'; ['Us', 'Them'].forEach(function (x) { s += '<tr><td class="l">' + x + '</td>' + new Array(n + 2).join('<td></td>') + '</tr>'; }); return s + '</table>'; }
    /* Rows on the fuller half, counting a long bench as two lines */
    function rows(a, b) { var n = 1 + g.order.filter(function (id) { return g.grid.slice(a, b).some(function (r) { return r[id] != null; }); }).length; return n; }
    function lines(a, b) { var n = 1; for (var t = a; t < b; t++) n += sitters(t).length > 7 ? 3 : sitters(t).length > 3 ? 2 : 1; return n; }
    var name0 = esc(g.team || 'Game day'), e1 = g.first2 > 0 ? g.first2 : g.innings, when = H ? H.fmtDate(g.date) : g.date;
    if (g.first2 > 0) h = '<div class="ps" style="--fs:' + K.fit(Math.max(rows(0, e1) + lines(0, e1), rows(e1, g.innings) + lines(e1, g.innings)) + 2) + '"><div><h2>' + name0 + ', game 1</h2><p class="sm">' + when + '</p>' + table(0, e1) + '<h3>Pitch, catch, sit</h3>' + plan(0, e1) + '</div><div><h2>Game 2</h2><p class="sm">Batting picks up after the last out of game 1.</p>' + table(e1, g.innings) + '<h3>Pitch, catch, sit</h3>' + plan(e1, g.innings) + '</div></div>';
    else h = '<div class="ps" style="--fs:' + K.fit(Math.max(rows(0, e1) + 1, lines(0, e1) + 7)) + '"><div><h2>' + name0 + '</h2><p class="sm">' + when + '</p>' + table(0, e1) + '</div><div><h2>Pitch, catch, sit</h2><p class="sm">Fold here and put it in your back pocket.</p>' + plan(0, e1) + '<h3>Score</h3>' + score(e1) + '<h3>Notes</h3></div></div>';
    K.print(h);
  }

  /* ---------------- Taps ---------------- */
  $('setup').addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return; var s = S.setup, x;
    if ((x = b.getAttribute('data-here')) != null) { var n = s.names[+x]; if (s.out[n]) delete s.out[n]; else s.out[n] = 1; renderSetup(); }
    else if ((x = b.getAttribute('data-inn'))) { s.inn = Math.max(1, Math.min(9, s.inn + (+x))); renderSetup(); }
    else if ((x = b.getAttribute('data-spot'))) { var i = s.spots.indexOf(x); if (i >= 0) s.spots.splice(i, 1); else s.spots.push(x); s.spots = ALL.filter(function (y) { return s.spots.indexOf(y) >= 0; }); renderSetup(); }
    else if (b.parentNode.hasAttribute('data-seg')) { var k = b.parentNode.getAttribute('data-seg'); s[k] = b.getAttribute('data-v'); if (k === 'field' && s.field !== 'x') s.spots = (s.field === '10' ? F10 : F9).slice(); renderSetup(); }
    else if (b.hasAttribute('data-p') || b.hasAttribute('data-c')) { var w = b.hasAttribute('data-p') ? 'p' : 'c'; x = b.getAttribute('data-' + w); var j = s[w].indexOf(x); if (j >= 0) s[w].splice(j, 1); else s[w].push(x); renderSetup(); }
    else if (b.id === 'gb-build') build();
    else if (b.id === 'gb-demo') demo();
  });
  $('gb-rules').addEventListener('change', function (ev) { var r = ev.target.getAttribute('data-rule'); if (r) { S.setup.rules[r] = ev.target.checked; save(); } });
  $('gb-names').addEventListener('input', function () { setNames(readNames(this.value), true); });
  $('gb-team').addEventListener('input', function () { S.setup.team = this.value.trim(); save(); });

  var before = null;
  function demo() {
    before = copy(S); sample = true; var s = blank().setup;
    s.team = 'Sample team'; s.names = ['Sam', 'Maya', 'Theo', 'Nora', 'Eli', 'Ivy', 'Owen', 'Ruby', 'Max', 'Lena', 'Kai', 'Zoe']; s.p = ['Sam', 'Nora', 'Kai']; s.c = ['Ivy', 'Max']; s.pitchFor = '2'; s.catchFor = '3';
    S.setup = s; build();
  }
  function fresh() { if (sample) { S = before || blank(); sample = false; } S.game = null; undo = []; save(); fillInputs(); show(); window.scrollTo(0, 0); }

  function act(a) {
    var g = G();
    if (a === 'next') next();
    else if (a === 'undo') { if (undo.length) { S.game = JSON.parse(undo.pop()); pick = null; say = 'Undone.'; save(); render(); } }
    else if (a === 'who') who();
    else if (a === 'add') { if (gameEnd(g.cur) - E.gameStart(g, g.cur) >= 9) { say = 'Nine innings is the most this board holds.'; render(); } else addInning(); }
    else if (a === 'end') { var two = g.first2 > 0 && gameNo(g.cur) === 1; sheet('End ' + (g.first2 > 0 ? 'game ' + gameNo(g.cur) : 'the game') + ' after inning ' + innNo(g.cur) + '?', '<p>' + (two ? 'Game 2 is worked out again from what was really played, so whoever sat goes in first.' : 'The innings you didn\'t play come off the board.') + ' You can undo it.</p><button type="button" class="btn btn-primary btn-full" data-act="endyes">End it here</button>'); }
    else if (a === 'endyes') endGame();
    else if (a === 'batter') { mark(); g.at = (g.at + 1) % batters().length; save(); render(); }
    else if (a === 'mixup') { mark(); for (var t = g.cur + 1; t < g.innings; t++) g.locks[t] = {}; solveFrom(g.cur + 1); say = 'Mixed up every inning after this one.'; pick = null; save(); render(); }
    else if (a === 'print') printSheet();
    else if (a === 'hist') toHistory();
    else if (a === 'dugout') openDugout();
    else if (a === 'dclose') closeDugout();
    else if (a === 'sclose') closeSheet();
    else if (a === 'new') { if (sample) { fresh(); return; } sheet('Set up a new game?', '<p>This board is cleared. Save it to Lineup History first if you want to keep it. Your names and settings stay.</p><button type="button" class="btn btn-primary btn-full" data-act="newyes">Set up a new game</button>'); }
    else if (a === 'newyes') { closeSheet(); fresh(); }
  }
  document.addEventListener('click', function (ev) {
    if (ev.target === $('gb-sheet')) { closeSheet(); return; }
    var b = ev.target.closest('#live button, #gb-sheet button, #gb-dugout button'); if (!b || !G()) return; var x, g = G();
    if ((x = b.getAttribute('data-act'))) act(x);
    else if ((x = b.getAttribute('data-tab'))) { tab = x; pick = null; say = ''; render(); }
    else if ((x = b.getAttribute('data-kid'))) tapKid(+b.getAttribute('data-t'), x);
    else if ((x = b.getAttribute('data-up')) != null) { mark(); g.at = +x; save(); render(); }
    else if ((x = b.getAttribute('data-mv'))) {
      mark(); var bs = batters(), id = b.getAttribute('data-id'), up = bs[g.at % bs.length], o = bs[bs.indexOf(id) + (+x)], i = g.order.indexOf(id), j = g.order.indexOf(o);
      if (j >= 0) { g.order[i] = o; g.order[j] = id; } g.at = batters().indexOf(up); save(); render();
    }
    else if ((x = b.getAttribute('data-run'))) { g[x][g.cur] = Math.max(0, (g[x][g.cur] || 0) + (+b.getAttribute('data-by'))); save(); render(); }
    else if ((x = b.getAttribute('data-here2'))) {
      var k = g.kids.filter(function (y) { return y.id === x; })[0], gone = k.away && k.away[g.cur];
      if (!gone && E.active(g, g.cur).length <= 4) return;
      mark(); var bs2 = batters(), u = bs2[g.at % bs2.length], wasAt = bs2.indexOf(x);
      withPast(function () { E.setHere(g, g.cur, x, !!gone); });
      var nb = batters(); g.at = nb.indexOf(u); if (g.at < 0) g.at = wasAt % nb.length;
      say = k.name + (gone ? ' is in.' : ' went home.') + ' The rest is worked out again.'; save(); render(); who();
    }
  });
  document.addEventListener('keydown', function (ev) { if (ev.key !== 'Escape') return; if ($('gb-sheet').classList.contains('open')) closeSheet(); else if (!$('gb-dugout').hidden) closeDugout(); });

  function fillInputs() { $('gb-team').value = S.setup.team; $('gb-names').value = S.setup.names.join('\n'); }
  fillInputs();
  if (window.RosterImport) RosterImport.mount($('roster-import'), function (names) { setNames(readNames(names.join('\n'))); }, { noPaste: true,
    auto: { key: 'board', isEmpty: function () { return !S.setup.names.length && !S.game; }, onTeamName: function (n) { if (!S.setup.team) { S.setup.team = n; $('gb-team').value = n; save(); } } } });
  window.GameBoard = { state: function () { return S; } };
  show();
})();
