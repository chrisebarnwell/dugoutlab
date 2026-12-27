/* Insta Measure: read home plate from one tap.
   The tap says where the back corner is. The plate is a known shape (17 in. wide, back edges on the foul
   lines), so its outline also says which way the field faces and how high the phone is held.
   Input is a top-down patch of the ground (whiteness 0 to 255). No DOM, so it can be tested in node. */
(function (root) {
  /* inches, origin at the back corner, y toward 2nd, x toward 1st */
  var PLATE = [[0, 0], [8.5, 8.5], [8.5, 17], [-8.5, 17], [-8.5, 8.5]];
  var EDGES = PLATE.map(function (a, i) {
    var b = PLATE[(i + 1) % 5], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
    return { a: a, dx: dx, dy: dy, L: L, nx: dy / L, ny: -dx / L }; /* n points out of the plate */
  });
  function samples(off, per) {
    return EDGES.map(function (e) {
      var o = [];
      for (var i = 0; i < per; i++) { var t = (i + 1) / (per + 1); o.push([e.a[0] + e.dx * t + e.nx * off, e.a[1] + e.dy * t + e.ny * off]); }
      return o;
    });
  }
  /* patch: { w, h, step (in.), u0, v0 (in. of cell 0,0), data } */
  function at(P, u, v) {
    var x = (u - P.u0) / P.step, y = (v - P.v0) / P.step, i = Math.floor(x), j = Math.floor(y);
    if (i < 0 || j < 0 || i >= P.w - 1 || j >= P.h - 1) return -1;
    var fx = x - i, fy = y - j, k = j * P.w + i, d = P.data;
    return (d[k] * (1 - fx) + d[k + 1] * fx) * (1 - fy) + (d[k + P.w] * (1 - fx) + d[k + P.w + 1] * fx) * fy;
  }
  function edges(P, q, gap, per) {
    var inn = samples(-gap, per), out = samples(gap, per), c = Math.cos(q.yaw) * q.s, s = Math.sin(q.yaw) * q.s, r = [];
    function m(l) {
      var t = 0;
      for (var i = 0; i < l.length; i++) { var g = at(P, q.u + l[i][0] * c + l[i][1] * s, q.v - l[i][0] * s + l[i][1] * c); if (g < 0) return -1; t += g; }
      return t / l.length;
    }
    for (var e = 0; e < 5; e++) { var a = m(inn[e]), b = m(out[e]); if (a < 0 || b < 0) return null; r.push(a - b); }
    return r;
  }
  /* A chalk line can touch one side of the plate, so the weakest edge is left out. */
  function score(P, q, gap, per) {
    var r = edges(P, q, gap, per); if (!r) return -1e9;
    r.sort(function (a, b) { return a - b; });
    return (r[1] + r[2] + r[3] + r[4]) / 4 + r[1] * 0.5;
  }
  function search(P, best, du, dyaw, ds, n, gap, per) {
    var b = best, c = best;
    for (var i = -n; i <= n; i++) for (var j = -n; j <= n; j++) for (var k = -n; k <= n; k++) for (var l = -n; l <= n; l++) {
      var q = { u: c.u + i * du, v: c.v + j * du, yaw: c.yaw + k * dyaw, s: c.s * (1 + l * ds) };
      q.f = score(P, q, gap, per); if (q.f > b.f) b = q;
    }
    return b;
  }
  /* yaw is clockwise (toward 1st) from straight ahead, radians. s is plate size seen / true size. */
  function fit(P) {
    var D = Math.PI / 180, top = [];
    for (var s = 0.68; s < 1.5; s *= 1.09) for (var y = -40; y <= 40; y += 7) for (var u = -8; u <= 8; u += 2) for (var v = -8; v <= 8; v += 2) {
      var q = { u: u, v: v, yaw: y * D, s: s }; q.f = score(P, q, 2, 4);
      if (top.length < 12 || q.f > top[top.length - 1].f) { top.push(q); top.sort(function (a, b) { return b.f - a.f; }); if (top.length > 12) top.pop(); }
    }
    var b = null;
    top.forEach(function (t) {
      t = search(P, t, 1.2, 4 * D, 0.045, 1, 1.5, 5); t.f = score(P, t, 1, 7);
      t = search(P, t, 0.7, 2 * D, 0.025, 1, 1, 7); t = search(P, t, 0.4, 1.2 * D, 0.015, 1, 1, 7);
      t.f = score(P, t, 0.7, 11);
      for (var g = 0; g < 4; g++) t = search(P, t, 0.25 / (g + 1), 0.8 * D / (g + 1), 0.01 / (g + 1), 1, 0.7, 11);
      if (!b || t.f > b.f) b = t;
    });
    if (!b) return null;
    b = polish(P, b);
    var e = edges(P, b, 1.2, 9); if (!e) return null;
    var good = e.filter(function (x) { return x > 28; }).length;
    b.edges = e; b.ok = good >= 4 && b.s > 0.64 && b.s < 1.6;
    return b;
  }
  /* Last step: slide every bit of outline to where the white really stops, then solve for the best plate. */
  function polish(P, b) {
    for (var it = 0; it < 6; it++) {
      var c = Math.cos(b.yaw) * b.s, s = Math.sin(b.yaw) * b.s, rows = [], reach = it < 2 ? 2 : 1.3;
      EDGES.forEach(function (e) {
        for (var i = 0; i < 22; i++) {
          var t = 0.08 + 0.84 * i / 21, x = e.a[0] + e.dx * t, y = e.a[1] + e.dy * t, prev = null, sw = 0, sd = 0, top = 0;
          for (var o = -reach; o <= reach + 0.001; o += 0.2) {
            var X = x + e.nx * o, Y = y + e.ny * o, g = at(P, b.u + X * c + Y * s, b.v - X * s + Y * c);
            if (g < 0) { prev = null; continue; }
            if (prev !== null && prev - g > 0) { var w = (prev - g) * (prev - g); sw += w; sd += w * (o - 0.1); top = Math.max(top, prev - g); }
            prev = g;
          }
          if (top > 6) rows.push({ d: sd / sw, r: [e.nx, e.ny, -y * e.nx + x * e.ny, x * e.nx + y * e.ny], w: 1 });
        }
      });
      if (rows.length < 40) return b;
      var z = [0, 0, 0, 0];
      for (var pass = 0; pass < 4; pass++) {
        var A = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0]];
        rows.forEach(function (q) { for (var i = 0; i < 4; i++) { for (var j = 0; j < 4; j++) A[i][j] += q.w * q.r[i] * q.r[j]; A[i][4] += q.w * q.r[i] * q.d; } });
        z = solve(A); if (!z) return b;
        rows.forEach(function (q) { var e = Math.abs(q.d - (q.r[0] * z[0] + q.r[1] * z[1] + q.r[2] * z[2] + q.r[3] * z[3])); q.w = e < 0.25 ? 1 : 0.0625 / (e * e); });
      }
      b = { f: b.f, u: b.u + z[0] * c + z[1] * s, v: b.v - z[0] * s + z[1] * c, yaw: b.yaw - z[2], s: b.s * (1 + z[3]) };
    }
    return b;
  }
  function solve(A) {
    for (var i = 0; i < 4; i++) {
      var p = i; for (var k = i + 1; k < 4; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
      if (Math.abs(A[p][i]) < 1e-9) return null;
      var t = A[i]; A[i] = A[p]; A[p] = t;
      for (k = 0; k < 4; k++) if (k !== i) { var f = A[k][i] / A[i][i]; for (var j = i; j < 5; j++) A[k][j] -= f * A[i][j]; }
    }
    return A.map(function (r, i) { return r[4] / r[i]; });
  }
  root.PlateFit = { fit: fit, PLATE: PLATE };
})(typeof window !== 'undefined' ? window : this);
