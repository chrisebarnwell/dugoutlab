/* DugoutLab: a player's age from a birth month and year ("2017-08"), so it moves up by itself. Never the day.
   Used by pitch-tracker.html and athlete.html. functions/_lib/age.js holds the same sum for the server.

   DLAge.of(born)              age today, 6 to 18, or 0. It goes up on the 1st of the birth month, since we never ask the day.
   DLAge.league(born, sport, year)   Little League age for that season. Its own rule, checked Dec 27, 2026 on LEAGUE_URL:
       baseball = age on August 31 of the season's year; softball = age on December 31 of the year before.
       Both dates end a month, so month and year are enough to get it exactly right.
   DLAge.fields(id, born) + DLAge.read(id)   two labeled lists, Birth month and Birth year. read gives '' until both are picked. */
(function (root) {
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var URL_ = 'https://www.littleleague.org/play-little-league/determine-league-age/';
  function parts(b) { var m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(b || ''); return m ? { y: +m[1], m: +m[2] } : null; }
  function years(born, at) { var p = parts(born); at = at || new Date(); return p ? at.getFullYear() - p.y - (at.getMonth() + 1 < p.m ? 1 : 0) : -1; }
  function of(born, at) { var n = years(born, at); return n < 6 ? 0 : Math.min(n, 18); }
  function ok(born, at) { var n = years(born, at); return n >= 6 && n <= 18; }
  function league(born, sport, year) { var p = parts(born); return p ? (sport === 'softball' ? year - 1 - p.y : year - p.y - (p.m > 8 ? 1 : 0)) : 0; }
  /* From September on, families are asking about next year's season. */
  function season(at) { at = at || new Date(); return at.getFullYear() + (at.getMonth() >= 8 ? 1 : 0); }
  function text(born) { var p = parts(born); return p ? MON[p.m - 1] + ' ' + p.y : ''; }
  function month(born) { var p = parts(born); return p ? MON[p.m - 1] : ''; }
  function thisMonth(born, at) { var p = parts(born); return !!p && p.m === (at || new Date()).getMonth() + 1; }
  function fields(id, born) {
    var p = parts(born) || {}, y = new Date().getFullYear(), m = '<option value="">Month</option>', o = '<option value="">Year</option>', i;
    for (i = 1; i <= 12; i++) m += '<option value="' + (i < 10 ? '0' : '') + i + '"' + (p.m === i ? ' selected' : '') + '>' + MON[i - 1] + '</option>';
    if (p.y > y - 6 || p.y < y - 19) o += '<option selected>' + p.y + '</option>';
    for (i = y - 6; i >= y - 19; i--) o += '<option' + (p.y === i ? ' selected' : '') + '>' + i + '</option>';
    return '<div class="field" style="flex:1;min-width:130px"><label for="' + id + '-m">Birth month</label><select id="' + id + '-m">' + m + '</select></div>'
      + '<div class="field" style="flex:1;min-width:100px"><label for="' + id + '-y">Birth year</label><select id="' + id + '-y">' + o + '</select></div>';
  }
  function read(id) { var m = document.getElementById(id + '-m'), y = document.getElementById(id + '-y'); return m && y && m.value && y.value ? y.value + '-' + m.value : ''; }
  root.DLAge = { of: of, ok: ok, league: league, season: season, text: text, month: month, thisMonth: thisMonth, fields: fields, read: read, LEAGUE_URL: URL_, ASK: 'Pick a birth month and year', RANGE: 'Players here are ages 6 to 18' };
  if (typeof module !== 'undefined') module.exports = root.DLAge;
})(typeof window !== 'undefined' ? window : this);
