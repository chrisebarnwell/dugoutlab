/* DugoutLab: the one lineup engine. Pure functions, no page code. Used by lineup.html, tested in Node.

   LineupFair.make(cfg) -> { cells: { name: ['P','SS','sit',...] } }
     cfg = { names:[unique names], innings, field: 6..10 or 'all', sport:'baseball'|'softball',
             pit:[names in the order they pitch], cat:[names], strong:[names wanted at SS, 2B, 1B],
             sides: null or { name:'right'|'left' }        the pod system: a kid stays on one side of the field
             out: { name: innings played before leaving }  0 = not here at all, leave them out of names instead
             keep: { cells, upto }                         innings already played stay as they are
             tries, rand }
   What it aims for, in order: nobody sits more than one inning more than anyone else, nobody sits twice in a row,
   everyone gets an infield inning, and nobody stands in the same spot two innings running. Pitcher and catcher are always filled.
   The aims are coaching choices, not research. The only rules it warns about are Little League's own: see rules(). */
(function (root) {
  var INF = ['P', 'C', '1B', 'SS', '2B', '3B'];
  var OUTF = { 0: [], 1: ['CF'], 2: ['LF', 'RF'], 3: ['LF', 'CF', 'RF'], 4: ['LF', 'LC', 'RC', 'RF'], 5: ['LF', 'LC', 'CF', 'RC', 'RF'] };
  var SIDE = { '1B': 'right', '2B': 'right', RF: 'right', CF: 'right', RC: 'right', '3B': 'left', SS: 'left', LF: 'left', LC: 'left' };
  var PRIME = { SS: 1, '2B': 1, '1B': 1 };
  var REST = { sit: 1, warm: 1, EH: 1, out: 1, '': 1 };
  var RULE_URL = 'https://www.littleleague.org/playing-rules/pitch-count/';

  /* The spots to fill with k kids on the field. */
  function spots(k) {
    var inf = INF.slice(0, Math.min(k, 6)), n = Math.max(0, k - 6), of = (OUTF[Math.min(n, 5)] || []).slice();
    while (of.length < n) of.push('OF');
    return inf.concat(of);
  }
  function isInf(p) { return INF.indexOf(p) >= 0; }
  function isRest(p) { return !p || !!REST[p]; }

  /* Two kids named Sam both stay: the second becomes "Sam 2". */
  function unique(list) {
    var used = {}, twins = [];
    list.forEach(function (n) { used['=' + n.toLowerCase()] = (used['=' + n.toLowerCase()] || 0) + 1; });
    var seen = {}, out = list.map(function (n) {
      var k = '=' + n.toLowerCase();
      if (!seen[k]) { seen[k] = 1; return n; }
      var i = 2, m; do { m = n.slice(0, 27) + ' ' + i++; } while (seen['=' + m.toLowerCase()] || used['=' + m.toLowerCase()]);
      seen['=' + m.toLowerCase()] = 1; twins.push([n, m]); return m;
    });
    return { names: out, twins: twins };
  }

  /* Cheapest way to put kids in spots, one each (Hungarian method, square table). */
  function match(cost) {
    var n = cost.length, u = [], v = [], p = [], way = [], i, j;
    for (i = 0; i <= n; i++) { u[i] = v[i] = p[i] = way[i] = 0; }
    for (i = 1; i <= n; i++) {
      p[0] = i; var j0 = 0, min = [], used = [];
      for (j = 0; j <= n; j++) { min[j] = Infinity; used[j] = false; }
      do {
        used[j0] = true; var i0 = p[j0], d = Infinity, j1 = 0;
        for (j = 1; j <= n; j++) if (!used[j]) {
          var c = cost[i0 - 1][j - 1] - u[i0] - v[j];
          if (c < min[j]) { min[j] = c; way[j] = j0; }
          if (min[j] < d) { d = min[j]; j1 = j; }
        }
        for (j = 0; j <= n; j++) { if (used[j]) { u[p[j]] += d; v[j] -= d; } else min[j] -= d; }
        j0 = j1;
      } while (p[j0] !== 0);
      do { var jp = way[j0]; p[j0] = p[jp]; j0 = jp; } while (j0);
    }
    var out = []; for (j = 1; j <= n; j++) out[p[j] - 1] = j - 1;
    return out;
  }

  function shuffled(a, rand) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* Each pitcher or catcher gets one unbroken turn, as even as the innings allow. */
  function turns(list, from, to, here) {
    var plan = [], len = to - from, who = list.slice(0, len), i = from;
    who.forEach(function (n, k) { var t = Math.floor(len / who.length) + (k < len % who.length ? 1 : 0); while (t-- > 0) plan[i++] = n; });
    for (i = from; i < to; i++) if (!plan[i] || !here(plan[i], i)) plan[i] = who.filter(function (n) { return here(n, i); })[0] || null;
    return plan;
  }

  function make(cfg) {
    var rand = cfg.rand || Math.random, best = null;
    for (var t = 0; t < (cfg.tries || 160); t++) {
      var r = attempt(cfg, rand);
      if (!best || r.score < best.score) best = r;
      if (best.score < 1) break;
    }
    return best;
  }

  function attempt(cfg, rand) {
    var names = cfg.names, N = cfg.innings, from = cfg.keep ? cfg.keep.upto : 0, out = cfg.out || {}, strong = cfg.strong || [];
    var cells = {}, sits = {}, inf = {}, of = {}, reps = {}, side = cfg.sides || null, wrong = 0, i;
    var twice = 50 + rand() * 130, soon = rand() * 14, stay = 40 + rand() * 80; /* each try weighs these a little differently; the best try wins */
    function here(n, i) { return names.indexOf(n) >= 0 && (out[n] === undefined || i < out[n]); }
    function put(n, i, p) {
      cells[n][i] = p;
      if (p === 'out') return;
      if (isRest(p)) { sits[n]++; return; }
      if (isInf(p)) inf[n]++; else of[n]++;
      reps[n][p] = (reps[n][p] || 0) + 1;
    }
    names.forEach(function (n) { cells[n] = []; sits[n] = inf[n] = of[n] = 0; reps[n] = {}; });
    for (i = 0; i < from; i++) names.forEach(function (n) { put(n, i, (cfg.keep.cells[n] || [])[i] || 'out'); });

    /* Who pitches and catches. Picked kids first; with nobody picked, two-inning turns shared around. */
    var pitPick = (cfg.pit || []).filter(function (n) { return here(n, from); }), catPick = (cfg.cat || []).filter(function (n) { return here(n, from); });
    var need = Math.max(1, Math.ceil((N - from) / 2));
    function others(skip) {
      var a = shuffled(names.filter(function (n) { return here(n, from) && skip.indexOf(n) < 0; }), rand);
      return a.sort(function (x, y) { return (out[x] === undefined ? 0 : 1) - (out[y] === undefined ? 0 : 1); });
    }
    var pitchers = pitPick.length ? pitPick : others(catPick).slice(0, need);
    if (!pitchers.length) pitchers = others([]).slice(0, need);
    var catchers = catPick.length ? shuffled(catPick, rand) : others(pitchers).slice(0, need);
    if (!catchers.length) catchers = others([]).slice(0, need);
    var P = turns(pitchers, from, N, here), C = turns(catchers, from, N, here);
    for (i = from; i < N; i++) {
      if (!P[i]) P[i] = others([C[i]]).filter(function (n) { return here(n, i); })[0] || null;
      if (!C[i] || C[i] === P[i]) C[i] = catchers.concat(others(pitchers), others([])).filter(function (n) { return n !== P[i] && here(n, i); })[0] || null;
    }

    for (i = from; i < N; i++) {
      var av = names.filter(function (n) { return here(n, i); });
      names.forEach(function (n) { if (!here(n, i)) put(n, i, 'out'); });
      var k = cfg.field === 'all' ? av.length : Math.min(av.length, cfg.field || 9), open = spots(k);
      var free = av.filter(function (n) { return n !== P[i] && !(k > 1 && n === C[i]); });
      if (P[i]) put(P[i], i, 'P'); if (k > 1 && C[i]) put(C[i], i, 'C');
      open = open.filter(function (p) { return p !== 'P' && p !== 'C'; });

      /* Who sits */
      for (var s = free.length - open.length; s > 0; s--) {
        var left = { right: 0, left: 0 }, want = { right: 0, left: 0 };
        if (side) { free.forEach(function (n) { left[side[n]]++; }); open.forEach(function (p) { if (SIDE[p]) want[SIDE[p]]++; }); }
        var pick = null, low = Infinity;
        free.forEach(function (n) {
          var c = sits[n] * 100 + (i && isRest(cells[n][i - 1]) ? twice : 0) + rand() * 30, later = 0;
          for (var x = i + 1; x < N; x++) if (here(n, x) && P[x] !== n && C[x] !== n) later++;
          c += later * soon;                                             /* few chances left to sit: sit now */
          if (P[i + 1] === n && P[i] !== n) c -= 25;                   /* a breather before pitching, when it costs nobody */
          if (side && left[side[n]] <= want[side[n]]) c += stay;
          if (c < low) { low = c; pick = n; }
        });
        put(pick, i, 'sit'); free.splice(free.indexOf(pick), 1);
      }
      /* Where the rest go */
      if (free.length) {
        var got = match(free.map(function (n) {
          return open.map(function (p) {
            var c = (reps[n][p] || 0) * 6 + (i && cells[n][i - 1] === p ? 25 : 0) + (isInf(p) ? inf[n] * 9 : of[n] * 5) + rand() * 4;
            if (side && SIDE[p] && SIDE[p] !== side[n]) c += 90;
            if (strong.length && PRIME[p]) c += strong.indexOf(n) >= 0 ? -120 : 0;
            return c;
          });
        }));
        free.forEach(function (n, x) { var p = open[got[x]]; if (side && SIDE[p] && SIDE[p] !== side[n]) wrong++; put(n, i, p); });
      }
    }
    return { cells: cells, score: score(names, cells, N, from, cfg, { sits: sits, inf: inf, wrong: wrong, out: out, strong: strong }) };
  }

  function score(names, cells, N, from, cfg, x) {
    var full = names.filter(function (n) { return x.out[n] === undefined; }), s = 0;
    if (!full.length) return 0;
    var sv = full.map(function (n) { return x.sits[n]; });
    s += Math.max(0, Math.max.apply(null, sv) - Math.min.apply(null, sv) - 1) * 100;
    var iv = full.filter(function (n) { return x.strong.indexOf(n) < 0; }).map(function (n) { return x.inf[n]; });
    if (iv.length) { s += iv.filter(function (v) { return !v; }).length * 25; s += Math.max(0, Math.max.apply(null, iv) - Math.min.apply(null, iv) - 1) * 6; }
    names.forEach(function (n) {
      for (var i = Math.max(1, from); i < N; i++) {
        var a = cells[n][i - 1], b = cells[n][i];
        if (b === 'out' || a === 'out') continue;
        if (isRest(a) && isRest(b)) s += 45;
        if (a === b && !isRest(a) && a !== 'P' && a !== 'C' && x.strong.indexOf(n) < 0 && a !== 'OF') s += 5;
      }
    });
    s += x.wrong * 30;
    if (cfg.sport !== 'softball') s += rules(names, cells, N).length * 50;
    return s;
  }

  /* Little League's own baseball rules that a lineup can break, from its Regulation VI page (RULE_URL, read Dec 27, 2026).
     Softball has no catcher rule there. Pitch counts are not known here, so two of these only say what to count. */
  function rules(names, cells, N) {
    var out = [];
    names.forEach(function (n) {
      var c = cells[n] || [], caught = 0, pitched = false, stopped = false, before = 0, said = {};
      for (var i = 0; i < N; i++) {
        if (c[i] === 'P') {
          if (caught >= 4 && !said.a) { said.a = 1; out.push({ name: n, hard: true, text: n + ' catches ' + caught + ' innings, then pitches. A kid who catches 4 or more innings can\'t pitch that day.' }); }
          if (stopped && !said.b) { said.b = 1; out.push({ name: n, hard: true, text: n + ' pitches, comes out, then pitches again. At age 12 and under, a pitcher who comes out can\'t pitch again that game.' }); }
          if (!pitched) before = caught;
          pitched = true;
        } else {
          if (pitched) stopped = true;
          if (c[i] === 'C') {
            if (pitched && !said.c) {
              said.c = 1;
              out.push({ name: n, hard: false, text: before ? n + ' catches, pitches, then catches again. That isn\'t allowed once ' + n + ' has thrown 21 pitches (31 at ages 15 and 16).' : n + ' pitches, then catches. That isn\'t allowed once ' + n + ' has thrown 41 pitches.' });
            }
            caught++;
          }
        }
      }
    });
    return out;
  }

  /* What a coach wants to know at a glance. */
  function summary(names, cells, N) {
    var sit = {}, inf = {}, open = [], b2b = [], i;
    names.forEach(function (n) {
      sit[n] = inf[n] = 0;
      for (i = 0; i < N; i++) {
        var p = (cells[n] || [])[i];
        if (p === 'out') continue;
        if (isRest(p)) { sit[n]++; if (i && isRest(cells[n][i - 1]) && cells[n][i - 1] !== 'out' && b2b.indexOf(n) < 0) b2b.push(n); } else if (isInf(p)) inf[n]++;
      }
    });
    for (i = 0; i < N; i++) ['P', 'C'].forEach(function (p) { if (!names.some(function (n) { return (cells[n] || [])[i] === p; })) open.push([p, i + 1]); });
    return { sit: sit, inf: inf, open: open, b2b: b2b };
  }

  /* About 4 of every 7 kids on the right side, the rest on the left. */
  function sides(names, had) {
    var right = Math.round(names.length * 4 / 7), out = {}, r = 0;
    names.forEach(function (n) { if (had && had[n]) { out[n] = had[n]; if (had[n] === 'right') r++; } });
    names.forEach(function (n) { if (!out[n]) { out[n] = r < right ? 'right' : 'left'; if (out[n] === 'right') r++; } });
    return out;
  }
  /* Game 2: everyone switches, then the last few move back so both sides can still be filled. */
  function flip(names, side) {
    var out = {}, want = Math.round(names.length * 4 / 7), moved = [], r;
    names.forEach(function (n) { out[n] = side[n] === 'right' ? 'left' : 'right'; });
    function count() { return names.filter(function (n) { return out[n] === 'right'; }).length; }
    while ((r = count()) !== want) {
      var from = r < want ? 'left' : 'right', n = names.filter(function (x) { return out[x] === from && moved.indexOf(x) < 0; }).pop();
      if (!n) break; out[n] = from === 'left' ? 'right' : 'left'; moved.push(n);
    }
    return { sides: out, moved: moved };
  }

  root.LineupFair = { make: make, rules: rules, summary: summary, unique: unique, spots: spots, sides: sides, flip: flip, isRest: isRest, isInf: isInf, RULE_URL: RULE_URL };
  if (typeof module !== 'undefined') module.exports = root.LineupFair;
})(typeof window !== 'undefined' ? window : this);
