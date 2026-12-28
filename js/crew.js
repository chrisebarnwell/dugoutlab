/* DugoutLab: who showed up tonight. Used by js/practice.js.
   Turns "about 12 kids, one helper" into groups, stations and teams, and says which activities that crew can run.
   HOW is our read of each activity's own setup and steps in drills-data.js. It is coach judgment, not research:
     A   everyone at once                         P  pairs, all going at once       T n  small groups of n, all going at once
     S   small sides, 3 or 4 a team               G n  a game with n teams
     F   someone feeds, kids take turns           L  a couple go at a time          X  fill the spots, the rest run or wait
     O   one kid at a time with short turns, any number of kids
   The number after F, L and X is the most kids one group can keep moving there before a line builds.
   Under 13 every group at an F, L or X needs its own adult. From 13 up, players can feed each other at an F. */
(function (root) {
  var HOW = {
    'wu-race-to-first': 'O', 'wu-soccer-loose': 'S', 'wu-flag-football': 'S', 'wu-nuclear-dodgeball': 'A', 'wu-animal-bases': 'A',
    'wu-rock-paper-scissors-sprint': 'G2', 'wu-dynamic-stretch-circuit': 'A', 'mn-visualization': 'A', 'mn-pre-game-mental': 'A',
    'fd-scatter-grounders': 'F8', 'fd-two-team-pickup': 'G2', 'fd-soft-hands-wall': 'A', 'br-first-step': 'A', 'br-rounding-bases': 'L8',
    'br-lead-off-first': 'X8', 'br-sprint-first': 'L10', 'tb-tee-free-swing': 'F6', 'tb-bucket-toss': 'A', 'fd-no-glove-scoop': 'P',
    'fd-outfield-angle': 'F5', 'hit-no-stride': 'F5', 'hit-inside-out': 'F5', 'pt-hip-shoulder-sep': 'X8', 'mn-pre-pitch-routine': 'A',
    'sf-slap-hitting': 'F5', 'sf-circle-change': 'F4', 'hit-sac-bunt': 'X8', 'hit-drag-bunt': 'F6', 'hit-bunt-target': 'F6',
    'mn-sign-reading': 'L8', 'fd-short-third-range': 'F6', 'fd-catcher-framing': 'F4',
    'fd-four-corners': 'X8', 'fd-goalie-grounders': 'P', 'fd-overthrow-chaos': 'X12', 'fd-pop-fly-zone': 'F8', 'hit-tee-two-location': 'F5',
    'hit-front-toss-random': 'F6', 'hit-pepper': 'X5', 'hit-count-hitting': 'X8', 'br-read-the-ball': 'X12', 'br-secondary-lead': 'X8',
    'br-three-base-circuit': 'X12', 'adv-infield-outfield': 'X14', 'fd-short-hop-wall': 'P', 'fd-rapid-fire': 'F5', 'fd-reaction-ball': 'P',
    'fd-dive-and-recover': 'P', 'fd-triangle-cutoff': 'X10', 'fd-charge-and-field': 'F6', 'fd-second-base-feed': 'X8',
    'hit-opposite-field': 'F5', 'hit-three-pitch-ab': 'X6', 'hit-soft-toss-reaction': 'F5', 'hit-color-ball': 'F6', 'hit-gap-drill': 'X8',
    'br-jump-read': 'L8', 'br-delayed-steal': 'X8', 'br-tag-up-drill': 'X8', 'br-two-out-running': 'X12', 'br-dirt-ball-read': 'X8',
    'pt-fielding-position': 'X8', 'sf-outfield-distance': 'F8', 'sf-catcher-block': 'F4', 'sf-first-base-footwork': 'F6',
    'hit-squeeze-bunt': 'X10', 'fd-bunt-defense': 'X12', 'fd-first-third-defense': 'X12', 'hit-structured-bp': 'X16',
    'hit-cage-situational': 'F5', 'pt-pickoff-second': 'X8',
    'hit-wiffle-no-gloves': 'G3', 'hit-home-run-derby': 'L8', 'ss-three-team-small': 'G3', 'ss-no-fielder-baserun': 'G2',
    'ss-situational-game': 'G2', 'ss-wiffleball-tournament': 'G3', 'ss-pitcher-fielder-game': 'X9', 'ss-baserunning-chaos': 'A',
    'ss-21-outs': 'G2', 'tb-scatter-ball': 'G2', 'adv-scrimmage-live': 'G2', 'adv-first-and-third': 'X14', 'fd-wall-ball-competition': 'P',
    'hit-game-ab': 'X6', 'hit-coach-pitch-variable': 'X8', 'ss-five-pitch-game': 'G2', 'ss-home-run-derby-field': 'G2', 'ss-pickle': 'T3',
    'ss-ghost-runner': 'T4', 'ss-defense-only': 'G2', 'ss-hit-run-game': 'X14', 'ss-one-pitch-game': 'G2',
    'ss-continuous-baserunning': 'A', 'sf-short-game': 'G3'
  };
  var KIDS = [6, 8, 10, 12, 14, 16]; /* 16 means 16 or more */
  var TOP = KIDS[KIDS.length - 1];

  function how(d) {
    var h = d.how || HOW[d.id] || (d.category === 'hitting' ? 'F6' : 'X10');
    return { k: h.charAt(0), n: parseInt(h.slice(1), 10) || 0, cap: 'FLX'.indexOf(h.charAt(0)) >= 0 ? parseInt(h.slice(1), 10) : 99 };
  }
  function split(k, n) { var out = []; for (var i = 0; i < n; i++) out.push(Math.floor(k / n) + (i < k % n ? 1 : 0)); return out; }
  function list(a) { return a.length < 3 ? a.join(' and ') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  /* "3 teams of 4", or "3 teams: 5, 5 and 4" */
  function parts(k, n, word) {
    var s = split(k, n);
    if (n === 1) return 'One ' + word + ' of ' + s[0];
    return s[0] === s[n - 1] ? n + ' ' + word + 's of ' + s[0] : n + ' ' + word + 's: ' + list(s);
  }

  /* How many groups one activity needs so nobody waits long. 0 means this crew cannot run it well. */
  function groupsFor(d, kids, adults, teen) {
    var h = how(d);
    if (d.minPlayers > kids) return 0;
    if (h.k === 'G' && kids >= 14 && adults >= 2 && kids / 2 >= Math.max(d.minPlayers, 3 * h.n)) return 2;
    for (var g = 1; g <= (teen && h.k === 'F' ? 4 : adults); g++) if (Math.ceil(kids / g) <= h.cap && Math.floor(kids / g) >= d.minPlayers) return g;
    return 0;
  }
  /* A station runs with one group and one adult. */
  function stationOk(d, kids, groups) { var s = split(kids, groups); return d.minPlayers <= s[groups - 1] && s[0] <= how(d).cap; }
  /* Stations that run at the same time: one adult each, at least three kids each, at least six minutes a turn. */
  function stationGroups(kids, adults, min) { return Math.max(1, Math.min(adults, Math.floor(kids / 3), Math.floor(min / 6))); }

  function inside(d, size, teen) {
    var h = how(d), two = size % 2, r;
    if (h.k === 'P') { r = (size - two * 3) / 2; return r === 0 ? 'All three together, take turns' : (r === 1 ? 'One pair' : r + ' pairs') + (two ? ' and a three' : '') + ', all going at once'; }
    if (h.k === 'T') { r = Math.max(1, Math.round(size / h.n)); return parts(size, r, 'group') + (r > 1 ? ', all going at once' : ''); }
    if (h.k === 'S') { r = Math.max(2, 2 * Math.round(size / 8)); if (size / r < 3) r = 2; return parts(size, r, 'team') + (r > 2 ? ', ' + (r / 2) + ' games side by side' : ''); }
    if (h.k === 'G') { r = h.n; return parts(size, r, 'team'); }
    if (h.k === 'F' && teen) return 'Players feed each other and switch fast';
    if (h.k === 'F') return d.category === 'hitting' ? 'One hits, the next one waits without a bat, the rest field. Switch fast' : 'An adult feeds, kids take quick turns';
    if (h.k === 'O') return 'One at a time, quick turns';
    if (h.k === 'L') return 'A couple go at a time. Quick turns';
    if (h.k === 'X') return 'Fill the spots, then rotate the rest in every few reps';
    return 'All ' + size + ' at once';
  }
  /* The one line under an activity: who goes where. */
  function line(d, kids, adults, teen) {
    var g = groupsFor(d, kids, adults, teen) || 1, h = how(d);
    if (g === 1) return inside(d, kids, teen) + '.';
    if (h.k === 'G') return 'Two games at once: ' + parts(kids, g * h.n, 'team').replace(/^./, function (c) { return c.toLowerCase(); }) + '. An adult at each.';
    return parts(kids, g, 'group') + (g > adults ? ', same activity. ' : ', same activity, an adult with each. ') + inside(d, split(kids, g)[0], teen) + '.';
  }
  function stationLine(d, kids, groups, teen) { return inside(d, split(kids, groups)[0], teen) + '.'; }
  function kidsText(k) { return k >= TOP ? k + ' or more kids' : k + ' kids'; }
  function adultsText(a) { return a === 1 ? 'just you' : (a >= 3 ? '3 or more adults' : a + ' adults'); }

  root.Crew = { KIDS: KIDS, HOW: HOW, how: how, split: split, parts: parts, groupsFor: groupsFor, stationOk: stationOk,
    stationGroups: stationGroups, line: line, stationLine: stationLine, kidsText: kidsText, adultsText: adultsText };
})(typeof window !== 'undefined' ? window : this);
