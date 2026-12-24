import { randomBytes, createCipheriv, createDecipheriv, hkdfSync } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { pool } from './db.js';
import { JWT_SECRET } from './auth/config.js';
import { analyse, draftReply, aiConfigured, decryptAiKey } from './ai.js';

// AUZsReviews <-> Google Business Profile (db/540). Dormant until GOOGLE_BP_CLIENT_ID / GOOGLE_BP_CLIENT_SECRET are set.
// The Business Profile APIs also need Google's approval of the project; without it Google answers 403 and the connection
// shows the error to the owner. Base URLs can be overridden (tests use a stand-in server).
const CLIENT_ID = () => process.env.GOOGLE_BP_CLIENT_ID || '';
const CLIENT_SECRET = () => process.env.GOOGLE_BP_CLIENT_SECRET || '';
const BASE = () => process.env.GOOGLE_BP_BASE || 'https://mybusiness.googleapis.com';
const INFO_BASE = () => process.env.GOOGLE_BP_INFO_BASE || process.env.GOOGLE_BP_BASE || 'https://mybusinessbusinessinformation.googleapis.com';
const ACCT_BASE = () => process.env.GOOGLE_BP_ACCT_BASE || process.env.GOOGLE_BP_BASE || 'https://mybusinessaccountmanagement.googleapis.com';
const TOKEN_URL = () => process.env.GOOGLE_OAUTH_TOKEN_URL || 'https://oauth2.googleapis.com/token';
const AUTH_URL = () => process.env.GOOGLE_OAUTH_AUTH_URL || 'https://accounts.google.com/o/oauth2/v2/auth';
export const googleConfigured = () => !!(CLIENT_ID() && CLIENT_SECRET());
export const redirectUri = () => process.env.GOOGLE_BP_REDIRECT || `https://api.${process.env.DOMAIN || 'auzslab.in'}/reviews/google/callback`;

// refresh token at rest: AES-256-GCM, its own HKDF subkey (same pattern as 2FA secrets)
const KEY = Buffer.from(hkdfSync('sha256', Buffer.from(JWT_SECRET), Buffer.alloc(0), 'auzslab-reviews-google-token-v1', 32));
export function encryptToken(s) {
  const iv = randomBytes(12); const c = createCipheriv('aes-256-gcm', KEY, iv);
  const enc = Buffer.concat([c.update(String(s), 'utf8'), c.final()]);
  return `enc:${iv.toString('base64')}:${c.getAuthTag().toString('base64')}:${enc.toString('base64')}`;
}
export function decryptToken(v) {
  const [, i, t, d] = String(v).split(':');
  const x = createDecipheriv('aes-256-gcm', KEY, Buffer.from(i, 'base64')); x.setAuthTag(Buffer.from(t, 'base64'));
  return Buffer.concat([x.update(Buffer.from(d, 'base64')), x.final()]).toString('utf8');
}

export const signState = (o) => jwt.sign({ ...o, p: 'revgoogle' }, JWT_SECRET, { expiresIn: '15m' });
export function readState(s) { const p = jwt.verify(String(s), JWT_SECRET); if (p.p !== 'revgoogle') throw new Error('bad state'); return p; }

export function authUrl(state) {
  const q = new URLSearchParams({ client_id: CLIENT_ID(), redirect_uri: redirectUri(), response_type: 'code', access_type: 'offline', prompt: 'consent',
    scope: 'https://www.googleapis.com/auth/business.manage openid email', state });
  return `${AUTH_URL()}?${q}`;
}

async function tokenCall(params) {
  const r = await fetch(TOKEN_URL(), { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: CLIENT_ID(), client_secret: CLIENT_SECRET(), ...params }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error_description || j.error || `Google sign-in failed (${r.status})`); e.revoked = j.error === 'invalid_grant'; throw e; }
  return j;
}
export const exchangeCode = (code) => tokenCall({ grant_type: 'authorization_code', code, redirect_uri: redirectUri() });
const accessFrom = async (refresh) => (await tokenCall({ grant_type: 'refresh_token', refresh_token: refresh })).access_token;

async function gget(url, at) {
  const r = await fetch(url, { headers: { authorization: 'Bearer ' + at } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error?.message || `Google answered ${r.status}`); e.status = r.status; throw e; }
  return j;
}
export async function listAccounts(at) { return (await gget(`${ACCT_BASE()}/v1/accounts`, at)).accounts || []; }
export async function listLocations(at, account) {
  const j = await gget(`${INFO_BASE()}/v1/${account}/locations?readMask=name,title,storefrontAddress,metadata&pageSize=100`, at);
  return (j.locations || []).map((l) => ({ name: l.name, title: l.title, address: [l.storefrontAddress?.addressLines?.[0], l.storefrontAddress?.locality].filter(Boolean).join(', '), reviewUrl: l.metadata?.newReviewUri || null }));
}
const STARS = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };
export const googleErrorReason = (e) => e?.status === 403 ? 'approval' : e?.status === 429 ? 'quota' : 'failed';
export async function fetchReviews(at, account, location) {
  const out = []; let page = ''; let averageRating = null, totalReviewCount = null;
  for (let i = 0; i < 5; i++) {
    const j = await gget(`${BASE()}/v4/${account}/${location}/reviews?pageSize=50&orderBy=updateTime desc${page ? '&pageToken=' + encodeURIComponent(page) : ''}`, at);
    if (j.averageRating != null) averageRating = j.averageRating; if (j.totalReviewCount != null) totalReviewCount = j.totalReviewCount;
    for (const r of j.reviews || []) out.push({ id: r.reviewId, reviewer: r.reviewer?.displayName, rating: STARS[r.starRating] || null, text: r.comment, date: (r.createTime || '').slice(0, 10) || null, reply: r.reviewReply?.comment || null });
    page = j.nextPageToken; if (!page) break;
  }
  out.averageRating = averageRating; out.totalReviewCount = totalReviewCount; return out;
}
export async function postReply(at, account, location, reviewId, comment) {
  const r = await fetch(`${BASE()}/v4/${account}/${location}/reviews/${reviewId}/reply`, { method: 'PUT', headers: { authorization: 'Bearer ' + at, 'content-type': 'application/json' }, body: JSON.stringify({ comment }) });
  if (!r.ok) { const j = await r.json().catch(() => ({})); const e = new Error(j.error?.message || `Google answered ${r.status}`); e.status = r.status; throw e; }
  return true;
}

const q = async (sql, args) => (await pool.query(sql, args)).rows[0]?.r;

// one access token for a business (refreshes from the stored encrypted token; marks the connection broken if Google revoked it)
export async function accessFor(tid) {
  const g = await q('select rev_sys_google_get($1) as r', [tid]);
  if (!g) throw new Error('Google is not connected.');
  try { return { at: await accessFrom(decryptToken(g.enc)), account: g.account }; }
  catch (e) { await pool.query('select rev_sys_google_state($1,false,$2)', [tid, e.revoked ? 'Google access was removed. Connect again.' : e.message]); throw e; }
}

// reply to Google for one review (used by the owner's Send button and by autopilot)
export async function sendReply(tid, review, text, by, auto) {
  const { at, account } = await accessFor(tid);
  try { await postReply(at, account, review.location, review.external, text); }
  catch (e) { await pool.query('select rev_sys_mark_replied($1,$2,$3,$4,$5,false)', [tid, review.id, text, by, !!auto]); throw e; }
  await pool.query('select rev_sys_mark_replied($1,$2,$3,$4,$5,true)', [tid, review.id, text, by, !!auto]);
  return true;
}

// the sync for one business: read reviews, analyse, draft, and (autopilot) reply
export async function syncTenant(tid, opts = {}) {
  const out = { added: 0, updated: 0, analysed: 0, drafted: 0, autoReplied: 0 };
  let tok;
  try { tok = await accessFor(tid); } catch { return { ...out, error: true }; }
  try {
    const locs = await q('select rev_sys_locations($1) as r', [tid]);
    for (const l of locs || []) {
      const rows = await fetchReviews(tok.at, tok.account, l.google); out.averageRating = rows.averageRating; out.totalReviewCount = rows.totalReviewCount;
      const r = await q('select rev_sys_import($1,$2,$3::jsonb) as r', [tid, l.id, JSON.stringify(rows)]);
      out.added += r.added; out.updated += r.updated;
    }
    await pool.query('select rev_sys_google_state($1,true,null)', [tid]);
  } catch (e) {
    await pool.query('select rev_sys_google_state($1,false,$2)', [tid, e.status === 403 ? 'Google has not approved this connection yet (403). ' + e.message : e.message]);
    return { ...out, error: true };
  }
  const s = (await q('select rev_sys_settings($1) as r', [tid])) || {};
  const pending = (await q('select rev_sys_pending($1) as r', [tid])) || [];
  for (const p of pending) {
    let rev = { id: p.id, text: p.text, rating: p.rating, reviewer: p.reviewer };
    // AI plan gate (db/598) per real AI call: analyse and draft each count once,
    // already-done work counts nothing. none = templates, own_key = their key, auzslab = cap.
    let ownKey = ''; let useAi = false;
    const gateFor = async () => {
      const gate = (await q('select rev_sys_ai_gate($1, $2) as r', [tid, aiConfigured()])) || {};
      if (gate.ok && gate.mode === 'own_key' && !ownKey) {
        try { const enc = await q('select rev_sys_ai_key($1) as r', [tid]); ownKey = enc ? decryptAiKey(enc) : ''; } catch { ownKey = ''; }
      }
      return !!gate.ok;
    };
    if (!p.analysed) {
      useAi = await gateFor();
      const a = await analyse(rev, useAi, { key: ownKey });
      await pool.query('select rev_sys_set_analysis($1,$2,$3::jsonb)', [tid, p.id, JSON.stringify(a)]);
      p.safety = !!a.safety; p.sentiment = a.sentiment; p.urgency = a.urgency; out.analysed++;
    }
    if (!p.draft) {
      useAi = await gateFor();
      const d = await draftReply({ ...rev, sentiment: p.sentiment, safety: p.safety }, s, '', useAi, '', { key: ownKey });
      p.draft = d.text; await pool.query('select rev_sys_set_draft($1,$2,$3)', [tid, p.id, d.text]); out.drafted++;
    } else if (opts.autopilot === 'positive') {
      // autopilot sends an existing draft: no AI call, but plan must still allow AI
      const peek = (await q('select rev_sys_ai_peek($1) as r', [tid])) || {};
      useAi = !!peek.ok;
    }
    // autopilot: only 4-5 star reviews with no safety/urgency flag, after the owner's waiting time. Everything else waits for a person.
    if (useAi && opts.autopilot === 'positive' && p.rating >= 4 && !p.safety && p.urgency !== 'high' && p.sentiment !== 'negative' && p.draft && p.seenMin >= (opts.delay ?? 30)) {
      try { await sendReply(tid, { id: p.id, location: p.glocation, external: p.external }, p.draft, null, true); out.autoReplied++; }
      catch (e) { console.warn('reviews autopilot reply failed:', e.message); }
    }
  }
  return out;
}

export async function syncAll() {
  if (!googleConfigured()) return;
  const list = (await q('select rev_sys_connected() as r')) || [];
  for (const t of list) {
    try { const r = await syncTenant(t.tid, { autopilot: t.autopilot, delay: t.delay }); if (r.added || r.autoReplied) console.log('reviews google sync', t.tid, JSON.stringify(r)); }
    catch (e) { console.warn('reviews google sync failed:', e.message); }
  }
}
