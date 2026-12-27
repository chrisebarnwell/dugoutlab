/* DUGOUTLAB: PLAYER CARD
   Short notes from a coach to one family. Saved on this phone only (dl_pcards_v1). Nothing is sent. */
(function () {
  var K = window.BoardKit, esc = K.esc, KEY = 'dl_pcards_v1', F = ['w0', 'w1', 'b', 'p', 'h', 'c'];
  function $(id) { return document.getElementById(id); }
  var cards = K.load(KEY, []), id = null, gone = null;
  /* Starting points. Tap one, then make it true. */
  var START = {
    w: ['Backs up throws without being told', 'Runs hard through first every time', 'Picks up teammates after a mistake', 'Swings at good pitches', 'Moves before the ball gets there'],
    b: ['Catching fly balls on the run', 'Swinging at pitches you can hit', 'Calling for the ball out loud', 'Running through first base', 'Fielding with two hands'],
    h: ['Toss a tennis ball up and catch it while walking. Ten each way.', 'Watch an inning together. Ask where the next play is.', 'Ten easy swings off a tee or a sock. Stop while it is still fun.', 'Race to a tree and back three times. Run past it, not to it.']
  };
  function val(f) { return $('pd-' + f).value.trim(); }
  function read() { var c = { id: id || 'pc' + Date.now().toString(36), name: val('name'), at: K.today() }; F.forEach(function (f) { c[f] = val(f); }); return c; }
  function put(c) { id = c ? c.id : null; $('pd-name').value = c ? c.name : ''; F.forEach(function (f) { $('pd-' + f).value = c ? c[f] || '' : ''; }); check(); }
  /* Quiet nudges, never a block. */
  function check() {
    var t = [val('w0'), val('w1'), val('b'), val('p'), val('h')].join(' '), m = '';
    if (/\b(lazy|weak|slow|bad|worst|afraid|scared|soft|careless|never|attitude)\b/i.test(t)) m = 'One of those words is about the kid. Try naming the skill.';
    else if (/\b(better than|worse than|best on|than the other|other kids|teammate's|ranked)\b/i.test(t)) m = 'That compares them to someone else. Leave the other kids out.';
    else if (/\d+\s*(%|percent|mph)|\.\d{3}\b/i.test(t)) m = 'Numbers get compared on the ride home. Say what you saw.';
    $('pd-check').textContent = m; $('pd-check').className = 'hs-msg';
  }
  function text(c) {
    return [c.name + ', here is where you are.', '', 'You do this well: ' + [c.w0, c.w1].filter(Boolean).join('. ') + '.', c.b ? 'We are building: ' + c.b + '.' : '', c.p ? 'At practice: ' + c.p : '', c.h ? 'At home, if you want: ' + c.h : '', c.c ? 'We look at it again ' + K.fmtDate(c.c) + '.' : ''].filter(function (x, i) { return x || i === 1; }).join('\n').replace(/\.\./g, '.');
  }
  function half(c) {
    if (!c) return '<div></div>';
    function row(h, t) { return t ? '<h3>' + h + '</h3><p>' + t + '</p>' : ''; }
    return '<div><h2 style="font-size:24pt">' + esc(c.name) + '</h2><p class="sm">' + esc(K.fmtDate(c.at)) + '</p>' + (c.w0 || c.w1 ? '<h3>What you do well</h3><ul>' + [c.w0, c.w1].filter(Boolean).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '')
      + row('What we are building', esc(c.b)) + row('Our plan at practice', esc(c.p)) + row('At home, ten minutes', esc(c.h)) + row('We look at it again', c.c ? esc(K.fmtDate(c.c)) : '') + '</div>';
  }
  function print(a) { var h = ''; for (var i = 0; i < a.length; i += 2) h += '<div class="ps" style="--fs:16pt">' + half(a[i]) + half(a[i + 1]) + '</div>'; K.print(h); }
  function list() {
    $('pd-list').innerHTML = !cards.length ? '' : '<h2 class="bd-h bd-sec">Your cards</h2><p class="bd-hint">Only on this phone.</p><ul class="pd-cards">' + cards.map(function (c, i) {
      return '<li style="flex-wrap:wrap;padding:10px 0"><span style="flex:1 1 100%"><b>' + esc(c.name) + '</b><br><span class="bd-fine">' + esc(c.b || 'No skill picked yet') + '</span></span><span class="bd-acts" style="margin:0;width:100%"><button type="button" class="btn btn-secondary btn-sm" data-edit="' + i + '" style="flex:1 1 60px">Edit</button><button type="button" class="btn btn-secondary btn-sm" data-copy="' + i + '" style="flex:1 1 60px">Copy</button><button type="button" class="btn btn-secondary btn-sm" data-del="' + i + '" style="flex:1 1 60px">Delete</button></span></li>'; }).join('') + '</ul>'
      + '<div class="bd-acts"><button type="button" class="btn btn-secondary" id="pd-print">Print ' + (cards.length === 1 ? 'the card' : 'all ' + cards.length) + '</button>' + (gone ? '<button type="button" class="btn btn-secondary" id="pd-undo">Bring back ' + esc(gone.name) + '</button>' : '') + '</div><p class="bd-fine">Two cards to a page. Cut down the middle.</p>';
    if (!cards.length && gone) $('pd-list').innerHTML = '<div class="bd-acts"><button type="button" class="btn btn-secondary" id="pd-undo">Bring back ' + esc(gone.name) + '</button></div>';
  }
  document.querySelectorAll('.pd-pick').forEach(function (d) { var k = d.getAttribute('data-for'); d.innerHTML = '<details style="width:100%"><summary style="font-weight:500;color:var(--ink-soft)">Need a start?</summary><div class="bd-chips" style="margin-top:0">' + START[k].map(function (t, i) { return K.chip(t, false, 'data-start="' + k + i + '"'); }).join('') + '</div></details>'; });
  $('main').addEventListener('input', check);
  $('main').addEventListener('click', function (ev) {
    var b = ev.target.closest('button'), x; if (!b) return;
    if ((x = b.getAttribute('data-start'))) { var k = x.charAt(0), t = START[k][+x.slice(1)], f = k === 'w' ? (val('w0') && val('w0') !== t ? 'w1' : 'w0') : k; $('pd-' + f).value = t; check(); return; }
    if (b.id === 'pd-save') {
      var c = read(); if (!c.name || !(c.w0 || c.w1)) { $('pd-check').textContent = !c.name ? 'Add a first name.' : 'Start with one thing they do well.'; $('pd-check').className = 'hs-msg err'; $(c.name ? 'pd-w0' : 'pd-name').focus(); return; }
      cards = cards.filter(function (y) { return y.id !== c.id; }); cards.unshift(c);
      if (!K.store(KEY, cards)) { $('pd-check').textContent = 'This phone is out of space.'; return; }
      put(null); list(); $('pd-msg').textContent = 'Saved ' + c.name + '. Ready for the next kid.'; return;
    }
    $('pd-msg').textContent = '';
    if ((x = b.getAttribute('data-edit')) != null) { put(cards[+x]); window.scrollTo(0, 0); $('pd-name').focus(); }
    else if ((x = b.getAttribute('data-copy')) != null) { navigator.clipboard.writeText(text(cards[+x])).then(function () { b.textContent = 'Copied'; }).catch(function () { b.textContent = 'Could not copy'; }); }
    else if ((x = b.getAttribute('data-del')) != null) { gone = cards.splice(+x, 1)[0]; if (id === gone.id) put(null); K.store(KEY, cards); list(); }
    else if (b.id === 'pd-undo') { cards.unshift(gone); gone = null; K.store(KEY, cards); list(); }
    else if (b.id === 'pd-print') print(cards);
  });
  list();
})();
