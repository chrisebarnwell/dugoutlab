// ── DUGOUTLAB: SITE.JS ────────────────────────────────────────────

// ── Mobile nav ────────────────────────────────────────────────────
function toggleMenu() {
  var m = document.getElementById('mobile-menu');
  if (!m) return;
  var open = m.classList.toggle('open');
  var b = document.getElementById('menu-btn');
  if (b) b.setAttribute('aria-expanded', open ? 'true' : 'false');
}

// Escape closes the phone menu and returns focus to its button
document.addEventListener('keydown', function (e) {
  var m = document.getElementById('mobile-menu');
  if (e.key === 'Escape' && m && m.classList.contains('open')) { toggleMenu(); var b = document.getElementById('menu-btn'); if (b) b.focus(); }
});

// Close mobile menu on outside click
document.addEventListener('click', function(e) {
  var menu = document.getElementById('mobile-menu');
  var btn  = document.getElementById('menu-btn');
  if (menu && menu.classList.contains('open')) {
    if (!menu.contains(e.target) && (!btn || !btn.contains(e.target))) {
      menu.classList.remove('open');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    }
  }
});

// ── Drill detail modal ─────────────────────────────────────────────
function showDrill(id) {
  if (!id || typeof DRILLS === 'undefined') return;
  var drill = DRILL_INDEX[id];
  if (!drill) return;

  var modal = document.getElementById('drill-modal');
  if (!modal) return;

  var col = CAT_COLORS[drill.category] || '#888';
  var catLabel = CAT_LABELS[drill.category] || drill.category;

  document.getElementById('modal-cat').textContent   = catLabel;
  document.getElementById('modal-name').textContent  = drill.name;
  document.getElementById('modal-dur').textContent   = drill.duration + ' min';
  document.getElementById('modal-players').textContent = (drill.minPlayers || 1) + '+ players';
  document.getElementById('modal-equip').textContent = drill.equipment || '';
  document.getElementById('modal-setup').textContent = drill.setup || '';
  document.getElementById('modal-exec').textContent  = drill.execution || '';
  document.getElementById('modal-cue').textContent   = drill.cue || '';
  document.getElementById('modal-why').textContent   = drill.why || '';

  // New enhanced fields: hide the entire box if data is missing or empty
  function setOrHide(elId, value) {
    var el = document.getElementById(elId);
    if (!el) return;
    var text = (value || '').toString().trim();
    el.textContent = text;
    // Walk up to the nearest "box" container and hide it if empty
    var box = el.closest('.modal-cue-box, .modal-why-box, [data-modal-box]') || el.parentElement;
    if (box) box.style.display = text ? '' : 'none';
  }
  setOrHide('modal-watch', drill.watchFor);
  setOrHide('modal-prog',  drill.progressions);
  setOrHide('modal-reg',   drill.regression);

  // Sport badge
  var sportEl = document.getElementById('modal-sport');
  if (sportEl) {
    var sportLabels = { both: 'Baseball & Softball', baseball: 'Baseball', softball: 'Softball' };
    sportEl.textContent = sportLabels[drill.sport] || 'Baseball & Softball';
  }

  var header = document.getElementById('modal-header');
  if (header) header.style.background = col;

  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeDrillModal() {
  var modal = document.getElementById('drill-modal');
  if (modal) modal.classList.remove('open');
  document.body.style.overflow = '';
}

// Close modal on overlay click
document.addEventListener('click', function(e) {
  var modal = document.getElementById('drill-modal');
  if (modal && modal.classList.contains('open') && e.target === modal) {
    closeDrillModal();
  }
});

// Close modal on Escape key
document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') closeDrillModal();
});

// ── Email capture ──────────────────────────────────────────────────
function submitEmail(formId, confirmId) {
  var form    = document.getElementById(formId);
  var confirm = document.getElementById(confirmId);
  if (!form) return;

  var input = form.querySelector('input[type="email"]');
  if (!input || !input.value.includes('@')) {
    input && (input.style.borderColor = '#c0392b');
    return;
  }

  // Store locally (ready to wire to Mailchimp/Beehiiv when ready)
  var emails = JSON.parse(localStorage.getItem('dl_emails') || '[]');
  if (!emails.includes(input.value)) {
    emails.push(input.value);
    localStorage.setItem('dl_emails', JSON.stringify(emails));
  }

  if (confirm) {
    confirm.style.display = 'block';
    form.style.display = 'none';
  }
}

// Handle Enter key on email inputs
document.addEventListener('keydown', function(e) {
  if (e.key === 'Enter' && e.target.type === 'email') {
    var form    = e.target.closest('[id$="-form"]');
    var confirm = form ? document.getElementById(form.id.replace('-form','-confirm')) : null;
    if (form && confirm) submitEmail(form.id, confirm.id);
  }
});

// ── You are here: light the current section in every menu ─────────
// One map: each page belongs to one top-nav section. Top nav, hamburger
// and footer all light the same way, so the site reads as one site.
var DL_SECTION = (function () {
  var path = window.location.pathname;
  var page = path.split('/').pop() || 'index.html';
  if (page.indexOf('.') < 0) page += '.html';
  if (path.indexOf('/articles/') >= 0) return { page: page, section: 'tools.html' };
  /* The three weekly tools light their own spot. Every other page lives under More. */
  var MAP = {
    '': ['index.html', '404.html'],
    'practice.html': ['practice.html'],
    'lineup.html': ['lineup.html', 'lineups.html'],
    'drills.html': ['drills.html']
  };
  var sec = 'tools.html';
  Object.keys(MAP).forEach(function (k) { if (MAP[k].indexOf(page) >= 0) sec = k; });
  return { page: page, section: sec };
})();
(function () {
  function file(a) { return (a.getAttribute('href') || '').split('/').pop().split('#')[0]; }
  document.querySelectorAll('.nav-links a, .mobile-menu a').forEach(function (a) {
    if (DL_SECTION.section && file(a) === DL_SECTION.section) { a.classList.add('active'); a.setAttribute('aria-current', 'page'); }
  });
  document.querySelectorAll('.footer-links a').forEach(function (a) {
    if (file(a) === DL_SECTION.page) { a.classList.add('active'); a.setAttribute('aria-current', 'page'); }
  });
})();

// ── Field bar: thumb-reach tool tabs on phones ─────────────────────
(function () {
  if (document.body.hasAttribute('data-nobar') || document.querySelector('.fieldbar')) return;
  var page = DL_SECTION.page;
  var I = {
    home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
    practice: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
    lineup: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 4.5v15M15 4.5v15"/>',
    drills: '<path d="M4 19V14M10 19V9.5M16 19V5"/><path d="M3 19.5h18"/>',
    more: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'
  };
  var tabs = [
    ['index.html', 'Home', 'home', ''],
    ['practice.html', 'Practice', 'practice', 'practice.html'],
    ['lineup.html', 'Lineups', 'lineup', 'lineup.html'],
    ['drills.html', 'Drills', 'drills', 'drills.html'],
    ['tools.html', 'More', 'more', 'tools.html']
  ];
  var nav = document.createElement('nav');
  nav.className = 'fieldbar';
  nav.setAttribute('aria-label', 'Quick tools');
  nav.innerHTML = tabs.map(function (t) {
    var on = t[0] === page || (t[3] && t[3] === DL_SECTION.section);
    return '<a href="/' + t[0] + '"' + (on ? ' class="on" aria-current="page"' : '') + '>' +
      '<svg viewBox="0 0 24 24" aria-hidden="true">' + I[t[2]] + '</svg><span>' + t[1] + '</span></a>';
  }).join('');
  document.body.appendChild(nav);
  document.body.classList.add('has-fieldbar');
})();

// ── Keep the screen awake on field tools ───────────────────────────
(function () {
  var page = window.location.pathname.split('/').pop() || 'index.html';
  if (page.indexOf('.') < 0) page += '.html'; /* Cloudflare serves /practice, not /practice.html */
  var FIELD = ['pitch-tracker.html', 'h2f.html', 'lineup.html', 'practice.html',
               'game.html', 'arena.html', 'field-layout.html'];
  if (FIELD.indexOf(page) < 0 || !('wakeLock' in navigator)) return;
  var lock = null;
  function grab() {
    if (lock || document.visibilityState !== 'visible') return;
    navigator.wakeLock.request('screen').then(function (l) {
      lock = l;
      l.addEventListener('release', function () { lock = null; });
    }).catch(function () {});
  }
  document.addEventListener('pointerdown', grab, { passive: true });
  document.addEventListener('visibilitychange', grab);
  grab();
})();

// ── Account: sign in / sign out in every menu ──────────────────────
// One DugoutLab account across tools. Writes the shared session keys every
// tool already reads (dl_pitch, dl_game2; Athlete Plan picks these up).
(function () {
  var KEYS = ['dl_pitch', 'dl_game2'];
  function get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function session() {
    for (var i = 0; i < KEYS.length; i++) { var a = get(KEYS[i]); if (a && a.token) return a; }
    var ap = get('dl_athlete_v1'); if (ap && ap.account && ap.account.token) return { token: ap.account.token, account: { name: ap.account.name } };
    return null;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function setSession(j) {
    var v = JSON.stringify({ token: j.token, account: j.account || null });
    try {
      localStorage.setItem('dl_pitch', v); var g = get('dl_game2') || {};
      if (!g.account || !j.account || g.account.id !== j.account.id) { delete g.player; localStorage.removeItem('dl_team_v1'); localStorage.removeItem('dl_team_cur'); }
      g.token = j.token; g.account = j.account || null; localStorage.setItem('dl_game2', JSON.stringify(g));
    } catch (e) {}
  }
  /* The server no longer knows this sign-in. Forget it here and keep everything saved on the phone. */
  function sessionLost() {
    KEYS.forEach(function (k) { var a = get(k); if (a && a.token) { delete a.token; delete a.account; try { localStorage.setItem(k, JSON.stringify(a)); } catch (e) {} } });
    var ap = get('dl_athlete_v1'); if (ap && ap.account) { ap.account = null; try { localStorage.setItem('dl_athlete_v1', JSON.stringify(ap)); } catch (e) {} }
  }
  window.dlSessionLost = sessionLost;
  /* Sign-ins from before the emailed code open nothing now, so drop them quietly. */
  (function () { var a = session(); if (a && String(a.token).indexOf('s2_') !== 0) sessionLost(); })();
  function signOut() {
    var ap = get('dl_athlete_v1'), unsynced = false;
    if (ap && ap.athletes) Object.keys(ap.athletes).forEach(function (k) { if (ap.athletes[k].dirty) unsynced = true; });
    if (unsynced && !window.confirm('Some Athlete Plan changes on this phone have not backed up yet. Sign out anyway and lose them?')) return;
    var now = session();
    if (now) { try { fetch('/api/signout', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: now.token }) }).catch(function () {}); } catch (e) {} }
    try {
      localStorage.removeItem('dl_team_v1'); localStorage.removeItem('dl_team_cur');
      localStorage.removeItem('dl_pitch'); localStorage.removeItem('dl_pitch_live'); localStorage.removeItem('dl_game2');
      localStorage.removeItem('dl_athlete_v1'); localStorage.removeItem('dl_last_email');
    } catch (e) {}
    window.location.reload();
  }
  var css = document.createElement('style');
  css.textContent =
    '.acct-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 0 0}' +
    '.acct-row small{font-size:14px;color:var(--ink-soft)}' +
    '.acct-row b{display:block;color:var(--ink);font-size:1rem}' +
    '.mobile-menu .acct-row a.acct-team{display:inline-flex;min-height:44px;border:0;font:600 1rem/1 var(--dl-body);color:var(--gold)}' +
    '.acct-btn{min-height:48px;font-weight:700;font-size:1rem;border-radius:var(--dl-r-button);padding:0 20px;border:1.5px solid var(--fill);background:var(--fill);color:var(--on-fill)}' +
    '.acct-btn.ghost{background:none;color:var(--ink);border-color:var(--line-strong)}' +
    '.acct-bg{position:fixed;inset:0;z-index:10000;background:var(--dl-dim);display:flex;align-items:flex-end;justify-content:center}' +
    '.acct-sh{width:100%;max-width:480px;background:var(--forest2);border-radius:var(--dl-r-card) var(--dl-r-card) 0 0;padding:24px 20px calc(20px + env(safe-area-inset-bottom));color:var(--ink)}' +
    '@media (min-width:769px){.acct-bg{align-items:center}.acct-sh{border-radius:var(--dl-r-card)}}' +
    '.acct-sh h3{font-size:1.625rem;margin-bottom:6px}' +
    '.acct-sh p{color:var(--ink-soft);font-size:1rem}' +
    '.acct-sh input[type=email],.acct-sh input[type=text]{width:100%;min-height:52px;margin-top:12px;padding:0 14px;border-radius:var(--dl-r-input);border:1.5px solid var(--line-strong);background:var(--forest2);color:var(--ink);font:400 1rem var(--dl-body)}' +
    '.acct-sh label{display:flex;gap:12px;align-items:flex-start;margin-top:14px;font-size:15px;color:var(--ink-soft)}' +
    '.acct-sh label input{width:22px;height:22px;flex:none;accent-color:var(--fill)}' +
    '.acct-sh .go{width:100%;justify-content:center;margin-top:14px;min-height:54px;border-radius:var(--dl-r-button);border:0;background:var(--fill);color:var(--on-fill);font-size:var(--dl-size-button)}' +
    '.acct-sh .acct-code{letter-spacing:.35em;font-size:1.625rem;font-weight:700;text-align:center;font-variant-numeric:tabular-nums}' +
    '.acct-sh .lb{display:block;margin-top:14px;font-size:15px;font-weight:600;color:var(--ink)}.acct-sh .lb + input{margin-top:6px}' +
    '.acct-sh .hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}' +
    '.acct-sh .err{color:var(--danger);font-size:15px;margin-top:8px;min-height:1em}' +
    '.acct-sh .x{background:none;border:0;color:var(--ink-soft);min-height:44px;width:100%}';
  document.head.appendChild(css);

  /* One sheet for everyone, new or returning: email, then the six-digit code we send, then a name if the account is new.
     dlSignIn({ app, role, note, onDone, onSkip }) - all optional. Without onDone the page reloads signed in.
     onSkip runs when they close the sheet without signing in. */
  function openSignIn(opt) {
    opt = opt && !opt.target ? opt : {};
    var menu = document.getElementById('mobile-menu'); if (menu) menu.classList.remove('open');
    var from = document.activeElement, step = 'email', email = '', code = '', busy = false, bg = document.createElement('div'); bg.className = 'acct-bg';
    try { email = localStorage.getItem('dl_last_email') || ''; } catch (e) {}
    function q(x) { return bg.querySelector(x); }
    function close() { document.removeEventListener('keydown', key); bg.remove(); if (from && from.focus) try { from.focus(); } catch (e) {} }
    function skip() { close(); if (opt.onSkip) opt.onSkip(); }
    function key(e) {
      if (e.key === 'Escape') return skip();
      if (e.key !== 'Tab') return;
      var f = bg.querySelectorAll('input:not([tabindex="-1"]),button:not(:disabled)'), first = f[0], last = f[f.length - 1];
      if (!bg.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    function post(path, body) {
      return fetch('/api/' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) throw Object.assign(new Error(j.error || 'That did not work. Try again.'), { over: j.over });
          return j;
        });
      }, function () { throw new Error('No connection. Try again when you have signal.'); });
    }
    function say(m) { q('#acct-err').textContent = m || ''; }
    function send(again) {
      if (busy) return; if (q('#acct-e')) email = String(q('#acct-e').value || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return say('That email does not look right.');
      busy = true; say(again ? 'Sending a new code...' : ''); q('#acct-go').disabled = true;
      post('signin-code', { email: email, website: q('#acct-hp') ? q('#acct-hp').value : '' }).then(function () {
        busy = false; step = 'code'; draw(again ? 'New code sent. Only the newest one works.' : '');
      }).catch(function (e) { busy = false; q('#acct-go').disabled = false; say(e.message); });
    }
    function verify() {
      if (busy) return; var body = { email: email, app: opt.app || 'site' }; if (opt.role) body.role = opt.role;
      if (step === 'code') { code = String(q('#acct-c').value || '').replace(/\D/g, ''); if (code.length !== 6) return say('Type all six numbers.'); }
      else {
        body.name = String(q('#acct-n').value || '').trim(); body.adult = q('#acct-a').checked;
        if (body.name.length < 2) return say('Add your first name.');
        if (!body.adult) return say('Check the box to confirm you are the adult signing up.');
      }
      body.code = code; busy = true; say(''); q('#acct-go').disabled = true;
      post('signin-verify', body).then(function (j) {
        busy = false;
        if (j.isNew) { step = 'name'; return draw(); }
        setSession(j); try { localStorage.setItem('dl_last_email', email); localStorage.setItem('dl_email_ok', JSON.stringify({ email: email, at: Date.now() })); } catch (e) {}
        if (opt.onDone) { close(); opt.onDone(j); } else window.location.reload();
      }).catch(function (e) {
        busy = false; if (e.over && step === 'name') { step = 'code'; return draw(e.message); }
        q('#acct-go').disabled = false; say(e.message); if (q('#acct-c')) q('#acct-c').select();
      });
    }
    function draw(msg) {
      var h = { email: 'Sign in or sign up', code: 'Check your email', name: 'One last thing' }[step];
      bg.innerHTML = '<form class="acct-sh" role="dialog" aria-modal="true" aria-labelledby="acct-h" novalidate><h3 id="acct-h">' + h + '</h3>' +
        (step === 'email' ? '<p>' + esc(opt.note || 'One account for every tool.') + ' We email you a six-digit code. No password.</p>' +
            '<label class="lb" for="acct-e">Your email</label><input type="email" id="acct-e" placeholder="you@email.com" autocomplete="email" inputmode="email" maxlength="120" value="' + esc(email) + '"><input type="text" class="hp" id="acct-hp" tabindex="-1" autocomplete="off" aria-hidden="true">' :
          step === 'code' ? '<p>We sent a code to <b>' + esc(email) + '</b>. It lasts 10 minutes. If you do not see it, look in spam.</p>' +
            '<label class="lb" for="acct-c">Six-digit code</label><input type="text" class="acct-code" id="acct-c" inputmode="numeric" autocomplete="one-time-code" maxlength="7">' :
            '<p>That email is new here. Add your name and you are in.</p><label class="lb" for="acct-n">Your first name</label><input type="text" id="acct-n" autocomplete="given-name" maxlength="40">' +
            '<label><input type="checkbox" id="acct-a"> <span>I am 18 or older, and I am a parent, a guardian or an adult coach.</span></label>') +
        '<div class="err" id="acct-err" role="status">' + esc(msg || '') + '</div><button type="submit" class="go" id="acct-go">' + { email: 'Email me a code', code: 'Sign in', name: 'Create my account' }[step] + '</button>' +
        (step === 'code' ? '<button type="button" class="x" id="acct-re">Send a new code</button><button type="button" class="x" id="acct-ch">Use a different email</button>' : '') +
        '<button type="button" class="x" id="acct-x">Not now</button></form>';
      q('form').addEventListener('submit', function (e) { e.preventDefault(); step === 'email' ? send() : verify(); });
      q('#acct-x').onclick = skip;
      if (step === 'code') {
        q('#acct-re').onclick = function () { send(true); }; q('#acct-ch').onclick = function () { step = 'email'; draw(); };
        q('#acct-c').addEventListener('input', function () { if (this.value.replace(/\D/g, '').length === 6) verify(); });
      }
      var i = q('input'); if (i) i.focus();
    }
    /* Once a code is on its way, a stray tap outside must not throw the sheet away. */
    bg.addEventListener('click', function (e) { if (e.target === bg && step === 'email') skip(); });
    document.addEventListener('keydown', key); document.body.appendChild(bg); draw();
  }
  window.dlSignIn = openSignIn; window.dlSignOut = signOut;

  var s = session(), name = s && s.account && s.account.name ? s.account.name : '';
  var menu = document.getElementById('mobile-menu');
  if (menu) {
    var row = document.createElement('div'); row.className = 'acct-row';
    row.innerHTML = s ? '<div><small>Signed in</small><b>' + esc(name || 'Your account') + '</b><a href="/team.html" class="acct-team">My Team</a></div><button type="button" class="acct-btn ghost" id="acct-out">Sign out</button>'
                      : '<div><small>Account</small><b>Back up your plans</b></div><button type="button" class="acct-btn" id="acct-in">Sign in</button>';
    menu.appendChild(row);
  }
  var links = document.querySelector('.nav-links');
  if (links) { var li = document.createElement('li'); li.innerHTML = '<button type="button" class="nav-acct" data-acct>' + (s ? 'Sign out' : 'Sign in') + '</button>'; links.appendChild(li); }
  /* Phones: a quiet "Sign in" beside the menu button, only while signed out. Signed in, the menu holds My Team and Sign out. */
  var mb = document.getElementById('menu-btn');
  if (mb && !s) { var pi = document.createElement('button'); pi.type = 'button'; pi.className = 'nav-in'; pi.textContent = 'Sign in'; pi.addEventListener('click', openSignIn); mb.parentNode.insertBefore(pi, mb); }
  document.querySelectorAll('#acct-out, .nav-acct').forEach(function (b) { b.addEventListener('click', function () { s ? signOut() : openSignIn(); }); });
  var bi = document.getElementById('acct-in'); if (bi) bi.addEventListener('click', openSignIn);
  // My Team roster and the run save queue, on every page for anyone signed in (js/team.js).
  if (s && !window.DLTeam && !document.querySelector('script[src*="js/team.js"]')) {
    var ts = document.createElement('script'); ts.src = '/js/team.js?v=20261231b'; ts.defer = true; document.head.appendChild(ts);
  }
})();

// ── Skip link and main landmark ────────────────────────────────────
(function () {
  if (document.querySelector('.skip-link')) return;
  var menu = document.getElementById('mobile-menu');
  var main = document.getElementById('main') || document.querySelector('main');
  if (!main && menu) { main = menu.nextElementSibling; while (main && /^(STYLE|SCRIPT)$/.test(main.tagName)) main = main.nextElementSibling; }
  if (!main) return;
  if (!main.id) main.id = 'main';
  if (main.tagName !== 'MAIN' && !main.getAttribute('role')) main.setAttribute('role', 'main');
  var a = document.createElement('a'); a.className = 'skip-link'; a.href = '#' + main.id; a.textContent = 'Skip to content';
  document.body.insertBefore(a, document.body.firstChild);
})();

// ── Page style: Light (the default), Dark, or Auto (follow the phone) ─
// The shared head block sets the same thing before first paint.
(function () {
  var sys = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function current() { try { return localStorage.getItem('dl_theme') || 'light'; } catch (e) { return 'light'; } }
  function apply(v) {
    var dark = v === 'dark' || (v === 'auto' && sys && sys.matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    document.querySelectorAll('[data-theme-set]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-theme-set') === v ? 'true' : 'false'); });
  }
  document.querySelectorAll('[data-theme-set]').forEach(function (b) {
    b.addEventListener('click', function () { var v = b.getAttribute('data-theme-set'); try { localStorage.setItem('dl_theme', v); } catch (e) {} apply(v); });
  });
  if (sys && sys.addEventListener) sys.addEventListener('change', function () { apply(current()); });
  apply(current());
})();

// ── Shared helpers every tool can use ──────────────────────────────
window.DL = window.DL || {};
// One age group across the site. Values: a46, a79, a1012, a1315, a16.
DL.AGES = [['a46', '4-6'], ['a79', '7-9'], ['a1012', '10-12'], ['a1315', '13-15'], ['a16', '16+']];
DL.getAge = function () { try { return localStorage.getItem('dl_age') || ''; } catch (e) { return ''; } };
DL.setAge = function (v) { try { localStorage.setItem('dl_age', v); } catch (e) {} };
DL.toast = function (msg) {
  var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600);
};
// Privacy-first counts: an event name and a page, nothing else. No cookies,
// no IDs, no IP stored. Daily totals only (see /api/metric and privacy.html).
DL.track = function (name) {
  try {
    if (navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl) return;
    if (!/^[a-z0-9_]{2,40}$/.test(name) || location.protocol !== 'https:') return;
    var body = JSON.stringify({ e: name, p: (location.pathname.split('/').pop() || 'index').replace(/\.html$/, '').slice(0, 40) });
    if (navigator.sendBeacon) navigator.sendBeacon('/api/metric', new Blob([body], { type: 'application/json' }));
  } catch (e) {}
};
// Returning visitor: count once per day per browser, without storing who.
(function () {
  try {
    var d = new Date().toISOString().slice(0, 10), last = localStorage.getItem('dl_seen');
    if (last !== d) { if (last) DL.track('return_visit'); localStorage.setItem('dl_seen', d); }
  } catch (e) {}
})();
// TL;DR seen: counted once per page view when the summary is actually on screen.
(function () {
  var t = document.querySelector('.tldr');
  if (!t || !('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (es) {
    if (es[0].isIntersecting) { DL.track('tldr_seen'); io.disconnect(); }
  }, { threshold: 0.6 });
  io.observe(t);
})();
