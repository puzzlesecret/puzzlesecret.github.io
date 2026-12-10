// Newsletter signup — SERVER ONLY. Honest by design: this endpoint NEVER tells
// the visitor they subscribed unless the email was actually handed to a real
// mailing-list provider.
//
// Configure by setting ONE env var in Vercel (Production + Preview):
//   NEWSLETTER_WEBHOOK = the POST endpoint of your list provider
// It works with anything that accepts a JSON POST — Buttondown, MailerLite,
// Kit/ConvertKit, a Zapier/Make hook, or a Google-Sheets webhook.
// Optional: NEWSLETTER_AUTH = a value sent as the Authorization header.
//
// With NO env var set, this returns {ok:false, reason:'not_configured'} and the
// page tells the truth ("the list isn't open yet") instead of faking success.
export const prerender = false;

import { notify } from '../../lib/keeper-telegram.js';

const WEBHOOK = import.meta.env.NEWSLETTER_WEBHOOK ?? process.env.NEWSLETTER_WEBHOOK;
const AUTH = import.meta.env.NEWSLETTER_AUTH ?? process.env.NEWSLETTER_AUTH;

// Deliberately permissive but structural — we are not trying to fully validate
// email syntax (impossible), just to reject obvious junk before a network call.
const looksLikeEmail = (e) =>
  typeof e === 'string' && e.length <= 254 && /^[^\s@]+@[^\s@.]+\.[^\s@]{2,}$/.test(e);

// Per-IP token bucket — same shape as the unlock endpoint.
const buckets = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const b = buckets.get(ip) || { n: 0, t: now };
  if (now - b.t > 60000) { b.n = 0; b.t = now; } // 1-minute window
  b.n += 1;
  buckets.set(ip, b);
  return b.n > 5; // 5 signups/min from one IP is plenty for a human
}

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

const FROM = {
  newsletter: { source: 'puzzlesecret.com/newsletter', said: '' },
  daily: { source: 'puzzlesecret.com/daily', said: ' from a daily puzzle' },
  // 2026-11-09: the same quiet box on more pages (src/components/DailySignup.astro, `from` prop).
  play: { source: 'puzzlesecret.com/play', said: ' from /play' },
  howto: { source: 'puzzlesecret.com/how-to-play-sudoku', said: ' from how-to-play' },
  cheatsheet: { source: 'puzzlesecret.com/sudoku-cheat-sheet', said: ' from the cheat sheet' },
  home: { source: 'puzzlesecret.com/', said: ' from the homepage' },
  vault: { source: 'puzzlesecret.com/vault', said: ' on the way out of the vault' },
};

export async function POST({ request, clientAddress }) {
  let email = '', from = '';
  try { const b = await request.json(); email = b.email; from = String(b.from || ''); } catch { /* ignore */ }
  // Where the sign-up box was (a fixed list; anything else counts as the newsletter page). 2026-10-27: the box on the daily puzzles; 2026-11-09: more pages.
  const where = Object.hasOwn(FROM, from) ? FROM[from] : FROM.newsletter;   // hasOwn: "constructor" must not resolve
  email = String(email || '').trim().toLowerCase();

  if (rateLimited(clientAddress || 'unknown')) return json({ ok: false, reason: 'slow_down' }, 429);
  if (!looksLikeEmail(email)) return json({ ok: false, reason: 'bad_email' }, 400);

  // No provider wired yet — say so plainly rather than pretending.
  if (!WEBHOOK) return json({ ok: false, reason: 'not_configured' }, 503);

  try {
    const res = await fetch(WEBHOOK, {
      method: 'POST',
      signal: AbortSignal.timeout(12000),
      headers: {
        'content-type': 'application/json',
        ...(AUTH ? { authorization: AUTH } : {}),
      },
      body: JSON.stringify({ email, source: where.source, ts: new Date().toISOString() }),
    });
    if (!res.ok) return json({ ok: false, reason: 'provider_error' }, 502);
    const result = await res.json().catch(() => null);
    if (!result || result.ok !== true) return json({ ok: false, reason: result?.reason === 'bad_email' ? 'bad_email' : 'provider_error' }, result?.reason === 'bad_email' ? 400 : 502);
    // A duplicate does not prove that an earlier opt-out was reversed by the provider.
    if (result.duplicate === true) return json({ ok: true, state: 'already_recorded' });
    const at = email.indexOf('@');
    try { await notify(`\u2709\uFE0F ${email[0]}***${email.slice(at)} joined the dispatch${where.said}`); } catch (_) { /* A notification failure cannot undo a confirmed provider result. */ }
    return json({ ok: true, state: 'joined' });
  } catch {
    return json({ ok: false, reason: 'provider_error' }, 502);
  }
}

// Health check — reports whether a provider is wired, never leaks the URL.
export const GET = () => json({ ok: true, service: 'subscribe', configured: !!WEBHOOK });
