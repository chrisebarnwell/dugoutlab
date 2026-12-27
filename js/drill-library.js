/* DugoutLab: the drill library page (/drills). One library: DRILLS in js/drills-data.js plus js/drills-levels.js.
   Picks go to Practice in a Pinch through localStorage dl_pp_picks. */
(function () {
  var K = DrillKit, esc = K.esc, $ = function (id) { return document.getElementById(id); };
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var qs = new URLSearchParams(location.search), was = load('dl_dr_prefs', {}), prefs = load('dl_pp_prefs', {}), site = window.DL && DL.getAge ? DL.getAge() : '';
  var ages = {}; K.BANDS.forEach(function (b) { ages[b.k] = 1; });
  var skills = K.SKILLS.concat([['games', 'Games']]);
  function ok(v, list) { return list.some(function (x) { return x[0] === v; }) ? v : ''; }
  var st = {
    age: ages[qs.get('age')] ? qs.get('age') : (K.FROM_OLD[qs.get('age')] || (ages[was.age] && was.age) || (ages[prefs.age] && prefs.age) || K.FROM_OLD[site] || 'a78'),
    sport: (qs.get('sport') || was.sport || prefs.sport) === 'softball' ? 'softball' : 'baseball',
    skill: ok(qs.get('skill'), skills) || ok(was.skill, skills) || 'fielding', lv: ''
  };
  var MAX = 4;

  function opts(id, list, key) {
    $(id).innerHTML = list.map(function (o) { return '<button type="button" data-v="' + o[0] + '" aria-pressed="' + (st[key] === o[0]) + '">' + esc(o[1]) + '</button>'; }).join('');
    $(id).onclick = function (e) { var b = e.target.closest('button'); if (!b) return; st[key] = b.getAttribute('data-v'); draw(); };
  }
  function mine() { return load('dl_pp_picks', []).filter(function (id) { return DRILL_INDEX[id]; }); }
  function mineBar() {
    var n = mine().length; $('dr-mine').hidden = !n;
    $('dr-mine-n').textContent = n === 1 ? '1 drill picked' : n + ' drills picked';
    $('dr-mine-go').href = 'practice.html?age=' + st.age + '&sport=' + st.sport;
  }
  function list(skill) {
    return DRILLS.filter(function (d) {
      if (d.solo || (d.sport !== 'both' && d.sport !== st.sport) || !K.covers(d, st.age)) return false;
      return skill === 'games' ? !K.leveled(d) && (d.category === 'warmup' || d.category === 'small-sided') : K.leveled(d) && d.category === skill;
    });
  }
  function who(d) {
    var h = (d.how || (window.Crew && Crew.HOW[d.id]) || '').charAt(0), n = d.how ? d.how.slice(1) : '';
    return h === 'P' ? 'pairs' : h === 'T' ? 'groups of ' + n : h === 'S' ? 'teams of 3 or 4' : h === 'G' ? 'two teams' : h === 'A' ? 'everyone at once' : h === 'F' ? 'up to ' + n + ' per feeder' : d.minPlayers + ' or more players';
  }
  function draw() {
    opts('q-age', K.BANDS.map(function (b) { return [b.k, b.label]; }), 'age');
    opts('q-skill', skills, 'skill'); opts('q-sport', [['baseball', 'Baseball'], ['softball', 'Softball']], 'sport');
    opts('q-lv', [['', 'All']].concat(K.LEVELS), 'lv'); $('q-lv').hidden = st.skill === 'games';
    $('nums').innerHTML = K.numbers(st.age, st.sport).map(function (n) { return '<div><dt>' + n[0] + '</dt><dd>' + n[1] + '</dd></div>'; }).join('');
    var ds = list(st.skill), name = skills.filter(function (s) { return s[0] === st.skill; })[0][1];
    $('count').textContent = ds.length ? ds.length + (st.skill === 'games' ? ' games and warm-ups' : ' ' + name.toLowerCase() + (ds.length === 1 ? ' drill' : ' drills')) : 'Nothing here yet';
    var L = K.LEVELS.filter(function (l) { return l[0] === st.lv; })[0];
    $('list').innerHTML = ds.map(function (d0) {
      var d = K.fit(d0, st.age, st.sport), line = K.leveled(d) ? (st.lv ? '<i>' + L[1] + ':</i> ' + esc(d.lv[st.lv]) : esc(d.goal)) : esc(short(d.setup));
      return '<li><button type="button" class="dr-card" data-id="' + d.id + '">' + K.picture(d, true) + '<span><b>' + esc(d.name) + '</b><span class="meta">' + d.duration + ' min, ' + esc(who(d)) + '</span><span class="goal">' + line + '</span></span></button></li>';
    }).join('');
    $('empty').hidden = !!ds.length;
    $('empty').innerHTML = '<b>' + (st.skill === 'catching' || st.skill === 'pitching' ? 'We start ' + name.toLowerCase() + ' at 7.' : 'Try another age or skill.') + '</b> Before that, everybody plays everywhere. Fielding and throwing games are the best place to start.';
    store('dl_dr_prefs', { age: st.age, sport: st.sport, skill: st.skill }); mineBar();
    if (!$('dlg').open) history.replaceState(null, '', location.pathname + '?age=' + st.age + '&sport=' + st.sport + '&skill=' + st.skill);
  }
  function short(s) { s = String(s || ''); if (s.length < 110) return s; s = s.slice(0, 110); return s.slice(0, s.lastIndexOf(' ')) + '...'; }

  var open = null;
  function pickBtn() { var on = mine().indexOf(open) >= 0; $('d-add').textContent = on ? 'Added. Tap to take it out' : 'Add to my practice'; $('d-add').className = 'btn btn-full ' + (on ? 'btn-secondary' : 'btn-primary'); }
  function show(id, push) {
    var d0 = DRILL_INDEX[id]; if (!d0 || d0.solo) return; var d = K.fit(d0, st.age, st.sport), lv = K.leveled(d); open = id;
    $('d-cat').textContent = CAT_LABELS[d.category] + ', ' + (lv ? K.band(st.age).label + (K.covers(d, st.age) ? '' : ' (written for another age)') : 'ages ' + d.ageMin + ' to ' + d.ageMax);
    var h = '<h2 id="d-name" tabindex="-1">' + esc(d.name) + '</h2>';
    if (lv) {
      h += '<p class="dr-goal">' + esc(d.goal) + '</p>' + K.picture(d) +
        '<div class="dr-facts"><span class="tag">' + d.duration + ' min</span><span class="tag">' + esc(who(d)) + '</span></div>' +
        '<h3>Set up</h3><p>' + esc(d.setup) + '</p><h3>Run it</h3><ol class="dr-steps">' + d.run.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ol>' +
        '<p><b>Keep score.</b> ' + esc(d.win) + '</p><p class="dr-say"><span>Say this, and only this</span>"' + esc(d.cue) + '"</p>' +
        '<h3>Same drill, three levels</h3><div id="d-lv"></div>' +
        '<h3>If it goes wrong</h3><dl class="dr-fix"><dt>You see</dt><dd>' + esc(d.miss) + '</dd><dt>Do this</dt><dd>' + esc(d.fix) + '</dd></dl>' +
        '<p class="dr-safe"><b>Safety.</b> ' + esc(d.safe) + '</p><h3>Bring</h3><p>' + esc(d.equipment) + '.</p><p class="dk-fine"><b>Why this one.</b> ' + esc(d.why) + '</p>' + (d.ran ? '<p class="dk-fine">A youth team has played this one at practice, mostly around ages 8 to 10. The three levels and the other ages are our own.</p>' : '');
    } else {
      h += '<div class="dr-facts"><span class="tag">' + d.duration + ' min</span><span class="tag">' + esc(who(d)) + '</span></div><h3>Set up</h3><p>' + esc(d.setup) + '</p><h3>Run it</h3><p>' + esc(d.execution) + '</p>' +
        '<p class="dr-say"><span>Say this</span>' + esc(d.cue) + '</p><h3>Easier</h3><p>' + esc(d.regression) + '</p><h3>Harder</h3><p>' + esc(d.progressions) + '</p><h3>Watch for</h3><p>' + esc(d.watchFor) + '</p><h3>Bring</h3><p>' + esc(d.equipment) + '.</p>';
    }
    $('d-in').innerHTML = h; if (lv) DrillView.panel($('d-lv'), d, { first: st.lv });
    pickBtn(); if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; $('d-name').focus({ preventScroll: true });
    var url = location.pathname + '?age=' + st.age + '&sport=' + st.sport + '&skill=' + st.skill + '#' + id;
    if (push) history.pushState({ d: id }, '', url);
  }
  $('list').addEventListener('click', function (e) { var b = e.target.closest('[data-id]'); if (b) show(b.getAttribute('data-id'), true); });
  $('d-add').addEventListener('click', function () {
    var p = mine(), i = p.indexOf(open);
    if (i >= 0) p.splice(i, 1); else { if (p.length >= MAX) { DL.toast('Four is plenty for one practice. Take one out first.'); return; } p.push(open); }
    store('dl_pp_picks', p); pickBtn(); mineBar();
    DL.toast(i >= 0 ? 'Taken out.' : 'Added. Practice in a Pinch will build around it.');
  });
  $('d-close').addEventListener('click', function () { $('dlg').close(); });
  $('d-share').addEventListener('click', function () {
    var url = location.origin + location.pathname + '?age=' + st.age + '&sport=' + st.sport + '&skill=' + st.skill + '#' + open;
    if (navigator.share) { navigator.share({ title: DRILL_INDEX[open].name, url: url }).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { DL.toast('Link copied.'); }, function () { window.prompt('Copy this link:', url); });
  });
  $('dlg').addEventListener('close', function () { if (location.hash) history.replaceState(null, '', location.pathname + '?age=' + st.age + '&sport=' + st.sport + '&skill=' + st.skill); var b = $('list').querySelector('[data-id="' + open + '"]'); if (b) b.focus({ preventScroll: true }); });
  /* The phone's back button closes the drill */
  window.addEventListener('popstate', function () { var id = location.hash.slice(1); if (DRILL_INDEX[id]) show(id); else if ($('dlg').open) $('dlg').close(); });
  $('dr-mine-clear').addEventListener('click', function () { store('dl_pp_picks', []); mineBar(); });

  var h = location.hash.slice(1); /* read it before draw() tidies the address */
  draw();
  if (DRILL_INDEX[h]) { var d = DRILL_INDEX[h]; if (K.leveled(d) && !K.covers(d, st.age)) { st.age = K.BANDS[d.band[0]].k; draw(); } show(h); }
})();
