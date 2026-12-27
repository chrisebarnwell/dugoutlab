/* DugoutLab: design directions prototype. Lives on the design-directions branch only.
   Picks which of the three looks the site wears, and adds the switch at the top. */
(function () {
  var D = document.documentElement, KEY = 'dl_dir';
  var FONT = {
    a: 'Inter:wght@400..600&family=Manrope:wght@500..700',
    b: 'Inter:wght@400..600&family=Plus+Jakarta+Sans:wght@500..700',
    c: 'Geist:wght@400..600'
  };
  /* Precision comes with three accents: blue, neon, gold */
  var NAME = { blue: 'A Blue', neon: 'A Neon', gold: 'A Gold', b: 'B', c: 'C' };
  var FULL = { blue: 'Precision with Columbia blue', neon: 'Precision with neon green', gold: 'Precision with gold', b: 'Modern Heritage', c: 'Sports Science' };
  function base(d) { return d === 'b' || d === 'c' ? d : 'a'; }
  var q = new URLSearchParams(location.search), dir = q.get('look');
  if (!NAME[dir]) { try { dir = localStorage.getItem(KEY); } catch (e) {} }
  if (!NAME[dir]) dir = 'blue';
  function font(d) {
    if (document.getElementById('dir-font-' + d)) return;
    var l = document.createElement('link');
    l.id = 'dir-font-' + d; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=' + FONT[d] + '&display=swap';
    document.head.appendChild(l);
  }
  function set(d) {
    dir = d; D.setAttribute('data-dir', base(d)); D.setAttribute('data-look', d); font(base(d));
    try { localStorage.setItem(KEY, d); } catch (e) {}
    var bar = document.getElementById('dir-bar');
    if (bar) bar.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.value === d)); });
    var ic = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
    if (ic) ic.href = '/assets/brand/directions/' + ({ blue: 'a-blue', neon: 'a-neon', gold: 'a' }[d] || d) + '-favicon.svg';
  }
  D.setAttribute('data-theme', 'light');
  set(dir);
  if (q.has('bare')) { D.classList.add('dir-bare'); return; }
  document.addEventListener('DOMContentLoaded', function () {
    ['a', 'b', 'c'].forEach(font);
    var bar = document.createElement('div');
    bar.id = 'dir-bar'; bar.className = 'dir-bar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Choose a look');
    bar.innerHTML = Object.keys(NAME).map(function (d) {
      return '<button type="button" value="' + d + '" aria-label="' + FULL[d] + '">' + NAME[d] + '</button>';
    }).join('') + '<a href="/directions">Logos</a>';
    document.body.insertBefore(bar, document.body.firstChild);
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      set(b.value);
      if (new URLSearchParams(location.search).has('look')) history.replaceState(null, '', location.pathname + location.hash);
    });
    set(dir);
  });
})();
