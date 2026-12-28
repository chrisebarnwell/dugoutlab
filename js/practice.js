/* DugoutLab: Practice in a Pinch
   PLAN -> RUN -> REFLECT -> REUSE, all on this phone.
   The coach answers three questions and gets one whole practice that a real program published: its parts, its order, its minutes,
   named and linked. Nothing is shuffled, and nothing is written by us. The practices are in js/practices-data.js.
   No practice of exactly that length? The closest one shows, at its own length, and the page says so. The coach can take a part out,
   and the page says that too.
   Storage (localStorage, never sent anywhere):
     dl_pp_prefs        { len, sport, age, coaches }   last answers
     dl_age             shared age group (site.js DL.getAge)
     dl_practices_v1    [ saved practice ]             newest first, max 30
     dl_pp_picks        [ drillId ]                    drills the coach added from the Drill Library
   A saved practice: { id, title, created, pid, out: [part numbers taken out], add: [drill ids], len, sport, age, reflection }
   Plans and links made before December 28, 2026 were a mix of single drills, most of them ours. Those drills are gone, so such a plan
   opens a published practice for the same age, sport and length, and says so.
   Links: ?p=w~<practice id>~<parts out>~<drills added> a shared plan, ?p=tonight the practice on the home page (js/sample-practice.js),
   ?open=<id> a saved one, &run=1 starts the timer screen. */
(function () {
  var K = DrillKit, LENS = [45, 60, 75, 90, 120], SPORTS = { baseball: 'Baseball', softball: 'Softball', both: 'Baseball or softball' };
  var KEY_SAVED = 'dl_practices_v1', KEY_PREFS = 'dl_pp_prefs', KEY_PICKS = 'dl_pp_picks';
  var P_INDEX = {}; PRACTICES.forEach(function (p, i) { p.i = i; P_INDEX[p.id] = p; });

  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function $(id) { return document.getElementById(id); }
  var esc = K.esc;
  function track(e) { if (window.DL && DL.track) DL.track(e); }
  function toast(m) { if (window.DL && DL.toast) DL.toast(m); }
  function ageKey(a) { return K.BANDS.some(function (b) { return b.k === a; }) ? a : (K.FROM_OLD[a] || ''); }
  function ageText(a) { var b = K.band(a); return /\d/.test(b.label) ? 'ages ' + b.label : b.label.toLowerCase(); }

  /* ── The answers ───────────────────────────────────────────────── */
  var prefs = load(KEY_PREFS, {}), url0 = new URLSearchParams(location.search), siteAge = window.DL && DL.getAge ? DL.getAge() : '';
  /* The coach's own last pick wins while it still matches the age set elsewhere on the site */
  var mineAge = ageKey(prefs.age) === prefs.age && prefs.age && (!siteAge || K.band(prefs.age).old === siteAge) ? prefs.age : '';
  var urlSport = url0.get('sport');
  var state = {
    len: LENS.indexOf(prefs.len) >= 0 ? prefs.len : 60,
    sport: (urlSport || prefs.sport) === 'softball' ? 'softball' : 'baseball',
    age: ageKey(url0.get('age')) || mineAge || ageKey(siteAge) || ageKey(prefs.age) || 'a78',
    coaches: [0, 1, 2, 3].indexOf(prefs.coaches) >= 0 ? prefs.coaches : 0
  };
  var ASKS = ['len', 'sport', 'age', 'coaches'], NUMS = { len: 1, coaches: 1 };
  function syncButtons() {
    ASKS.forEach(function (k) {
      var row = $('q-' + k).querySelectorAll('.pp-opt');
      for (var i = 0; i < row.length; i++) {
        var on = String(state[k]) === row[i].getAttribute('data-v');
        row[i].classList.toggle('active', on); row[i].setAttribute('aria-checked', on ? 'true' : 'false'); row[i].tabIndex = on ? 0 : -1;
      }
    });
  }
  function savePrefs() { store(KEY_PREFS, state); if (window.DL && DL.setAge) DL.setAge(K.band(state.age).old); }
  ASKS.forEach(function (k) {
    var row = $('q-' + k);
    row.addEventListener('click', function (e) {
      var b = e.target.closest('.pp-opt'); if (!b) return;
      state[k] = NUMS[k] ? parseInt(b.getAttribute('data-v'), 10) : b.getAttribute('data-v');
      syncButtons(); savePrefs(); drawPicks();
      if (!$('out').hidden) build();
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

  /* ── Finding the practice ──────────────────────────────────────── */
  function total(p) { return p.blocks.reduce(function (t, x) { return t + (x.min || 0); }, 0); }
  function fits(p) { var i = K.band(state.age).i; return i >= p.band[0] && i <= p.band[1] && (p.sport === 'both' || p.sport === state.sport); }
  function pub(p) { return p.src.short || p.src.pub; }
  /* Closest length first. Then the easier ones to run, the ones that print this age, and the ones not saved here yet. */
  function ranked() {
    var had = {}; saved().forEach(function (s) { if (s.pid) had[s.pid] = 1; });
    function score(p) {
      return Math.abs(total(p) - state.len) + [0, 0, 3, 12][p.easy || 2] + (p.ages ? 0 : 6) + (state.sport === 'softball' && p.sport === 'both' ? 2 : 0) +
        (state.coaches && state.coaches < 3 && p.coaches > state.coaches ? 40 : 0) + (p.after || 0) + (had[p.id] ? 60 : 0) + p.i / 1000;
    }
    return PRACTICES.filter(fits).sort(function (a, b) { return score(a) - score(b); });
  }

  /* ── The plan on screen ────────────────────────────────────────── */
  var plan = null;     /* { p, out: { partNo: 1 }, add: [drills] } */
  var current = null;  /* the saved practice this is, when it is one */
  var why = '';        /* '' the coach picked it, 'asked' it answers the questions, 'old' it stands in for a mix we no longer make */
  function picked() { return load(KEY_PICKS, []).map(function (id) { return DRILL_INDEX[id]; }).filter(function (d) { return d && K.forTeam(d) && (d.sport === 'both' || d.sport === state.sport); }); }
  function show(p, how, out, add, lost) { /* lost: how many added drills are no longer on the site */
    plan = { p: p, lost: lost || 0, out: {}, add: add || [] }; (out || []).forEach(function (i) { if (p.blocks[i]) plan.out[i] = 1; });
    why = how || ''; current = null; render();
  }
  function build() { var r = ranked(); if (r.length) { show(r[0], 'asked', [], picked()); track('practice_built'); } }
  function changed() { return Object.keys(plan.out).length > 0 || plan.add.length > 0; }

  /* Every part of tonight, in order, with a start time. Added drills go in before the goodbye. */
  function steps() {
    var out = [], t = 0, bs = plan.p.blocks, last = bs.length - 1, bye = /conclu|cool|wrap|clos|debrief|review|goodbye|talk/i.test(bs[last].name);
    function added() { plan.add.forEach(function (d) { out.push({ d: d, name: d.name, mins: d.duration, start: t }); t += d.duration; }); }
    bs.forEach(function (x, i) {
      if (i === last && bye) added();
      out.push({ x: x, i: i, name: x.name, mins: plan.out[i] ? 0 : (x.min || 0), start: t, gone: !!plan.out[i] });
      if (!plan.out[i]) t += x.min || 0;
    });
    if (!bye) added();
    return out;
  }
  function live() { return steps().filter(function (s) { return !s.gone; }); }
  function now() { return live().reduce(function (t, s) { return t + s.mins; }, 0); }
  function clock(m) { return Math.floor(m / 60) + ':' + (m % 60 < 10 ? '0' : '') + (m % 60); }
  function line(list, at) {
    return list.map(function (s, i) { return s.mins ? '<i style="flex:' + s.mins + '"' + (at == null ? '' : ' class="' + (i < at ? 'done' : (i === at ? 'now' : '')) + '"') + '>' + (at == null && s.mins > 3 ? s.mins : '') + '</i>' : ''; }).join('');
  }
  function field(label, text, cls) { return text ? '<p' + (cls ? ' class="' + cls + '"' : '') + '><b>' + label + '</b> ' + esc(text) + '</p>' : ''; }
  function link(p, words) { return '<a href="' + esc(p.src.url) + '" target="_blank" rel="noopener">' + words + '</a>'; }
  function pages(p) { var g = p.src.page; return !g ? '' : (/^\d+$/.test(g) ? ', page ' + g : (/^[\d.]/.test(g) ? ', pages ' + g : ', ' + g)); }
  function who(x) { return x.who ? '<p class="pp-who">' + esc(x.who) + (x.whoOurs ? '<sup>*</sup>' : '') + '</p>' : ''; }
  function ol(run) { return run && run.length ? '<ol class="dr-steps">' + run.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ol>' : ''; }

  /* How to run one part: only what the page says, plus the gaps a coach would trip on */
  function how(x, p) {
    var html = field('Set up.', x.setup) + ol(x.run) + field('Keep score.', x.win) + field((x.tips || []).length > 1 ? 'Coaching points.' : 'Coaching point.', (x.tips || []).join(' ')) +
      field('Safety.', x.safe, 'pp-safe') + (x.form ? '<p>' + link(p, 'See the throwing or catching steps on the page') + '.</p>' : '') + field('Good to know.', x.gap);
    var subs = x.stations || x.parts;
    if (subs) html += '<p class="pp-subh">' + (x.stations ? (subs.length === 2 ? 'Both at the same time' : 'All ' + subs.length + ' at the same time') : 'One after the other') + '</p>' + subs.map(function (s) {
      return '<div class="pp-subb"><h4>' + esc(s.name) + (s.min ? ' <i>' + s.min + ' min</i>' : '') + '</h4>' + (s.what ? '<p>' + esc(s.what) + '</p>' : '') + who(s) + how(s, p) + '</div>';
    }).join('');
    return html;
  }
  function drillHow(d) {
    return field('Set up.', d.setup) + ol(d.run) + K.notes(d, field) + field('Bring.', d.equipment && d.equipment + '.') + (K.leveled(d) ? K.levels(d, {}) : '') +
      '<p class="pp-src">From ' + esc(d.src.pub) + ': ' + K.link(d, esc(d.src.title)) + '</p>';
  }
  function bring() {
    var p = plan.p, a = p.bring.slice(), own = (p.bringOurs || []).slice(), have = a.join(' ').toLowerCase();
    plan.add.forEach(function (d) { K.gear(d).forEach(function (g) { if (have.indexOf(g.replace(/^an? /, '')) < 0 && own.indexOf(g) < 0) own.push(g); }); });
    return '<b>Bring:</b> ' + esc(a.join(' \u00b7 ')) + (own.length ? '. <b>We would add:</b> ' + esc(own.join(' \u00b7 ')) : '');
  }
  function coachText(n) { return n === 1 ? 'one coach can run it' : 'needs ' + n + ' coaches'; }

  /* The honest line above the plan: what does not match what was asked, and what the coach changed */
  function tell() {
    var p = plan.p, t = total(p), out = [], full = PRACTICES.filter(fits), gone = Object.keys(plan.out).length;
    if (why === 'old') out.push('That plan was a mix of drills we no longer use. Here is a real practice for the same age instead.');
    if (why && !full.some(function (x) { return x.ages; })) out.push('We have not found a practice written for ' + ageText(state.age) + ' ' + state.sport + '. This one prints no age, and it is the closest we have.');
    if (why && Math.abs(t - state.len) > 5) out.push('You asked for ' + state.len + ' minutes. The closest real practice we have for this age runs ' + t + ', and we did not ' + (t > state.len ? 'cut it to fit. Short on time? Take a part out.' : 'pad it out.'));
    if (why && state.coaches && state.coaches < 3 && p.coaches > state.coaches) out.push('It ' + coachText(p.coaches) + '. We have not found one near this length that needs fewer.');
    if (plan.lost) out.push(plan.lost === 1 ? 'One drill in this plan is no longer on the site, so it is left out.' : plan.lost + ' drills in this plan are no longer on the site, so they are left out.');
    if (gone || plan.add.length) out.push('Changed by you: ' + [gone ? gone + (gone === 1 ? ' part' : ' parts') + ' out' : '', plan.add.length ? plan.add.length + (plan.add.length === 1 ? ' drill' : ' drills') + ' added' : ''].filter(Boolean).join(', ') + '. Now ' + now() + ' minutes.');
    return out;
  }
  var openAll = false;
  function render() {
    var p = plan.p, list = steps(), said = tell();
    $('out-label').textContent = current ? 'Saved ' + new Date(current.created).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) : 'A real practice from ' + pub(p);
    $('out-title').textContent = p.name;
    $('out-blurb').textContent = p.blurb.replace(/\.$/, '') + '.';
    $('out-sub').textContent = [now() + ' minutes', SPORTS[p.sport], p.coaches ? coachText(p.coaches) : ''].filter(Boolean).join(' \u00b7 ');
    $('out-src').innerHTML = 'From ' + esc(p.src.pub) + ': ' + link(p, esc(p.src.title + pages(p))) + (p.src.by ? ', by ' + esc(p.src.by) : '') + '. ' + (p.ages ? 'Written for ' + esc(p.ages) + '.' : 'It prints no age. Showing it for this one is our call.');
    $('out-tell').hidden = !said.length; $('out-tell').innerHTML = said.map(function (s) { return '<p>' + esc(s) + '</p>'; }).join('');
    $('out-line').innerHTML = line(live());
    $('out-bring').innerHTML = bring();
    $('out-first').hidden = !p.note; $('out-first').innerHTML = p.note ? '<b>Before you start:</b> ' + esc(p.note) : '';
    $('blocks').innerHTML = list.map(function (s) {
      if (s.gone) return '<li class="pp-block pp-gone"><div class="pp-time"></div><div class="pp-body"><p>' + esc(s.name) + ' is out' + (s.x.min ? ' (' + s.x.min + ' min)' : '') + '.</p><button type="button" class="pp-swap" data-back="' + s.i + '" aria-label="Put ' + esc(s.name) + ' back">Put back</button></div></li>';
      var x = s.x, d = s.d;
      return '<li class="pp-block"><div class="pp-time"><b>' + clock(s.start) + '</b><i>' + (s.mins ? s.mins + ' min' : 'no set time') + '</i></div><div class="pp-body">' +
        (d ? '<div class="pp-slot">Added by you</div>' : '') +
        '<h3 class="pp-name">' + esc(s.name) + '</h3>' + '<p class="pp-run">' + esc(d ? d.goal + '.' : x.what) + '</p>' + (d ? '' : who(x)) +
        '<div class="pp-foot"><details class="pp-how"' + (openAll ? ' open' : '') + '><summary>How to run it</summary>' + (d ? drillHow(d) : how(x, p)) + '</details>' +
        '<button type="button" class="pp-swap" ' + (d ? 'data-drop="' + d.id + '"' : 'data-out="' + s.i + '"') + ' aria-label="Take out ' + esc(s.name) + '">Take out</button></div></div></li>';
    }).join('');
    $('star').hidden = !p.blocks.some(function hasOurs(x) { return x.whoOurs || (x.parts || x.stations || []).some(hasOurs); });
    $('open-all').textContent = openAll ? 'Hide the steps' : 'Show every step';
    drawOthers();
    $('out').hidden = false; $('build-wrap').hidden = true;
    document.body.classList.add('has-plan');
    $('save').querySelector('span').textContent = current ? 'Saved' : 'Save'; $('save').disabled = !!current;
  }
  var OTHERS = 5, moreOpen = false;
  function drawOthers() {
    var all = ranked().filter(function (p) { return p !== plan.p; }), had = {}; saved().forEach(function (s) { had[s.pid] = 1; });
    $('others').hidden = !all.length; $('next').disabled = !all.length;
    $('others-h').textContent = all.length + (all.length === 1 ? ' more real practice' : ' more real practices') + ' for ' + ageText(state.age);
    $('others-list').innerHTML = (moreOpen ? all : all.slice(0, OTHERS)).map(function (p) {
      return '<li><button type="button" data-pick="' + p.id + '"><b>' + esc(p.name) + '</b><span>' + esc(p.blurb.replace(/\.$/, '')) + '.</span><em>' + [total(p) + ' min', pub(p).replace(/^the /, ''), p.coaches ? (p.coaches === 1 ? '1 coach' : p.coaches + ' coaches') : '', had[p.id] ? 'saved' : ''].filter(Boolean).map(esc).join(' \u00b7 ') + '</em></button></li>';
    }).join('');
    $('others-more').hidden = moreOpen || all.length <= OTHERS; $('others-more').textContent = 'Show all ' + all.length;
  }
  $('others-more').addEventListener('click', function () { moreOpen = true; drawOthers(); });
  function top() { setTimeout(function () { $('out').scrollIntoView({ behavior: 'smooth', block: 'start' }); $('out-title').focus({ preventScroll: true }); }, 40); }
  $('others-list').addEventListener('click', function (e) { var b = e.target.closest('[data-pick]'); if (b) { show(P_INDEX[b.getAttribute('data-pick')], '', [], plan.add); top(); } });

  /* The questions fold away once there is a plan. Change brings them back, and every tap finds the practice again. */
  function openForm(on) { document.body.classList.toggle('editing', on); $('change').textContent = on ? 'Done' : 'Change'; $('change').setAttribute('aria-expanded', on ? 'true' : 'false'); }
  $('change').addEventListener('click', function () {
    var on = !document.body.classList.contains('editing'); openForm(on);
    (on ? $('pp-form') : $('out')).scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('build').addEventListener('click', function () { openForm(false); build(); top(); });
  /* Next practice: walks the real ones for this age, closest length first, then starts over */
  var walk = {};
  $('next').addEventListener('click', function () {
    walk[plan.p.id] = 1;
    var all = ranked(), n = all.filter(function (p) { return !walk[p.id]; })[0];
    if (!n) { walk = {}; walk[plan.p.id] = 1; n = all.filter(function (p) { return p !== plan.p; })[0]; toast('That is all of them. Starting over.'); }
    if (n) { show(n, '', [], plan.add); top(); }
  });
  $('open-all').addEventListener('click', function () { openAll = !openAll; render(); });
  $('blocks').addEventListener('click', function (e) {
    var b = e.target.closest('[data-out],[data-back],[data-drop]'); if (!b) return;
    var o = b.getAttribute('data-out'), k = b.getAttribute('data-back'), d = b.getAttribute('data-drop');
    if (o != null) { if (live().length === 1) { toast('That is the last part.'); return; } plan.out[o] = 1; }
    if (k != null) delete plan.out[k];
    if (d) { plan.add = plan.add.filter(function (x) { return x.id !== d; }); store(KEY_PICKS, load(KEY_PICKS, []).filter(function (x) { return x !== d; })); drawPicks(); }
    current = null; render(); toast(now() + ' minutes now.');
  });

  /* ── Save and the saved list ───────────────────────────────────── */
  function saved() { return load(KEY_SAVED, []); }
  function titleOf(p) { return p.name.indexOf(pub(p)) >= 0 ? p.name : p.name + ' (' + pub(p).replace(/^the /, '') + ')'; }
  function snapshot() {
    return { id: 'p' + Date.now().toString(36), title: titleOf(plan.p), created: Date.now(), pid: plan.p.id, out: Object.keys(plan.out).map(Number), add: plan.add.map(function (d) { return d.id; }),
      len: state.len, sport: state.sport, age: state.age, reflection: null };
  }
  /* Puts a saved plan or a shared link on screen. An old mix has no pid, so the closest real practice stands in for it. */
  function restore(sp) {
    if (LENS.indexOf(sp.len) >= 0) state.len = sp.len;
    if (sp.sport) state.sport = sp.sport === 'softball' ? 'softball' : 'baseball';
    state.age = ageKey(sp.age) || state.age; syncButtons();
    var p = P_INDEX[sp.pid], add = (sp.add || []).map(function (id) { return DRILL_INDEX[id]; }).filter(Boolean);
    if (p) { if (!fits(p)) { state.age = K.BANDS[p.band[0]].k; if (p.sport !== 'both') state.sport = p.sport; syncButtons(); } show(p, '', sp.out, add, (sp.add || []).filter(function (id) { return id && !DRILL_INDEX[id]; }).length); return true; }
    var r = ranked(); if (!r.length) return false;
    show(r[0], 'old', [], []); return true;
  }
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
      box.innerHTML = '<div class="pp-empty"><b>No saved practices yet.</b><span>Find one above and tap Save. It stays on this phone, ready for next week.</span></div>';
      renderResume(null); return;
    }
    box.innerHTML = '<ul class="pp-list">' + list.map(function (sp) {
      var r = sp.reflection, when = new Date(sp.created).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
      return '<li class="pp-item">' +
        '<div class="pp-item-main"><b>' + esc(sp.title) + '</b><span>' + esc(when) + (r ? ' &middot; notes saved' : '') + '</span>' +
        (r && (r.worked || r.change) ? '<p class="pp-item-note">' + (r.worked ? '<span>Worked:</span> ' + esc(r.worked) + ' ' : '') + (r.change ? '<span>Change:</span> ' + esc(r.change) : '') + '</p>' : '') +
        (r && r.again && r.again.length && sp.pid ? '<p class="pp-item-note"><span>Do again:</span> ' + esc(r.again.join(', ')) + '</p>' : '') + '</div>' +
        '<div class="pp-item-act">' +
          '<button type="button" class="btn btn-sm btn-secondary" data-open="' + sp.id + '">Open</button>' +
          '<button type="button" class="btn btn-sm btn-outline" data-reflect="' + sp.id + '">' + (r ? 'Edit notes' : 'How did it go?') + '</button>' +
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
      el.innerHTML = '<div><b>How did "' + esc(last.title) + '" go?</b><span>Thirty seconds now, and next week you will know what to run again.</span></div><button type="button" class="btn btn-outline btn-sm" data-reflect="' + last.id + '">Add notes</button>';
    } else {
      el.innerHTML = '<div><b>Pick up where you left off</b><span>' + esc(last.title) + '</span></div><button type="button" class="btn btn-secondary btn-sm" data-open="' + last.id + '">Open it</button>';
    }
    el.hidden = false;
  }
  function find(id) { var l = saved(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function openSaved(id, scroll) {
    var sp = find(id); if (!sp || !restore(sp)) return;
    if (P_INDEX[sp.pid]) { current = sp; render(); }
    track('practice_reopened');
    if (scroll !== false) top();
  }
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-open]'); if (o) { openSaved(o.getAttribute('data-open')); return; }
    var r = e.target.closest('[data-reflect]'); if (r) { openReflect(r.getAttribute('data-reflect')); return; }
    var d = e.target.closest('[data-del]'); if (d) {
      var id = d.getAttribute('data-del'), sp2 = find(id);
      if (!sp2 || !window.confirm('Delete "' + sp2.title + '"? This cannot be undone.')) return;
      store(KEY_SAVED, saved().filter(function (x) { return x.id !== id; }));
      if (current && current.id === id) current = null;
      if (plan) render();
      renderSaved(); toast('Deleted.');
    }
  });

  /* ── Reflect: three questions, all optional ────────────────────── */
  var refId = null;
  function openReflect(id) {
    var sp = find(id); if (!sp) return; refId = id;
    var r = sp.reflection || {}, had = r.again || [], p = P_INDEX[sp.pid];
    $('ref-sub').textContent = sp.title + '. Thirty seconds. Skip anything you like.';
    $('ref-worked').value = r.worked || ''; $('ref-change').value = r.change || '';
    var names = !p ? [] : p.blocks.filter(function (x, i) { return (sp.out || []).indexOf(i) < 0 && !/break|conclu|water|welcome|intro/i.test(x.name); }).map(function (x) { return x.name; })
      .concat((sp.add || []).map(function (x) { return DRILL_INDEX[x] && DRILL_INDEX[x].name; }).filter(Boolean));
    $('ref-again').hidden = !names.length;
    $('ref-chips').innerHTML = names.map(function (n) {
      return '<label class="ref-chip"><input type="checkbox" value="' + esc(n) + '"' + (had.indexOf(n) >= 0 ? ' checked' : '') + '><span>' + esc(n) + '</span></label>';
    }).join('');
    $('ref-dlg').returnValue = ''; /* a swipe back or Escape must not repeat the last answer */
    openDialog($('ref-dlg'));
  }
  $('ref-skip').addEventListener('click', function () { $('ref-dlg').close('cancel'); });
  $('ref-dlg').addEventListener('close', function () {
    if ($('ref-dlg').returnValue !== 'save' || !refId) return;
    var list = saved(), sp = null; list.forEach(function (x) { if (x.id === refId) sp = x; });
    if (!sp) return;
    sp.reflection = { worked: $('ref-worked').value.trim().slice(0, 160), change: $('ref-change').value.trim().slice(0, 160), at: Date.now(),
      again: Array.prototype.map.call($('ref-chips').querySelectorAll('input:checked'), function (i) { return i.value; }) };
    store(KEY_SAVED, list); renderSaved();
    if (current && current.id === sp.id) { current = sp; render(); }
    toast('Notes saved.');
    track('practice_reflected');
  });

  /* ── Run mode: one part at a time, big type, a countdown ───────── */
  var run = { i: 0, list: [], left: 0, timer: null, running: false, end: 0 };
  function fmt(s) { var a = Math.abs(s), m = Math.floor(a / 60), r = a % 60; return (s < 0 ? '+' : '') + m + ':' + (r < 10 ? '0' : '') + r; }
  function drawRun() {
    var s = run.list[run.i], nx = run.list[run.i + 1], x = s.x, d = s.d, w = x ? x.who : '';
    $('run-step').textContent = 'Part ' + (run.i + 1) + ' of ' + run.list.length;
    $('run-line').innerHTML = line(run.list, run.i);
    $('run-slot').textContent = (d ? 'Added by you \u00b7 ' : '') + (s.mins ? s.mins + ' min' : 'No set time');
    $('run-name').textContent = s.name;
    $('run-cue').textContent = d ? d.goal + '.' : x.what;
    $('run-who').hidden = !w; $('run-who').innerHTML = w ? '<p>' + esc(w) + '</p>' : '';
    $('run-setup').innerHTML = d ? drillHow(d) : how(x, plan.p);
    $('run-up').innerHTML = nx ? '<span>Next</span> ' + esc(nx.name) + ' <i>' + (nx.mins ? nx.mins + ' min' : '') + '</i>' : 'Last one. Finish with something they will remember.';
    drawClock();
  }
  /* Only the numbers change every second, so an open "How to run it" stays open. A part with no set time counts up. */
  function drawClock() {
    var s = run.list[run.i], sec = s.mins * 60, over = sec > 0 && run.left <= 0;
    $('run-clock').textContent = sec ? fmt(run.left) : fmt(Math.abs(run.left));
    $('run-clock').classList.toggle('over', over);
    $('run-bar').style.width = sec ? Math.max(0, Math.min(100, 100 * (1 - run.left / sec))) + '%' : '0';
    $('run-go').textContent = run.running ? 'Pause' : ((sec ? run.left < sec : run.left < 0) && !over ? 'Resume' : 'Start');
    $('run-prev').disabled = run.i === 0;
    $('run-next').textContent = run.i === run.list.length - 1 ? 'Finish' : (over || !sec ? 'Next' : 'Skip');
    $('run-next').className = 'btn ' + (over ? 'btn-primary' : 'btn-outline');
  }
  function setBlock(i) { stopTimer(); run.i = i; run.left = run.list[i].mins * 60; $('run-how').open = false; drawRun(); $('run-dlg').scrollTop = 0; $('run-dlg').querySelector('.run-main').scrollTop = 0; }
  function stopTimer() { if (run.timer) clearInterval(run.timer); run.timer = null; run.running = false; }
  /* Count from a real end time, so a locked screen or a background tab never loses minutes. */
  function tick() {
    var was = run.left;
    run.left = Math.round((run.end - Date.now()) / 1000);
    if (was > 0 && run.left <= 0) {
      $('run-live').textContent = 'Time. ' + (run.list[run.i + 1] ? 'Next up: ' + run.list[run.i + 1].name : 'Practice is done.');
      if (navigator.vibrate) navigator.vibrate([300, 120, 300]);
    }
    if (run.left < -599) stopTimer();
    drawClock();
  }
  document.addEventListener('visibilitychange', function () { if (run.running && document.visibilityState === 'visible') tick(); });
  function startRun() {
    run.list = live(); if (!run.list.length) return;
    if (!current) savePlan(); /* keep the plan if the phone reloads the page mid-practice */
    setBlock(0); openDialog($('run-dlg')); track('practice_run');
  }
  $('run').addEventListener('click', startRun);
  $('run-go').addEventListener('click', function () {
    if (run.running) { stopTimer(); drawClock(); return; }
    if (!run.list.length) return;
    run.running = true; run.end = Date.now() + run.left * 1000; run.timer = setInterval(tick, 250); drawClock();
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
  function shareCode() { return ['w', plan.p.id, Object.keys(plan.out).join(','), plan.add.map(function (d) { return d.id; }).join(',')].join('~').replace(/~+$/, ''); }
  function fromCode(code) {
    var q = String(code || '').split('~');
    if (q[0] === 'w') { if (!P_INDEX[q[1]]) return false; return restore({ pid: q[1], out: (q[2] || '').split(',').filter(Boolean).map(Number), add: (q[3] || '').split(',') }); }
    var head = q[0].split('.'), len = parseInt(head[0], 10); /* a link from before whole practices: 60.b.a78~... */
    if (!ageKey(head[2]) || !(len > 0 && len <= 120)) return false;
    return restore({ len: len, sport: head[1] === 's' ? 'softball' : 'baseball', age: head[2] });
  }
  $('share').addEventListener('click', function () {
    var url = location.origin + location.pathname + '?p=' + encodeURIComponent(shareCode()), text = titleOf(plan.p) + ', on DugoutLab';
    track('practice_shared');
    if (navigator.share) { navigator.share({ title: 'Practice plan', text: text, url: url }).catch(function () {}); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { toast('Link copied. Send it to your assistant coach.'); }, function () { window.prompt('Copy this link:', url); });
    } else { window.prompt('Copy this link:', url); }
  });
  /* On paper every step shows */
  var shut = null;
  function unfold() { if (!shut) { shut = Array.prototype.filter.call($('blocks').querySelectorAll('details'), function (d) { return !d.open; }); shut.forEach(function (d) { d.open = true; }); } }
  function fold() { (shut || []).forEach(function (d) { d.open = false; }); shut = null; }
  window.addEventListener('beforeprint', unfold); window.addEventListener('afterprint', fold);
  $('print').addEventListener('click', function () { track('practice_printed'); unfold(); window.print(); });

  /* Dialogs: native <dialog> where supported, a simple fallback otherwise */
  function openDialog(dlg) {
    if (typeof dlg.showModal === 'function') { if (!dlg.open) dlg.showModal(); }
    else { dlg.setAttribute('open', ''); }
  }

  /* ── Start ─────────────────────────────────────────────────────── */
  function drawPicks() {
    var all = load(KEY_PICKS, []).filter(function (id) { return DRILL_INDEX[id]; }), ok = picked();
    $('picks').hidden = !all.length; if (!all.length) return;
    $('picks-n').textContent = 'Your drills: ' + (ok.length ? ok.map(function (d) { return d.name; }).join(' \u00b7 ') : 'nothing yet');
    $('picks-s').textContent = ok.length < all.length ? (all.length - ok.length) + ' of your picks ' + (all.length - ok.length === 1 ? 'is' : 'are') + ' for the other sport.' : 'We add them to the practice you get.';
  }
  $('picks-clear').addEventListener('click', function () { store(KEY_PICKS, []); drawPicks(); if (plan && plan.add.length) { plan.add = []; current = null; render(); } toast('Cleared.'); });
  $('n-all').textContent = PRACTICES.length;
  syncButtons(); drawPicks(); renderSaved();
  var q = url0.get('p'), mine = url0.get('open');
  if (q === 'tonight' && window.DL_SAMPLE) q = 'w~' + DL_SAMPLE.id;
  if (q && fromCode(q)) {
    if (url0.get('p') !== 'tonight' && why !== 'old') $('out-label').textContent = 'Shared with you, from ' + pub(plan.p);
    track('practice_shared_open');
  } else if (mine && find(mine)) {
    openSaved(mine, false);
    if (url0.get('run') && plan) startRun();
  } else if (location.hash === '#saved') {
    setTimeout(function () { $('saved').scrollIntoView({ block: 'start' }); }, 30);
  }
})();
