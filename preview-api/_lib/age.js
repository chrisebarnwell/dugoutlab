/* A player's age from a birth month and year ("2017-08"). Never the day. js/age.js is the same sum for the browser.
   The age goes up on the 1st of the birth month, UTC. */
export function ageFrom(born, now) {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(String(born || ''));
  if (!m) return 0;
  const d = new Date(now || Date.now()), n = d.getUTCFullYear() - +m[1] - (d.getUTCMonth() + 1 < +m[2] ? 1 : 0);
  return n < 6 ? 0 : Math.min(n, 18);
}
/* What an adult may save today: a real month, for a player who is 6 to 18. Returns the clean value or ''. */
export function bornOK(born, now) {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(String(born || ''));
  if (!m) return '';
  const d = new Date(now || Date.now()), n = d.getUTCFullYear() - +m[1] - (d.getUTCMonth() + 1 < +m[2] ? 1 : 0);
  return n >= 6 && n <= 18 ? m[0] : '';
}
