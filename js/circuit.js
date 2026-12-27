/* DugoutLab: Team Circuit
   Six answers in, a station circuit out. All content and every rule comes from js/athlete-rules.js
   (DL_RULES.buildCircuit); this file only asks, draws, times and prints.
   Storage (localStorage, never sent anywhere):
     dl_tc_prefs      last answers
     dl_circuits_v1   [ { id, title, created, o } ]  newest first, max 20. o = the answers plus the mix number. */
(function () {
  'use strict';
  var R = window.DL_RULES, T = window.DL_TANK;
  var KEY_PREFS = 'dl_tc_prefs', KEY_SAVED = 'dl_circuits_v1';
  var STAGE_KEYS = ['fun', 'learn', 'train', 'compete'];
  var COLORS = { prep: '#6E8F74', circuit: '#C89B46', water: '#7DB3D4', compete: '#3E5A43', cool: '#7A9480' };

  function $(id) { return document.getElementById(id); }
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(m) { if (window.DL && DL.toast) DL.toast(m); }
  function clock(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + ('0' + (sec % 60)).slice(-2); }

  /* ---------- answers ---------- */
  var prefs = load(KEY_PREFS, {});
  var state = {
    players: Math.max(2, Math.min(30, +prefs.players || 8)),
    stages: (prefs.stages || []).filter(function (s) { return STAGE_KEYS.indexOf(s) >= 0; }),
    minutes: [30, 45, 60].indexOf(+prefs.minutes) >= 0 ? +prefs.minutes : 45,
    adults: [1, 2, 3].indexOf(+prefs.adults) >= 0 ? +prefs.adults : 1,
    stations: [0, 3, 4, 5, 6].indexOf(+prefs.stations) >= 0 ? +prefs.stations : 0,
    gear: (prefs.gear || []).slice(),
    mix: 0
  };
  if (!state.stages.length) state.stages = ['learn'];
  var plan = null, currentId = null;

  /* gear chips: the same list the Athlete Plan asks about, minus dumbbells, and minus the tanks, which have their own box */
  $('q-gear').innerHTML = R.GEAR.filter(function (g) { return g.id !== 'db' && g.id !== 'waterbag'; }).map(function (g) {
    return '<button type="button" class="pp-opt" aria-pressed="false" data-v="' + g.id + '">' + esc(g.label) + '</button>';
  }).join('');

  function sync() {
    $('p-n').textContent = state.players;
    $('p-minus').disabled = state.players <= 2; $('p-plus').disabled = state.players >= 30;
    [['minutes', 'q-minutes'], ['adults', 'q-adults'], ['stations', 'q-stations']].forEach(function (p) {
      var row = $(p[1]).querySelectorAll('.pp-opt');
      for (var i = 0; i < row.length; i++) {
        var on = String(state[p[0]]) === row[i].getAttribute('data-v');
        row[i].classList.toggle('active', on); row[i].setAttribute('aria-checked', on ? 'true' : 'false'); row[i].tabIndex = on ? 0 : -1;
      }
    });
    [['stages', 'q-stages'], ['gear', 'q-gear']].forEach(function (p) {
      var row = $(p[1]).querySelectorAll('.pp-opt');
      for (var i = 0; i < row.length; i++) {
        var on = state[p[0]].indexOf(row[i].getAttribute('data-v')) >= 0;
        row[i].classList.toggle('active', on); row[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    });
    var auto = Math.max(3, Math.min(6, Math.ceil(state.players / 2)));
    $('auto-hint').textContent = state.stations ? '' : 'Auto gives ' + state.players + ' athletes ' + auto + ' stations, so they work in pairs.';
  }
  function changed() {
    store(KEY_PREFS, { players: state.players, stages: state.stages, minutes: state.minutes, adults: state.adults, stations: state.stations, gear: state.gear });
    sync();
    if (!$('out').hidden) { currentId = null; build(true); }
  }
  $('p-minus').addEventListener('click', function () { state.players = Math.max(2, state.players - 1); changed(); });
  $('p-plus').addEventListener('click', function () { state.players = Math.min(30, state.players + 1); changed(); });
  ['minutes', 'adults', 'stations'].forEach(function (k) {
    var row = $('q-' + k);
    row.addEventListener('click', function (e) {
      var b = e.target.closest('.pp-opt'); if (!b) return;
      state[k] = parseInt(b.getAttribute('data-v'), 10); changed();
    });
    row.addEventListener('keydown', function (e) {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(e.key) < 0) return;
      var opts = Array.prototype.slice.call(row.querySelectorAll('.pp-opt')), i = opts.indexOf(document.activeElement);
      if (i < 0) return; e.preventDefault();
      var n = opts[(i + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1) + opts.length) % opts.length];
      n.focus(); n.click();
    });
  });
  ['stages', 'gear'].forEach(function (k) {
    $('q-' + k).addEventListener('click', function (e) {
      var b = e.target.closest('.pp-opt'); if (!b) return;
      var v = b.getAttribute('data-v'), i = state[k].indexOf(v);
      if (i >= 0) { if (k === 'stages' && state[k].length === 1) { toast('Pick at least one age group.'); return; } state[k].splice(i, 1); }
      else state[k].push(v);
      if (k === 'stages') state.stages = STAGE_KEYS.filter(function (s) { return state.stages.indexOf(s) >= 0; });
      changed();
    });
  });

  /* ---------- Tidal Tanks (js/tank.js): the same box as everywhere in Train ---------- */
  function group() { return T.load().group || {}; }
  function setGroup(fn) { var s = T.load(); s.group = s.group || {}; fn(s.group); T.store(s); redo(); }
  function redo() { if (!$('out').hidden) { build(true); } }
  function drawGroup() { var g = group(), b = $('g-lv').querySelectorAll('button'); for (var i = 0; i < b.length; i++) { var on = i === (g.level || 0); b[i].classList.toggle('on', on); b[i].setAttribute('aria-pressed', on ? 'true' : 'false'); } }
  $('g-lb').value = group().lb || '';
  $('g-lb').addEventListener('input', function () { var v = this.value.trim(), n = T.readWeight(v); if (!v || n) $('g-e').textContent = ''; setGroup(function (g) { if (n) g.lb = n; else delete g.lb; }); });
  $('g-lb').addEventListener('blur', function () { var v = this.value.trim(); $('g-e').textContent = v && !T.readWeight(v) ? 'Use pounds, from 30 to 350. Numbers only.' : ''; });
  $('g-lv').addEventListener('click', function (e) { var b = e.target.closest('[data-lv]'); if (!b) return; setGroup(function (g) { g.level = +b.getAttribute('data-lv'); }); drawGroup(); });
  T.wire(redo); drawGroup();

  /* ---------- build and draw ---------- */
  function opts() { return { players: state.players, stages: state.stages.slice(), minutes: state.minutes, adults: state.adults, stations: state.stations, gear: state.gear.slice(), mix: state.mix }; }
  function titleOf(p) { return p.minutes + ' minutes, ' + p.players + ' athletes, ages ' + p.ages; }
  function groupText(p) {
    var a = p.groupSize[0], b = p.groupSize[1], size = a === b ? String(a) : a + ' or ' + b;
    if (p.groups === 1) return 'One group of ' + p.players + ', moving together';
    return p.groups + ' groups of ' + size;
  }
  function doseHtml(s, big) {
    return '<div class="tc-dose' + (big ? ' big' : '') + '">' + s.doses.map(function (d) {
      return '<div class="tc-dose-row"><span class="who">' + esc(d.stage === 'all' ? 'Everyone' : 'Ages ' + d.ages) + '</span><b>' + esc(d.dose) + '</b></div>';
    }).join('') + '</div>';
  }
  function itemsHtml(items) {
    return '<ul class="tc-items">' + items.map(function (it) {
      var w = watchOf(it.id);
      return '<li><b>' + esc(it.name) + '</b><span class="d">' + esc(it.dose) + '</span><span class="c">' + esc(it.cue) + '</span>' + (it.how ? '<span class="h">' + esc(it.how) + '</span>' : '') +
        (w.length ? '<span class="w"><i>Watch for</i> ' + esc(w[0]) + '. <i>Fix</i> ' + esc(w[1]) + '</span>' : '') + '</li>';
    }).join('') + '</ul>';
  }
  function watchOf(id) { return (window.DL_WATCH || {})[id] || []; }
  function howOf(id) { return (window.DL_HOWTO || {})[id] || []; }
  function watchHtml(id, cls) {
    var w = watchOf(id); if (!w.length) return '';
    return '<div class="' + cls + '"><div><b>Watch for</b><span>' + esc(w[0]) + '</span></div><div><b>Fix</b><span>' + esc(w[1]) + '</span></div></div>';
  }
  function stationHtml(s, p) {
    return '<li class="tc-station' + (s.coach ? ' coach' : '') + '">' +
      '<div class="tc-num"><b>' + s.n + '</b><i>' + esc(s.label) + '</i></div>' +
      '<div class="tc-sbody">' +
        (s.coach ? '<span class="tc-tag">Coach stands here</span>' : '') +
        '<h4>' + esc(s.name) + '</h4>' +
        doseHtml(s) +
        '<div class="pp-cue"><span>Cue</span> ' + esc(s.cue) + '</div>' +
        watchHtml(s.id, 'tc-watch') +
        (howOf(s.id)[1] ? '<details class="tc-how"><summary>How to do it</summary><p><b>Set up.</b> ' + esc(howOf(s.id)[0]) + '</p><p><b>Do it.</b> ' + esc(howOf(s.id)[1]) + '</p></details>' : '') +
        '<div class="tc-meta">' + esc(s.gearLabel) + (p.rounds > 1 ? ' &middot; one set per visit, ' + p.rounds + ' visits' : '') + '</div>' +
        (s.bag ? '<div class="tc-alt"><b>Fill:</b> ' + esc(s.bag) + '</div>' : '') +
        (s.harder ? '<div class="tc-alt"><b>Harder version:</b> ' + esc(s.harder) + '</div>' : '') +
        (s.alt ? '<div class="tc-alt"><b>No-jump option:</b> ' + esc(s.alt.name) + ', ' + esc(s.alt.dose) + '. For a sore knee or heel, or a kid growing fast.</div>' : '') +
      '</div></li>';
  }
  function blockHtml(b, p) {
    var head = '<div class="tc-bhead" style="border-left-color:' + COLORS[b.key] + '"><b>' + b.minutes + '</b><i>min</i></div>';
    if (b.key === 'circuit') {
      return '<li class="tc-block"><div class="tc-brow">' + head + '<div class="tc-bbody"><div class="pp-slot">In pairs &middot; rotate on the beep</div><h3>Stations</h3>' +
        '<p class="tc-bnote">' + p.stationCount + ' stations, ' + (p.rounds === 1 ? 'one lap' : p.rounds + ' laps') + '. ' + clock(p.workSec) + ' at each station, then ' + p.moveSec + ' seconds to rotate. One works, one counts, then switch. Form slips, the set is over.</p></div></div>' +
        '<ol class="tc-stations">' + p.stations.map(function (s) { return stationHtml(s, p); }).join('') + '</ol></li>';
    }
    if (b.key === 'water') return '<li class="tc-block"><div class="tc-brow">' + head + '<div class="tc-bbody"><div class="pp-slot">Everyone</div><h3>Water</h3><p class="tc-bnote">' + (p.rounds > 1 ? 'Between laps. ' : 'After the stations. ') + 'Everybody drinks.</p></div></div></li>';
    var names = { prep: 'Prep', compete: 'Compete', cool: 'Cool down' };
    return '<li class="tc-block"><div class="tc-brow">' + head + '<div class="tc-bbody"><div class="pp-slot">Everyone together</div><h3>' + names[b.key] + '</h3>' + itemsHtml(b.items || []) + '</div></div></li>';
  }
  /* the floor: stations on a ring, clockwise, the coach marked */
  function mapSvg(p) {
    var n = p.stations.length, W = 380, H = 230, cx = W / 2, cy = H / 2 + 2, rx = 96, ry = 68, out = '';
    function pt(i, k) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * rx * (k || 1), cy + Math.sin(a) * ry * (k || 1), a]; }
    out += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" class="ring"/>';
    for (var i = 0; i < n; i++) {
      var mid = -Math.PI / 2 + (i + 0.5) * 2 * Math.PI / n, mx = cx + Math.cos(mid) * rx, my = cy + Math.sin(mid) * ry;
      var deg = Math.atan2(Math.cos(mid) * ry, -Math.sin(mid) * rx) * 180 / Math.PI;
      out += '<path d="M-5,-4 L3,0 L-5,4" class="arrow" transform="translate(' + mx.toFixed(1) + ',' + my.toFixed(1) + ') rotate(' + deg.toFixed(1) + ')"/>';
    }
    p.stations.forEach(function (s, i) {
      var q = pt(i), l = pt(i, 1.42), anchor = Math.abs(Math.cos(q[2])) < 0.3 ? 'middle' : Math.cos(q[2]) > 0 ? 'start' : 'end';
      var ly = l[1] + (Math.sin(q[2]) > 0.3 ? 8 : Math.sin(q[2]) < -0.3 ? -2 : 4);
      out += '<g class="node' + (s.coach ? ' coach' : '') + '"><circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="17"/>' +
        '<text x="' + q[0].toFixed(1) + '" y="' + (q[1] + 5).toFixed(1) + '" text-anchor="middle" class="num">' + s.n + '</text>' +
        '<text x="' + l[0].toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + anchor + '" class="lab">' + esc(s.short || s.label) + '</text></g>';
    });
    out += '<text x="' + cx + '" y="' + (cy - 2) + '" text-anchor="middle" class="mid">Rotate</text><text x="' + cx + '" y="' + (cy + 13) + '" text-anchor="middle" class="mid2">clockwise</text>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Stations laid out in a ring. Groups rotate clockwise.">' + out + '</svg>' +
      '<div class="tc-legend"><span class="k coach"></span>Coach stands here<span class="k"></span>Pairs run it</div>';
  }
  function cardsHtml(p) {
    return p.stations.map(function (s) {
      return '<section class="tc-card"><div class="tc-card-top"><span class="tc-card-n">' + s.n + '</span><div><div class="tc-card-l">Station ' + s.n + ' of ' + p.stationCount + ' &middot; ' + esc(s.label) + '</div><h2>' + esc(s.name) + '</h2></div></div>' +
        doseHtml(s, true) +
        '<p class="tc-card-cue">' + esc(s.cue) + '</p>' +
        watchHtml(s.id, 'tc-card-watch') +
        '<p class="tc-card-meta">' + esc(s.gearLabel) + (s.coach ? ' &middot; Coach stands here' : '') + ' &middot; One works, one counts, then switch &middot; Next: station ' + (s.n % p.stationCount + 1) + '</p>' +
        (s.bag ? '<p class="tc-card-alt"><b>Fill:</b> ' + esc(s.bag) + '</p>' : '') +
        (s.harder ? '<p class="tc-card-alt"><b>Harder version:</b> ' + esc(s.harder) + '</p>' : '') +
        (s.alt ? '<p class="tc-card-alt"><b>No-jump option:</b> ' + esc(s.alt.name) + ', ' + esc(s.alt.dose) + '</p>' : '') +
        '<p class="tc-card-foot">DugoutLab.com &middot; Team Circuit</p></section>';
    }).join('');
  }
  function draw() {
    var p = plan;
    $('out-title').textContent = titleOf(p);
    $('out-sub').textContent = (p.tank ? 'Starting doses for every age band, with your tanks mixed in. Tap New mix' : 'Starting doses for every age band. Bodyweight first. Tap New mix') + ' for different moves with the same shape.';
    $('stats').innerHTML = [
      [p.stationCount, 'stations'], [p.rounds, p.rounds === 1 ? 'lap' : 'laps'], [clock(p.workSec), 'at each'], [p.groups, p.groups === 1 ? 'group' : 'groups']
    ].map(function (t) { return '<div class="tc-stat"><b>' + t[0] + '</b><span>' + t[1] + '</span></div>'; }).join('');
    $('bar').innerHTML = p.blocks.map(function (b) {
      var nm = { prep: 'Prep', circuit: 'Stations', water: 'Water', compete: 'Compete', cool: 'Cool' }[b.key];
      return '<div class="seg" style="flex:' + b.minutes + ' 1 0"><b>' + b.minutes + '</b><span>' + nm + '</span></div>';
    }).join('');
    $('map').innerHTML = mapSvg(p);
    $('setup').textContent = groupText(p) + '. Each group starts at a different station.' + (p.adults === 1 ? ' You stand at the filled circle.' : ' Adults stand at the filled circles.');
    $('blocks').innerHTML = p.blocks.map(function (b) { return blockHtml(b, p); }).join('');
    var used = [];
    $('rules').innerHTML = p.why.map(function (w) {
      w.sources.forEach(function (k) { if (used.indexOf(k) < 0) used.push(k); });
      return '<li>' + esc(w.text) + ' <span class="refs">' + w.sources.map(function (k) { return '[' + (used.indexOf(k) + 1) + ']'; }).join(' ') + '</span></li>';
    }).join('');
    $('sources').innerHTML = used.map(function (k) { return '<li>' + esc(R.SOURCES[k]) + '</li>'; }).join('');
    $('cards').innerHTML = cardsHtml(p);
    $('save').disabled = !!currentId; $('save').querySelector('span').textContent = currentId ? 'Saved' : 'Save';
  }
  function build(quiet) {
    plan = R.buildCircuit(opts());
    $('out').hidden = false; draw();
    if (!quiet) { $('out').scrollIntoView({ behavior: 'smooth', block: 'start' }); try { $('out-title').focus({ preventScroll: true }); } catch (e) {} }
  }
  $('build').addEventListener('click', function () { currentId = null; state.mix = 0; build(); });
  $('reshuffle').addEventListener('click', function () { currentId = null; state.mix += 1; build(true); toast('New mix. Same shape, different moves.'); });

  /* ---------- print ---------- */
  function printAs(cards) {
    document.body.classList.toggle('tc-print-cards', !!cards);
    window.print();
  }
  $('print-sheet').addEventListener('click', function () { printAs(false); });
  $('print-cards').addEventListener('click', function () { printAs(true); });
  window.addEventListener('afterprint', function () { document.body.classList.remove('tc-print-cards'); });

  /* ---------- save and reuse ---------- */
  function saved() { return load(KEY_SAVED, []); }
  function drawSaved() {
    var list = saved(), box = $('saved-list');
    if (!list.length) { box.innerHTML = '<div class="pp-empty"><b>Nothing saved yet.</b>Build a circuit, tap Save, and it waits here for next time.</div>'; return; }
    box.innerHTML = '<ul class="pp-list">' + list.map(function (c) {
      return '<li class="pp-item"><div class="pp-item-main"><b>' + esc(c.title) + '</b><span>Saved ' + esc(new Date(c.created).toLocaleDateString()) + '</span></div>' +
        '<div class="pp-item-act"><button type="button" class="btn btn-secondary" data-open="' + esc(c.id) + '">Open</button><button type="button" class="pp-del" data-del="' + esc(c.id) + '">Delete</button></div></li>';
    }).join('') + '</ul>';
  }
  $('save').addEventListener('click', function () {
    if (!plan || currentId) return;
    var list = saved(), id = 'c' + Date.now().toString(36);
    list.unshift({ id: id, title: titleOf(plan), created: Date.now(), o: opts() });
    if (!store(KEY_SAVED, list.slice(0, 20))) { toast('Could not save on this phone.'); return; }
    currentId = id; draw(); drawSaved(); toast('Saved on this phone.');
  });
  $('saved-list').addEventListener('click', function (e) {
    var o = e.target.closest('[data-open]'), d = e.target.closest('[data-del]'), list = saved();
    if (o) {
      var c = list.filter(function (x) { return x.id === o.getAttribute('data-open'); })[0]; if (!c) return;
      ['players', 'minutes', 'adults', 'stations', 'mix'].forEach(function (k) { state[k] = c.o[k]; });
      state.stages = (c.o.stages || ['learn']).slice(); state.gear = (c.o.gear || []).slice();
      currentId = c.id; sync(); build();
    } else if (d) {
      var id = d.getAttribute('data-del');
      store(KEY_SAVED, list.filter(function (x) { return x.id !== id; }));
      if (currentId === id) { currentId = null; if (plan) draw(); }
      drawSaved();
    }
  });

  /* ---------- run mode: one timer for the whole session ---------- */
  var steps = [], at = 0, left = 0, endAt = 0, running = false, tick = null, audio = null, lock = null;
  function makeSteps(p) {
    var s = [], by = {}; p.blocks.forEach(function (b) { by[b.key] = b; });
    function together(b, name, cue) {
      s.push({ kind: 'together', slot: 'Everyone together', name: name, sec: b.minutes * 60, cue: cue,
        body: b.items && b.items.length ? '<ul>' + b.items.map(function (it) { return '<li><b>' + esc(it.name) + '</b> ' + esc(it.dose) + (it.how ? '<br>' + esc(it.how) : '') + '</li>'; }).join('') + '</ul>' : '' });
    }
    var floor = '<ul>' + p.stations.map(function (x) { return '<li><b>' + x.n + '. ' + esc(x.name) + '</b> ' + esc(x.doses.map(function (d) { return d.dose; }).filter(function (d, i, a) { return a.indexOf(d) === i; }).join(' or ')) + (x.coach ? ' (coach)' : '') + '</li>'; }).join('') + '</ul>';
    together(by.prep, 'Prep', 'Tall and loose.');
    for (var r = 1; r <= p.rounds; r++) {
      for (var k = 1; k <= p.stationCount; k++) {
        var lastOfLap = k === p.stationCount, where = 'Lap ' + r + ' of ' + p.rounds + ' · Rotation ' + k + ' of ' + p.stationCount;
        s.push({ kind: 'work', auto: true, slot: where, name: 'Work', sec: p.workSec, cue: 'One works, one counts. Form slips, the set is over.', body: floor });
        if (!lastOfLap) s.push({ kind: 'move', auto: true, slot: where, name: 'Rotate', sec: p.moveSec, cue: 'Clockwise to the next station.', body: '' });
      }
      if (r < p.rounds) s.push({ kind: 'together', slot: 'Everyone', name: 'Water', sec: by.water.minutes * 60, cue: 'Everybody drinks.', body: '<p>Lap ' + (r + 1) + ' is next. Same stations, same partner.</p>' });
    }
    if (p.rounds === 1) s.push({ kind: 'together', slot: 'Everyone', name: 'Water', sec: by.water.minutes * 60, cue: 'Everybody drinks.', body: '' });
    together(by.compete, 'Compete', by.compete.items[0] ? by.compete.items[0].cue : '');
    together(by.cool, 'Cool down', 'Slow and smooth.');
    return s;
  }
  function beep(n) {
    try {
      if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      for (var i = 0; i < n; i++) {
        var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.28;
        o.frequency.value = 880; o.connect(g); g.connect(audio.destination);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        o.start(t); o.stop(t + 0.24);
      }
    } catch (e) {}
    try { if (navigator.vibrate) navigator.vibrate(n > 1 ? [300, 120, 300] : 250); } catch (e) {}
  }
  function awake(on) {
    try {
      if (on && 'wakeLock' in navigator && !lock) navigator.wakeLock.request('screen').then(function (l) { lock = l; l.addEventListener('release', function () { lock = null; }); }).catch(function () {});
      if (!on && lock) { lock.release(); lock = null; }
    } catch (e) {}
  }
  function paint() {
    var st = steps[at], dlg = $('run-dlg');
    $('run-step').textContent = 'Step ' + (at + 1) + ' of ' + steps.length;
    $('run-slot').textContent = st.slot;
    $('run-name').textContent = st.name;
    $('run-clock').textContent = clock(left);
    $('run-clock').classList.toggle('over', left <= 0 && !st.auto);
    $('run-cue').innerHTML = st.cue ? '<span>Cue</span>' + esc(st.cue) : '';
    $('run-cue').hidden = !st.cue;
    $('run-setup').innerHTML = st.body || '';
    var nx = steps[at + 1];
    $('run-up').textContent = nx ? 'Up next: ' + nx.name + (nx.kind === 'together' ? '' : ' (' + clock(nx.sec) + ')') : 'Last step. Bring it in.';
    $('run-go').textContent = running ? 'Pause' : left < st.sec && left > 0 ? 'Resume' : at === 0 && left === st.sec ? 'Start' : 'Start';
    $('run-prev').disabled = at === 0;
    $('run-next').textContent = nx ? 'Next' : 'Done';
    dlg.setAttribute('data-kind', st.kind);
  }
  function stop() { running = false; if (tick) { clearInterval(tick); tick = null; } }
  function go(i, autostart) {
    stop(); at = Math.max(0, Math.min(steps.length - 1, i)); left = steps[at].sec; paint();
    $('run-live').textContent = steps[at].name + '. ' + steps[at].slot;
    if (autostart) start();
  }
  function start() {
    if (running) return; if (left <= 0) left = steps[at].sec;
    running = true; endAt = Date.now() + left * 1000; awake(true);
    tick = setInterval(function () {
      left = (endAt - Date.now()) / 1000;
      if (left <= 0) {
        left = 0; var st = steps[at];
        if (st.auto && at < steps.length - 1) { beep(steps[at + 1].kind === 'work' ? 1 : 3); go(at + 1, steps[at + 1].auto); return; }
        beep(3); stop();
      }
      paint();
    }, 250);
    paint();
  }
  function closeRun() { stop(); awake(false); var d = $('run-dlg'); if (d.open) d.close(); }
  $('run').addEventListener('click', function () {
    if (!plan) return; steps = makeSteps(plan); go(0, false);
    var d = $('run-dlg'); if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  });
  $('run-go').addEventListener('click', function () { if (running) { stop(); paint(); } else { beep(1); start(); } });
  $('run-prev').addEventListener('click', function () { go(at - 1, false); });
  $('run-next').addEventListener('click', function () { if (at >= steps.length - 1) { closeRun(); toast('Session done. Nice work, coach.'); } else go(at + 1, false); });
  $('run-close').addEventListener('click', closeRun);
  $('run-dlg').addEventListener('close', function () { stop(); awake(false); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && running) awake(true); });

  sync(); drawSaved();
})();
