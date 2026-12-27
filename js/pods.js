// DUGOUTLAB: POD ROTATION ENGINE
// Pure function. No DOM. Builds a pod-based inning-by-inning lineup.
// Rules (pods on):
//  - Right pod covers 1B/2B/RF/CF, left pod covers 3B/SS/LF.
//  - Pitcher and catcher step out of their pod for their turn.
//  - The inning before a pitcher throws, they sit to get loose ("warm"), unless
//    that would leave a spot on the field empty.
//  - Nobody sits back-to-back innings (warm counts as sitting).
//  - New field spot each inning. Only P and C may repeat.
//  - Sits spread as evenly as possible.
// Pods off (cfg.open): the same rules, with the whole field as one group. Nobody has a side,
// and each kid's turns split between infield and outfield as evenly as the game allows.

var PODS = {
  right: ['1B', '2B', 'RF', 'CF'],
  left:  ['3B', 'SS', 'LF']
};
var OPEN = { all: ['1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'] };
var OF = { LF: 1, CF: 1, RF: 1 };

// Expand an ordered plan [{name, innings}] into a per-inning array.
// Rows are an order, not a clock.
function expandPlan(plan, innings) {
  var out = [];
  plan.forEach(function (row) {
    var n = parseInt(row.innings, 10) || 0;
    for (var i = 0; i < n && out.length < innings; i++) out.push(row.name);
  });
  while (out.length < innings) out.push(null);
  return out;
}

// Default pod split: right pod gets ~4/7 of the roster.
function autoSplit(names) {
  var rightN = Math.round(names.length * 4 / 7);
  var pods = {};
  names.forEach(function (n, i) { pods[n] = i < rightN ? 'right' : 'left'; });
  return pods;
}

function shuffle(a) {
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

// Give every kid a side for this game. Returns the kids moved to keep the pods the right size.
function splitSides(cfg, names, pod) {
  names.forEach(function (n) {
    var p = cfg.pods[n] || 'right';
    pod[n] = cfg.swap ? (p === 'right' ? 'left' : 'right') : p;
  });
  // Keep pod sizes at the right ratio after a swap: move extras into the short pod.
  var target = Math.round(names.length * 4 / 7);
  var rightNames = names.filter(function (n) { return pod[n] === 'right'; });
  var leftNames = names.filter(function (n) { return pod[n] === 'left'; });
  var moved = [];
  while (rightNames.length < target && leftNames.length) {
    var m = leftNames.pop(); pod[m] = 'right'; rightNames.push(m); moved.push(m);
  }
  while (rightNames.length > target && rightNames.length) {
    var m2 = rightNames.pop(); pod[m2] = 'left'; leftNames.push(m2); moved.push(m2);
  }
  return moved;
}

function buildPods(cfg) {
  // cfg: { players:[names], pods:{name:'right'|'left'}, innings, pitchers:[...per inning], catchers:[...per inning], swap:bool, open:bool }
  var names = cfg.players.slice();
  var inn = cfg.innings;
  var pod = {}, moved = [];
  var inRoster = function (n) { return n && cfg.players.indexOf(n) !== -1 ? n : null; };
  var P = cfg.pitchers.map(inRoster), C = cfg.catchers.map(inRoster);
  if (cfg.open) names.forEach(function (n) { pod[n] = 'all'; });
  else moved = splitSides(cfg, names, pod);

  var best = null;
  for (var attempt = 0, tries = cfg.open ? 100 : 400; attempt < tries; attempt++) {
    var r = tryBuild(names, pod, inn, P, C, cfg.open ? OPEN : PODS);
    if (!best || r.score < best.score) best = r;
    if (best.score === 0) break;
  }
  best.pod = pod;
  best.moved = moved;
  return best;
}

function tryBuild(names, pod, inn, P, C, groups) {
  var grid = {}; names.forEach(function (n) { grid[n] = []; });
  var sits = {}; names.forEach(function (n) { sits[n] = 0; });
  var score = 0, flags = [];

  for (var i = 0; i < inn; i++) {
    var used = {};
    if (P[i]) { grid[P[i]][i] = 'P'; used[P[i]] = 1; }
    if (C[i] && !used[C[i]]) { grid[C[i]][i] = 'C'; used[C[i]] = 1; }
    var nextP = P[i + 1];
    /* Getting loose means sitting, so it needs a spare: nine players have to fill nine spots. */
    if (nextP && nextP !== P[i] && !used[nextP] && names.length - Object.keys(used).length > PODS.right.length + PODS.left.length) { grid[nextP][i] = 'warm'; used[nextP] = 1; sits[nextP]++; }

    Object.keys(groups).forEach(function (side) {
      var spots = groups[side];
      var avail = names.filter(function (n) { return !used[n] && pod[n] === side; });
      var need = spots.length;
      var chosen;
      if (avail.length < need) {
        // borrow from the other pod's spare players
        var other = names.filter(function (n) { return !used[n] && pod[n] !== side; });
        shuffle(other);
        other.sort(function (a, b) { return sits[a] - sits[b]; });
        chosen = avail.concat(other.slice(0, need - avail.length));
        score += 50;
      } else {
        // pick who sits: must not have sat last inning; fewest sits first
        shuffle(avail);
        avail.sort(function (a, b) {
          var la = isSit(grid[a][i - 1]) ? 1 : 0, lb = isSit(grid[b][i - 1]) ? 1 : 0;
          if (la !== lb) return lb - la; // sat last inning -> must play
          return sits[b] - sits[a];        // more sits -> play
        });
        chosen = avail.slice(0, need);
      }
      chosen.forEach(function (n) { used[n] = 1; });

      // assign spots, avoiding repeat of last inning's spot
      var bestPerm = null, bestPen = 1e9;
      function cost(n, spot) {
        var c = (grid[n][i - 1] === spot ? 10 : 0) + countOf(grid[n], spot);
        if (groups !== OPEN) return c;
        var same = 0, other = 0;
        grid[n].forEach(function (v) { if (spots.indexOf(v) !== -1) { if (!OF[v] === !OF[spot]) same++; else other++; } });
        return c * 4 + Math.max(0, same - other);
      }
      for (var t = 0, looks = groups === OPEN ? 4 : 30; t < looks; t++) { /* each open one is already untangled */
        var perm = shuffle(spots.slice());
        if (groups === OPEN) untangle(chosen, perm, cost);
        var pen = 0;
        chosen.forEach(function (n, k) { pen += cost(n, perm[k]); });
        if (pen < bestPen) { bestPen = pen; bestPerm = perm; }
        if (pen === 0) break;
      }
      chosen.forEach(function (n, k) { grid[n][i] = bestPerm[k]; });
      score += bestPen;
    });

    names.forEach(function (n) {
      if (!used[n]) { grid[n][i] = 'sit'; sits[n]++; }
    });
  }

  // penalties: back-to-back sits, uneven sits
  names.forEach(function (n) {
    for (var i = 1; i < inn; i++) if (isSit(grid[n][i]) && isSit(grid[n][i - 1])) score += 100;
  });
  var vals = names.map(function (n) { return sits[n]; });
  score += (Math.max.apply(null, vals) - Math.min.apply(null, vals)) * 5;
  return { grid: grid, sits: sits, score: score, flags: flags };
}

// Seven spots have too many orders to guess at. Trade spots two at a time while a trade helps.
function untangle(who, perm, cost) {
  for (var again = true; again;) {
    again = false;
    for (var a = 0; a < who.length; a++) for (var b = a + 1; b < who.length; b++) {
      if (cost(who[a], perm[b]) + cost(who[b], perm[a]) < cost(who[a], perm[a]) + cost(who[b], perm[b])) {
        var t = perm[a]; perm[a] = perm[b]; perm[b] = t; again = true;
      }
    }
  }
}

function isSit(v) { return v === 'sit' || v === 'warm'; }
function countOf(arr, v) { var c = 0; arr.forEach(function (x) { if (x === v) c++; }); return c; }

function auditPods(res, names, inn) {
  var flags = [];
  names.forEach(function (n) {
    var g = res.grid[n];
    for (var i = 1; i < inn; i++) {
      if (isSit(g[i]) && isSit(g[i - 1])) flags.push(n + ' sits back-to-back (innings ' + i + ' and ' + (i + 1) + ').');
      if (g[i] === g[i - 1] && g[i] !== 'P' && g[i] !== 'C' && !isSit(g[i])) flags.push(n + ' repeats ' + g[i] + ' in innings ' + i + ' and ' + (i + 1) + '.');
    }
  });
  return flags;
}

if (typeof module !== 'undefined') module.exports = { buildPods: buildPods, expandPlan: expandPlan, autoSplit: autoSplit, auditPods: auditPods };
