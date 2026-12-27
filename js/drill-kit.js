/* DugoutLab: one drill, any age, three levels. Used by drills.html and js/practice.js.

   DrillKit.BANDS                 the age groups. Change a label or an age here and it changes everywhere.
   DrillKit.fit(d, band, sport)   the drill with the right distances, ball and rules filled in for this team
   DrillKit.picture(d)            the field drawing (inline SVG)
   DrillKit.levels(d, split)      the three levels, with player names when the team is split
   DrillKit.split                 who is in which group, per drill. Names stay in this browser.

   Text in js/drills-levels.js uses tokens, so one drill is written once and reads right for every age:
     {near} {roll} {throw} {relay} {toss} {pitch} {base}   feet. A minus is closer, a plus is farther: {roll-} {roll+}
     {balls} {ball}   what to use at this age        {leave}   when a runner may leave the base
     {Feeder} {feeder}   who feeds the drill         {rolls}   rolls, or hits, a ground ball                       */
(function (root) {
  /* near, roll, throw, relay, toss are our starting distances. They are coaching judgment.
     base and pitch are official: Little League field specifications, and NFHS for high school. Checked December 2026.
     old = the site-wide age group (js/site.js DL.AGES) this one belongs to. */
  var BANDS = [
    { k: 'tb',    label: 'T-ball',      years: '4-5',   lo: 4,  hi: 5,  core: [5, 5],   old: 'a46',   near: 8,  roll: 10, throw: 12, relay: 15,  toss: 8,  base: 50, bb: 0,    sb: 0 },
    { k: 'a56',   label: '5-6',         years: '5-6',   lo: 5,  hi: 6,  core: [6, 6],   old: 'a46',   near: 10, roll: 15, throw: 15, relay: 20,  toss: 10, base: 60, bb: 0,    sb: 0 },
    { k: 'a78',   label: '7-8',         years: '7-8',   lo: 7,  hi: 8,  core: [8, 8],   old: 'a79',   near: 15, roll: 25, throw: 30, relay: 40,  toss: 12, base: 60, bb: 46,   sb: 35 },
    { k: 'a910',  label: '9-10',        years: '9-10',  lo: 9,  hi: 10, core: [10, 10], old: 'a1012', near: 20, roll: 40, throw: 45, relay: 60,  toss: 15, base: 60, bb: 46,   sb: 35 },
    { k: 'a1112', label: '11-12',       years: '11-12', lo: 11, hi: 12, core: [12, 12], old: 'a1012', near: 20, roll: 50, throw: 60, relay: 80,  toss: 15, base: 60, bb: 46,   sb: 40 },
    { k: 'a1314', label: '13-14',       years: '13-14', lo: 13, hi: 14, core: [14, 14], old: 'a1315', near: 25, roll: 70, throw: 75, relay: 100, toss: 18, base: 90, bb: 60.5, sb: 43 },
    { k: 'hs',    label: 'High school', years: '15-18', lo: 15, hi: 18, core: [16, 17], old: 'a16',   near: 30, roll: 90, throw: 90, relay: 130, toss: 20, base: 90, bb: 60.5, sb: 43 }
  ];
  var IX = {}; BANDS.forEach(function (b, i) { b.i = i; IX[b.k] = b; });
  var FROM_OLD = { a46: 'a56', a79: 'a78', a1012: 'a1112', a1315: 'a1314', a16: 'hs' };
  var SKILLS = [
    ['throwing', 'Throwing'], ['fielding', 'Fielding'], ['hitting', 'Hitting'], ['baserunning', 'Running'],
    ['catching', 'Catching'], ['pitching', 'Pitching'], ['team', 'Team']
  ];
  var LEVELS = [['b', 'Beginner'], ['i', 'Intermediate'], ['a', 'Advanced']];
  /* Who goes where. One line a first-time coach can check by watching five reps. */
  var SORT = {
    throwing:    { b: 'Misses the target more than half the time.', i: 'Hits a big target most of the time.', a: 'Hits the glove, even when it moves.' },
    fielding:    { b: 'Shies away, or misses more than half.', i: 'Stops most balls hit right at them.', a: 'Gets to balls on both sides and throws on target.' },
    hitting:     { b: 'Swings and misses a lot, or is new to it.', i: 'Hits most tosses down the middle.', a: 'Hits it hard and lets bad pitches go.' },
    baserunning: { b: 'Still learning which way and when.', i: 'Knows the bases. Needs to be told when to go.', a: 'Reads the ball and decides alone.' },
    catching:    { b: 'New to the gear, or blinks at the ball.', i: 'Catches most strikes.', a: 'Blocks, finds the ball and knows the next play.' },
    pitching:    { b: 'Fewer than 3 strikes in 10.', i: 'About half are strikes.', a: 'Throws strikes and can pick a side.' },
    team:        { b: 'Needs to be told their job.', i: 'Knows their job when asked.', a: 'Moves before you say it.' }
  };

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function band(k) { return IX[k] || IX[FROM_OLD[k]] || IX.a78; }
  function round(n) { return n < 15 ? Math.max(4, Math.round(n)) : Math.round(n / 5) * 5; }

  /* ── Tokens ────────────────────────────────────────────────────── */
  function words(b, sport) {
    var soft = sport === 'softball', big = b.i >= 3, w = {};
    w.ball = b.i < 2 ? 'soft ball' : (b.i === 2 ? 'soft practice ball' : (soft ? 'softball' : 'baseball'));
    w.balls = w.ball + 's';
    w.feeder = b.i >= 5 ? 'a player or coach' : 'a coach'; w.Feeder = b.i >= 5 ? 'A player or coach' : 'A coach';
    w.rolls = b.i >= 5 ? 'hits' : (big ? 'rolls or hits' : 'rolls');
    w.leave = b.i === 0 ? 'when the ball is hit'
      : (soft ? (b.i >= 3 ? "when the pitch leaves the pitcher's hand" : 'when the pitch reaches the batter')
              : (b.i >= 5 ? 'when the pitcher goes home with the pitch' : 'when the pitch reaches the batter'));
    w.start = !soft && b.i >= 5 ? 'Take your lead' : 'Start with a foot on the base';
    return w;
  }
  function fill(text, b, sport, w) {
    if (!text || text.indexOf('{') < 0) return text;
    return text.replace(/\{(\w+)([-+]?)\}/g, function (all, key, sign) {
      if (w[key] != null) return w[key];
      var n = key === 'pitch' ? (sport === 'softball' ? b.sb : b.bb) || 20 : (key === 'base' ? (sport === 'softball' && b.i ? 60 : b.base) : b[key]);
      if (n == null) return all;
      if (!sign) return n === 60.5 ? '60 feet 6 inches' : n + ' feet';
      return round(n * (sign === '-' ? 0.7 : 1.3)) + ' feet';
    }).replace(/feet feet/g, 'feet');
  }
  function leveled(d) { return !!(d && d.lv); }
  function covers(d, k) { var b = band(k); return d.band ? b.i >= d.band[0] && b.i <= d.band[1] : !(d.ageMax < b.lo || d.ageMin > b.hi); }
  function fit(d, k, sport) {
    if (!leveled(d)) return d;
    var b = band(k), over = (b.i >= 5 && d.up) || (b.i <= 1 && d.tiny) || {}, w = words(b, sport), out = {};
    for (var x in d) out[x] = d[x];
    for (x in over) out[x] = x === 'lv' ? Object.assign({}, d.lv, over.lv) : over[x];
    function f(t) { return fill(t, b, sport, w); }
    ['setup', 'cue', 'win', 'miss', 'fix', 'safe', 'equipment', 'goal'].forEach(function (p) { out[p] = f(out[p]); });
    out.run = out.run.map(f);
    out.lv = { b: f(out.lv.b), i: f(out.lv.i), a: f(out.lv.a) };
    out.execution = out.run.join(' '); out.regression = out.lv.b; out.progressions = out.lv.a;
    out.watchFor = out.miss + ' ' + out.fix; out.fitted = b.k; out.minPlayers = out.n;
    return out;
  }
  /* The strip of real numbers for this team */
  function numbers(k, sport) {
    var b = band(k), soft = sport === 'softball', p = soft ? b.sb : b.bb, out = [];
    out.push(['Bases', b.i === 0 ? '50 or 60 ft' : (b.i === 5 && !soft ? 'up to 90 ft' : (soft || b.i < 5 ? '60 ft' : '90 ft'))]);
    out.push(['Pitching', b.i < 2 ? (b.i ? 'coach pitch' : 'off a tee') : (p === 60.5 ? '60 ft 6 in' : p + ' ft')]);
    out.push(['Runners leave', b.i === 0 ? 'on the hit' : (soft && b.i >= 3 ? 'on the release' : (!soft && b.i >= 5 ? 'any time, with a lead' : 'when the pitch gets there'))]);
    return out;
  }

  /* What to put in the bag, in plain words, from a drill's own gear line */
  var GEAR = [[/tennis ball/i, 'tennis balls'], [/plastic ball/i, 'plastic balls'], [/soft balls?\b/i, 'soft balls'], [/soft practice ball/i, 'soft practice balls'], [/baseball/i, 'baseballs'], [/softball/i, 'softballs'], [/fungo/i, 'a fungo bat'],
    [/\bbats?\b(?! *for)/i, 'bats'], [/helmet/i, 'helmets'], [/\btee\b/i, 'a tee'], [/screen/i, 'a screen'], [/\bbases?\b|home plate|\bplate\b/i, 'bases'], [/cone/i, 'cones'], [/bucket|basket/i, 'buckets'], [/catcher's gear|catcher's mitt/i, "catcher's gear"], [/mask/i, 'a mask'],
    [/hoop/i, 'a hoop'], [/\bnet\b/i, 'a net'], [/watch|timer/i, 'a timer'], [/cardboard|tarp/i, 'cardboard or a tarp'], [/balloon/i, 'balloons'], [/noodle/i, 'pool noodles'], [/beanbag/i, 'beanbags'], [/bottle/i, 'plastic bottles'], [/string|tape/i, 'string or tape'], [/\bcups\b/i, 'plastic cups'], [/pillowcase/i, 'pillowcases'], [/spoon/i, 'spoons'], [/medicine ball/i, 'a basketball or medicine ball']];
  function gear(d) {
    var t = String(d.equipment || '').replace(/fungo bat/ig, 'fungo'), out = GEAR.filter(function (g) { return g[0].test(t); }).map(function (g) { return g[1]; });
    return out.filter(function (x) { return !(x === 'a mask' && out.indexOf("catcher's gear") >= 0); });
  }

  /* ── The field drawing ─────────────────────────────────────────────
     f  field: inf (infield), dia (whole field), line (home to first), cage, open
     p  players [label, x, y]      r  runners [x, y]        c  coach or feeder [x, y]
     b  the ball [x1, y1, x2, y2, bend]     m  a player moving [x1, y1, x2, y2, bend]
     k  cones [x, y]   d  loose bases [x, y]   u  buckets or targets [x, y]   t  tee [x, y]   z  strike zone [x, y]
     s  screen [x, y, 1 = lying across]   n  words [x, y, text]
     The page is 320 wide and 210 tall. */
  var AT = { inf: { H: [160, 190], 1: [244, 112], 2: [160, 34], 3: [76, 112], M: [160, 116] },
             dia: { H: [160, 196], 1: [208, 150], 2: [160, 104], 3: [112, 150], M: [160, 152] } };
  function base(p, s) { return '<path class="bs" d="M' + p[0] + ' ' + (p[1] - s) + 'l' + s + ' ' + s + 'l-' + s + ' ' + s + 'l-' + s + '-' + s + 'z"/>'; }
  function plate(p) { return '<path class="bs" d="M' + (p[0] - 6) + ' ' + (p[1] - 5) + 'h12v6l-6 6-6-6z"/>'; }
  function ground(f) {
    if (f === 'inf') return '<path class="dirt" d="M160 200L40 88C70 6 250 6 280 88Z"/><path class="ln" d="M160 190L30 69M160 190L290 69"/><path class="ln" d="M244 112L160 34L76 112"/><circle class="ln" cx="160" cy="116" r="9"/>' + base(AT.inf[1], 6) + base(AT.inf[2], 6) + base(AT.inf[3], 6) + plate(AT.inf.H);
    if (f === 'dia') return '<path class="dirt" d="M160 204L92 138C108 82 212 82 228 138Z"/><path class="ln" d="M160 196L14 58C60 -8 260 -8 306 58Z"/><path class="ln" d="M208 150L160 104L112 150"/><circle class="ln" cx="160" cy="152" r="5"/>' + base(AT.dia[1], 4.500) + base(AT.dia[2], 4.500) + base(AT.dia[3], 4.500) + plate(AT.dia.H);
    if (f === 'line') return '<path class="ln" d="M40 150H284"/>' + plate([40, 150]) + base([240, 150], 7);
    if (f === 'cage') return '<rect class="net" x="16" y="42" width="288" height="126" rx="4"/><path class="net" d="M16 74H304M16 105H304M16 136H304M64 42V168M112 42V168M160 42V168M208 42V168M256 42V168"/>';
    return '';
  }
  function arrow(a, cls) {
    var x1 = a[0], y1 = a[1], x2 = a[2], y2 = a[3], bend = a[4] || 0, dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy) || 1;
    var cx = (x1 + x2) / 2 - dy / len * bend, cy = (y1 + y2) / 2 + dx / len * bend, ang = Math.atan2(y2 - cy, x2 - cx), h = 8;
    function pt(o) { return (x2 - h * Math.cos(ang + o)).toFixed(1) + ' ' + (y2 - h * Math.sin(ang + o)).toFixed(1); }
    return '<path class="' + cls + '" d="M' + x1 + ' ' + y1 + 'Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + x2 + ' ' + y2 + '"/><path class="' + cls + ' tip" d="M' + pt(.45) + 'L' + x2 + ' ' + y2 + 'L' + pt(-.45) + '"/>';
  }
  function picture(d, thumb) {
    var g = d.dg; if (!g) return '';
    var s = ground(g.f), each = function (list, fn) { (list || []).forEach(function (x) { s += fn(x); }); };
    each(g.m, function (a) { return arrow(a, 'mv'); });
    each(g.b, function (a) { return arrow(a, 'bl'); });
    each(g.k, function (p) { return '<path class="cn" d="M' + p[0] + ' ' + (p[1] - 7) + 'l6 12h-12z"/>'; });
    each(g.u, function (p) { return '<path class="tg" d="M' + (p[0] - 8) + ' ' + (p[1] - 8) + 'h16l-2.500 16h-11z"/>'; });
    each(g.t, function (p) { return '<path class="te" d="M' + p[0] + ' ' + (p[1] - 2) + 'v13m-6 0h12"/><circle class="ba" cx="' + p[0] + '" cy="' + (p[1] - 6) + '" r="4"/>'; });
    each(g.d, function (p) { return base(p, 8); });
    each(g.z, function (p) { return '<path class="tg" d="M' + (p[0] - 30) + ' ' + (p[1] - 40) + 'h60v80h-60zM' + p[0] + ' ' + (p[1] - 40) + 'v80M' + (p[0] - 30) + ' ' + p[1] + 'h60"/>'; });
    each(g.s, function (p) { return '<path class="sc" d="M' + (p[2] ? (p[0] - 14) + ' ' + p[1] + 'h28' : p[0] + ' ' + (p[1] - 14) + 'v28') + '"/>'; });
    each(g.c, function (p) { return '<path class="co" d="M' + p[0] + ' ' + (p[1] - 12) + 'l12 12-12 12-12-12z"/>'; });
    each(g.p, function (p) { return '<circle class="pl" cx="' + p[1] + '" cy="' + p[2] + '" r="11.500"/><text class="pt" x="' + p[1] + '" y="' + (p[2] + 4) + '">' + esc(p[0]) + '</text>'; });
    each(g.r, function (p) { return '<circle class="ru" cx="' + p[0] + '" cy="' + p[1] + '" r="11.500"/><text class="rt" x="' + p[0] + '" y="' + (p[1] + 4) + '">R</text>'; });
    if (!thumb) each(g.n, function (p) { return '<text class="nt" x="' + p[0] + '" y="' + p[1] + '">' + esc(p[2]) + '</text>'; });
    var key = [];
    if (g.p) key.push('<span><i class="k-pl"></i>Player</span>'); if (g.r) key.push('<span><i class="k-ru"></i>Runner</span>'); if (g.c) key.push('<span><i class="k-co"></i>Coach or feeder</span>');
    if (g.b) key.push('<span><i class="k-bl"></i>Ball</span>'); if (g.m) key.push('<span><i class="k-mv"></i>Running</span>');
    var svg = '<svg viewBox="0 0 320 210" ' + (thumb ? 'aria-hidden="true"' : 'role="img" aria-label="Field picture for ' + esc(d.name) + '"') + '>' + s + '</svg>';
    return thumb ? '<span class="dk-thumb">' + svg + '</span>' : '<figure class="dk-pic">' + svg + '<figcaption>' + key.join('') + '</figcaption></figure>';
  }

  /* ── Splitting the team ────────────────────────────────────────────
     One record in this browser: { names: [], skill: { fielding: { Sam: 'b' } }, drill: { id: { Sam: 'a' } }, out: { Sam: 1 }, day: '2026-12-27' }.
     Out is for every drill, and only for that day.
     A drill starts from the last split for that skill. Changing a drill changes that drill, and is where the next one starts. */
  var KEY = 'dl_split_v1';
  function read() { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || { names: [], skill: {}, drill: {} }; } catch (e) { return { names: [], skill: {}, drill: {} }; } }
  function write(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function clean(list) {
    var seen = {}; return (list || []).map(function (n) { return String(n).trim().replace(/\s+/g, ' ').slice(0, 24); })
      .filter(function (n) { var k = n.toLowerCase(); if (!n || seen[k]) return false; seen[k] = 1; return true; }).slice(0, 30);
  }
  /* A roster this phone already has: My Team first, then the Lineup Builder, then Pod Rotation */
  function known() {
    function j(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
    var t = root.DLTeam && root.DLTeam.players ? root.DLTeam.players().map(function (p) { return p.name; }) : [];
    if (!t.length) { var c = j('dl_team_v1'); if (c && c.teams && c.teams.length) { var cur = j('dl_team_cur'), id = c.teams.some(function (x) { return x.id === cur; }) ? cur : c.teams[0].id; t = (c.players || []).filter(function (p) { return p.kind === 'player' && p.team_id === id; }).map(function (p) { return p.name; }); } }
    if (t.length) return { from: 'My Team', names: clean(t) };
    var l = j('dugout_roster_v1'); if (Array.isArray(l) && l.length) return { from: 'Lineup Builder', names: clean(l.map(function (p) { return p && (p.name || p); })) };
    return null;
  }
  function today() { var t = new Date(); return t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate(); }
  function away(s) { return s.day === today() ? s.out || {} : {}; }
  function get(d) {
    var s = read(), gone = away(s), by = s.drill[d.id] || s.skill[d.category] || {}, out = { names: s.names, by: {}, on: !!s.drill[d.id], b: [], i: [], a: [], out: [] };
    s.names.forEach(function (n) { var v = gone[n] ? 'x' : (by[n] || 'i'); out.by[n] = v; (out[v === 'x' ? 'out' : v] || out.i).push(n); });
    return out;
  }
  function set(d, name, v) {
    var s = read(), by = Object.assign({}, s.drill[d.id] || s.skill[d.category] || {});
    if (name) {
      s.out = away(s); s.day = today();
      if (v === 'x') s.out[name] = 1; else { delete s.out[name]; by[name] = v; }
    }
    s.drill[d.id] = by; s.skill[d.category] = by;
    return write(s);
  }
  function setNames(list) { var s = read(); s.names = clean(list); return write(s) ? s.names : []; }
  function unsplit(d) { var s = read(); delete s.drill[d.id]; write(s); }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) {} }

  /* ── The three levels ──────────────────────────────────────────── */
  function levels(d, opt) {
    opt = opt || {}; var sp = opt.split, sort = SORT[d.category];
    return '<div class="dk-lv" role="list">' + LEVELS.map(function (L) {
      var names = sp && sp.on ? sp[L[0]] : null;
      if (names && !names.length && opt.only) return '';
      return '<div class="dk-l dk-' + L[0] + (opt.first === L[0] ? ' on' : '') + '" role="listitem"><b>' + L[1] + (names ? ' <i>' + names.length + '</i>' : '') + '</b>' +
        (names && names.length ? '<p class="dk-names">' + names.map(esc).join(', ') + '</p>' : '') +
        '<p>' + esc(d.lv[L[0]]) + '</p>' + (opt.sort && sort && !names ? '<small>' + esc(sort[L[0]]) + '</small>' : '') + '</div>';
    }).join('') + '</div>';
  }
  /* How to run it when the groups outnumber the adults. */
  function groupsNote(d, sp, adults) {
    var g = ['b', 'i', 'a'].filter(function (k) { return sp[k].length; }), n = g.length, thin = g.filter(function (k) { return sp[k].length < (d.minPlayers || 2); }), L = { b: 'Beginner', i: 'Intermediate', a: 'Advanced' };
    if (n < 2) return n ? 'Everyone is in one group.' : 'Everyone is marked out.';
    var how = d.how ? d.how.charAt(0) : '', own = 'PT'.indexOf(how) >= 0, together = 'GAX'.indexOf(how) >= 0;
    if (together) return 'One drill, everyone together. Each player does the version for their group.';
    if (thin.length) return L[thin[0]] + ' has ' + sp[thin[0]].length + ', and this needs ' + d.minPlayers + '. Put them with the next group and let them do their own version.';
    if (own) return n + ' groups side by side. Stand with the group that needs you most.';
    if (adults && adults < n) return n + ' groups need ' + n + ' adults here. With ' + (adults === 1 ? 'just you' : adults) + ', run one line and change the version for each player.';
    return n + ' groups, one adult with each. Short an adult? Run one line and change the version for each player.';
  }

  root.DrillKit = { BANDS: BANDS, SKILLS: SKILLS, LEVELS: LEVELS, SORT: SORT, FROM_OLD: FROM_OLD, band: band, fit: fit, covers: covers, leveled: leveled, numbers: numbers,
    picture: picture, gear: gear, levels: levels, groupsNote: groupsNote, esc: esc,
    split: { get: get, set: set, names: function () { return read().names; }, setNames: setNames, off: unsplit, clear: clear, known: known } };
})(typeof window !== 'undefined' ? window : this);
