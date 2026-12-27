/* DugoutLab: Practice in a Pinch
   PLAN -> RUN -> REFLECT -> REUSE, all on this phone.
   Storage (localStorage, never sent anywhere):
     dl_pp_prefs        { len, sport, age, kids, helpers }   last answers
     dl_age             shared age group (site.js DL.getAge)
     dl_practices_v1    [ saved practice ]            newest first, max 30
     dl_pp_again        { drillId: count }            "do again" votes from reflections
   Every activity shown is a team activity: drills tagged solo in drills-data.js are backyard homework and never land in a plan.
   A saved practice: { id, title, created, len, sport, age, kids?, helpers?, blocks: [{ key, min, ids: [] }], reflection }
   Share links carry the plan in ?p= so an assistant coach sees the same practice: 60.b.a79.k12.h1~arr:5:id~...
   Plans and links made before we asked who is there have no kids or helpers. They open as they were, with no group lines.
   Groups, stations and teams come from js/crew.js. */
(function () {
  /* Minutes per block by age, same shares as the Practice Framework at "Developing". Our judgment, not research numbers. */
  /* core = ages an activity has to cover before we call it a fit for the group. */
  var BASE = {
    a46:   { label: 'ages 4-6',   lo: 4,  hi: 6, core: [6, 6],  arr: 15, sta: 26, fix: 4,  ssg: 45, clo: 10 },
    a79:   { label: 'ages 7-9',   lo: 7,  hi: 9, core: [8, 9],  arr: 12, sta: 32, fix: 8,  ssg: 40, clo: 8  },
    a1012: { label: 'ages 10-12', lo: 10, hi: 12, core: [11, 12], arr: 10, sta: 35, fix: 10, ssg: 38, clo: 7  },
    a1315: { label: 'ages 13-15', lo: 13, hi: 15, core: [14, 14], arr: 8,  sta: 45, fix: 15, ssg: 25, clo: 7  },
    a16:   { label: 'ages 16+',   lo: 16, hi: 18, core: [16, 17], arr: 7,  sta: 45, fix: 25, ssg: 18, clo: 5  }
  };
  var SLOTS = [
    { key: 'arr', slot: 'warmup',      label: 'Arrival',              color: '#3a8a5e', n: 1 },
    { key: 'sta', slot: 'variable',    label: 'Skill stations',       color: '#5fa382', n: 2 },
    { key: 'fix', slot: 'acquisition', label: 'One focused fix',      color: '#c8862e', n: 1 },
    { key: 'ssg', slot: 'small-sided', label: 'Small-sided and live', color: '#3a8a5e', n: 1 },
    { key: 'clo', slot: 'closing',     label: 'The closer',           color: '#7a9480', n: 1 }
  ];
  var SLOT_BY_KEY = {}; SLOTS.forEach(function (s) { SLOT_BY_KEY[s.key] = s; });
  var PLAY_FIRST = { 'game-based-play': 1, 'modified-play-adm': 1, 'classic-staple': 1, 'perception-decision': 1, 'variable-practice': 1 };
  /* The closer is a short team contest ("End on a compete", Practice Framework), picked from the library by id.
     No water balloons here: they have to be filled before practice, and this plan is for tonight. */
  var CLOSERS = { 'wu-race-to-first': 1, 'wu-rock-paper-scissors-sprint': 1, 'br-sprint-first': 1, 'br-first-step': 1, 'br-rounding-bases': 1,
    'fd-two-team-pickup': 1, 'hit-home-run-derby': 1, 'ss-home-run-derby-field': 1 };
  var CLOSERS_TEEN = { 'wu-race-to-first': 1, 'wu-soccer-loose': 1, 'wu-flag-football': 1 };
  /* Leads off the bag are not allowed in fastpitch or most leagues this young, and these drills say so themselves. */
  var LEADS = { 'br-jump-read': 1, 'br-secondary-lead': 1, 'br-lead-off-first': 1, 'br-delayed-steal': 1, 'pt-pickoff-second': 1 };
  var FAVS_PER_BUILD = 3; /* favorites come back first, and the rest of the plan stays fresh */
  var LENS = [45, 60, 75, 90];
  var KEY_SAVED = 'dl_practices_v1', KEY_PREFS = 'dl_pp_prefs', KEY_AGAIN = 'dl_pp_again';

  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function $(id) { return document.getElementById(id); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function short(s, n) { s = String(s || ''); n = n || 150; if (s.length <= n) return s; var cut = s.slice(0, n); return cut.slice(0, cut.lastIndexOf(' ')) + '...'; }
  function track(e) { if (window.DL && DL.track) DL.track(e); }
  function toast(m) { if (window.DL && DL.toast) DL.toast(m); }

  /* ── State: remembered answers, sensible defaults ─────────────── */
  var prefs = load(KEY_PREFS, {});
  var urlAge = new URLSearchParams(location.search).get('age');
  var sharedAge = BASE[urlAge] ? urlAge : (window.DL && DL.getAge ? DL.getAge() : '');
  var state = {
    len: LENS.indexOf(prefs.len) >= 0 ? prefs.len : 60,
    sport: prefs.sport === 'softball' ? 'softball' : 'baseball',
    age: BASE[sharedAge] ? sharedAge : (BASE[prefs.age] ? prefs.age : 'a79'),
    kids: Crew.KIDS.indexOf(prefs.kids) >= 0 ? prefs.kids : 12,
    helpers: [0, 1, 2].indexOf(prefs.helpers) >= 0 ? prefs.helpers : 1
  };
  var crew = null; /* { kids, adults } the plan on screen was built for. null = an older plan that never said. */
  var plan = [], current = null; /* current = saved practice object when opened from the list */
  var seed = Date.now() % 100000, used = {};
  function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }

  var ASKS = ['len', 'sport', 'age', 'kids', 'helpers'], NUMS = { len: 1, kids: 1, helpers: 1 };
  function syncButtons() {
    ASKS.forEach(function (k) {
      var row = $('q-' + k).querySelectorAll('.pp-opt');
      for (var i = 0; i < row.length; i++) {
        var on = String(state[k]) === row[i].getAttribute('data-v');
        row[i].classList.toggle('active', on);
        row[i].setAttribute('aria-checked', on ? 'true' : 'false');
        row[i].tabIndex = on ? 0 : -1;
      }
    });
  }
  function savePrefs() { store(KEY_PREFS, state); if (window.DL && DL.setAge) DL.setAge(state.age); }
  ASKS.forEach(function (k) {
    var row = $('q-' + k);
    row.addEventListener('click', function (e) {
      var b = e.target.closest('.pp-opt'); if (!b) return;
      state[k] = NUMS[k] ? parseInt(b.getAttribute('data-v'), 10) : b.getAttribute('data-v');
      syncButtons(); savePrefs();
      if ($('out').hidden) return;
      current = null;
      if (k === 'kids' || k === 'helpers') refit(); else build(true);
    });
    /* Arrow keys move between options, like a native radio group */
    row.addEventListener('keydown', function (e) {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(e.key) < 0) return;
      var opts = Array.prototype.slice.call(row.querySelectorAll('.pp-opt')), i = opts.indexOf(document.activeElement);
      if (i < 0) return; e.preventDefault();
      var n = opts[(i + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1) + opts.length) % opts.length];
      n.focus(); n.click();
    });
  });

  /* ── Generation (unchanged rules, plus reuse of what worked) ──── */
  function minutes() {
    var b = BASE[state.age], L = state.len;
    function r5(p) { return Math.round(p * L / 100 / 5) * 5; }
    var arr = Math.max(5, r5(b.arr)), clo = Math.max(5, r5(b.clo)), sta = r5(b.sta), fix = r5(b.fix);
    var ssg = L - arr - clo - sta - fix;
    if (ssg < 10) { sta -= (10 - ssg); ssg = 10; }
    return { arr: arr, sta: sta, fix: fix, ssg: ssg, clo: clo };
  }
  /* tier 0: written for this age. 1: overlaps this age group. 2: a year or two off. */
  function fits(d, slot, tier) {
    var b = BASE[state.age];
    if (d.solo) return false; /* one kid and a wall: homework, not a team block */
    if (slot === 'closing') { if (!(state.age === 'a16' ? CLOSERS_TEEN : CLOSERS)[d.id]) return false; }
    else if (d.practiceSlot !== slot || d.id === 'ss-water-balloon') return false;
    if (d.sport !== 'both' && d.sport !== state.sport) return false;
    if (LEADS[d.id] && (state.sport === 'softball' || BASE[state.age].hi < 10)) return false;
    if (d.category === 'throwing' || d.category === 'pitching') return false; /* no arm programs in a pinch plan */
    if (tier === 0) return d.ageMin <= b.core[0] && d.ageMax >= b.core[1];
    if (tier === 1) return !(d.ageMax < b.lo || d.ageMin > b.hi);
    return d.ageMax >= b.lo - 3 && d.ageMin <= b.hi + 1;
  }
  function bats(d) { return d.category === 'hitting' || /\b(bats?|batters?|hitters?|tee|coach pitch(es)?)\b/i.test([d.equipment, d.setup, d.execution].join(' ')); }
  function hits(d) { return d.category === 'hitting'; }
  function takeOut(list, f) { var q = list.filter(f); return q.length ? q : list; }
  /* Can tonight's crew run it? groups > 1 means it is one of several stations going at once. */
  function teens() { return BASE[state.age].lo >= 13; }
  function crewOk(d, groups) { return !crew || (groups > 1 ? Crew.stationOk(d, crew.kids, groups) : Crew.groupsFor(d, crew.kids, crew.adults, teens()) > 0); }
  function enough(d, groups) { return !crew || d.minPlayers <= Math.floor(crew.kids / (groups || 1)); }
  /* opt: { mins: minutes each activity gets, avoid: id to skip, bat: one pick must be hitting, favs: { left: n },
            groups: stations going at once, keep: activities already in this block } */
  function choose(slot, n, opt) {
    opt = opt || {};
    var strict = true;
    function pool(tier, allowUsed, from) { return DRILLS.filter(function (d) { return fits(d, from || slot, tier) && (allowUsed || !used[d.id]) && d.id !== opt.avoid && (strict ? crewOk(d, opt.groups) : enough(d, opt.groups)); }); }
    function playFirst(p) { var play = slot === 'acquisition' ? [] : p.filter(function (d) { return PLAY_FIRST[d.principle]; }); return play.length >= n ? play : p; }
    var kept = (opt.keep || []).filter(function (d) { return !used[d.id] && crewOk(d, opt.groups); }).slice(0, n);
    kept.forEach(function (d) { used[d.id] = 1; });
    var want = n; n -= kept.length;
    var p = playFirst(pool(0));
    if (p.length < n) p = playFirst(pool(1));
    function more(list) { p = p.concat(list.filter(function (d) { return p.indexOf(d) < 0; })); }
    if (crew) {
      /* Look wider for something tonight's crew can run before settling for a long line: a skill game, then a team game, then a year or two off. */
      if (slot === 'variable') ['acquisition', 'warmup'].forEach(function (from) { [0, 1].forEach(function (t) { if (p.length < 2 * n) more(pool(t, false, from).filter(function (d) { return from !== 'warmup' || d.category === 'warmup'; })); }); });
      if (p.length < n) more(pool(2));
      if (slot === 'variable' && opt.bat && !p.some(hits)) more(pool(1).concat(pool(1, false, 'acquisition')).filter(hits));
    }
    /* Nothing for this age suits tonight's numbers? Then the age matters more, as long as there are enough kids to play it. */
    if (p.length < n && crew) { strict = false; p = playFirst(pool(0)); if (p.length < n) p = playFirst(pool(1)); }
    /* Too few stations written for this age (tee ball)? Borrow a skill game that is, before stretching the age. */
    if (p.length < n && slot === 'variable') p = p.concat(pool(0, false, 'acquisition'));
    if (p.length < n) p = pool(2);
    if (p.length < n) p = pool(1, true);
    if (p.length < n) p = pool(2, true);
    /* An 8 minute contest cannot fill 25 minutes, and a 30 minute game does not fit in 10. */
    if (opt.mins && (slot === 'small-sided' || slot === 'closing')) {
      var len = p.filter(function (d) { return d.duration <= opt.mins * 1.7 && (slot === 'closing' || d.duration * 1.7 >= opt.mins); });
      if (len.length >= n) p = len;
    }
    var again = load(KEY_AGAIN, {}), out = kept;
    while (out.length < want && p.length) {
      var c = p;
      if (opt.bat && !out.some(function (o) { return hits(o) || (slot === 'small-sided' && bats(o)); })) c = takeOut(c, slot === 'small-sided' ? bats : hits);
      if (slot === 'variable' && out.length) c = takeOut(c, function (d) { return !out.some(function (o) { return o.category === d.category; }); });
      var loved = c.filter(function (d) { return again[d.id]; });
      if (loved.length && opt.favs && opt.favs.left > 0) { c = loved; opt.favs.left--; }
      else c = c.concat(loved); /* otherwise twice as likely */
      var d = c[Math.floor(rnd() * c.length)];
      out.push(d); used[d.id] = 1; p = p.filter(function (x) { return x.id !== d.id; });
    }
    return out;
  }
  /* Long blocks get another activity instead of one drill stretched past its useful life. */
  var MOST = { arr: 12, sta: 15, fix: 15, ssg: 29, clo: 15 };
  function howMany(s, min) { var n = s.n; while (min / n > MOST[s.key]) n++; return n; }
  /* Stations going at the same time in this block. One means everyone works together. */
  function groupsIn(key, min, n) { return key === 'sta' && crew ? Math.min(n, Crew.stationGroups(crew.kids, crew.adults, min)) : 1; }
  /* favsFirst: the "Build" button brings back what the team loved. "New mix" shuffles freely. keep: { blockKey: [activities] } */
  function build(favsFirst, keep) {
    crew = { kids: state.kids, adults: state.helpers + 1 };
    used = {}; var m = minutes(), picks = {}, favs = favsFirst ? { left: FAVS_PER_BUILD } : null;
    ['ssg', 'clo', 'fix', 'sta', 'arr'].forEach(function (k) {
      var s = SLOT_BY_KEY[k]; if (m[k] <= 0) return;
      var n = howMany(s, m[k]), groups = 1, bat = false;
      /* Too many kids and too few hands for a hitting station? Then the game is where everybody bats. */
      if (k === 'ssg') bat = !DRILLS.some(function (d) { return hits(d) && (fits(d, 'variable', 1) || fits(d, 'acquisition', 1)) && crewOk(d, Crew.stationGroups(crew.kids, crew.adults, m.sta)); });
      if (k === 'sta') { groups = Crew.stationGroups(crew.kids, crew.adults, m[k]); n = Math.max(n, groups); }
      if (k === 'sta') bat = !(picks.ssg || []).concat(picks.fix || []).some(bats); /* every plan gets the bats out at least once */
      picks[k] = choose(s.slot, n, { mins: m[k] / n, favs: favs, bat: bat, groups: groups, keep: keep && keep[k] });
    });
    plan = SLOTS.filter(function (s) { return picks[s.key]; }).map(function (s) { return { s: s, min: m[s.key], drills: picks[s.key] }; });
    /* A slot with nothing that fits hands its minutes to the live block, so the clock still adds up. */
    var live = null; plan.forEach(function (p) { if (p.s.key === 'ssg') live = p; });
    plan = plan.filter(function (p) { if (p.drills.length) return true; if (live) live.min += p.min; return false; });
    render();
    track('practice_built');
  }
  /* More kids or fewer hands than planned: keep what still works, swap only what does not. */
  function refit() {
    var keep = {}, was = [];
    plan.forEach(function (p) { keep[p.s.key] = p.drills; was = was.concat(p.drills); });
    build(false, keep);
    var now = []; plan.forEach(function (p) { now = now.concat(p.drills); });
    var same = now.filter(function (d) { return was.indexOf(d) >= 0; }).length;
    toast(same === now.length ? 'Same activities, new groups.' : 'Kept ' + same + ' of ' + now.length + '. The rest changed to fit your numbers.');
  }

  function letter(i) { return String.fromCharCode(65 + i); }
  function whoLine(d, g) { return !crew ? '' : (g > 1 ? Crew.stationLine(d, crew.kids, g, teens()) : Crew.line(d, crew.kids, crew.adults, teens())); }
  /* Flatten blocks into timed steps: one step per activity, or one per round when stations go at the same time */
  function steps() {
    var out = [], t = 0;
    plan.forEach(function (p, pi) {
      var n = p.drills.length, g = groupsIn(p.s.key, p.min, n), each = p.drills.length > 1 ? Math.round(p.min / p.drills.length) : p.min;
      p.drills.forEach(function (d, di) {
        var mins = (di === p.drills.length - 1) ? (p.min - each * (p.drills.length - 1)) : each;
        var st = { pi: pi, di: di, d: d, s: p.s, start: t, mins: mins, groups: g, label: p.s.label + (n > 1 ? ' ' + letter(di) : '') };
        /* Round 1: group 1 at A, group 2 at B. Then everybody moves up one, so every kid does every station. */
        if (g > 1) { st.of = n; st.at = []; for (var i = 0; i < g; i++) st.at.push((i + di) % n); }
        out.push(st);
        t += mins;
      });
    });
    return out;
  }
  function titleFor() { return state.len + ' minutes, ' + BASE[state.age].label + (state.sport === 'softball' ? ', softball' : ''); }

  function render() {
    var again = load(KEY_AGAIN, {});
    $('out-title').textContent = current ? current.title : titleFor();
    $('out-label').textContent = current ? 'Saved ' + new Date(current.created).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) : 'Tonight\'s practice';
    drawSub();
    var html = '';
    steps().forEach(function (st) {
      var d = st.d, who = whoLine(d, st.groups);
      if (st.groups > 1 && st.di === 0) {
        html += '<li class="pp-block pp-split" style="--c:' + st.s.color + '"><div class="pp-time"><b>' + plan[st.pi].min + '</b><i>min</i></div><div class="pp-body">' +
          '<div class="pp-slot">' + esc(st.s.label) + ' &middot; at ' + st.start + ' min</div>' +
          '<h3 class="pp-name">' + esc(Crew.parts(crew.kids, st.groups, 'group')) + '</h3>' +
          '<p class="pp-run">' + (st.of > st.groups ? st.groups + ' of the ' + st.of + ' stations go at once. Each adult stays with a group.' : (st.of === 2 ? 'Both' : 'All ' + st.of) + ' stations go at once, with an adult at each.') +
          ' Switch every ' + st.mins + ' minutes until every kid has done ' + (st.of === 2 ? 'both' : 'all ' + st.of) + '.</p></div></li>';
      }
      html += '<li class="pp-block" style="--c:' + st.s.color + '">' +
        '<div class="pp-time"><b>' + st.mins + '</b><i>min</i></div>' +
        '<div class="pp-body">' +
          '<div class="pp-slot">' + esc(st.label) + ' &middot; ' + (st.groups > 1 ? 'each turn' : (st.start === 0 ? 'start' : 'at ' + st.start + ' min')) + '</div>' +
          '<h3 class="pp-name"><button type="button" data-show="' + esc(d.id) + '">' + esc(d.name) + '</button>' + (again[d.id] ? ' <span class="pp-again" title="Your team liked this one">Team favorite</span>' : '') + '</h3>' +
          (who ? '<p class="pp-who">' + esc(who) + '</p>' : '') +
          '<p class="pp-run">' + esc(short(d.setup)) + '</p>' +
          (d.cue ? '<div class="pp-cue"><span>Cue</span> ' + esc(d.cue) + '</div>' : '') +
          '<div class="pp-tools"><button type="button" data-show="' + esc(d.id) + '">How to run it</button><button type="button" data-swap="' + st.pi + ':' + st.di + '" aria-label="Swap ' + esc(d.name) + ' for another activity">Swap</button></div>' +
        '</div></li>';
    });
    $('blocks').innerHTML = html;
    $('out').hidden = false;
    $('build-wrap').hidden = true;
    $('save').textContent = current ? 'Saved' : 'Save';
    $('save').disabled = !!current;
  }

  /* The line under the title: who this plan is for, or a nudge when an older plan never said. */
  function drawSub() {
    var el = $('out-sub');
    if (!crew) {
      el.innerHTML = 'Tap a name for setup, cues, and how to make it harder or easier. <button type="button" class="pp-link" data-who>Say how many kids and helpers you have</button> and this plan fits itself to them.';
      return;
    }
    var sta = 1, all = true;
    plan.forEach(function (p) { var g = groupsIn(p.s.key, p.min, p.drills.length); if (g > 1) sta = g; p.drills.forEach(function (d) { if (!crewOk(d, g)) all = false; }); });
    el.innerHTML = '<b>' + Crew.kidsText(crew.kids) + ', ' + Crew.adultsText(crew.adults) + '.</b> ' +
      (sta > 1 ? 'Stations go at the same time, so fewer kids stand around.' : 'Everyone works together' + (crew.adults === 1 && all ? ', and nothing here needs a second adult.' : '.')) +
      ' <button type="button" class="pp-link" data-who>Change</button>';
  }
  $('out-sub').addEventListener('click', function (e) {
    if (!e.target.closest('[data-who]')) return;
    $('q-who').scrollIntoView({ behavior: 'smooth', block: 'center' });
    var on = $('q-kids').querySelector('.active'); if (on) on.focus({ preventScroll: true });
  });

  $('build').addEventListener('click', function () {
    current = null; build(true);
    setTimeout(function () { $('out').scrollIntoView({ behavior: 'smooth', block: 'start' }); $('out-title').focus({ preventScroll: true }); }, 50);
  });
  $('reshuffle').addEventListener('click', function () { seed = Date.now() % 100000; current = null; build(); });
  $('blocks').addEventListener('click', function (e) {
    var sh = e.target.closest('[data-show]'); if (sh) { showDrill(sh.getAttribute('data-show')); return; }
    var b = e.target.closest('[data-swap]'); if (!b) return;
    var ix = b.getAttribute('data-swap').split(':'), p = plan[+ix[0]], old = p.drills[+ix[1]];
    delete used[old.id];
    var nd = choose(p.s.slot, 1, { avoid: old.id, mins: p.min / p.drills.length, groups: groupsIn(p.s.key, p.min, p.drills.length) })[0];
    if (nd) { p.drills[+ix[1]] = nd; current = null; render(); toast('Swapped in ' + nd.name); }
    else { used[old.id] = 1; toast('Nothing else fits this block for this age.'); }
  });

  /* ── Save and the saved list ───────────────────────────────────── */
  function snapshot() {
    var sp = { id: 'p' + Date.now().toString(36), title: titleFor(), created: Date.now(), len: state.len, sport: state.sport, age: state.age,
      blocks: plan.map(function (p) { return { key: p.s.key, min: p.min, ids: p.drills.map(function (d) { return d.id; }) }; }), reflection: null };
    if (crew) { sp.kids = crew.kids; sp.helpers = crew.adults - 1; }
    return sp;
  }
  function restore(sp) {
    state.len = sp.len; state.sport = sp.sport; state.age = sp.age; crew = null;
    if (Crew.KIDS.indexOf(sp.kids) >= 0 && [0, 1, 2].indexOf(sp.helpers) >= 0) {
      state.kids = sp.kids; state.helpers = sp.helpers; crew = { kids: sp.kids, adults: sp.helpers + 1 };
    }
    syncButtons();
    plan = []; used = {};
    sp.blocks.forEach(function (b) {
      var s = SLOT_BY_KEY[b.key], ds = b.ids.map(function (id) { return DRILL_INDEX[id]; }).filter(Boolean);
      if (s && ds.length) { plan.push({ s: s, min: b.min, drills: ds }); ds.forEach(function (d) { used[d.id] = 1; }); }
    });
    return plan.length > 0;
  }
  function saved() { return load(KEY_SAVED, []); }
  function savePlan() {
    var list = saved(), sp = snapshot();
    list.unshift(sp); if (list.length > 30) list.length = 30;
    if (!store(KEY_SAVED, list)) return false;
    current = sp; render(); renderSaved(); track('practice_saved');
    return true;
  }
  $('save').addEventListener('click', function () {
    toast(savePlan() ? 'Saved. Find it under Your practices.' : 'This browser will not let us save. Try Print or Share instead.');
  });
  function renderSaved() {
    var list = saved(), box = $('saved-list');
    if (!list.length) {
      box.innerHTML = '<div class="pp-empty"><b>No saved practices yet.</b><span>Build one above and tap Save. It stays on this phone, ready for next week.</span></div>';
      renderResume(null); return;
    }
    box.innerHTML = '<ul class="pp-list">' + list.map(function (sp) {
      var r = sp.reflection, when = new Date(sp.created).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
      return '<li class="pp-item">' +
        '<div class="pp-item-main"><b>' + esc(sp.title) + '</b><span>' + esc(when) + (sp.kids ? ' &middot; ' + Crew.kidsText(sp.kids) + ', ' + Crew.adultsText((sp.helpers || 0) + 1) : '') + (r ? ' &middot; notes saved' : '') + '</span>' +
        (r && (r.worked || r.change) ? '<p class="pp-item-note">' + (r.worked ? '<span>Worked:</span> ' + esc(r.worked) + ' ' : '') + (r.change ? '<span>Change:</span> ' + esc(r.change) : '') + '</p>' : '') + '</div>' +
        '<div class="pp-item-act">' +
          '<button type="button" class="btn btn-sm btn-secondary" data-open="' + sp.id + '">Open</button>' +
          '<button type="button" class="btn btn-sm ' + (r ? 'btn-outline' : 'btn-primary') + '" data-reflect="' + sp.id + '">' + (r ? 'Edit notes' : 'How did it go?') + '</button>' +
          '<button type="button" class="btn btn-sm btn-outline" data-again="' + sp.id + '">Run it again</button>' +
          '<button type="button" class="pp-del" data-del="' + sp.id + '" aria-label="Delete ' + esc(sp.title) + '">Delete</button>' +
        '</div></li>';
    }).join('') + '</ul>';
    renderResume(list[0]);
  }
  /* The top-of-page nudge: reflect on the last one, or pick it back up */
  function renderResume(last) {
    var el = $('resume');
    if (!last) { el.hidden = true; return; }
    var hours = (Date.now() - last.created) / 36e5;
    if (!last.reflection && hours > 1) {
      el.innerHTML = '<div><b>How did "' + esc(last.title) + '" go?</b><span>Thirty seconds now makes next week\'s plan better.</span></div><button type="button" class="btn btn-primary btn-sm" data-reflect="' + last.id + '">Add notes</button>';
    } else {
      el.innerHTML = '<div><b>Pick up where you left off</b><span>' + esc(last.title) + '</span></div><button type="button" class="btn btn-secondary btn-sm" data-open="' + last.id + '">Open it</button>';
    }
    el.hidden = false;
  }
  function find(id) { var l = saved(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function openSaved(id, scroll) {
    var sp = find(id); if (!sp) return;
    if (!restore(sp)) { toast('Some activities in this practice are no longer in the library. Build a fresh one.'); return; }
    current = sp; render(); track('practice_reopened');
    if (scroll !== false) setTimeout(function () { $('out').scrollIntoView({ behavior: 'smooth', block: 'start' }); $('out-title').focus({ preventScroll: true }); }, 30);
  }
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-open]'); if (o) { openSaved(o.getAttribute('data-open')); return; }
    var r = e.target.closest('[data-reflect]'); if (r) { openReflect(r.getAttribute('data-reflect')); return; }
    var a = e.target.closest('[data-again]'); if (a) {
      /* Same shape, fresh copy dated today: the reuse path for a practice that worked */
      var sp = find(a.getAttribute('data-again')); if (!sp || !restore(sp)) return;
      current = null; render(); toast('Loaded. Tap Save to keep this copy.');
      setTimeout(function () { $('out').scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30); return;
    }
    var d = e.target.closest('[data-del]'); if (d) {
      var id = d.getAttribute('data-del'), sp2 = find(id);
      if (!sp2 || !window.confirm('Delete "' + sp2.title + '"? This cannot be undone.')) return;
      store(KEY_SAVED, saved().filter(function (x) { return x.id !== id; }));
      if (current && current.id === id) { current = null; if (!$('out').hidden) render(); }
      renderSaved(); toast('Deleted.');
    }
  });

  /* ── Reflect: three questions, all optional ────────────────────── */
  var refId = null;
  function openReflect(id) {
    var sp = find(id); if (!sp) return; refId = id;
    var r = sp.reflection || {}, picked = r.again || [];
    $('ref-sub').textContent = sp.title + '. Thirty seconds. Skip anything you like.';
    $('ref-worked').value = r.worked || ''; $('ref-change').value = r.change || '';
    var ids = []; sp.blocks.forEach(function (b) { b.ids.forEach(function (x) { if (DRILL_INDEX[x] && ids.indexOf(x) < 0) ids.push(x); }); });
    $('ref-chips').innerHTML = ids.map(function (x) {
      return '<label class="ref-chip"><input type="checkbox" value="' + esc(x) + '"' + (picked.indexOf(x) >= 0 ? ' checked' : '') + '><span>' + esc(DRILL_INDEX[x].name) + '</span></label>';
    }).join('');
    $('ref-dlg').returnValue = ''; /* a swipe back or Escape must not repeat the last answer */
    openDialog($('ref-dlg'));
  }
  $('ref-skip').addEventListener('click', function () { $('ref-dlg').close('cancel'); });
  $('ref-dlg').addEventListener('close', function () {
    if ($('ref-dlg').returnValue !== 'save' || !refId) return;
    var list = saved(), sp = null; list.forEach(function (x) { if (x.id === refId) sp = x; });
    if (!sp) return;
    var picks = Array.prototype.map.call($('ref-chips').querySelectorAll('input:checked'), function (i) { return i.value; });
    var before = (sp.reflection && sp.reflection.again) || [], again = load(KEY_AGAIN, {});
    before.forEach(function (x) { if (again[x]) { again[x]--; if (again[x] <= 0) delete again[x]; } });
    picks.forEach(function (x) { again[x] = (again[x] || 0) + 1; });
    store(KEY_AGAIN, again);
    sp.reflection = { worked: $('ref-worked').value.trim().slice(0, 160), change: $('ref-change').value.trim().slice(0, 160), again: picks, at: Date.now() };
    store(KEY_SAVED, list); renderSaved();
    if (current && current.id === sp.id) { current = sp; render(); }
    toast(picks.length ? 'Notes saved. Those activities come back first next time.' : 'Notes saved.');
    track('practice_reflected');
  });

  /* ── Run mode: one block at a time, big type, a countdown ──────── */
  var run = { i: 0, list: [], left: 0, timer: null, running: false, end: 0 };
  function fmt(s) { var a = Math.abs(s), m = Math.floor(a / 60), r = a % 60; return (s < 0 ? '+' : '') + m + ':' + (r < 10 ? '0' : '') + r; }
  function stepName(st) { return st.groups > 1 ? 'Round ' + (st.di + 1) + ' of ' + st.of : st.d.name; }
  function drawRun() {
    var st = run.list[run.i], nx = run.list[run.i + 1];
    $('run-step').textContent = 'Block ' + (run.i + 1) + ' of ' + run.list.length;
    if (st.groups > 1) {
      /* Several stations at once: the screen says who is where */
      var ds = plan[st.pi].drills;
      $('run-slot').textContent = st.s.label + ' · ' + st.mins + ' min';
      $('run-name').textContent = stepName(st);
      $('run-cue').hidden = true;
      $('run-setup').innerHTML = st.at.map(function (di, i) {
        return '<span class="run-grp"><b>Group ' + (i + 1) + ': ' + esc(ds[di].name) + '</b>' + (ds[di].cue ? 'Say: ' + esc(ds[di].cue) : '') + '</span>';
      }).join('');
    } else {
      $('run-slot').textContent = st.label + ' · ' + st.mins + ' min';
      $('run-name').textContent = st.d.name;
      $('run-cue').innerHTML = st.d.cue ? '<span>Say this</span> ' + esc(st.d.cue) : '';
      $('run-cue').hidden = !st.d.cue;
      $('run-setup').innerHTML = (crew ? '<b>' + esc(whoLine(st.d, 1)) + '</b> ' : '') + esc(st.d.execution || st.d.setup);
    }
    $('run-up').textContent = nx ? 'Up next: ' + (st.groups > 1 && nx.pi === st.pi ? 'every group moves up one station' : stepName(nx)) + ' (' + nx.mins + ' min)' : 'Last block. Finish with something they will remember.';
    $('run-clock').textContent = fmt(run.left);
    $('run-clock').classList.toggle('over', run.left <= 0);
    $('run-go').textContent = run.running ? 'Pause' : (run.left < st.mins * 60 && run.left > 0 ? 'Resume' : 'Start');
    $('run-prev').disabled = run.i === 0;
    $('run-next').textContent = nx ? 'Next →' : 'Done';
  }
  function setBlock(i) { stopTimer(); run.i = i; run.left = run.list[i].mins * 60; drawRun(); }
  function stopTimer() { if (run.timer) clearInterval(run.timer); run.timer = null; run.running = false; }
  /* Count from a real end time, so a locked screen or a background tab never loses minutes. */
  function tick() {
    var was = run.left;
    run.left = Math.round((run.end - Date.now()) / 1000);
    if (was > 0 && run.left <= 0) {
      $('run-live').textContent = 'Time. ' + (run.list[run.i + 1] ? 'Next up: ' + stepName(run.list[run.i + 1]) : 'Practice is done.');
      if (navigator.vibrate) navigator.vibrate([300, 120, 300]);
    }
    if (run.left < -599) stopTimer();
    drawRun();
  }
  document.addEventListener('visibilitychange', function () { if (run.running && document.visibilityState === 'visible') tick(); });
  $('run').addEventListener('click', function () {
    run.list = steps(); if (!run.list.length) return;
    if (!current) savePlan(); /* keep the plan if the phone reloads the page mid-practice */
    setBlock(0); openDialog($('run-dlg')); track('practice_run');
  });
  $('run-go').addEventListener('click', function () {
    if (run.running) { stopTimer(); drawRun(); return; }
    if (!run.list.length) return;
    run.running = true; run.end = Date.now() + run.left * 1000; run.timer = setInterval(tick, 250); drawRun();
  });
  $('run-prev').addEventListener('click', function () { if (run.i > 0) setBlock(run.i - 1); });
  $('run-next').addEventListener('click', function () {
    if (run.i < run.list.length - 1) { setBlock(run.i + 1); return; }
    stopTimer(); $('run-dlg').close();
    /* Finished: save it if needed, then ask how it went */
    if (!current) savePlan();
    if (current) openReflect(current.id);
  });
  $('run-close').addEventListener('click', function () { stopTimer(); $('run-dlg').close(); });
  $('run-dlg').addEventListener('close', stopTimer);

  /* ── Share and print ───────────────────────────────────────────── */
  function shareCode() {
    return [state.len, state.sport === 'softball' ? 's' : 'b', state.age].concat(crew ? ['k' + crew.kids, 'h' + (crew.adults - 1)] : []).join('.') + '~' +
      plan.map(function (p) { return p.s.key + ':' + p.min + ':' + p.drills.map(function (d) { return d.id; }).join(','); }).join('~');
  }
  function fromCode(code) {
    var parts = String(code || '').split('~'), head = parts.shift().split('.');
    var len = parseInt(head[0], 10), age = head[2];
    if (!BASE[age] || !(len > 0 && len <= 120)) return false;
    var blocks = parts.map(function (x) { var q = x.split(':'); return { key: q[0], min: parseInt(q[1], 10) || 0, ids: (q[2] || '').split(',') }; });
    var kids, helpers; head.slice(3).forEach(function (x) { var v = parseInt(x.slice(1), 10); if (x.charAt(0) === 'k') kids = v; if (x.charAt(0) === 'h') helpers = v; });
    return restore({ kids: kids, helpers: helpers, len: LENS.indexOf(len) >= 0 ? len : 60, sport: head[1] === 's' ? 'softball' : 'baseball', age: age, blocks: blocks });
  }
  $('share').addEventListener('click', function () {
    var url = location.origin + location.pathname + '?p=' + encodeURIComponent(shareCode());
    var text = (current ? current.title : titleFor()) + ' from DugoutLab Practice in a Pinch';
    track('practice_shared');
    if (navigator.share) { navigator.share({ title: 'Practice plan', text: text, url: url }).catch(function () {}); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { toast('Link copied. Send it to your assistant coach.'); }, function () { window.prompt('Copy this link:', url); });
    } else { window.prompt('Copy this link:', url); }
  });
  $('print').addEventListener('click', function () { track('practice_printed'); window.print(); });

  /* Dialogs: native <dialog> where supported, a simple fallback otherwise */
  function openDialog(dlg) {
    if (typeof dlg.showModal === 'function') { if (!dlg.open) dlg.showModal(); }
    else { dlg.setAttribute('open', ''); }
  }

  /* ── Start ─────────────────────────────────────────────────────── */
  syncButtons();
  renderSaved();
  var q = new URLSearchParams(location.search).get('p');
  if (q && fromCode(q)) {
    render(); $('out-label').textContent = 'Shared with you'; track('practice_shared_open');
    setTimeout(function () { $('out').scrollIntoView({ block: 'start' }); }, 30);
  } else if (location.hash === '#saved') {
    setTimeout(function () { $('saved').scrollIntoView({ block: 'start' }); }, 30);
  }
})();
