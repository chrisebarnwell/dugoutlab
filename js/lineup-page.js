/* DugoutLab lineup page (lineup.html): names in, fair lineup out, tap to change.
   The lineup itself comes from js/lineup-fair.js. Saved games go through js/lineup-history.js.
   On this phone: dl_lineup_v2 (the form), dl_lineup_now (the lineup on screen, kept for the day),
   dugout_roster_v1 (the names, also read by the Drill Library). The two older builders kept their rosters in
   dugout_roster_v1 and dugout_pods_v1: the first visit here picks those up. */
(function () {
  var F = window.LineupFair, H = window.LineupHistory;
  var KEY = 'dl_lineup_v2', NOW = 'dl_lineup_now', OLD = 'dugout_roster_v1', OLDPODS = 'dugout_pods_v1', DAY = 18 * 3600000;
  var SAMPLE = ['Ava', 'Ben', 'Cam', 'Dev', 'Eli', 'Finn', 'Gus', 'Hana', 'Ivy', 'Jo', 'Kai', 'Sam', 'Sam'];
  var S = { text: '', team: '', sport: 'baseball', innings: 6, field: '9', pit: [], cat: [], strong: [], pods: false, game: 1, sides: {}, away: [], awayDay: '', src: null };
  var R = null, back = [], sel = null, tipNote = '';

  function $(id) { return document.getElementById(id); }
  function get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(t) { return H.esc(t); }
  function list(a) { return a.length < 3 ? a.join(' and ') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function inn(n) { return n + (n === 1 ? ' inning' : ' innings'); }
  function track(e) { if (window.DL && DL.track) try { DL.track(e); } catch (x) {} }

  /* ── The form ─────────────────────────────────────────────────── */
  function parse(text) {
    var lines = String(text || '').split(/\r?\n/);
    lines = lines.reduce(function (o, l) { return o.concat(l.split(',').length > 2 ? l.split(',') : [l]); }, []); /* "Sam, Maya, Theo" on one line */
    return F.unique(lines.map(function (l) {
      l = l.replace(/[<>\t]/g, ' ').replace(/^\s*(#?\d{1,3}[.)]?\s+|[-*•]\s*)/, '').replace(/\s+/g, ' ').trim();
      var m = l.match(/^([^,]+), ?([^,]+)$/); if (m) l = m[2] + ' ' + m[1];
      return l.slice(0, 30).trim();
    }).filter(Boolean).slice(0, 30));
  }
  function roster() { return parse(S.text).names; }
  function awayToday() { return S.awayDay === H.today() ? S.away : []; }
  function here(names) { var a = awayToday(); return names.filter(function (n) { return a.indexOf(n) < 0; }); }

  function save() {
    put(KEY, S);
    var tiers = {}, names = roster();
    (get(OLD) || []).forEach(function (p) { if (p && p.name) tiers[p.name] = p.tier; });
    if (names.length) put(OLD, names.map(function (n) { return { name: n, tier: String(tiers[n] || '2') }; }));
    else try { localStorage.removeItem(OLD); } catch (e) {}
  }
  function load() {
    var v = get(KEY); if (v) { Object.assign(S, v); return; }
    var a = get(OLD), p = get(OLDPODS) || {}, names = Array.isArray(a) ? a.map(function (x) { return x && x.name; }).filter(Boolean) : [];
    if (!names.length) names = p.names || [];
    S.text = names.join('\n');
    if (p.names) { S.team = p.team || ''; S.innings = p.innings || 6; S.pods = !!p.on; S.game = p.game || 1; S.sides = p.pods || {}; }
  }

  function chips(id, names, on, label) {
    var box = $(id), at = document.activeElement && document.activeElement.parentNode === box ? document.activeElement.getAttribute('data-n') : null;
    box.innerHTML = names.length ? names.map(function (n) {
      var x = on(n);
      return '<button type="button" data-n="' + esc(n) + '"' + (x === null ? '' : ' aria-pressed="' + !!x + '"') + '>' + label(n, x) + '</button>';
    }).join('') : '<p class="lf-h">Add names first.</p>';
    if (at !== null) Array.prototype.forEach.call(box.children, function (b) { if (b.getAttribute('data-n') === at) b.focus(); });
  }
  function drawForm() {
    var p = parse(S.text), names = p.names, gone = here(names).length;
    ['pit', 'cat', 'strong'].forEach(function (k) { S[k] = S[k].filter(function (n) { return names.indexOf(n) >= 0; }); });
    $('count').innerHTML = !names.length ? 'Names stay on this phone unless you email a lineup or save it while signed in.' : '<b>' + names.length + (names.length === 1 ? ' player' : ' players') + '.</b>'
      + p.twins.map(function (t) { return ' Two kids are named ' + esc(t[0]) + ', so one shows as <b>' + esc(t[1]) + '</b>.'; }).join('') + (p.twins.length ? ' Add a last initial to tell them apart.' : '')
      + (gone < names.length ? ' Not here today: ' + esc(list(names.filter(function (n) { return awayToday().indexOf(n) >= 0; }))) + '. <button type="button" class="lf-link" id="allHere">Everyone\'s here</button>' : '');
    chips('pit', names, function (n) { return S.pit.indexOf(n) + 1; }, function (n, x) { return (x ? '<i>' + x + '.</i> ' : '') + esc(n); });
    chips('cat', names, function (n) { return S.cat.indexOf(n) >= 0; }, function (n) { return esc(n); });
    chips('strong', names, function (n) { return S.strong.indexOf(n) >= 0; }, function (n) { return esc(n); });
    $('pcSum').textContent = S.pit.length || S.cat.length ? 'Pitching: ' + (list(S.pit) || 'we pick') + '. Catching: ' + (list(S.cat) || 'we pick') + '.' : 'We fill these in unless you choose';
    $('podSw').setAttribute('aria-checked', S.pods ? 'true' : 'false');
    $('podCard').hidden = $('podMore').hidden = !S.pods;
    if (S.pods) {
      S.sides = F.sides(names, S.sides);
      chips('sides', names, function () { return null; }, function (n) { return esc(n) + ' <i>' + (S.sides[n] === 'right' ? 'Right' : 'Left') + '</i>'; });
    }
  }
  function fillForm() {
    $('names').value = S.text; $('team').value = S.team; $('sport').value = S.sport; $('innings').value = S.innings; $('field').value = S.field; $('game').value = S.game;
    drawForm();
  }
  function changed() { save(); drawForm(); }

  /* ── Make a lineup ────────────────────────────────────────────── */
  function say(t) { $('msg').textContent = t; $('msg').hidden = !t; if (t) $('msg').scrollIntoView({ block: 'center' }); }
  function build(names, o) {
    /* o: sample, order (batting order to keep), out, keep */
    o = o || {};
    var sides = null, moved = [];
    if (S.pods) { sides = F.sides(names, S.sides); if (+S.game === 2) { var f = F.flip(names, sides); sides = f.sides; moved = f.moved; } }
    var N = o.N || +S.innings, r = F.make({ names: names, innings: N, field: S.field === 'all' ? 'all' : +S.field, sport: S.sport,
      pit: o.sample ? [] : S.pit, cat: o.sample ? [] : S.cat, strong: o.sample ? [] : S.strong, sides: sides, out: o.out || {}, keep: o.keep });
    return { names: names, cells: r.cells, N: N, sides: sides, moved: moved, game: +S.game, team: o.sample ? 'Sample team' : S.team.trim(), sport: S.sport, field: S.field,
      out: o.out || {}, away: o.away || [], sample: !!o.sample, picked: { pit: S.pit.slice(), cat: S.cat.slice(), strong: S.strong.slice() }, at: Date.now() };
  }
  function start(sample) {
    say('');
    var names = sample ? F.unique(SAMPLE).names : here(roster());
    if (names.length < 4) { say(names.length ? 'Add at least 4 names. You have ' + names.length + '.' : 'Add your players first, one name per line.'); $('names').focus({ preventScroll: true }); return; }
    if (R && !R.sample && !sample && !R.rec && R.names.length === names.length && names.every(function (n) { return R.names.indexOf(n) >= 0; }) && R.typed === S.text) names = R.names.slice(); /* keep a batting order the coach set by tapping */
    R = build(names, { sample: sample, away: sample ? [] : awayToday().filter(function (n) { return roster().indexOf(n) >= 0; }) });
    R.typed = S.text; back = []; sel = null; tipNote = '';
    show(true); track(sample ? 'lineup_demo' : 'lineup_built');
  }
  /* The same game with someone gone, back, or everything reshuffled. */
  function again(change, note) {
    remember();
    var old = R, names = old.names, away = old.away, out = Object.assign({}, old.out), keep = null;
    if (change.away) { away = away.concat(change.away); names = names.filter(function (n) { return n !== change.away; }); delete out[change.away]; }
    if (change.back) { names = names.concat(away); away = []; }
    if (change.leaves) { out[change.leaves] = change.after; keep = { cells: old.cells, upto: change.after }; }
    if (names.length < 4) { back.pop(); tipNote = 'A lineup needs at least 4 kids.'; draw(); return; }
    R = build(names, { sample: old.sample, out: out, keep: keep, away: away, N: old.N });
    ['team', 'typed', 'rec', 'from', 'opp'].forEach(function (k) { R[k] = old[k]; });
    if (!R.sample && (change.away || change.back)) { S.away = away; S.awayDay = H.today(); changed(); }
    sel = null; tipNote = note || ''; touched();
  }

  /* ── The lineup on screen ─────────────────────────────────────── */
  function remember() { back.push(JSON.stringify(R)); if (back.length > 40) back.shift(); }
  function keepNow() { if (R && !R.sample) put(NOW, { at: Date.now(), r: R }); }
  function touched() { keepNow(); draw(); if ($('history-slot').lhChanged) $('history-slot').lhChanged(); }
  function title() { return (R.team || 'My team') + ': ' + inn(R.N) + (R.sides ? ', game ' + R.game + ' pods' : ''); }

  function fairLine() {
    var names = R.names.filter(function (n) { return R.out[n] === undefined; }), s = F.summary(names, R.cells, R.N), t = [];
    var v = names.map(function (n) { return s.sit[n]; }), lo = Math.min.apply(null, v), hi = Math.max.apply(null, v);
    if (!hi) t.push('Everyone plays every inning.');
    else if (lo === hi) t.push('Everyone sits ' + inn(hi) + '.');
    else if (hi - lo === 1) t.push(lo ? 'Everyone sits ' + lo + ' or ' + inn(hi) + '.' : 'Nobody sits more than ' + inn(1) + '.');
    else { var top = names.filter(function (n) { return s.sit[n] === hi; }); t.push((top.length > 3 ? top.length + ' kids sit ' : list(top) + (top.length > 1 ? ' sit ' : ' sits ')) + inn(hi) + '. The fewest is ' + lo + '.'); }
    if (s.b2b.length) t.push((s.b2b.length > 3 ? s.b2b.length + ' kids sit' : list(s.b2b) + (s.b2b.length > 1 ? ' sit' : ' sits')) + ' twice in a row.');
    var no = names.filter(function (n) { return !s.inf[n]; });
    t.push(!no.length ? 'Every kid plays infield, pitcher or catcher.' : 'No infield inning: ' + (no.length > 3 ? no.length + ' kids' : list(no)) + '.');
    return t.join(' ');
  }
  function warnings() {
    var s = F.summary(R.names, R.cells, R.N), h = '', need = { P: [], C: [] };
    s.open.forEach(function (o) { need[o[0]].push(o[1]); });
    if (need.P.length) h += '<p>No pitcher in inning ' + list(need.P) + '.</p>';
    if (need.C.length) h += '<p>No catcher in inning ' + list(need.C) + '.</p>';
    if (R.moved && R.moved.length) h += '<p>To keep both sides full, ' + esc(list(R.moved)) + ' stay' + (R.moved.length > 1 ? '' : 's') + ' on the same side in game 2.</p>';
    if (R.sport !== 'softball') {
      var r = F.rules(R.names, R.cells, R.N);
      if (r.length) h += r.map(function (x) { return '<p>' + esc(x.text) + '</p>'; }).join('') + '<p><a href="' + F.RULE_URL + '" target="_blank" rel="noopener">Little League\'s baseball rule</a>. Your league may differ.</p>';
    }
    return h;
  }
  function nth(n) { var a = n % 100, b = n % 10; return n + (a > 10 && a < 14 ? 'th' : b === 1 ? 'st' : b === 2 ? 'nd' : b === 3 ? 'rd' : 'th'); }
  function cls(p) { return p === 'P' || p === 'C' ? p : F.isRest(p) ? 'off' : F.isInf(p) ? 'in' : 'of'; }

  function draw() {
    var h = '<thead><tr><th scope="col">Batting order</th>', i, any = {};
    for (i = 1; i <= R.N; i++) h += '<th scope="col"><span aria-hidden="true">' + i + '</span><span class="sr-only">Inning ' + i + '</span></th>';
    h += '</tr></thead><tbody>';
    R.names.forEach(function (n, r) {
      var on = sel && sel.row === r && sel.col < 0;
      h += '<tr><td><button type="button" class="nm' + (on ? ' sel' : sel && sel.col < 0 ? ' can' : '') + '" data-r="' + r + '" data-c="-1" aria-pressed="' + !!on + '"><i>' + (r + 1) + '</i><span>' + esc(n) + '</span>'
        + (R.sides ? '<em title="' + (R.sides[n] === 'right' ? 'Right' : 'Left') + ' side">' + (R.sides[n] === 'right' ? 'R' : 'L') + '</em>' : '') + '</button></td>';
      for (var c = 0; c < R.N; c++) {
        var p = R.cells[n][c] || 'EH', me = sel && sel.row === r && sel.col === c, can = sel && sel.col === c && !me && p !== 'out';
        any[p] = 1;
        h += '<td>' + (p === 'out' ? '<span class="off" aria-label="' + esc(n) + ' has left">&middot;</span>'
          : '<button type="button" class="' + cls(p) + (me ? ' sel' : can ? ' can' : '') + '" data-r="' + r + '" data-c="' + c + '" aria-pressed="' + !!me + '" aria-label="' + esc(n) + ', inning ' + (c + 1) + ', ' + esc(p === 'sit' ? 'sitting' : p) + '">' + esc(p) + '</button>') + '</td>';
      }
      h += '</tr>';
    });
    $('tbl').innerHTML = h + '</tbody>';
    $('ttl').textContent = title();
    $('fair').textContent = fairLine();
    $('legend').textContent = (any.EH ? 'EH = in the batting order, off the field that inning. ' : any.sit ? 'Everyone bats. "sit" means off the field that inning. ' : '') + (any.warm ? 'warm = getting loose to pitch next. ' : '') + (any.OF ? 'OF = an extra outfielder.' : '');
    $('legend').hidden = !$('legend').textContent;
    var w = warnings(); $('warn').innerHTML = w; $('warn').hidden = !w;
    $('away').innerHTML = R.away.length ? 'Not here: <b>' + esc(list(R.away)) + '</b>. <button type="button" class="lf-link" data-act="back">Put back</button>' : '';
    $('away').hidden = !R.away.length;
    $('undo').disabled = !back.length;
    drawTip();
  }
  function drawTip() {
    var t = $('tip');
    if (!sel) { t.innerHTML = tipNote ? '<b>' + esc(tipNote) + '</b>' : 'To swap, tap two spots in the same inning. Tap a name to change the batting order or mark someone out.'; return; }
    var n = R.names[sel.row];
    if (sel.col >= 0) { t.innerHTML = '<b>' + esc(n) + ', inning ' + (sel.col + 1) + '.</b> Now tap who trades with ' + esc(n) + ' that inning.'; return; }
    var o = ''; for (var i = 1; i < R.N; i++) o += '<option value="' + i + '">after inning ' + i + '</option>';
    t.innerHTML = '<b>' + esc(n) + ' bats ' + nth(sel.row + 1) + '.</b> Tap another name to trade spots, or:<div class="lf-row">'
      + '<button type="button" class="btn btn-sm btn-outline" data-act="away">Not here today</button>'
      + (o ? '<select data-act="leaves" aria-label="' + esc(n) + ' leaves early"><option value="">Leaves early...</option>' + o + '</select>' : '') + '</div>';
  }

  function tap(r, c) {
    if (!sel || sel.col !== c) sel = { row: r, col: c };
    else if (sel.row === r) sel = null;
    else {
      remember();
      var a = R.names[sel.row], b = R.names[r], had = F.rules(R.names, R.cells, R.N).map(function (x) { return x.text; });
      if (c < 0) { R.names = R.names.slice(); R.names[sel.row] = b; R.names[r] = a; tipNote = a + ' and ' + b + ' traded batting spots.'; }
      else { var x = R.cells[a][c]; R.cells[a][c] = R.cells[b][c]; R.cells[b][c] = x; tipNote = a + ' and ' + b + ' traded in inning ' + (c + 1) + '.'; }
      if (c >= 0 && R.sport !== 'softball') F.rules(R.names, R.cells, R.N).forEach(function (x) { if (had.indexOf(x.text) < 0) tipNote += ' ' + x.text; }); /* a rule this swap runs into, said where the coach is looking */
      sel = null; touched(); focusAt(r, c); return;
    }
    tipNote = ''; draw(); focusAt(r, c);
  }
  function focusAt(r, c) { var b = $('tbl').querySelector('[data-r="' + r + '"][data-c="' + c + '"]'); if (b) b.focus({ preventScroll: true }); }

  /* Put the lineup on the page with its save and email boxes. */
  function show(jump) {
    $('res').hidden = false;
    var note = $('note');
    note.hidden = !(R.sample || R.from);
    note.innerHTML = R.sample ? '<div><b>This is a sample team.</b><span>Your own names are not touched.</span></div><button type="button" class="btn btn-primary btn-sm" data-act="mine">Use my names</button>'
      : R.from ? '<div><b>' + esc(R.from) + '</b><span>This is the lineup the way you saved it.</span></div>' : '';
    draw(); keepNow();
    var hs = $('history-slot');
    hs.lhSaved = function (r) { if (R && !R.sample) { R.rec = r; keepNow(); } };
    if (R.sample) hs.innerHTML = ''; else H.saveBar(hs, record, R.rec || null);
    LineupEmail.mount($('email-slot'), forEmail);
    if (jump) setTimeout(function () { $('res').scrollIntoView({ behavior: 'smooth', block: 'start' }); $('ttl').focus({ preventScroll: true }); }, 60);
  }
  /* The game as Lineup History keeps it. */
  function record() {
    if (!R || R.sample) return null;
    var pods = !!R.sides;
    function kid(n, x) { x.name = n; if (pods) x.pod = R.sides[n]; return x; }
    return { tool: pods ? 'pods' : 'compete', team: R.team, opp: R.opp || '', innings: R.N, title: title(),
      rows: R.names.map(function (n, i) { return kid(n, { bat: i + 1, cells: R.cells[n].slice() }); }),
      players: R.names.concat(R.away).map(function (n) { return kid(n, {}); }),
      config: { v: 2, sport: R.sport, field: R.field, game: R.game, open: !pods, away: R.away, out: R.out, pit: R.picked.pit, cat: R.picked.cat, strong: R.picked.strong } };
  }
  function forEmail() {
    if (!R) return null;
    var cols = [], legend = $('legend').textContent; for (var i = 1; i <= R.N; i++) cols.push('Inning ' + i);
    return { title: title(), mode: R.sides ? 'Pod lineup' : 'Lineup', details: [fairLine()], firstCol: 'Batting order', columns: cols,
      rows: R.names.map(function (n, x) { return { name: (x + 1) + '. ' + n, cells: R.cells[n].map(function (p) { return p === 'out' ? '-' : p || 'EH'; }) }; }), legend: legend };
  }

  /* ── From Past games (lineups.html). Every older saved game opens too. ── */
  function fromHistory() {
    var h = H.takeHandoff(); if (!h) return false;
    var r = h.rec, c = r.config || {}, rows = (r.rows || []).slice();
    if (rows.some(function (x) { return x.bat; })) rows.sort(function (a, b) { return (a.bat || 99) - (b.bat || 99); });
    var u = F.unique(rows.map(function (x) { return String(x.name || '').trim(); })).names;
    var kids = r.players && r.players.length ? F.unique(r.players.map(function (p) { return String(p.name || '').trim(); }).filter(Boolean)).names : u;
    S.text = kids.join('\n'); S.team = r.team && r.team !== 'My Team' ? r.team : ''; S.innings = Math.max(1, Math.min(9, r.innings || S.innings)); S.src = { from: 'other' };
    S.away = []; S.pods = r.tool === 'pods' && !c.open; S.game = c.game || 1; S.sides = {};
    (r.players || []).forEach(function (p, i) { if (p.pod) S.sides[kids[i]] = p.pod; });
    if (S.pods && S.game === 2 && c.v === 2) S.sides = F.flip(kids, F.sides(kids, S.sides)).sides; /* saved as played: turn it back to game 1 */
    if (c.sport) S.sport = c.sport;
    if (c.field) S.field = String(c.field); else if (c.fieldPos) S.field = c.ofFormat === '4of' ? '10' : String(c.fieldPos);
    function picked(a) { return (a || []).filter(function (n, i, all) { return n && all.indexOf(n) === i && kids.indexOf(n) >= 0; }); }
    S.pit = picked(c.pit || c.pitchers || c.P); S.cat = picked(c.cat || c.catchers || c.C); S.strong = picked(c.strong);
    save(); fillForm(); track('lineup_reused');
    if (h.mode !== 'lineup') { $('names').scrollIntoView({ block: 'center' }); return true; }
    var N = r.innings || (rows[0] && rows[0].cells.length) || 6, cells = {}, sides = null;
    rows.forEach(function (x, i) { cells[u[i]] = []; for (var k = 0; k < N; k++) cells[u[i]].push((x.cells || [])[k] || 'EH'); });
    if (S.pods) { sides = {}; rows.forEach(function (x, i) { sides[u[i]] = x.pod || 'right'; }); }
    R = { names: u, cells: cells, N: N, sides: sides, moved: [], game: S.game, team: r.team || '', opp: r.opp || '', sport: S.sport, field: S.field, out: c.out || {}, away: c.away || [], sample: false,
      picked: { pit: S.pit.slice(), cat: S.cat.slice(), strong: S.strong.slice() }, at: Date.now(), rec: r, typed: S.text, from: 'From ' + H.fmtDate(r.date) + (r.opp ? ' vs ' + r.opp : '') + '.' };
    show(true); return true;
  }

  /* ── My Team ──────────────────────────────────────────────────── */
  function useTeam(t) { S.text = t.players.join('\n'); if (t.name) S.team = t.name.slice(0, 40); S.src = { from: 'team', sig: S.text }; save(); fillForm(); }
  function team(auto) {
    var t = RosterImport.myTeam(), b = $('useTeam');
    b.hidden = !(t && t.players.length); if (b.hidden) return;
    b.textContent = 'Use My Team (' + t.players.length + ')';
    /* A signed-in coach's team fills an empty list by itself, and follows My Team until the coach types something else. */
    if (auto && (!S.text.trim() || (S.src && S.src.from === 'team' && S.src.sig === S.text && S.src.sig !== t.players.join('\n')))) useTeam(t);
  }

  /* ── Wiring ───────────────────────────────────────────────────── */
  var o = ''; for (var i = 1; i <= 9; i++) o += '<option>' + i + '</option>'; $('innings').innerHTML = o;
  load();
  $('names').addEventListener('input', function () { S.text = this.value; S.src = { from: 'other' }; changed(); });
  $('names').addEventListener('paste', function (e) {
    var t = e.clipboardData && e.clipboardData.getData('text'); if (!t || t.indexOf('\t') < 0) return; /* columns from a spreadsheet: take the names only */
    var r = RosterImport.all(t); if (!r.length) return;
    e.preventDefault(); S.text = (S.text.trim() ? S.text.trim() + '\n' : '') + r.map(function (x) { return x.name; }).join('\n'); S.src = { from: 'other' }; save(); fillForm();
  });
  ['sport', 'innings', 'field', 'game'].forEach(function (k) { $(k).addEventListener('change', function () { S[k] = k === 'innings' || k === 'game' ? +this.value : this.value; changed(); if (k === 'sport' && R) { R.sport = S.sport; keepNow(); draw(); } }); });
  $('team').addEventListener('input', function () { S.team = this.value; save(); if (R && !R.sample) { R.team = S.team.trim(); keepNow(); $('ttl').textContent = title(); } });
  ['pit', 'cat', 'strong'].forEach(function (k) { $(k).addEventListener('click', function (e) {
    var b = e.target.closest('[data-n]'); if (!b) return; var n = b.getAttribute('data-n'), x = S[k].indexOf(n); if (x < 0) S[k].push(n); else S[k].splice(x, 1); changed();
  }); });
  $('sides').addEventListener('click', function (e) { var b = e.target.closest('[data-n]'); if (!b) return; var n = b.getAttribute('data-n'); S.sides[n] = S.sides[n] === 'right' ? 'left' : 'right'; changed(); });
  $('podSw').addEventListener('click', function () { S.pods = !S.pods; changed(); });
  $('count').addEventListener('click', function (e) { if (e.target.id === 'allHere') { S.away = []; changed(); } });
  $('useTeam').addEventListener('click', function () { var t = RosterImport.myTeam(); if (t) useTeam(t); });
  $('useFile').addEventListener('click', function () { $('file').click(); });
  $('file').addEventListener('change', function () {
    var f = this.files && this.files[0]; if (!f) return; this.value = '';
    RosterImport.file(f).then(function (r) {
      if (!r.length) { say('No names found in that file. It needs a column of names.'); return; }
      say(''); S.text = r.map(function (x) { return x.name; }).join('\n'); S.src = { from: 'other' }; r.forEach(function (x) { if (x.pod) S.sides[x.name] = x.pod; }); save(); fillForm();
    }).catch(function () { say('Could not read that file. Save it as a CSV and try again.'); });
  });
  $('trySample').addEventListener('click', function () { start(true); });
  $('go').addEventListener('click', function () { start(false); });
  $('tbl').addEventListener('click', function (e) { var b = e.target.closest('button[data-r]'); if (b) tap(+b.getAttribute('data-r'), +b.getAttribute('data-c')); });
  $('undo').addEventListener('click', function () {
    if (!back.length) return; R = JSON.parse(back.pop()); sel = null; tipNote = 'Undone.';
    if (!R.sample) { S.away = R.away; S.awayDay = H.today(); changed(); } touched();
  });
  $('mix').addEventListener('click', function () { again({}, 'New mix, same rules.'); });
  $('print').addEventListener('click', function () { window.print(); });
  $('email').addEventListener('click', function () {
    var s = $('email-slot'); s.scrollIntoView({ behavior: 'smooth', block: 'center' });
    var f = s.querySelector('.le-email'); if (f && !f.disabled) setTimeout(function () { f.focus({ preventScroll: true }); }, 400);
  });
  $('res').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return; var a = b.getAttribute('data-act');
    if (a === 'away' && sel) { var n = R.names[sel.row]; again({ away: n }, n + ' is out. We made a new lineup.'); }
    if (a === 'back') again({ back: true }, 'Everyone is back. We made a new lineup.');
    if (a === 'mine') { $('res').hidden = true; R = null; $('names').scrollIntoView({ block: 'center' }); $('names').focus({ preventScroll: true }); }
  });
  $('res').addEventListener('change', function (e) {
    if (e.target.getAttribute('data-act') !== 'leaves' || !sel || !e.target.value) return;
    var n = R.names[sel.row], k = +e.target.value; again({ leaves: n, after: k }, n + ' leaves after inning ' + k + '. Innings 1 to ' + k + ' stay the same.'.replace('Innings 1 to 1 stay', 'Inning 1 stays'));
  });
  window.printPodSheet = function () {
    $('podxTitle').textContent = (S.team.trim() || 'DugoutLab.com') + ' Pod System';
    $('podMore').open = true; document.body.classList.add('print-podx'); window.print();
  };
  window.addEventListener('afterprint', function () { document.body.classList.remove('print-podx'); });

  fillForm();
  if (!fromHistory()) { var n = get(NOW); if (n && n.r && Date.now() - n.at < DAY) { R = n.r; show(false); } }
  window.addEventListener('load', function () {
    team(true); var tries = 0;
    (function wait() { if (window.DLTeam && DLTeam.refresh) DLTeam.refresh().then(function () { team(true); }).catch(function () {}); else if (tries++ < 20) setTimeout(wait, 250); })();
  });
})();
