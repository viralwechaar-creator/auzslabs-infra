import { withAuth, pool } from '../db.js';
import { HttpError, clientIp, rateLimited, readJsonBody, readRawBody } from '../lib/http.js';
import { customerChat, cleanChatMessages, aiConfigured, aiProvider, aiModel, aiLastError, encryptAiKey, decryptAiKey, aiKeyLast4, aiKeyLooksValid, testAiKey } from '../ai.js';
import { saveReviewPhoto } from '../storage.js';
import { checkItem, checkCustomerChat, publicDailyOk, logAiBlock } from '../ai-guard.js';
// Abuse/usage event: reason codes only, fire-and-forget (db/599). Never blocks the reply.
const aiEvent = (tid, uid, feature, reason) => { if (tid) pool.query('select rev_sys_ai_event($1,$2,$3,$4)', [tid, uid || null, feature, reason]).catch(() => {}); };
import { googleConfigured, googleErrorReason, authUrl, signState, readState, exchangeCode, encryptToken, listAccounts, listLocations, sendReply, syncTenant } from '../google-bp.js';

// AUZsReviews AI is customer-side only: POST /reviews/public/chat guides the
// customer giving feedback. The owner app has no AI endpoints (only the plan
// key save/test/remove below, which powers the customer chat).
const ASPECTS = new Set(['staff', 'infrastructure', 'service', 'food', 'price', 'cleanliness', 'speed', 'other']);
const LANG = new Set(['en', 'hi', 'hinglish']);

// AI plan (db/598): the database gate decides the mode and counts usage; the server only fetches a
// tenant's own key (encrypted) when the mode is own_key. The key never goes to a browser or a log.
async function ownKeyFor(tid, mode) {
  if (mode !== 'own_key' || !tid) return '';
  try {
    const enc = (await pool.query('select rev_sys_ai_key($1) as k', [tid])).rows[0].k;
    return enc ? decryptAiKey(enc) : '';
  } catch { return ''; }
}

export async function handle(ctx) {
  const { req, url, user, reply } = ctx;
  if (!url.pathname.startsWith('/reviews/')) return false;

  if (url.pathname === '/reviews/config' && req.method === 'GET') return reply(200, { ai: aiConfigured(), provider: aiProvider(), model: aiModel(), lastError: aiLastError() });

  if (url.pathname === '/reviews/public/chat' && req.method === 'POST') {
    const ip = clientIp(req);
    if (rateLimited('revchat:' + ip, 30, 10 * 60_000)) throw new HttpError(429, 'Please wait a little before trying again.');
    const body = await readJsonBody(req, 30_000);
    const code = String(body.code || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20);
    if (!code) throw new HttpError(400, 'This link is not active.');
    if (rateLimited('revchatc:' + code, 300, 60 * 60_000)) throw new HttpError(429, 'Please try again later.');
    const messages = cleanChatMessages(body.messages);
    const lastCustomer = [...messages].reverse().find((m) => m.role === 'customer');
    const guard = checkCustomerChat(lastCustomer ? lastCustomer.text : '');
    const ctx = {
      rating: Math.min(5, Math.max(1, parseInt(body.rating, 10) || 5)),
      aspects: (Array.isArray(body.aspects) ? body.aspects : []).map(String).filter((x) => ASPECTS.has(x)).slice(0, 6),
      labels: (Array.isArray(body.labels) ? body.labels : []).map((x) => String(x).slice(0, 48)).slice(0, 6),
      item: checkItem(body.item).text,
      lang: LANG.has(body.lang) ? body.lang : 'en',
      messages, finish: body.finish === true,
    };
    const g = (await pool.query('select rev_public_chat_gate($1, $2) as g', [code, aiConfigured()])).rows[0].g;
    if (!g || !g.ok) throw new HttpError(404, 'This link is not active.');
    ctx.ownerWhatsapp = !!g.ownerWhatsapp;
    // off-topic free text: guided rule reply, zero AI cost, reason logged
    const useAi = g.ai && guard.ok && publicDailyOk(ip, code, 40);
    if (!guard.ok) { logAiBlock('public_chat', guard.reason, g.tenantId); aiEvent(g.tenantId, null, 'public_chat', guard.reason); }
    else if (g.ai && !useAi) { logAiBlock('public_chat', 'public_daily_limit', g.tenantId); aiEvent(g.tenantId, null, 'public_chat', 'public_daily_limit'); }
    const r = await customerChat({ business: g.business, description: g.description, settings: g.settings || {} }, ctx, useAi,
      { key: await ownKeyFor(g.tenantId, g.mode) });
    if (guard.ok) aiEvent(g.tenantId, null, 'public_chat', r.ai ? 'ok' : (g.ai ? 'fallback' : 'plan_' + (g.mode || 'none')));
    return reply(200, { message: r.message, stage: r.stage, reviewText: r.reviewText || '', unresolved: !!r.unresolved, ai: !!r.ai });
  }

  // a customer's photo for their feedback: the review link is the credential, so it is rate-limited and checked by magic bytes
  if (url.pathname === '/reviews/public/photo' && req.method === 'POST') {
    if (rateLimited('revphoto:' + clientIp(req), 20, 60 * 60_000)) throw new HttpError(429, 'Too many photos. Please try again later.');
    const code = String(url.searchParams.get('c') || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20);
    const tenantId = code ? (await pool.query('select rev_public_tenant($1) as t', [code])).rows[0].t : null;
    if (!tenantId) throw new HttpError(404, 'This link is not active.');
    if (rateLimited('revphotoc:' + code, 150, 60 * 60_000)) throw new HttpError(429, 'Please try again later.');
    const buffer = await readRawBody(req, 6_000_000);
    const saved = await saveReviewPhoto({ tenantId, buffer });
    return reply(200, { path: saved.path });
  }

  // Google sign-in lands here (no login header: the signed state carries who asked)
  if (url.pathname === '/reviews/google/callback' && req.method === 'GET') {
    const back = (m) => { ctx.res.writeHead(302, { Location: `https://auzsreviews.${process.env.DOMAIN || 'auzslab.in'}/reviews.html#/google${m}`, 'Cache-Control': 'no-store' }); ctx.res.end(); return true; };
    try {
      const st = readState(url.searchParams.get('state'));
      if (url.searchParams.get('error') || !url.searchParams.get('code')) return back('?e=denied');
      const tok = await exchangeCode(url.searchParams.get('code'));
      if (!tok.refresh_token) return back('?e=norefresh');
      const accounts = await listAccounts(tok.access_token);
      const acct = accounts[0];
      if (!acct) return back('?e=noaccount');
      let email = null; try { email = JSON.parse(Buffer.from(String(tok.id_token || '').split('.')[1] || '', 'base64url').toString() || '{}').email || null; } catch { /* no email */ }
      await pool.query('select rev_sys_google_save($1,$2,$3,$4,$5)', [st.t, acct.name, email, encryptToken(tok.refresh_token), st.u]);
      // one Google location + one business location: link automatically, review link auto-filled; then first sync now
      try { const gl = await listLocations(tok.access_token, acct.name);
        const mine = (await pool.query('select id from rev_locations where tenant_id=$1 and active', [st.t])).rows;
        if (gl.length === 1 && mine.length === 1) await pool.query('update rev_locations set google_location=$2, google_review_url=coalesce($3, google_review_url) where id=$1', [mine[0].id, gl[0].name, gl[0].reviewUrl]);
      } catch (e) { console.warn('reviews google auto-link:', e.message); }
      syncTenant(st.t).catch(() => {});
      return back('?ok=1');
    } catch (e) { console.warn('reviews google callback:', e.message); return back('?e=' + googleErrorReason(e)); }
  }

  if (!user) throw new HttpError(401, 'Sign in first.');

  // owner uploads the customer-page background picture: same storage/validation as customer photos,
  // tenant folder comes from the signed-in guard, never from the request
  if (url.pathname === '/reviews/background' && req.method === 'POST') {
    if (rateLimited('revbg:' + user.id, 20, 60 * 60_000)) throw new HttpError(429, 'Too many uploads. Please try again later.');
    const tid = await withAuth(user.id, async (c) => (await c.query("select rev_guard('rev_manage') as t")).rows[0].t);
    const buffer = await readRawBody(req, 6_000_000);
    const saved = await saveReviewPhoto({ tenantId: tid, buffer });
    await pool.query('insert into rev_settings (tenant_id, bg_image) values ($1, $2) on conflict (tenant_id) do update set bg_image = excluded.bg_image, updated_at = now()', [tid, saved.path]);
    return reply(200, { path: saved.path });
  }

  if (url.pathname === '/reviews/google/start' && req.method === 'POST') {
    if (!googleConfigured()) return reply(200, { configured: false });
    const tid = await withAuth(user.id, async (c) => (await c.query("select rev_guard('rev_manage') as t")).rows[0].t);
    return reply(200, { configured: true, url: authUrl(signState({ t: tid, u: user.id })) });
  }
  if (url.pathname === '/reviews/google/locations' && req.method === 'GET') {
    const tid = await withAuth(user.id, async (c) => (await c.query("select rev_guard('rev_manage') as t")).rows[0].t);
    const { accessFor } = await import('../google-bp.js');
    const { at, account } = await accessFor(tid);
    return reply(200, { locations: await listLocations(at, account) });
  }
  if (url.pathname === '/reviews/google/sync' && req.method === 'POST') {
    if (rateLimited('revgsync:' + user.id, 6, 10 * 60_000)) throw new HttpError(429, 'Please wait a few minutes.');
    const tid = await withAuth(user.id, async (c) => (await c.query("select rev_guard('rev_manage') as t")).rows[0].t);
    return reply(200, await syncTenant(tid));
  }
  // post the saved/edited reply to Google (the owner pressed Send)
  if (url.pathname === '/reviews/google/reply' && req.method === 'POST') {
    if (rateLimited('revgrep:' + user.id, 60, 10 * 60_000)) throw new HttpError(429, 'Too many replies. Try again in a few minutes.');
    const body = await readJsonBody(req, 10_000);
    const id = String(body.id || ''); const text = String(body.text || '').trim().slice(0, 2000);
    if (!/^[0-9a-f-]{36}$/.test(id) || !text) throw new HttpError(400, 'Write the reply first.');
    const t = await withAuth(user.id, async (c) => (await c.query('select rev_google_reply_target($1::uuid) as t', [id])).rows[0].t);
    try { await sendReply(t.tenant, { id, location: t.location, external: t.external }, text, user.id, false); }
    catch (e) { throw new HttpError(502, 'Google did not accept the reply: ' + e.message); }
    return reply(200, { ok: true });
  }

  // the business's own Gemini key (Own API plan, powers customer chat only): save / test / remove. Owner only (rev_manage),
  // tenant comes from the guard, the key is stored encrypted and only its last 4 ever come back.
  if (url.pathname.startsWith('/reviews/ai/key') && req.method === 'POST') {
    if (rateLimited('revaikey:' + user.id, 20, 10 * 60_000)) throw new HttpError(429, 'Too many tries. Wait a few minutes.');
    const tid = await withAuth(user.id, async (c) => (await c.query("select rev_guard('rev_manage') as t")).rows[0].t);
    const demo = (await pool.query('select is_demo from tenants where id = $1', [tid])).rows[0]?.is_demo;
    if (demo) throw new HttpError(403, 'Adding your own key is off in the demo.');
    const body = await readJsonBody(req, 5_000).catch(() => ({}));
    if (url.pathname === '/reviews/ai/key/remove') {
      await pool.query('select rev_sys_ai_key_clear($1)', [tid]);
      return reply(200, { ok: true, hasKey: false, keyLast4: null });
    }
    if (url.pathname === '/reviews/ai/key/test') {
      const given = String(body.key || '').trim();
      const key = given || await ownKeyFor(tid, 'own_key');
      if (!key) return reply(200, { ok: false, error: 'Add your key first, then test.' });
      if (!aiKeyLooksValid(key)) return reply(200, { ok: false, error: 'That does not look like a Gemini key.' });
      try { await testAiKey(key); return reply(200, { ok: true }); }
      catch (e) {
        const msg = e.status === 400 || e.status === 403 ? 'Google refused this key. Check it and billing.'
          : e.status === 429 ? 'Google rate limit. Try again in a minute.'
          : 'Could not reach Google. Try again.';
        return reply(200, { ok: false, error: msg });
      }
    }
    if (url.pathname === '/reviews/ai/key') {
      const key = String(body.key || '').trim();
      if (!aiKeyLooksValid(key)) throw new HttpError(400, 'That does not look like a Gemini key.');
      await pool.query('select rev_sys_ai_key_save($1, $2, $3)', [tid, encryptAiKey(key), aiKeyLast4(key)]);
      return reply(200, { ok: true, hasKey: true, keyLast4: aiKeyLast4(key) });
    }
  }
  return false;
}
