/* DugoutLab: age groups, splitting the team and showing where a drill comes from. Used by drills.html and js/practice.js.
   The drills themselves are in js/drills-data.js. Every one has a published source.

   DrillKit.BANDS            the age groups. Change a label or an age here and it changes everywhere.
   DrillKit.covers(d, age)   whether we show a drill to this age group (our sorting, from the source's ages when it gives them)
   DrillKit.levels(d, opt)   easier, as written, harder: only what the source gives, with player names when the team is split
   DrillKit.source(d)        the box that names the publisher and links to the page
   DrillKit.split            who is in which group, per drill. Names stay in this browser. */
(function (root) {
  /* base and pitch are official: Little League field specifications, and NFHS for high school. Checked December 2026.
     old = the site-wide age group (js/site.js DL.AGES) this one belongs to. */
  var BANDS = [
    { k: 'tb',    label: 'T-ball',      lo: 4,  hi: 5,  old: 'a46',   base: 50, bb: 0,    sb: 0 },
    { k: 'a56',   label: '5-6',         lo: 5,  hi: 6,  old: 'a46',   base: 60, bb: 0,    sb: 0 },
    { k: 'a78',   label: '7-8',         lo: 7,  hi: 8,  old: 'a79',   base: 60, bb: 46,   sb: 35 },
    { k: 'a910',  label: '9-10',        lo: 9,  hi: 10, old: 'a1012', base: 60, bb: 46,   sb: 35 },
    { k: 'a1112', label: '11-12',       lo: 11, hi: 12, old: 'a1012', base: 60, bb: 46,   sb: 40 },
    { k: 'a1314', label: '13-14',       lo: 13, hi: 14, old: 'a1315', base: 90, bb: 60.5, sb: 43 },
    { k: 'hs',    label: 'High school', lo: 15, hi: 18, old: 'a16',   base: 90, bb: 60.5, sb: 43 }
  ];
  var IX = {}; BANDS.forEach(function (b, i) { b.i = i; IX[b.k] = b; });
  var FROM_OLD = { a46: 'a56', a79: 'a78', a1012: 'a1112', a1315: 'a1314', a16: 'hs' };
  var SKILLS = [
    ['throwing', 'Throwing'], ['fielding', 'Fielding'], ['hitting', 'Hitting'], ['baserunning', 'Running'],
    ['catching', 'Catching'], ['pitching', 'Pitching'], ['team', 'Team']
  ];
  var LEVELS = [['b', 'Easier'], ['i', 'As written'], ['a', 'Harder']];

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function band(k) { return IX[k] || IX[FROM_OLD[k]] || IX.a78; }
  /* Easier and harder versions come from the source. No version there, no version here. */
  function text(d, k) { return k === 'b' ? d.easier : (k === 'a' ? d.harder : 'The steps above.'); }
  function leveled(d) { return !!(d && (d.easier || d.harder)); }
  function levelsOf(d) { return LEVELS.filter(function (L) { return text(d, L[0]); }); }
  function covers(d, k, slack) { var i = band(k).i, x = slack || 0; return i >= d.band[0] - x && i <= d.band[1] + x; }
  function forTeam(d) { return d.side !== 'one'; }
  function forOne(d) { return d.side !== 'team'; }
  function mins(d) { return (d.min ? '' : 'about ') + d.duration + ' min'; }

  /* ── Where it comes from ───────────────────────────────────────── */
  function link(d, words) { return '<a href="' + esc(d.src.url) + '" target="_blank" rel="noopener">' + words + '</a>'; }
  function source(d) {
    var s = d.src, page = s.page ? (/^\d/.test(s.page) ? ', page ' + s.page : ', ' + s.page) : '';
    return '<div class="dk-src"><b>From ' + esc(s.pub) + '</b><p>' + link(d, esc(s.title + page)) + '</p>' + (s.by ? '<p>By ' + esc(s.by) + '.</p>' : '') +
      '<p>' + (d.ages ? 'Ages in the source: ' + esc(d.ages) + '.' : 'The source gives no age. Showing it here is our call.') + (d.ours ? ' The source does not name this drill, so the name is ours.' : '') + '</p></div>';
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
  var GEAR = [[/tennis balls?\b/i, 'tennis balls'], [/(plastic|wiffle|whiffle|foam|soft|soft-core|training) (or wiffle )?balls?\b/i, 'soft or plastic balls'], [/tee balls\b/i, 'tee balls'], [/baseballs?\b|(^|, )(\d+ |a |bucket of |plenty of |several |a few |one |regular )*balls?\b/i, 'balls'],
    [/\bgloves?\b(?! as| or cones)/i, 'gloves'], [/fungo/i, 'a fungo bat'], [/\bbats?\b/i, 'bats'], [/helmet/i, 'helmets'], [/\btees?\b(?! ball)/i, 'a tee'], [/screen/i, 'a screen'], [/\bbases?\b|\bplates?\b/i, 'bases'], [/cone|marker/i, 'cones'], [/buckets?\b(?! of)|basket/i, 'buckets'],
    [/catcher's gear|catcher's mitt|shin guards/i, "catcher's gear"], [/hoop/i, 'hula hoops'], [/\bnet\b/i, 'a net'], [/stopwatch|timer/i, 'a stopwatch'], [/bean ?bag/i, 'bean bags'], [/water balloon/i, 'water balloons'], [/racquet/i, 'a tennis racquet'], [/ladder/i, 'an agility ladder'], [/volleyball|beach ball/i, 'a volleyball or beach ball'], [/kickball|large foam ball|large ball|8-inch/i, 'a kickball'],
    [/whistle/i, 'a whistle'], [/pitching machine/i, 'a pitching machine'], [/cloth/i, 'strips of cloth'], [/\bpins\b/i, 'bowling pins or bottles'], [/chalk|\btape\b(?! measure)/i, 'chalk or tape'], [/vortex/i, 'vortex balls'], [/reaction ball/i, 'a reaction ball'], [/medicine ball/i, 'a medicine ball'], [/tarp/i, 'a tarp and a hose'], [/tape measure|measuring tape/i, 'a tape measure'], [/hurdle/i, 'low hurdles']];
  function gear(d) {
    var t = String(d.equipment || '').replace(/no gloves[^,]*/ig, '').replace(/fungo bat/ig, 'fungo');
    return GEAR.filter(function (g) { return g[0].test(t); }).map(function (g) { return g[1]; });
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
    s.names.forEach(function (n) { var v = gone[n] ? 'x' : (by[n] && text(d, by[n]) ? by[n] : 'i'); out.by[n] = v; (out[v === 'x' ? 'out' : v] || out.i).push(n); });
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

  /* ── Easier, as written, harder ────────────────────────────────── */
  function levels(d, opt) {
    opt = opt || {}; var sp = opt.split;
    return '<div class="dk-lv" role="list">' + levelsOf(d).map(function (L) {
      var names = sp && sp.on ? sp[L[0]] : null;
      if (names && !names.length && opt.only) return '';
      return '<div class="dk-l dk-' + L[0] + '" role="listitem"><b>' + L[1] + (names ? ' <i>' + names.length + '</i>' : '') + '</b>' +
        (names && names.length ? '<p class="dk-names">' + names.map(esc).join(', ') + '</p>' : '') + '<p>' + esc(text(d, L[0])) + '</p></div>';
    }).join('') + '</div>';
  }
  /* The rest of a drill after its steps: only what the source gives */
  function notes(d, field) {
    return field('Keep score.', d.win) + field(d.tips && d.tips.length > 1 ? 'Coaching points.' : 'Coaching point.', (d.tips || []).join(' ')) + field('Safety.', d.safe);
  }
  /* How to run it when the groups outnumber the adults. */
  function groupsNote(d, sp, adults) {
    var g = ['b', 'i', 'a'].filter(function (k) { return sp[k].length; }), n = g.length, thin = g.filter(function (k) { return sp[k].length < (d.minPlayers || 2); }), L = { b: 'The easier group', i: 'The as-written group', a: 'The harder group' };
    if (n < 2) return n ? 'Everyone is in one group.' : 'Everyone is marked out.';
    var how = d.how ? d.how.charAt(0) : '', own = 'PT'.indexOf(how) >= 0, together = 'GAX'.indexOf(how) >= 0;
    if (together) return 'One drill, everyone together. Each player does the version for their group.';
    if (thin.length) return L[thin[0]] + ' has ' + sp[thin[0]].length + ', and this needs ' + d.minPlayers + '. Put them with the next group and let them do their own version.';
    if (own) return n + ' groups side by side. Stand with the group that needs you most.';
    if (adults && adults < n) return n + ' groups need ' + n + ' adults here. With ' + (adults === 1 ? 'just you' : adults) + ', run one line and change the version for each player.';
    return n + ' groups, one adult with each. Short an adult? Run one line and change the version for each player.';
  }

  root.DrillKit = { BANDS: BANDS, SKILLS: SKILLS, LEVELS: LEVELS, FROM_OLD: FROM_OLD, band: band, covers: covers, leveled: leveled, levelsOf: levelsOf, numbers: numbers,
    forTeam: forTeam, forOne: forOne, mins: mins, source: source, link: link, gear: gear, levels: levels, notes: notes, groupsNote: groupsNote, esc: esc,
    split: { get: get, set: set, names: function () { return read().names; }, setNames: setNames, off: unsplit, clear: clear, known: known } };
})(typeof window !== 'undefined' ? window : this);
