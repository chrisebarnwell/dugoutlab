/* DugoutLab: the drill library page (/drills). One library: DRILLS in js/drills-data.js, every drill from a published source.
   Team shows drills for a group. Individual shows drills one player can do, alone or with a helper. Some are in both.
   Picks go to Practice in a Pinch through localStorage dl_pp_picks. */
(function () {
  var K = DrillKit, esc = K.esc, $ = function (id) { return document.getElementById(id); };
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var qs = new URLSearchParams(location.search), was = load('dl_dr_prefs', {}), prefs = load('dl_pp_prefs', {}), site = window.DL && DL.getAge ? DL.getAge() : '';
  var ages = {}; K.BANDS.forEach(function (b) { ages[b.k] = 1; });
  var skills = K.SKILLS.map(function (s) { return s[0] === 'team' ? ['team', 'Team play'] : s; }).concat([['games', 'Games']]);
  var ONE = [['speed', 'Speed'], ['fielding', 'Fielding'], ['hitting', 'Hitting'], ['throwing', 'Throwing'], ['pitching', 'Pitching'], ['catching', 'Catching'], ['games', 'Games']];
  function ok(v, list) { return list.some(function (x) { return x[0] === v; }) ? v : ''; }
  var who0 = qs.get('who') ? (qs.get('who') === 'one' ? 'one' : 'team') : (qs.get('skill') ? 'team' : (was.who === 'one' ? 'one' : 'team'));
  var st = {
    who: who0,
    age: ages[qs.get('age')] ? qs.get('age') : (K.FROM_OLD[qs.get('age')] || (ages[was.age] && was.age) || (ages[prefs.age] && prefs.age) || K.FROM_OLD[site] || 'a78'),
    sport: (qs.get('sport') || was.sport || prefs.sport) === 'softball' ? 'softball' : 'baseball',
    skill: ok(qs.get('skill'), who0 === 'one' ? ONE : skills) || ok(was.skill, who0 === 'one' ? ONE : skills) || (who0 === 'one' ? 'speed' : 'fielding'), from: '', all: false
  };
  function one() { return st.who === 'one'; }
  function kinds() { return one() ? ONE : skills; }
  function link() { return location.pathname + '?' + (one() ? 'who=one&' : '') + 'age=' + st.age + '&sport=' + st.sport + '&skill=' + st.skill; }
  var MAX = 4, FIRST = 12; /* cards before Show all */
  /* Whose drills? MLB = the league and its clubs */
  var FROM = [['', 'All'], ['ll', 'Little League'], ['mlb', 'MLB'], ['abca', 'ABCA'], ['more', 'Others']];
  function from(d) { var p = d.src.pub; return p === 'Little League' ? 'll' : /American Baseball Coaches/.test(p) ? 'abca' : /MLB|Astros|Giants|Reds|Padres|Phillies/.test(p) && !/UK/.test(p) ? 'mlb' : 'more'; }

  function opts(id, list, key) {
    $(id).innerHTML = list.map(function (o) { return '<button type="button" data-v="' + o[0] + '" aria-pressed="' + (st[key] === o[0]) + '">' + esc(o[1]) + '</button>'; }).join('');
    $(id).onclick = function (e) { var b = e.target.closest('button'); if (!b) return; st[key] = b.getAttribute('data-v'); st.all = false; if (key === 'who') swap(); draw(); var n = $(id).querySelector('[data-v="' + b.getAttribute('data-v') + '"]'); if (n) n.focus({ preventScroll: true }); };
  }
  /* Keep the same skill on the other side when it is there. Running and Speed are the same idea. */
  function swap() {
    if (one() && st.skill === 'baserunning') st.skill = 'speed'; else if (!one() && st.skill === 'speed') st.skill = 'baserunning';
    if (!ok(st.skill, kinds())) st.skill = one() ? 'speed' : 'fielding';
  }
  function mine() { return load('dl_pp_picks', []).filter(function (id) { return DRILL_INDEX[id]; }); }
  function mineBar() {
    var n = mine().length; $('dr-mine').hidden = !n || one();
    $('dr-mine-n').textContent = n === 1 ? '1 drill picked' : n + ' drills picked';
    $('dr-mine-go').href = 'practice.html?age=' + st.age + '&sport=' + st.sport;
  }
  function list(skill) {
    var at = K.band(st.age).i;
    return DRILLS.filter(function (d) {
      if (!(one() ? K.forOne(d) : K.forTeam(d)) || (d.sport !== 'both' && d.sport !== st.sport) || !K.covers(d, st.age)) return false;
      if (st.from && from(d) !== st.from) return false;
      var c = d.category;
      if (skill === 'games') return c === 'game' || c === 'warmup';
      if (one()) return c === skill || (skill === 'speed' && c === 'baserunning');
      return c === skill || (skill === 'baserunning' && c === 'speed' && d.side === 'team');
    }).map(function (d, i) { return [at - d.band[0], i, d]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; }); /* written closest to this age first */
  }
  function who(d) {
    if (one()) return d.who === 2 ? 'player and a helper' : 'one player';
    var h = (d.how || '').charAt(0), n = (d.how || '').slice(1);
    return h === 'P' ? 'pairs' : h === 'T' ? 'groups of ' + n : h === 'S' ? 'teams of 3 or 4' : h === 'G' ? (n === '2' ? 'two teams' : n + ' teams') : h === 'A' ? 'everyone at once' : h === 'F' ? 'up to ' + n + ' per feeder' : d.minPlayers + ' or more players';
  }
  function draw() {
    opts('q-who', [['team', 'Team'], ['one', 'Individual']], 'who');
    $('dr-lead').textContent = one() ? 'One player, alone or with a helper. Every drill links to where it came from.' : 'T-ball to high school. Every drill comes from a published source, and links to it.';
    $('q-age-l').textContent = one() ? 'How old is the player?' : 'How old are they?';
    $('foot-one').hidden = !one(); $('foot-team').hidden = one(); $('q-skill').classList.toggle('seven', one());
    opts('q-age', K.BANDS.map(function (b) { return [b.k, b.label]; }), 'age');
    opts('q-skill', kinds(), 'skill'); opts('q-sport', [['baseball', 'Baseball'], ['softball', 'Softball']], 'sport');
    opts('q-from', FROM, 'from');
    $('nums').innerHTML = K.numbers(st.age, st.sport).map(function (n) { return '<div><dt>' + n[0] + '</dt><dd>' + n[1] + '</dd></div>'; }).join('');
    var ds = list(st.skill), name = kinds().filter(function (s) { return s[0] === st.skill; })[0][1];
    $('count').textContent = ds.length ? ds.length + (st.skill === 'games' ? ' games and warm-ups' : ' ' + name.toLowerCase() + (ds.length === 1 ? ' drill' : ' drills')) : 'Nothing here yet';
    var cut = st.all || ds.length <= FIRST + 3 ? ds : ds.slice(0, FIRST);
    $('list').innerHTML = cut.map(function (d) {
      return '<li><button type="button" class="dr-card" data-id="' + d.id + '"><span><b>' + esc(d.name) + '</b><span class="meta">' + K.mins(d) + ', ' + esc(who(d)) + '</span><span class="goal">' + esc(d.goal) + '.</span><span class="from">' + esc(d.src.pub) + '</span></span></button></li>';
    }).join('');
    $('more').hidden = cut.length === ds.length; $('more').textContent = 'Show all ' + ds.length;
    $('empty').hidden = !!ds.length;
    $('empty').innerHTML = st.from ? '<b>None from this source for this age.</b> Tap All to see the rest.' : '<b>No published ' + name.toLowerCase() + ' drill made our list for this age yet.</b> Try another skill, or the next age up.';
    store('dl_dr_prefs', { who: st.who, age: st.age, sport: st.sport, skill: st.skill }); mineBar();
    if (!$('dlg').open) history.replaceState(null, '', link());
  }
  var open = null;
  function pickBtn() { var on = mine().indexOf(open) >= 0; $('d-add').textContent = on ? 'Added. Tap to take it out' : 'Add to my practice'; $('d-add').className = 'btn btn-full ' + (on ? 'btn-secondary' : 'btn-primary'); }
  function show(id, push) {
    var d = DRILL_INDEX[id]; if (!d) return; open = id;
    function field(b, t) { return t ? '<p><b>' + b + '</b> ' + esc(t) + '</p>' : ''; }
    $('d-cat').textContent = CAT_LABELS[d.category] + ', ' + K.band(st.age).label + (K.covers(d, st.age) ? '' : ' (we list it for other ages)');
    $('d-in').innerHTML = '<h2 id="d-name" tabindex="-1">' + esc(d.name) + '</h2><p class="dr-goal">' + esc(d.goal) + '.</p>' + K.source(d) +
      '<div class="dr-facts"><span class="tag">' + K.mins(d) + '</span><span class="tag">' + esc(who(d)) + '</span></div>' +
      '<h3>Set up</h3><p>' + esc(d.setup) + '</p><h3>Run it</h3><ol class="dr-steps">' + d.run.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ol>' +
      '<div class="dr-notes">' + K.notes(d, field) + '</div>' +
      (K.leveled(d) ? '<h3>' + (d.easier && d.harder ? 'Easier and harder' : d.easier ? 'Make it easier' : 'Make it harder') + '</h3><div id="d-lv"></div>' : '') +
      (d.equipment ? '<h3>Bring</h3><p>' + esc(d.equipment) + '.</p>' : '') +
      '<p class="dk-fine">The steps are the source\'s drill in our words. ' + (d.min ? 'Group sizes are' : 'Minutes and group sizes are') + ' our estimate.</p>';
    if (K.leveled(d)) { if (one()) $('d-lv').innerHTML = K.levels(d); else DrillView.panel($('d-lv'), d); }
    $('d-act').hidden = one(); $('d-share').textContent = one() ? 'Send this drill' : 'Send to a coach';
    pickBtn(); if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; $('d-name').focus({ preventScroll: true });
    var url = link() + '#' + id;
    if (push) history.pushState({ d: id }, '', url);
  }
  $('list').addEventListener('click', function (e) { var b = e.target.closest('[data-id]'); if (b) show(b.getAttribute('data-id'), true); });
  $('d-add').addEventListener('click', function () {
    var p = mine(), i = p.indexOf(open);
    if (i >= 0) p.splice(i, 1); else { if (p.length >= MAX) { DL.toast('Four is plenty for one practice. Take one out first.'); return; } p.push(open); }
    store('dl_pp_picks', p); pickBtn(); mineBar();
    DL.toast(i >= 0 ? 'Taken out.' : 'Added. Practice in a Pinch will put it in your plan.');
  });
  $('more').addEventListener('click', function () { st.all = true; draw(); var c = $('list').children[FIRST]; if (c) c.firstChild.focus({ preventScroll: true }); });
  $('d-close').addEventListener('click', function () { $('dlg').close(); });
  $('d-share').addEventListener('click', function () {
    var url = location.origin + link() + '#' + open;
    if (navigator.share) { navigator.share({ title: DRILL_INDEX[open].name, url: url }).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { DL.toast('Link copied.'); }, function () { window.prompt('Copy this link:', url); });
  });
  $('dlg').addEventListener('close', function () { if (location.hash) history.replaceState(null, '', link()); var b = $('list').querySelector('[data-id="' + open + '"]'); if (b) b.focus({ preventScroll: true }); });
  /* The phone's back button closes the drill */
  window.addEventListener('popstate', function () { var id = location.hash.slice(1); if (DRILL_INDEX[id]) show(id); else if ($('dlg').open) $('dlg').close(); });
  $('dr-mine-clear').addEventListener('click', function () { store('dl_pp_picks', []); mineBar(); });

  var h = location.hash.slice(1); /* read it before draw() tidies the address */
  draw();
  if (DRILL_INDEX[h]) {
    var d = DRILL_INDEX[h], c = d.category;
    if (!(one() ? K.forOne(d) : K.forTeam(d))) { st.who = one() ? 'team' : 'one'; swap(); }
    st.skill = c === 'warmup' || c === 'game' ? 'games' : (c === 'speed' && !one() ? 'baserunning' : c === 'baserunning' && one() ? 'speed' : ok(c, kinds()) || st.skill);
    if (!K.covers(d, st.age)) st.age = K.BANDS[d.band[0]].k;
    draw(); show(h);
  } else if (/^[a-z]+-/.test(h)) DL.toast('That drill is gone. Every drill here now comes from a published source.');
})();
