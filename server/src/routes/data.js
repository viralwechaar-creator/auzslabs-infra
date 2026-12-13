import { withAuth } from '../db.js';
import { revokeAllSessionsForUser } from '../auth.js';
import { captureError } from '../errors.js';
import { requireVerifiedEmail, checkTenantSuspension } from '../lib/guards.js';
import { HttpError, httpFromError, rateLimited, readJsonBody } from '../lib/http.js';
import { TABLES } from '../data/tables.js';
import { RPC } from '../data/rpc-registry.js';
import { callRpc, handleInsert, handleSelect, handleUpdate } from '../data/queries.js';
import { cached, invalidatePublic } from '../lib/pubcache.js';
import { clearDomainCaches } from './sites.js';

// Returns false when none of this module's routes matched, so the dispatcher in index.js tries the next module;
// any other return (including the undefined that `return reply(...)` gives) means the request was handled.
export async function handle(ctx) {
  const { req, res, url, user, ip, meta, reply, origin } = ctx;
  // ---- generic data API (records/profiles/guest_orders/push_subs/leads/signup_requests/bookings) ----
  const dbMatch = url.pathname.match(/^\/db\/([a-z_]+)$/);
  if (dbMatch) {
    const table = dbMatch[1];
    const cfg = TABLES[table];
    if (!cfg) throw new HttpError(404, 'unknown table');
    const uid = user?.id || null;
    if (uid) await checkTenantSuspension(uid); // tenant-wide pause (db/529): refused before touching any real table

    if (req.method !== 'GET' && user) invalidatePublic();
    const result = await withAuth(uid, async (client) => {
      if (req.method === 'GET') return handleSelect(client, table, cfg, url.searchParams);
      if (req.method === 'POST') {
        const body = await readJsonBody(req);
        return handleInsert(client, table, cfg, body, url.searchParams.get('onConflict'));
      }
      if (req.method === 'PATCH') {
        const body = await readJsonBody(req);
        return handleUpdate(client, table, cfg, body, url.searchParams);
      }
      throw new HttpError(405, 'method not allowed');
    });
    return reply(200, { data: result });
  }

  // ---- batch sync: POST /sync { ops: [{ id, fn, args }] } ----
  // Lets a phone send everything it queued while offline in one request instead of one request per record. It adds no
  // new door: every op goes through exactly the same allow-list, login check and per-function permission checks as
  // POST /rpc/<fn> (anonymous functions are refused here), each op in its own transaction so one refusal never undoes
  // the others. Ops run in order. After a failure that may be temporary (500s, 401, 429, 408) the rest are not tried
  // ({skipped:true}) so the client keeps them queued and the order is preserved; a refusal (4xx business rule) only
  // fails that op. The functions are idempotent on their client-generated ids, so resending a batch is safe.
  if (url.pathname === '/sync' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    const body = await readJsonBody(req);
    const ops = Array.isArray(body && body.ops) ? body.ops : null;
    if (!ops || !ops.length) throw new HttpError(400, 'ops must be a non-empty list');
    if (ops.length > 50) throw new HttpError(413, 'at most 50 ops per request');
    const results = []; let stopped = false;
    for (const op of ops) {
      const id = op && op.id != null ? String(op.id).slice(0, 80) : null;
      if (stopped) { results.push({ id, ok: false, skipped: true }); continue; }
      try {
        const fnName = op && typeof op.fn === 'string' ? op.fn : '';
        const cfg = RPC[fnName];
        if (!cfg) throw new HttpError(404, 'unknown function');
        if (!cfg.auth) throw new HttpError(400, 'this function cannot be sent in a batch');
        await checkTenantSuspension(user.id, fnName); // tenant-wide pause (db/529)
        if (fnName === 'submit_signup_request' || fnName === 'submit_addon_request' || fnName === 'start_storefront_trial') await requireVerifiedEmail(user.id);
        const args = op.args && typeof op.args === 'object' ? op.args : {};
        // AUZsStyle changes carry a phone-made id; the answer is kept so a resend (lost reply) is applied once (db/266)
        const once = fnName.startsWith('sty_') && id;
        const data = await withAuth(user.id, async (client) => {
          if (once) {
            const seen = (await client.query('select sty_op_get($1) as r', [id])).rows[0].r;
            if (seen && seen.seen) return seen.result;
          }
          const out = await callRpc(client, fnName, args);
          if (once) await client.query('select sty_op_put($1, $2, $3::jsonb)', [id, fnName, JSON.stringify(out === undefined ? null : out)]);
          return out;
        });
        results.push({ id, ok: true, data });
      } catch (e) {
        const { status, message } = httpFromError(e);
        if (status === 500) { console.error(e); captureError(e, { method: 'POST', path: '/sync', user_id: user.id }); }
        results.push({ id, ok: false, status, error: message });
        if (status >= 500 || status === 401 || status === 408 || status === 429) stopped = true;
      }
    }
    return reply(200, { results });
  }

  // ---- rpc ----
  const rpcMatch = url.pathname.match(/^\/rpc\/([a-z0-9_]+)$/);
  if (rpcMatch && req.method === 'POST') {
    const fnName = rpcMatch[1];
    const cfg = RPC[fnName];
    if (!cfg) throw new HttpError(404, 'unknown function');
    if (cfg.auth && !user) throw new HttpError(401, 'authentication required');
    if (cfg.auth && user) await checkTenantSuspension(user.id, fnName); // tenant-wide pause (db/529); my_dashboard itself is exempt
    // Public/anonymous RPCs (public_menu, place_order, ...) are
    // reachable by every customer self-ordering off a QR code, often
    // from one shared cafe/restaurant WiFi IP -- so this stays
    // generous (300 / 5 min) rather than a tight per-request cap.
    // Authenticated calls aren't limited here: a logged-in session
    // already required passing the login rate limit above.
    if (!cfg.auth && rateLimited(`public:${ip}`, 300, 5 * 60_000)) throw new HttpError(429, 'too many requests, please slow down');
    // The contact form shares the generous public-RPC bucket above (sized for QR self-ordering, not a "get in
    // touch" form), so it also gets its own tighter cap -- a real visitor never submits this more than a
    // couple of times; this bounds the spam a bot can push into leads even if it clears the honeypot (db/131).
    // Anything a visitor can WRITE (orders, bookings, reviews, carts, payment notes) also has a tighter per-address cap than reading the menu.
    if (!cfg.auth && /^(place_order|call_waiter|submit_|public_create_|public_order_|public_sty_(place_order|order_paid|cart_save|review_submit|return_request|notify_me)|public_sfx_(book|plan_signup|place_order|order_paid|review_submit|return_request|notify_me|customer_verify|customer_update)|public_rev_(private|event|submit|reply|withdraw)|public_dance_(trial_book|class_inquiry|event_inquiry|widget_test))/.test(fnName) && rateLimited(`pubwrite:${ip}`, 120, 10 * 60_000)) throw new HttpError(429, 'too many requests, please slow down');
    if ((fnName === 'submit_lead' || fnName === 'submit_contact') && rateLimited(`lead:${ip}`, 5, 60 * 60_000)) throw new HttpError(429, 'too many requests, try again later');
    // start_storefront_trial provisions a live tenant instantly with no admin review at all (Path B, db/373) --
    // email verification is the only abuse gate it has, so it needs this at least as much as the request-only RPCs do.
    if (fnName === 'submit_signup_request' || fnName === 'submit_addon_request' || fnName === 'start_storefront_trial') await requireVerifiedEmail(user.id);
    // Visitors who are not signed in only ever send small forms (an order, a booking, a review): a big body is abuse, not use.
    const args = await readJsonBody(req, user ? 5_000_000 : 200_000);
    const uid = user?.id || null;
    // Anything that checks a password or sets someone's PIN/password is limited per person, so a stolen session token cannot be used to guess the current password.
    if (user && ['change_my_password', 'reset_staff_password', 'staff_reset_pin', 'admin_reset_client_password'].includes(fnName) && rateLimited(`pwrpc:${user.id}`, 10, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    // read-only, much-repeated or expensive answers are shared for a few seconds (lib/pubcache.js lists which and for how long)
    const result = await cached(fnName, args, uid, () => withAuth(uid, (client) => callRpc(client, fnName, args)));
    // After a password / PIN change, old sessions must stop working at once (the person changing their own password keeps the one they are using).
    if (user && /^sfx_domain_/.test(fnName)) clearDomainCaches();
    if (user && fnName === 'change_my_password') await revokeAllSessionsForUser(user.id, user.jti || null).catch(() => {});
    if (user && ['reset_staff_password', 'staff_reset_pin'].includes(fnName) && args && /^[0-9a-f-]{36}$/i.test(String(args.p_staff_id || ''))) await revokeAllSessionsForUser(args.p_staff_id).catch(() => {});
    if (user && fnName === 'staff_set_active' && args && args.p_active === false && /^[0-9a-f-]{36}$/i.test(String(args.p_staff_id || ''))) await revokeAllSessionsForUser(args.p_staff_id).catch(() => {});
    // admin_reset_client_password (db/130) now returns the owner's user_id specifically so this can run: a platform admin
    // "logging in as owner" to do setup, then generating the final handoff password, must not leave their own setup
    // session still valid after telling the owner "your old password stops working" -- that sentence was only true of
    // the password, never the still-open session, until this line.
    if (fnName === 'admin_reset_client_password' && result && /^[0-9a-f-]{36}$/i.test(String(result.user_id || ''))) await revokeAllSessionsForUser(result.user_id).catch(() => {});
    if (user && (fnName.startsWith('sty_') || fnName.startsWith('sfx_') || fnName.startsWith('admin_') || fnName === 'push_record' || fnName.startsWith('save_'))) invalidatePublic();
    return reply(200, { data: result });
  }
  return false;
}
