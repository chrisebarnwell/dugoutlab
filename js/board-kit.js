/* DUGOUTLAB: small shared parts for Game Board, Practice Sheet, Beat the Clock and Player Card. Nothing here leaves the phone. */
(function () {
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function readNames(text) {
    var seen = {}, out = [];
    text.split(/\n|,/).forEach(function (x) {
      x = x.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 18); if (!x) return;
      var base = x, n = 2; while (seen[x.toLowerCase()]) x = base + ' ' + n++;
      seen[x.toLowerCase()] = 1; out.push(x);
    });
    return out.slice(0, 24);
  }
  function chip(label, on, attrs, num, cls) { return '<button type="button" class="chip' + (on ? ' on' : '') + (cls ? ' ' + cls : '') + '" aria-pressed="' + (on ? 'true' : 'false') + '" ' + attrs + '>' + (num ? '<b>' + num + '</b>' : '') + esc(label) + '</button>'; }
  function segs(root, state) {
    root.querySelectorAll('[data-seg]').forEach(function (g) {
      var k = g.getAttribute('data-seg');
      g.querySelectorAll('button').forEach(function (b) { var on = b.getAttribute('data-v') === String(state[k]); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    });
  }
  function print(html) {
    document.getElementById('bd-print').innerHTML = html; document.body.classList.add('bd-printing');
    setTimeout(function () { window.print(); }, 60);
  }
  window.addEventListener('afterprint', function () { document.body.classList.remove('bd-printing'); });
  /* Type size for a printed half page that has to hold this many table rows. As big as fits, up to 15 points. */
  function fit(rows) { return Math.max(9, Math.min(15, (490 / rows - 6.5) / 1.15)).toFixed(1) + 'pt'; }
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function today() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function fmtDate(d) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); if (!m) return d || ''; return DAY[new Date(+m[1], +m[2] - 1, +m[3]).getDay()] + ' ' + MON[+m[2] - 1] + ' ' + (+m[3]); }
  function list(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  /* Where each spot sits on the field drawing, in percent */
  var XY = { P: [50, 59], C: [50, 91], '1B': [83, 63], '2B': [68, 41], SS: [32, 41], '3B': [17, 63], LF: [15, 23], LC: [35, 9], CF: [50, 9], RC: [65, 9], RF: [85, 23], MID: [50, 38], OF: [50, 14] };
  var LINES = '<svg viewBox="0 0 300 306" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="1.2"><path d="M150 268 L300 128 M150 268 L0 128 M150 268 L222 200 L150 132 L78 200 Z M0 60 Q150 -46 300 60"/></svg>';
  window.BoardKit = { esc: esc, readNames: readNames, chip: chip, segs: segs, print: print, fit: fit, load: load, store: store, today: today, fmtDate: fmtDate, list: list, XY: XY, LINES: LINES,
    ARROW: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10h13M11 4l6 6-6 6"/></svg>' };
})();
