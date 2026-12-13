import { withAuth, pool } from '../db.js';
import { HttpError, clientIp, rateLimited, readJsonBody, readRawBody } from '../lib/http.js';
import { analyse, draftReply, customerDrafts, followupQuestion, resolutionPlan, aiConfigured } from '../ai.js';
import { saveReviewPhoto } from '../storage.js';

// AUZsReviews AI routes. Signed-in: POST /reviews/ai/analyse {ids:[...]} and POST /reviews/ai/reply {id, hint}.
// Public (the customer's own page): POST /reviews/public/draft {code, taps}. All results are only DRAFTS: nothing is posted anywhere.
const GOOD = new Set(['food', 'service', 'staff', 'place', 'price', 'speed', 'cleanliness', 'quality', 'ambience', 'location']);
const ASPECTS = new Set(['staff', 'infrastructure', 'service', 'food', 'price', 'cleanliness', 'speed', 'other']);
const LANG = new Set(['en', 'hi', 'hinglish']);

export async function handle(ctx) {
  const { req, url, user, reply } = ctx;
  if (!url.pathname.startsWith('/reviews/')) return false;

  if (url.pathname === '/reviews/config' && req.method === 'GET') return reply(200, { ai: aiConfigured() });

  if (url.pathname === '/reviews/public/draft' && req.method === 'POST') {
    const ip = clientIp(req);
    if (rateLimited('revdraft:' + ip, 12, 10 * 60_000)) throw new HttpError(429, 'Please wait a little before trying again.');
    const body = await readJsonBody(req, 20_000);
    const code = String(body.code || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20);
    if (!code) throw new HttpError(400, 'This link is not active.');
    if (rateLimited('revdraftc:' + code, 60, 60 * 60_000)) throw new HttpError(429, 'Please try again later.');
    const t = body.taps || {};
    const taps = {
      good: (Array.isArray(t.good) ? t.good : []).map(String).filter((x) => GOOD.has(x)).slice(0, 5),
      item: String(t.item || '').replace(/[<>]/g, '').trim().slice(0, 60),
      aspects: (Array.isArray(t.aspects) ? t.aspects : []).map(String).filter((x) => ASPECTS.has(x)).slice(0, 6),
      rating: Math.min(5, Math.max(1, parseInt(t.rating, 10) || 5)),
      lang: LANG.has(t.lang) ? t.lang : 'en',
    };
    const g = (await pool.query('select rev_public_ai_gate($1) as g', [code])).rows[0].g;
    if (!g || !g.ok) throw new HttpError(404, 'This link is not active.');
    const r = await customerDrafts({ business: g.business, description: g.description }, taps, g.ai);
    return reply(200, { drafts: r.drafts });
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

  // the AI's first question to an unhappy customer (it only asks; it promises nothing)
  if (url.pathname === '/reviews/public/followup' && req.method === 'POST') {
    if (rateLimited('revfu:' + clientIp(req), 10, 10 * 60_000)) throw new HttpError(429, 'Please wait a little.');
    const body = await readJsonBody(req, 5_000);
    const token = String(body.token || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40);
    const g = (await pool.query('select rev_public_followup_gate($1) as g', [token])).rows[0].g;
    if (!g || !g.ok) return reply(200, { sent: false });
    const m = await followupQuestion(g, g.ai);
    const ok = (await pool.query('select rev_public_ai_message($1, $2) as ok', [token, m.text])).rows[0].ok;
    return reply(200, { sent: !!ok });
  }

  if (!user) throw new HttpError(401, 'Sign in first.');

  if (url.pathname === '/reviews/ai/analyse' && req.method === 'POST') {
    if (rateLimited('revai:' + user.id, 40, 10 * 60_000)) throw new HttpError(429, 'Too many requests. Try again in a few minutes.');
    const body = await readJsonBody(req, 20_000);
    const ids = (Array.isArray(body.ids) ? body.ids : []).map(String).filter((x) => /^[0-9a-f-]{36}$/.test(x)).slice(0, 20);
    if (!ids.length) throw new HttpError(400, 'Nothing to analyse.');
    const use = await withAuth(user.id, async (c) => (await c.query('select rev_ai_use($1) as u', [aiConfigured() ? ids.length : 0])).rows[0].u);
    if (!use.ok && use.reason === 'limit') return reply(200, { done: 0, stopped: 'limit' });
    let done = 0;
    for (const id of ids) {
      const rev = await withAuth(user.id, async (c) => (await c.query('select rev_get($1::uuid) as r', [id])).rows[0].r);
      const a = await analyse(rev, use.ok);
      await withAuth(user.id, (c) => c.query('select rev_set_analysis($1::uuid, $2::jsonb)', [id, JSON.stringify(a)]));
      done++;
    }
    return reply(200, { done, ai: aiConfigured() });
  }

  if (url.pathname === '/reviews/ai/reply' && req.method === 'POST') {
    if (rateLimited('revai:' + user.id, 40, 10 * 60_000)) throw new HttpError(429, 'Too many requests. Try again in a few minutes.');
    const body = await readJsonBody(req, 20_000);
    const id = String(body.id || '');
    if (!/^[0-9a-f-]{36}$/.test(id)) throw new HttpError(400, 'Pick a review first.');
    const use = await withAuth(user.id, async (c) => (await c.query('select rev_ai_use($1) as u', [aiConfigured() ? 1 : 0])).rows[0].u);
    if (!use.ok && use.reason === 'limit') throw new HttpError(429, "Today's AI limit is used up. You can still write the reply yourself.");
    const rev = await withAuth(user.id, async (c) => (await c.query('select rev_get($1::uuid) as r', [id])).rows[0].r);
    const s = use.settings || {};
    const r = await draftReply(rev, s, String(body.hint || ''), use.ok);
    await withAuth(user.id, (c) => c.query('select rev_set_draft($1::uuid, $2)', [id, r.text]));
    return reply(200, { draft: r.text, ai: r.ai && use.ok });
  }

  // the AI suggests how to resolve an unhappy customer's feedback: steps for the owner and a message the owner may edit and send
  if (url.pathname === '/reviews/ai/resolve' && req.method === 'POST') {
    if (rateLimited('revai:' + user.id, 40, 10 * 60_000)) throw new HttpError(429, 'Too many requests. Try again in a few minutes.');
    const body = await readJsonBody(req, 5_000);
    const id = String(body.id || '');
    if (!/^[0-9a-f-]{36}$/.test(id)) throw new HttpError(400, 'Pick a review first.');
    const use = await withAuth(user.id, async (c) => (await c.query('select rev_ai_use($1) as u', [aiConfigured() ? 1 : 0])).rows[0].u);
    if (!use.ok && use.reason === 'limit') throw new HttpError(429, "Today's AI limit is used up.");
    const rev = await withAuth(user.id, async (c) => (await c.query('select rev_get($1::uuid) as r', [id])).rows[0].r);
    const thread = await withAuth(user.id, async (c) => (await c.query('select rev_thread($1::uuid) as t', [id])).rows[0].t);
    const plan = await resolutionPlan(rev, thread, use.settings || {}, use.ok);
    await withAuth(user.id, (c) => c.query('select rev_message_draft($1::uuid, $2, $3)', [id, plan.message, 'customer']));
    await withAuth(user.id, (c) => c.query('select rev_message_draft($1::uuid, $2, $3)', [id, plan.steps.map((x, i) => (i + 1) + '. ' + x).join('\n'), 'internal']));
    return reply(200, { steps: plan.steps, message: plan.message, ai: plan.ai && use.ok });
  }
  return false;
}
