/* PREVIEW ONLY. Never merge this branch.
   Previews have no database, so this runs the site's real sign-in code inside this browser, on a pretend database kept on this phone.
   No email is sent. The code shows at the top of the page instead. */
(function () {
  var KEY = 'dl_preview_db2', real = window.fetch.bind(window), ready;
  /* A pretend parent who is already signed in, with one player saved before birth months were asked. */
  var TOKEN = 's2_' + new Array(65).join('0');
  try { if (!localStorage.getItem(KEY)) { localStorage.setItem('dl_pitch', JSON.stringify({ token: TOKEN, account: { id: 'pv', name: 'Pretend Parent', role: 'parent', plan: 'free' } })); localStorage.setItem('dl_pitch_sport', '{"pvkid":"baseball"}'); } } catch (e) {}
  function bar(html) { var b = document.getElementById('pv-bar'); if (!b) { b = document.createElement('div'); b.id = 'pv-bar'; b.style.cssText = 'position:sticky;top:0;z-index:10001;background:#c8f53a;color:#16301f;font:600 15px/1.4 Inter,sans-serif;padding:9px 16px;text-align:center'; document.body.insertBefore(b, document.body.firstChild); } b.innerHTML = html; }
  function base() { bar('Preview with a pretend player. Nothing is sent or saved online.'); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', base); else base();
  function start() {
    return ready || (ready = new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/sql-wasm.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); })
      .then(function () { return window.initSqlJs({ locateFile: function (f) { return 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/' + f; } }); })
      .then(function (SQL) {
        var kept = localStorage.getItem(KEY), db = new SQL.Database(kept ? Uint8Array.from(atob(kept), function (c) { return c.charCodeAt(0); }) : undefined);
        function rows(sql, a) { var q = db.prepare(sql), out = []; q.bind(a || []); while (q.step()) out.push(q.getAsObject()); q.free(); return out; }
        function st(sql, a) { return { bind: function () { return st(sql, Array.prototype.slice.call(arguments)); }, first: async function () { return rows(sql, a)[0] || null; }, all: async function () { return { results: rows(sql, a) }; }, run: async function () { db.run(sql, a || []); return { meta: { changes: db.getRowsModified() } }; } }; }
        function keep() { var b = db.export(), s = ''; for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); try { localStorage.setItem(KEY, btoa(s)); } catch (e) {} }
        return Promise.all(['main', 'team/main', 'plan/main'].map(function (m) { return import('/preview-api/api/' + m + '.js'); })).then(async function (m) {
          var env = { DB: { prepare: function (s) { return st(s); } }, RESEND_API_KEY: 'preview', LINEUP_FROM: 'preview' };
          if (!kept) {
            await m[0].onRequest({ request: new Request(location.origin + '/api/setup', { method: 'POST', body: '{}' }), env: env, params: { route: ['setup'] }, waitUntil: function () {} });
            var S = await import('/preview-api/_lib/session.js'), t = Date.now();
            db.run("INSERT INTO accounts (id,email,name,role,plan,token,created) VALUES ('pv','pretend@example.com','Pretend Parent','parent','free','x',?)", [t]);
            db.run('CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, account_id TEXT NOT NULL, created INTEGER NOT NULL, used INTEGER NOT NULL, expires INTEGER NOT NULL)');
            db.run('INSERT INTO sessions (token_hash,account_id,created,used,expires) VALUES (?,?,?,?,?)', [await S.sha256(TOKEN), 'pv', t, t, t + 9e9]);
            db.run("INSERT INTO pitch_kids (id,account_id,kind,team_id,nickname,age,jersey,own,created) VALUES ('pvkid','pv','kid',NULL,'Ace',9,'',0,?)", [t]); keep();
          }
          return { env: env, m: { '': m[0], team: m[1], plan: m[2] }, keep: keep };
        });
      }));
  }
  window.fetch = function (u, o) {
    var s = String(u && u.url || u), at = new URL(s, location.href);
    if (at.host === 'api.resend.com') { var c = /\d{6}/.exec(JSON.parse(o.body).subject); if (c) bar('Pretend email: your DugoutLab code is <b style="font-size:20px;letter-spacing:2px">' + c[0] + '</b>'); return Promise.resolve(new Response('{"id":"preview"}')); }
    if (at.origin !== location.origin || at.pathname.indexOf('/api/') !== 0) return real(u, o);
    return start().then(function (x) {
      var seg = at.pathname.slice(5).split('/'), k = ''; if (seg[0] === 'team' || seg[0] === 'plan') k = seg.shift();
      return x.m[k].onRequest({ request: new Request(at.href, o ? { method: o.method, headers: o.headers, body: o.body } : {}), env: x.env, params: { route: seg }, waitUntil: function () {} }).then(function (r) { x.keep(); return r; });
    });
  };
})();
