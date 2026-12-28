/* DugoutLab: the "split the team" panel. Used on /drills and in Practice in a Pinch.
   DrillView.panel(el, drill, { onChange, adults })  draws the levels and the split into el. */
(function (root) {
  var K = root.DrillKit, esc = K.esc, PICK = [['b', 'Easier', 'Easier'], ['i', 'Same', 'As written'], ['a', 'Harder', 'Harder'], ['x', 'Out', 'Not here']];
  function panel(el, d, opt) {
    opt = opt || {}; var open = false, typing = false, has = K.levelsOf(d).map(function (L) { return L[0]; }).concat('x'), pick = PICK.filter(function (p) { return has.indexOf(p[0]) >= 0; });
    function changed() { draw(); if (opt.onChange) opt.onChange(); }
    function draw() {
      var s = K.split.get(d), have = s.names.length, html = K.levels(d, { split: s });
      html += '<div class="dk-split">';
      if (typing || (open && !have)) {
        var k = K.split.known();
        html += '<label class="dr-lab" for="dk-ta-' + d.id + '">First names, one per line</label>' +
          (k && k.names.length ? '<button type="button" class="btn btn-secondary btn-full" data-dk="known">Use ' + esc(k.from) + ' (' + k.names.length + ' players)</button>' : '') +
          '<textarea class="dk-names-in" id="dk-ta-' + d.id + '" autocomplete="off" autocapitalize="words" spellcheck="false">' + esc(s.names.join('\n')) + '</textarea>' +
          '<p class="dk-fine">First names or nicknames. They stay in this browser and never travel in a shared link.</p>' +
          '<div class="dk-row"><button type="button" class="btn btn-primary" data-dk="save">Use these names</button><button type="button" class="btn btn-outline" data-dk="cancel">Cancel</button></div>';
      } else if (open) {
        html += '<div class="dk-split-top"><b>Who does which version?</b><button type="button" class="btn btn-sm btn-outline" data-dk="names">Edit names</button></div><ul class="dk-kids">' +
          s.names.map(function (n, i) {
            return '<li' + (s.by[n] === 'x' ? ' class="gone"' : '') + '><span>' + esc(n) + '</span><div class="dk-pick" style="grid-template-columns: repeat(' + pick.length + ', 60px)" role="group" aria-label="' + esc(n) + '">' + pick.map(function (p) {
              return '<button type="button" data-n="' + i + '" data-v="' + p[0] + '" aria-label="' + p[2] + '" aria-pressed="' + (s.by[n] === p[0]) + '">' + p[1] + '</button>'; }).join('') + '</div></li>';
          }).join('') + '</ul><p class="dk-fine">This split is for this drill. The next ' + esc((CAT_LABELS[d.category] || d.category).toLowerCase()) + ' drill starts from it. Kids hear labels, so call out names, not levels.</p>' +
          '<div class="dk-row"><button type="button" class="btn btn-primary" data-dk="done">Done</button><button type="button" class="btn btn-outline" data-dk="off">Do not split this one</button></div>';
      } else {
        html += (s.on && have ? '<p class="dk-note">' + esc(K.groupsNote(d, s, opt.adults)) + '</p>' : '') +
          '<div class="dk-row"><button type="button" class="btn btn-secondary" data-dk="open">' + (s.on && have ? 'Change the groups' : 'Split the team') + '</button></div>';
      }
      el.innerHTML = html + '</div>';
    }
    el.onclick = function (e) {
      var b = e.target.closest('button'); if (!b || !el.contains(b)) return;
      var a = b.getAttribute('data-dk'), v = b.getAttribute('data-v');
      if (v) { var at = b.getAttribute('data-n'); K.split.set(d, K.split.names()[+at], v); changed(); var again = el.querySelector('[data-n="' + at + '"][data-v="' + v + '"]'); if (again) again.focus({ preventScroll: true }); return; }
      if (a === 'open') { open = true; if (K.split.names().length) K.split.set(d); else typing = true; changed(); var t = el.querySelector('textarea'); if (t && !t.value) t.focus(); }
      if (a === 'names') { typing = true; draw(); }
      if (a === 'known') { K.split.setNames(K.split.known().names); K.split.set(d); typing = false; changed(); }
      if (a === 'save') {
        var list = K.split.setNames(el.querySelector('textarea').value.split(/[\n,;]+/));
        typing = false; if (list.length) K.split.set(d); else { open = false; K.split.off(d); } changed();
      }
      if (a === 'cancel') { typing = false; if (!K.split.names().length) open = false; draw(); }
      if (a === 'done') { open = false; draw(); if (opt.onChange) opt.onChange(); }
      if (a === 'off') { open = false; K.split.off(d); changed(); }
    };
    draw();
  }
  root.DrillView = { panel: panel };
})(window);
