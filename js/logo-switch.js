/* PREVIEW ONLY: lets us compare the two logos. Remove this file and its line in
   .github/scripts/check_site.py before launch. */
(function () {
  var D = document.documentElement, q = new URLSearchParams(location.search), v = q.get('logo');
  try { v = v || localStorage.getItem('dl_logo'); } catch (e) {}
  function set(x) {
    v = x === 'dl' ? 'dl' : 'diamond';
    D.setAttribute('data-logo', v);
    try { localStorage.setItem('dl_logo', v); } catch (e) {}
    var ic = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
    if (ic) ic.href = '/assets/brand/' + (v === 'dl' ? 'dl-' : '') + 'favicon.svg';
    document.querySelectorAll('#logo-bar button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.value === v)); });
  }
  var st = document.createElement('style');
  st.textContent = 'html[data-logo="dl"]{--logo:url("/assets/brand/dl-logo.svg")!important;--logo-dark:url("/assets/brand/dl-logo-white.svg")!important}' +
    '.logo-bar{position:sticky;top:0;z-index:400;display:flex;align-items:center;justify-content:center;gap:4px;height:46px;background:#2B3035;color:#D5DADD;font:500 14px/1 Geist,system-ui,sans-serif}' +
    '.logo-bar span{margin-right:8px}.logo-bar button{display:flex;align-items:center;gap:8px;height:46px;padding:0 14px;border:0;background:none;color:#D5DADD;font:inherit}.logo-bar img{width:22px;height:22px}' +
    '.logo-bar button[aria-pressed="true"]{color:#fff;box-shadow:inset 0 -3px 0 #B9FF2E}.logo-bar :focus-visible{outline-color:#fff;outline-offset:-4px}' +
    'html:not(.logo-bare) .nav{top:46px}@media(max-width:768px){html:not(.logo-bare) .mobile-menu{top:calc(var(--dl-header) + 46px)}}html:not(.logo-bare){scroll-padding-top:calc(var(--dl-header) + 62px)}@media print{.logo-bar{display:none}}';
  document.head.appendChild(st);
  set(v);
  if (q.has('bare')) { D.classList.add('logo-bare'); return; }
  document.addEventListener('DOMContentLoaded', function () {
    var b = document.createElement('div');
    b.id = 'logo-bar'; b.className = 'logo-bar'; b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'Choose a logo');
    b.innerHTML = '<span>Logo</span><button type="button" value="diamond"><img src="/assets/brand/mark-white.svg" alt="">Diamond</button><button type="button" value="dl"><img src="/assets/brand/dl-mark-white.svg" alt="">DL</button>';
    document.body.insertBefore(b, document.body.firstChild);
    b.addEventListener('click', function (e) { var x = e.target.closest('button'); if (x) set(x.value); });
    set(v);
  });
})();
