/* DugoutLab sign-in: a six-digit code by email, then a session on that device. Shared by /api, /api/team and /api/plan.
   This file has no onRequest, so Cloudflare Pages does not turn it into a route.

   login_codes  one row per code sent. The code and the email are stored only as one-way hashes. Rows go after a day.
   sessions     one row per signed-in device. Only a hash of the token is stored, so a copy of the database signs nobody in.

   accounts.token is the old way in. Anyone who typed an email was handed it, so it opens nothing now.
   The column stays because the table needs it. Nothing reads it and no route returns it.

   Needs the same Pages env vars as the lineup email: RESEND_API_KEY and LINEUP_FROM (or SIGNIN_FROM for its own sender). */

export const SESSION_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS login_codes (
    id TEXT PRIMARY KEY, email_hash TEXT NOT NULL, ip_hash TEXT NOT NULL, code_hash TEXT NOT NULL,
    tries INTEGER NOT NULL DEFAULT 0, used INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, expires INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS login_codes_email ON login_codes(email_hash, created)`,
  `CREATE INDEX IF NOT EXISTS login_codes_ip ON login_codes(ip_hash, created)`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY, account_id TEXT NOT NULL, created INTEGER NOT NULL, used INTEGER NOT NULL, expires INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS sessions_account ON sessions(account_id)`
];
const MIN = 60000, DAY = 86400000;
export const CODE_LIFE = 10 * MIN, MAX_TRIES = 5, CODES_PER_EMAIL = 5, CODES_PER_IP = 20, SESSION_LIFE = 180 * DAY;

export async function ensureSessions(db) { for (const s of SESSION_SCHEMA) await db.prepare(s).run(); }
export async function sha256(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s)));
  return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
}
function rid() { return crypto.randomUUID().replace(/-/g, ''); }
/* Six digits, every one equally likely. */
function sixDigits() {
  const a = new Uint32Array(1), top = Math.floor(0x100000000 / 1000000) * 1000000;
  do { crypto.getRandomValues(a); } while (a[0] >= top);
  return String(a[0] % 1000000).padStart(6, '0');
}

export function signinOn(env) { return !!(env.RESEND_API_KEY && (env.SIGNIN_FROM || env.LINEUP_FROM)); }

async function sendCode(env, email, code) {
  const text = 'Your DugoutLab code is ' + code + '\n\nType it on the page where you asked for it. It works once and lasts 10 minutes.\n\nDid not ask for this? You can ignore it. Nobody gets in without the code.\n';
  const html = '<div style="font:16px/1.5 Helvetica,Arial,sans-serif;color:#16211d;max-width:440px"><p style="margin:0 0 8px">Your DugoutLab code</p>' +
    '<p style="font-size:34px;font-weight:700;letter-spacing:6px;margin:0 0 16px">' + code + '</p>' +
    '<p style="margin:0 0 12px">Type it on the page where you asked for it. It works once and lasts 10 minutes.</p>' +
    '<p style="margin:0;color:#555;font-size:14px">Did not ask for this? You can ignore it. Nobody gets in without the code.</p></div>';
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { 'authorization': 'Bearer ' + env.RESEND_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.SIGNIN_FROM || env.LINEUP_FROM, to: [email], subject: 'Your DugoutLab code: ' + code, html, text })
    });
    const j = await r.json().catch(() => ({}));
    return !!(r.ok && j && j.id);
  } catch (e) { return false; }
}

/* Same answer for every address, so this never tells anyone who has an account. */
export async function requestCode(env, db, email, ip, now) {
  if (!signinOn(env)) return { error: 'Sign-in email is not set up here yet. Everything else on the page still works.', status: 503 };
  await ensureSessions(db);
  await db.prepare('DELETE FROM login_codes WHERE created < ?').bind(now - DAY).run();
  await db.prepare('DELETE FROM sessions WHERE expires < ?').bind(now).run();
  const eh = await sha256('login:e:' + email), ih = await sha256('login:i:' + ip), since = now - 60 * MIN;
  const byEmail = await db.prepare('SELECT COUNT(*) AS n FROM login_codes WHERE email_hash = ? AND created > ?').bind(eh, since).first();
  const byIp = await db.prepare('SELECT COUNT(*) AS n FROM login_codes WHERE ip_hash = ? AND created > ?').bind(ih, since).first();
  if (byEmail.n >= CODES_PER_EMAIL || byIp.n >= CODES_PER_IP) return { error: 'Too many codes in the last hour. Try again a little later.', status: 429 };
  const code = sixDigits(), id = rid();
  /* Only the newest code works. */
  await db.prepare('UPDATE login_codes SET used = 1 WHERE email_hash = ? AND used = 0').bind(eh).run();
  await db.prepare('INSERT INTO login_codes (id,email_hash,ip_hash,code_hash,tries,used,created,expires) VALUES (?,?,?,?,0,0,?,?)')
    .bind(id, eh, ih, await sha256(id + ':' + code), now, now + CODE_LIFE).run();
  if (!(await sendCode(env, email, code))) {
    await db.prepare('UPDATE login_codes SET used = 1 WHERE id = ?').bind(id).run();
    return { error: 'We could not send the code. Check the address and try again.', status: 502 };
  }
  return { ok: true };
}

/* Checks a code. The try is counted before the compare, so guesses sent at the same moment cannot slip past the limit. */
export async function checkCode(db, email, code, now) {
  await ensureSessions(db);
  const eh = await sha256('login:e:' + email);
  const row = await db.prepare('SELECT * FROM login_codes WHERE email_hash = ? AND used = 0 AND expires > ? ORDER BY created DESC LIMIT 1').bind(eh, now).first();
  if (!row) return { error: 'That code has run out. Ask for a new one.', status: 400, over: true };
  const t = await db.prepare('UPDATE login_codes SET tries = tries + 1 WHERE id = ? AND used = 0 AND tries < ?').bind(row.id, MAX_TRIES).run();
  if (!(t.meta && t.meta.changes)) return { error: 'Too many tries. Ask for a new code.', status: 429, over: true };
  if ((await sha256(row.id + ':' + String(code || '').replace(/\D/g, ''))) !== row.code_hash) {
    return row.tries + 1 >= MAX_TRIES ? { error: 'Too many tries. Ask for a new code.', status: 429, over: true } : { error: 'That code does not match. Check the newest email from us.', status: 400 };
  }
  return { ok: true, id: row.id };
}
/* A right code from someone new waits while they add their name, and that try is given back. */
export async function holdCode(db, id) { await db.prepare('UPDATE login_codes SET tries = tries - 1 WHERE id = ? AND used = 0').bind(id).run(); }
export async function spendCode(db, id) {
  const r = await db.prepare('UPDATE login_codes SET used = 1 WHERE id = ? AND used = 0').bind(id).run();
  return !!(r.meta && r.meta.changes);
}

export async function startSession(db, accountId, now) {
  const token = 's2_' + rid() + rid();
  await db.prepare('INSERT INTO sessions (token_hash,account_id,created,used,expires) VALUES (?,?,?,?,?)').bind(await sha256(token), accountId, now, now, now + SESSION_LIFE).run();
  return token;
}
export async function endSession(db, token) {
  if (!token) return;
  await ensureSessions(db);
  await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run();
}
export async function endAllSessions(db, accountId) {
  await ensureSessions(db);
  await db.prepare('DELETE FROM sessions WHERE account_id = ?').bind(accountId).run();
}
/* The account behind a session token, or null. Used once a day or more, a session keeps itself alive. */
export async function auth(db, token) {
  if (!/^s2_[0-9a-f]{64}$/.test(String(token || ''))) return null;
  const now = Date.now(), th = await sha256(token);
  let s = null;
  try { s = await db.prepare('SELECT account_id, used FROM sessions WHERE token_hash = ? AND expires > ?').bind(th, now).first(); }
  catch (e) { if (/no such table/i.test(String(e.message || e))) return null; throw e; }
  if (!s) return null;
  if (now - s.used > DAY) await db.prepare('UPDATE sessions SET used = ?, expires = ? WHERE token_hash = ?').bind(now, now + SESSION_LIFE, th).run();
  return db.prepare('SELECT * FROM accounts WHERE id = ?').bind(s.account_id).first();
}
