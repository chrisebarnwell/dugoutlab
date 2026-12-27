// DUGOUTLAB: COMPETE MODE LINEUP ENGINE
// Pure function. No DOM. Settings in, position-by-inning lineup out.
// Order of business, each inning:
//  1. Pitcher and catcher as picked (or a player locked to P or C).
//  2. Inning overrides, exactly as asked.
//  3. Who sits: next inning's pitcher (if that rule is on), then the fairest choice.
//  4. Everyone else goes to the best spot for the chosen priority.
// Player locks are rules, not hints: a locked kid plays an allowed spot or sits.

var LU_IF = ['SS', '2B', '1B', '3B'];
var LU_PREMIUM = ['SS', '2B', '1B'];

// Outfield spots for the number of kids on the field (pitcher and catcher included).
function luOutfield(fieldPos) {
  return { 10: ['LF', 'LC', 'RC', 'RF'], 9: ['LF', 'CF', 'RF'], 8: ['LF', 'RF'], 7: ['CF'], 6: [] }[Math.max(6, Math.min(10, fieldPos || 9))];
}

function buildLineupMatrix(s) {
  var innings = s.innings;
  var players = (s.players || []).filter(function (p) { return p.name && p.name.trim(); })
    .map(function (p) { return { name: p.name.trim(), tier: String(p.tier || '2') }; });
  if (players.length < 2) throw new Error('Need at least 2 named players.');

  var names = players.map(function (p) { return p.name; });
  var OF = luOutfield(s.fieldPos);
  var FIELD = LU_IF.concat(OF);
  var maxSit = isNaN(parseInt(s.maxSit, 10)) ? 1 : parseInt(s.maxSit, 10);
  var tier = {}; players.forEach(function (p) { tier[p.name] = p.tier; });
  var flags = [];
  function flag(f) { if (flags.indexOf(f) < 0) flags.push(f); }
  function onRoster(n) { return n && names.indexOf(n) >= 0 ? n : null; }
  function has(list, x) { return list.indexOf(x) >= 0; }

  /* ── Locks: name -> the only spots this kid may play ── */
  var allowed = {}, only = {};
  (s.playerLocks || []).forEach(function (l) {
    if (!onRoster(l.player) || !l.position) return;
    var set = l.position === 'IF only' ? LU_IF : l.position === 'OF only' ? OF : [l.position];
    allowed[l.player] = (allowed[l.player] || []).concat(set);
  });
  Object.keys(allowed).forEach(function (n) {
    if (allowed[n].length === 1) only[n] = allowed[n][0];
    if (!allowed[n].some(function (p) { return p === 'P' || p === 'C' || has(FIELD, p); })) flag(n + ' is locked to ' + allowed[n].join('/') + ', which is not on the field in this setup.');
  });
  function mayPlay(n, pos) { return !allowed[n] || has(allowed[n], pos); }

  /* ── Pitcher and catcher for every inning ── */
  function plan(list, pos) {
    var locked = names.filter(function (n) { return only[n] === pos; })[0] || null, out = [];
    for (var i = 0; i < innings; i++) out.push(onRoster((list || [])[i]) || locked);
    return out;
  }
  var P = plan(s.pitchers, 'P'), C = plan(s.catchers, 'C');

  var reps = {}, sits = {}, ifN = {}, ofN = {}, grid = [];
  names.forEach(function (n) { reps[n] = {}; sits[n] = 0; ifN[n] = 0; ofN[n] = 0; });
  function put(inn, n, pos) {
    grid[inn][n] = pos;
    if (pos === 'EH') { sits[n]++; return; }
    reps[n][pos] = (reps[n][pos] || 0) + 1;
    if (has(LU_IF, pos)) ifN[n]++;
    if (has(OF, pos)) ofN[n]++;
  }

  /* How good is this kid at this spot this inning? Lower is better. */
  function cost(n, pos, inn) {
    var t = tier[n], c = (reps[n][pos] || 0) * 10;
    if (!mayPlay(n, pos)) return 100000;
    if (only[n] === pos) return -1000;
    var isOF = has(OF, pos), premium = has(LU_PREMIUM, pos), ofCap = parseInt(s.t1OfMax, 10);
    if (s.priority === 'win') {
      if (premium) { if (t === '1') c -= 30; if (t === '3') c += 30; }
      if (isOF && t === '3') c -= 5;
      if (isOF && t === '1') c += 15;
      if (t === '1' && !isOF && !has(s.t1IfPositions || LU_PREMIUM, pos)) c += 50;
    } else if (s.priority === 'balanced') {
      if (premium) { if (t === '1') c -= 15; if (t === '2') c -= 8; }
      if (isOF && t === '1') c += 8;
    } else {
      c += isOF ? ofN[n] * 4 : ifN[n] * 8; /* development: everyone rotates through the infield */
    }
    if (isOF && t === '1' && s.priority !== 'dev' && !isNaN(ofCap) && ofN[n] >= ofCap) c += 100;
    if (pos === '3B' && s.threeBDev) {
      if (t !== '2') c += 20;
      if (inn && grid[inn - 1][n] === '3B') c += 40;
    }
    return c;
  }

  /* Best overall assignment of kids to spots (small enough to solve exactly). */
  function assign(kids, spots, inn) {
    var full = 1 << kids.length, best = [], from = [], k, m, j;
    best[0] = []; for (m = 0; m < full; m++) best[0][m] = m ? Infinity : 0;
    for (k = 0; k < spots.length; k++) {
      best[k + 1] = []; from[k] = [];
      for (m = 0; m < full; m++) { best[k + 1][m] = Infinity; }
      for (m = 0; m < full; m++) {
        var v = best[k][m]; if (v === Infinity) continue;
        /* leaving a spot open: only when there is nobody left who may play it. Outfield opens up first. */
        var skip = v + (has(OF, spots[k]) ? 40000 : 50000);
        if (skip < best[k + 1][m]) { best[k + 1][m] = skip; from[k][m] = -1; }
        for (j = 0; j < kids.length; j++) if (!(m & (1 << j))) {
          var nv = v + cost(kids[j], spots[k], inn), nm = m | (1 << j);
          if (nv < best[k + 1][nm]) { best[k + 1][nm] = nv; from[k][nm] = j; }
        }
      }
    }
    var end = 0; for (m = 0; m < full; m++) if (best[spots.length][m] < best[spots.length][end]) end = m;
    var out = {};
    for (k = spots.length - 1; k >= 0; k--) { j = from[k][end]; if (j >= 0) { out[kids[j]] = spots[k]; end ^= 1 << j; } }
    return out;
  }

  var open = [];
  for (var i = 0; i < innings; i++) {
    grid.push({}); open.push([]);
    var g = grid[i];

    if (P[i]) put(i, P[i], 'P'); else open[i].push('P');
    if (C[i] && C[i] === P[i]) { flag(C[i] + ' is picked to pitch and catch in inning ' + (i + 1) + '. Kept as pitcher, so pick another catcher.'); open[i].push('C'); }
    else if (C[i]) put(i, C[i], 'C'); else open[i].push('C');
    if (P[i] && i && P[i] === P[i - 1] && !s.pitcher2Inn) flag(P[i] + ' pitches innings ' + i + ' and ' + (i + 1) + '. Watch the pitch count.');

    (s.inningOverrides || []).forEach(function (ov) {
      if (parseInt(ov.inning, 10) - 1 !== i || !onRoster(ov.player) || !ov.position) return;
      var who = 'Inning ' + (i + 1) + ': ' + ov.player + ' at ' + ov.position + ' was skipped. ';
      if (g[ov.player]) { if (g[ov.player] !== ov.position) flag(who + ov.player + ' is already at ' + g[ov.player] + '.'); return; }
      var taken = Object.keys(g).filter(function (n) { return g[n] === ov.position; })[0];
      if (taken && ov.position !== 'EH') { flag(who + taken + ' is already there.'); return; }
      if (ov.position !== 'EH' && !has(['P', 'C'], ov.position) && !has(FIELD, ov.position)) { flag(who + 'That spot is not on the field in this setup.'); return; }
      put(i, ov.player, ov.position);
      open[i] = open[i].filter(function (p) { return p !== ov.position; });
    });

    var spots = FIELD.filter(function (p) { return !names.some(function (n) { return g[n] === p; }); });
    var free = names.filter(function (n) { return !g[n]; });

    /* Next inning's pitcher gets loose, as long as the field can still be filled. */
    var next = P[i + 1];
    if (s.pitcherRest && next && next !== P[i]) {
      if (has(free, next) && free.length > spots.length) { put(i, next, 'EH'); free.splice(free.indexOf(next), 1); }
      else if (g[next] !== 'EH') flag(next + ' could not sit before pitching inning ' + (i + 2) + (g[next] ? ' (already at ' + g[next] + ').' : ' (not enough players).'));
    }

    /* Who sits. Nobody goes over the max until everyone eligible has reached it, and two in a row is a last resort. */
    var toSit = Math.max(0, free.length - spots.length);
    while (toSit-- > 0) {
      var pick = free.slice().sort(function (a, b) { return sitCost(a) - sitCost(b) || names.indexOf(b) - names.indexOf(a); })[0];
      if (s.t1NeverSit && tier[pick] === '1') flag('Tier 1 player ' + pick + ' sits in inning ' + (i + 1) + '. There are more Tier 1 players than open spots.');
      put(i, pick, 'EH'); free.splice(free.indexOf(pick), 1);
    }

    var got = assign(free, spots, i);
    free.forEach(function (n) { put(i, n, got[n] || 'EH'); });
    spots.forEach(function (p) { if (!free.some(function (n) { return got[n] === p; })) open[i].push(p); });
  }

  function sitCost(n) {
    var c = sits[n] * 10, t = tier[n];
    if (sits[n] >= maxSit) c += 100 * (sits[n] - maxSit + 1);
    if (i && grid[i - 1][n] === 'EH') c += 45;
    if (t === '1') c += s.t1NeverSit ? 100000 : 40;
    if (!s.evenSit && t === '2') c += 15; /* not spreading evenly: beginners sit first */
    if (only[n] && has(FIELD, only[n]) && !names.some(function (x) { return grid[i][x] === only[n]; })) c += 5000; /* "plays only CF" means CF every inning */
    if (only[n] === 'P' || only[n] === 'C') c -= 5000;
    return c;
  }

  /* What the coach should know, in plain words */
  open.forEach(function (o, k) { if (o.length) flag('Inning ' + (k + 1) + ' still needs: ' + o.join(', ') + '.'); });
  var over = names.filter(function (n) { return sits[n] > maxSit; });
  if (over.length) flag('With ' + names.length + ' players, ' + (over.length > 3 ? over.length + ' players' : over.join(', ')) + ' sit more than ' + maxSit + (maxSit === 1 ? ' inning' : ' innings') + '. Sitting is spread as evenly as your rules allow.');

  return {
    lineup: names.map(function (n) { return { name: n, positions: grid.map(function (g) { return g[n] || 'EH'; }) }; }),
    flags: flags, open: open
  };
}

if (typeof module !== 'undefined') module.exports = { buildLineupMatrix: buildLineupMatrix, luOutfield: luOutfield };
