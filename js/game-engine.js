/* DUGOUTLAB: GAME BOARD ENGINE
   Pure functions, no DOM. Works out who plays where, inning by inning, for one or two games,
   and works the rest out again after a coach moves somebody.

   Plan P = {
     kids:   [{ id, name, away: { t: 1 } }]        away = innings this kid is not here
     spots:  ['P','C','1B',...]                    the spots on the field, in the order they fill
     innings: total innings across the day, first2: index of the first inning of game 2 (or -1)
     pitchers: [id], pitchFor: n, catchers: [id], catchFor: n      empty list = that spot rotates like any other
     move:   'all' | 'side'                        all over the field, or one side of the field per game
     side:   { id: 'right'|'left' }                only for 'side'. Flips in game 2
     rules:  { noDoubleSit, sitOnce, newSpot, mix, loosen, notBoth, noReturn }
     past:   { name(lowercase): { off, innings, pos: {spot: n} } }   optional, from Lineup History
     grid:   [ { id: spot | 'sit' } ]              one object per inning. Absent kids have no entry
     locks:  [ { id: spot | 'sit' } ]              what the coach set by hand
   }
   The rules are coaching habits a coach can switch off. They are not research. */
(function (root) {
  var IF = { P: 1, C: 1, '1B': 1, '2B': 1, SS: 1, '3B': 1 };
  var SIDE = { '1B': 'right', '2B': 'right', RF: 'right', RC: 'right', CF: 'right', '3B': 'left', SS: 'left', LF: 'left', LC: 'left' };
  var DEFAULT_RULES = { noDoubleSit: true, sitOnce: true, newSpot: true, mix: true, notBoth: true, noReturn: true, loosen: false };
  var BIG = 1e5;

  function here(P, id, t) { var k = kid(P, id); return !!k && !(k.away && k.away[t]); }
  function kid(P, id) { for (var i = 0; i < P.kids.length; i++) if (P.kids[i].id === id) return P.kids[i]; return null; }
  function gameOf(P, t) { return P.first2 > 0 && t >= P.first2 ? 2 : 1; }
  function gameStart(P, t) { return gameOf(P, t) === 2 ? P.first2 : 0; }
  function active(P, t) { return P.kids.filter(function (k) { return !(k.away && k.away[t]); }); }

  /* Smallest total cost, one spot per kid. Square matrix. */
  function assign(cost) {
    var n = cost.length, u = [], v = [], p = [], way = [], i, j;
    for (i = 0; i <= n; i++) { u[i] = 0; v[i] = 0; p[i] = 0; way[i] = 0; }
    for (i = 1; i <= n; i++) {
      p[0] = i; var j0 = 0, minv = [], used = [];
      for (j = 0; j <= n; j++) { minv[j] = Infinity; used[j] = false; }
      do {
        used[j0] = true; var i0 = p[j0], delta = Infinity, j1 = 0;
        for (j = 1; j <= n; j++) if (!used[j]) {
          var cur = cost[i0 - 1][j - 1] - u[i0] - v[j];
          if (cur < minv[j]) { minv[j] = cur; way[j] = j0; }
          if (minv[j] < delta) { delta = minv[j]; j1 = j; }
        }
        for (j = 0; j <= n; j++) if (used[j]) { u[p[j]] += delta; v[j] -= delta; } else minv[j] -= delta;
        j0 = j1;
      } while (p[j0] !== 0);
      do { var j2 = way[j0]; p[j0] = p[j2]; j0 = j2; } while (j0);
    }
    var out = []; for (j = 1; j <= n; j++) out[p[j] - 1] = j - 1;
    return out;
  }

  /* Who pitches (or catches) each inning from `from` on. Follows the coach's order, keeps a kid in for their turn,
     skips anyone who is not here, and does not bring a pitcher back in the same game if the rule is on. */
  function turns(P, spot, from, grid, taken) {
    var list = spot === 'P' ? P.pitchers : P.catchers, each = Math.max(1, (spot === 'P' ? P.pitchFor : P.catchFor) || 1);
    var out = []; if (!list || !list.length || P.spots.indexOf(spot) < 0) return out;
    var next = 0, cur = null, run = 0, done = {}, t;
    function lockedAt(t) { var l = P.locks[t] || {}; for (var id in l) if (l[id] === spot) return id; return null; }
    function free(id, t) {
      if (!here(P, id, t) || (taken && taken[t] === id)) return false;
      var l = P.locks[t] || {};
      return l[id] == null || l[id] === spot;
    }
    /* Two passes: first without a kid who already did the other job this game, then with. */
    function pick(t, strict) {
      for (var n = 0; n < list.length; n++) {
        var id = list[(next + n) % list.length];
        if (!free(id, t)) continue;
        if (strict && done[gameOf(P, t) + id]) continue;
        if (strict && P.rules.notBoth && other[gameOf(P, t) + id]) continue;
        next = (next + n + 1) % list.length; return id;
      }
      return null;
    }
    var other = {}, oth = spot === 'P' ? 'C' : 'P';
    for (t = 0; t < P.innings; t++) {
      if (t < from && grid[t]) for (var a in grid[t]) if (grid[t][a] === oth) other[gameOf(P, t) + a] = 1;
      if (taken && taken[t]) other[gameOf(P, t) + taken[t]] = 1;
    }
    for (t = 0; t < P.innings; t++) {
      if (P.first2 > 0 && t === P.first2) { cur = null; run = 0; }
      var id = null;
      if (t < from) { for (var b in grid[t] || {}) if (grid[t][b] === spot) id = b; }
      else {
        id = lockedAt(t);
        if (!id && cur && run < each && free(cur, t)) id = cur;
        if (!id) id = pick(t, true) || (cur && free(cur, t) ? cur : null) || pick(t, false);
      }
      if (id === cur && id) run++; else { if (cur) done[gameOf(P, Math.max(0, t - 1)) + cur] = 1; cur = id; run = id ? 1 : 0; var at = list.indexOf(id); if (at >= 0) next = (at + 1) % list.length; }
      if (id) done[gameOf(P, t) + id] = 1;
      out[t] = id;
    }
    return out;
  }

  function tally(P) { var T = {}; P.kids.forEach(function (k) { T[k.id] = { sits: 0, owed: 0, n: {}, inf: 0, out: 0, last: null }; }); return T; }
  function count(P, T, t, row) {
    var a = active(P, t), bench = Math.max(0, a.length - P.spots.length), share = a.length ? bench / a.length : 0;
    P.kids.forEach(function (k) {
      var x = T[k.id], v = row[k.id];
      if (v == null) { x.last = null; return; }
      x.owed += share;
      if (v === 'sit') x.sits++;
      else { x.n[v] = (x.n[v] || 0) + 1; if (v !== 'P' && v !== 'C') { if (IF[v]) x.inf++; else x.out++; } }
      x.last = v;
    });
  }

  /* Fill innings from..end once. rnd() adds small ties. Returns { grid, score }. */
  function fill(P, from, rnd) {
    var R = P.rules, grid = P.grid.slice(0, from).map(function (r) { return Object.assign({}, r); });
    var T = tally(P), score = 0, t;
    for (t = 0; t < from; t++) count(P, T, t, grid[t] || {});
    /* Season so far: a small nudge only. Today's fairness always counts more. */
    var S = {}; P.kids.forEach(function (k) {
      var h = P.past && P.past[k.name.toLowerCase()];
      S[k.id] = h && h.innings >= 4 ? { sit: h.off / h.innings, pos: h.pos || {}, inn: h.innings } : null;
    });
    var known = P.kids.filter(function (k) { return S[k.id]; }), avg = 0;
    known.forEach(function (k) { avg += S[k.id].sit / known.length; });
    var pit = turns(P, 'P', from, grid, null), cat = turns(P, 'C', from, grid, pit);
    for (t = from; t < P.innings; t++) {
      var a = active(P, t), n = a.length, L = P.locks[t] || {}, spots = P.spots.slice(0);
      var slots = spots.slice(); while (slots.length < n) slots.push('sit');
      var size = slots.length, sitsNow = a.map(function (k) { return T[k.id].sits; }), low = Math.min.apply(null, sitsNow.concat([99]));
      var side = {}; if (P.move === 'side') P.kids.forEach(function (k) { var s = P.side[k.id] || 'right'; side[k.id] = gameOf(P, t) === 2 ? (s === 'right' ? 'left' : 'right') : s; });
      var cost = [];
      for (var i = 0; i < size; i++) {
        cost[i] = [];
        for (var j = 0; j < size; j++) {
          var s = slots[j], c;
          if (i >= n) { cost[i][j] = s === 'sit' ? BIG * 5 : 3000 - spots.indexOf(s) * 100 + (s === 'P' || s === 'C' ? 4000 : 0); continue; }  /* nobody left for this spot: the last ones in the list stay empty first */
          var id = a[i].id, x = T[id];
          if (L[id] != null) { cost[i][j] = L[id] === s ? -BIG : BIG; continue; }
          if (s === 'sit') {
            c = 40 * (x.sits - x.owed);
            if (R.sitOnce && x.sits > low) c += 160 * (x.sits - low);
            if (R.noDoubleSit && x.last === 'sit') c += 600;
            if (S[id]) c += 60 * (S[id].sit - avg);
            if (R.loosen && pit[t + 1] === id && pit[t] !== id && gameOf(P, t + 1) === gameOf(P, t)) c -= 500;
            if (pit[t] === id || cat[t] === id) c += 5000;
          } else {
            c = 9 * (x.n[s] || 0);
            if (R.newSpot && x.last === s && s !== 'P' && s !== 'C') c += 45;
            if (S[id]) c += Math.min(8, 40 * (S[id].pos[s] || 0) / S[id].inn);
            if (s === 'P' || s === 'C') {
              var plan = s === 'P' ? pit : cat;
              if (plan.length) c = plan[t] === id ? -4000 : 2500 + 9 * (x.n[s] || 0);
            } else {
              if (pit[t] === id || cat[t] === id) c += 5000;
              if (R.mix) c += IF[s] ? 7 * Math.max(0, x.inf - x.out) : 7 * Math.max(0, x.out - x.inf);
              if (P.move === 'side' && SIDE[s] && SIDE[s] !== side[id]) c += 120;
            }
          }
          cost[i][j] = c + rnd() * 6;
        }
      }
      var got = assign(cost), row = {};
      for (i = 0; i < n; i++) { row[a[i].id] = slots[got[i]]; score += L[a[i].id] != null ? 0 : cost[i][got[i]]; }
      grid[t] = row; count(P, T, t, row);
    }
    var sat = P.kids.filter(function (k) { return !(k.away && Object.keys(k.away).length); }).map(function (k) { return T[k.id].sits; });
    if (sat.length) score += 150 * Math.max(0, Math.max.apply(null, sat) - Math.min.apply(null, sat) - 1);
    checks(Object.assign({}, P, { grid: grid })).forEach(function (f) { if (f.t == null || f.t >= from) score += f.w; });
    return { grid: grid, score: score };
  }

  /* Work out innings from..end. Everything before `from` stays exactly as it was played. */
  function solve(P, from, tries, seed) {
    from = Math.max(0, from || 0);
    var s = seed || Math.floor(Math.random() * 1e9), best = null;
    function rnd() { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }
    for (var i = 0; i < (tries || 60); i++) { var r = fill(P, from, rnd); if (!best || r.score < best.score) best = r; }
    P.grid = best.grid;
    return P;
  }

  /* Swap two kids in one inning, keep the swap, and work out everything after it again.
     Swapping a new pitcher or catcher in keeps them there for the rest of that turn. */
  function swap(P, t, a, b) {
    var row = P.grid[t]; if (!row || row[a] == null || row[b] == null || a === b) return P;
    var was = Object.assign({}, row), x = row[a]; row[a] = row[b]; row[b] = x;
    P.locks[t] = P.locks[t] || {}; P.locks[t][a] = row[a]; P.locks[t][b] = row[b];
    ['P', 'C'].forEach(function (s) {
      var list = s === 'P' ? P.pitchers : P.catchers; if (!list.length) return;
      var out = was[a] === s ? a : was[b] === s ? b : null; if (!out) return;
      var into = out === a ? b : a, i = list.indexOf(into), j = list.indexOf(out);
      if (i < 0) { if (j >= 0) list.splice(j + 1, 0, into); else list.push(into); }
    });
    if (t + 1 < P.innings) solve(P, t + 1);
    return P;
  }
  /* Put a kid on an open spot (when there are fewer kids than spots). */
  function moveTo(P, t, id, spot) {
    var row = P.grid[t]; row[id] = spot; P.locks[t] = P.locks[t] || {}; P.locks[t][id] = spot;
    if (t + 1 < P.innings) solve(P, t + 1);
    return P;
  }
  /* A kid goes home (or arrives) at inning t. */
  function setHere(P, t, id, isHere) {
    var k = kid(P, id); k.away = k.away || {};
    for (var i = t; i < P.innings; i++) { if (isHere) delete k.away[i]; else k.away[i] = 1; if (P.locks[i]) delete P.locks[i][id]; }
    /* Fewer kids means fewer seats on the bench. Let go of a bench spot the coach had held if it no longer exists. */
    for (i = t; i < P.innings; i++) {
      var L = P.locks[i]; if (!L) continue;
      var bench = Math.max(0, active(P, i).length - P.spots.length), held = Object.keys(L).filter(function (x) { return L[x] === 'sit'; });
      while (held.length > bench) delete L[held.pop()];
    }
    return solve(P, t);
  }

  /* What a coach should look at. t = inning index or null for the whole day. w = how much the solver minds. */
  function checks(P) {
    var R = P.rules, out = [], T = tally(P);
    function add(t, w, msg) { out.push({ t: t, w: w, msg: msg }); }
    function where(t) { return P.first2 > 0 ? 'game ' + gameOf(P, t) + ', inning ' + (t - gameStart(P, t) + 1) : 'inning ' + (t + 1); }
    var forced = false, wasOut = {};
    for (var t = 0; t < P.grid.length; t++) {
      var row = P.grid[t], a = active(P, t), bench = Math.max(0, a.length - P.spots.length), filled = {};
      a.forEach(function (k) { if (row[k.id] && row[k.id] !== 'sit') filled[row[k.id]] = 1; });
      var open = P.spots.filter(function (s) { return !filled[s]; });
      if (open.length) add(t, 50, 'No one at ' + open.join(', ') + ' in ' + where(t) + '.');
      a.forEach(function (k) {
        var v = row[k.id], x = T[k.id];
        var fair = a.some(function (o) { var w = row[o.id]; return w !== 'sit' && T[o.id].sits < x.sits && !(w === 'P' && P.pitchers.length) && !(w === 'C' && P.catchers.length); });
        if (R.noDoubleSit && v === 'sit' && x.last === 'sit') { if (bench * 2 > a.length) forced = true; else add(t, 400, k.name + ' sits two in a row, ' + where(t) + '.'); }
        else if (R.sitOnce && v === 'sit' && fair && !anyLate(P, t)) add(t, 90, k.name + ' sits again in ' + where(t) + ' before everyone has had a turn.');
        if (R.newSpot && v !== 'sit' && v !== 'P' && v !== 'C' && x.last === v) add(t, 30, k.name + ' plays ' + v + ' twice in a row, ' + where(t) + '.');
        var g = gameOf(P, t) + k.id;
        if (!P.pitchers.length || !R.noReturn) { /* the spot just rotates */ }
        else if (v === 'P') { if (wasOut[g] === 2) add(t, 200, k.name + ' pitches again after coming out, ' + where(t) + '.'); wasOut[g] = 1; }
        else if (wasOut[g] === 1) wasOut[g] = 2;
      });
      count(P, T, t, row);
    }
    if (forced) add(null, 0, 'With this many kids, some have to sit two in a row. Add a spot or split into two games if you can.');
    if (R.notBoth && P.pitchers.length && P.catchers.length) [1, 2].forEach(function (g) {
      P.kids.forEach(function (k) {
        var p = 0, c = 0; P.grid.forEach(function (row, t) { if (gameOf(P, t) === g) { if (row[k.id] === 'P') p++; if (row[k.id] === 'C') c++; } });
        if (p && c) add(null, 60, k.name + ' pitches and catches in ' + (P.first2 > 0 ? 'game ' + g : 'the same game') + '.');
      });
    });
    if (R.mix) P.kids.forEach(function (k) {
      var x = T[k.id];
      if (P.spots.some(function (s) { return !IF[s]; }) && x.inf + x.out >= 4) {
        if (!x.inf && !(x.n.P || x.n.C)) add(null, 60, k.name + ' never plays the infield.');
        if (!x.out && !(x.n.P || x.n.C)) add(null, 20, k.name + ' never plays the outfield.');
      }
    });
    return out;
  }
  function anyLate(P, t) { return P.kids.some(function (k) { for (var i = 0; i <= t; i++) if (k.away && k.away[i]) return true; return false; }); }

  /* Per kid: innings sat, infield, outfield, and each spot. */
  function totals(P, upTo) {
    var T = tally(P); for (var t = 0; t < (upTo == null ? P.grid.length : upTo); t++) count(P, T, t, P.grid[t] || {});
    return T;
  }

  /* Split a roster across the two sides so each side has the right share. */
  function splitSides(P) {
    var r = P.spots.filter(function (s) { return SIDE[s] === 'right'; }).length, l = P.spots.filter(function (s) { return SIDE[s] === 'left'; }).length;
    var n = Math.round(P.kids.length * r / Math.max(1, r + l)), s = {};
    P.kids.forEach(function (k, i) { s[k.id] = i < n ? 'right' : 'left'; });
    return s;
  }

  /* ---- Scrimmage: two small teams, spots turn over every inning ---- */
  function ring(n, opts) {
    opts = opts || {};
    var out = []; if (!opts.coachPitch) out.push('P'); if (!opts.noCatcher) out.push('C');
    var m = Math.max(0, n - out.length);
    var fld = [[], ['MID'], ['1B', 'MID'], ['1B', 'MID', '3B'], ['1B', '2B', 'SS', '3B'], ['1B', '2B', 'SS', '3B', 'OF'], ['1B', '2B', 'SS', '3B', 'LF', 'RF'],
      ['1B', '2B', 'SS', '3B', 'LF', 'CF', 'RF'], ['1B', '2B', 'SS', '3B', 'LF', 'LC', 'RC', 'RF']];
    out = out.concat(fld[Math.min(m, 8)]).slice(0, n);
    while (out.length < n) out.push('sit');
    return out;
  }
  function ringGrid(ids, innings, opts) {
    var r = ring(ids.length, opts), g = [];
    for (var t = 0; t < innings; t++) { var row = {}; ids.forEach(function (id, i) { row[id] = r[(i + t) % r.length]; }); g.push(row); }
    return { spots: r, grid: g };
  }
  /* level 1 = needs the most help, 3 = strongest. Even teams: strongest first, 1-2-2-1. */
  function evenTeams(kids, rnd) {
    rnd = rnd || Math.random;
    var a = kids.map(function (k) { return { k: k, r: rnd(), l: k.level || 2 }; }).sort(function (x, y) { return y.l - x.l || x.r - y.r; }), A = [], B = [];
    a.forEach(function (x, i) { (i % 4 === 0 || i % 4 === 3 ? A : B).push(x.k); });
    function mix(t) { return t.map(function (k) { return { k: k, r: rnd() }; }).sort(function (x, y) { return x.r - y.r; }).map(function (x) { return x.k; }); }
    return [mix(A), mix(B)];
  }

  root.GameEngine = { solve: solve, swap: swap, moveTo: moveTo, setHere: setHere, checks: checks, totals: totals, active: active, gameOf: gameOf, gameStart: gameStart,
    splitSides: splitSides, DEFAULT_RULES: DEFAULT_RULES, SIDE: SIDE, INFIELD: IF, ring: ring, ringGrid: ringGrid, evenTeams: evenTeams, assign: assign };
  if (typeof module !== 'undefined') module.exports = root.GameEngine;
})(typeof window !== 'undefined' ? window : globalThis);
