import { pool, withAuth } from '../db.js';
import { paymentConfig, gstPct, createClientOrderPayment, createRenewalOrder, createStorefrontPlanOrder, createThemeOrder, startRazorpayAutorenew, cancelRazorpayAutorenew, razorpayConfigured, verifyWebhookSignature, handleWebhookEvent } from '../payments.js';
import { cashfreeConfigured, startAutorenew, cancelAutorenew, verifyWebhookSignature as verifyCashfreeSignature, handleWebhookEvent as handleCashfreeWebhookEvent } from '../cashfree.js';
import { requireVerifiedEmail } from '../lib/guards.js';
import { HttpError, rateLimited, readJsonBody, readRawBody } from '../lib/http.js';

// Returns false when none of this module's routes matched, so the dispatcher in index.js tries the next module;
// any other return (including the undefined that `return reply(...)` gives) means the request was handled.
export async function handle(ctx) {
  const { req, res, url, user, ip, meta, reply, origin } = ctx;
  // ---- Razorpay payments (db/070) -- dormant until RAZORPAY_KEY_ID/SECRET
  // are set (see payments.js). /payments/config tells the cart page
  // whether to even offer online checkout. ----
  if (url.pathname === '/payments/config' && req.method === 'GET') {
    return reply(200, { ...paymentConfig(), gstPct: await gstPct() });
  }
  // Pay online for a request-first order (db/200). The unguessable token in the pay link is the credential.
  if (url.pathname === '/payments/order/create' && req.method === 'POST') {
    if (rateLimited(`corderpay:${ip}`, 20, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    const { token, terms } = await readJsonBody(req);
    let result;
    try { result = await createClientOrderPayment({ token, terms }); }
    catch (err) { throw new HttpError(400, err.message || 'could not start payment'); }
    return reply(200, result);
  }
  // AUZsStyle online store: card/UPI/net banking with the SHOP'S OWN Razorpay keys (db/232). The money goes straight to the shop.
  // The browser's success callback is verified by HMAC in SQL (sty_online_confirm); nothing is trusted without the signature.
  if (url.pathname === '/payments/sty/start' && req.method === 'POST') {
    if (rateLimited(`styrzp:${ip}`, 20, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    const { token } = await readJsonBody(req);
    const { rows } = await pool.query('select sty_online_start($1) as r', [String(token || '')]).catch((e) => { throw new HttpError(400, e.message || 'could not start payment'); });
    const k = rows[0].r;
    const res = await fetch(`${process.env.RAZORPAY_API_URL || 'https://api.razorpay.com/v1'}/orders`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Basic ' + Buffer.from(`${k.key}:${k.secret}`).toString('base64') },
      body: JSON.stringify({ amount: Math.round(Number(k.total) * 100), currency: 'INR', receipt: String(k.number).slice(0, 40) }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.id) throw new HttpError(400, 'The shop\'s card payment is not working right now. Please choose another way to pay.');
    await pool.query('select sty_online_set_order($1, $2)', [String(token), body.id]);
    return reply(200, { key: k.key, orderId: body.id, amount: body.amount, name: k.name, phone: k.phone, email: k.email, number: k.number });
  }
  if (url.pathname === '/payments/sty/verify' && req.method === 'POST') {
    if (rateLimited(`styrzpv:${ip}`, 30, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    const b = await readJsonBody(req);
    const { rows } = await pool.query('select sty_online_confirm($1, $2, $3, $4) as r', [String(b.token || ''), String(b.razorpay_order_id || ''), String(b.razorpay_payment_id || ''), String(b.razorpay_signature || '')])
      .catch((e) => { throw new HttpError(400, e.message || 'could not verify payment'); });
    return reply(200, rows[0].r);
  }
  // AUZsStyle: refunding a received return/exchange that was paid online, through the SHOP'S OWN Razorpay
  // account (db/248) -- a real refund, not just a status change. One route doing two things in order:
  // sty_refund_prepare validates (received stage, paid-online order, amount, the shop's own keys) WITHOUT
  // changing anything yet, then the real Razorpay refund call happens, and only once Razorpay has actually
  // confirmed it does this call sty_web_return_set to move the request to 'refunded' -- the exact same
  // function every other status change already goes through, so the stage graph and sty_manage gate apply
  // here exactly as everywhere else; this route never writes the status itself. Owner/manager only:
  // withAuth(user.id, ...) is what lets sty_guard('sty_manage') inside the SQL see the real caller.
  if (url.pathname === '/payments/sty/refund/start' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    if (rateLimited(`styrzpr:${ip}`, 15, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    const { returnId, amount } = await readJsonBody(req);
    const prep = await withAuth(user.id, (client) => client.query('select sty_refund_prepare($1, $2) as r', [String(returnId || ''), Number(amount) || null]))
      .catch((e) => { throw new HttpError(400, e.message || 'could not start the refund'); });
    const k = prep.rows[0].r;
    const res = await fetch(`${process.env.RAZORPAY_API_URL || 'https://api.razorpay.com/v1'}/payments/${encodeURIComponent(k.paymentId)}/refund`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Basic ' + Buffer.from(`${k.key}:${k.secret}`).toString('base64') },
      body: JSON.stringify({ amount: Math.round(Number(k.amount) * 100) }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.id) throw new HttpError(400, (body && body.error && body.error.description) || 'Razorpay could not process this refund. Nothing was changed -- try again or refund it from the Razorpay dashboard directly.');
    await withAuth(user.id, (client) => client.query('select sty_web_return_set($1, $2) as r', [String(returnId), JSON.stringify({ status: 'refunded', refundAmount: k.amount, rzpRefundId: body.id })]))
      .catch((e) => { throw new HttpError(400, 'Razorpay refunded ' + k.amount + ' (refund id ' + body.id + ') but the request could not be marked refunded here: ' + (e.message || 'unknown error') + '. The money has already moved -- fix the record by hand.'); });
    return reply(200, { ok: true, rzpRefundId: body.id, amount: k.amount });
  }
  // AUZslab storefront: refund a returned, online-paid order through the STORE'S OWN Razorpay account (same shape as the AUZsStyle route
  // above). Nothing changes unless Razorpay confirms; the return then moves to "refunded" through sfx_return_set's own stage rules.
  if (url.pathname === '/payments/sfx/refund/start' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    if (rateLimited(`sfxrzpr:${ip}`, 15, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    const { returnId, amount } = await readJsonBody(req);
    const prep = await withAuth(user.id, (client) => client.query('select sfx_refund_prepare($1, $2) as r', [String(returnId || ''), Number(amount) || null]))
      .catch((e) => { throw new HttpError(400, e.message || 'could not start the refund'); });
    const k = prep.rows[0].r;
    const res = await fetch(`${process.env.RAZORPAY_API_URL || 'https://api.razorpay.com/v1'}/payments/${encodeURIComponent(k.paymentId)}/refund`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Basic ' + Buffer.from(`${k.key}:${k.secret}`).toString('base64') },
      body: JSON.stringify({ amount: Math.round(Number(k.amount) * 100) }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.id) throw new HttpError(400, (body && body.error && body.error.description) || 'Razorpay could not process this refund. Nothing was changed.');
    await withAuth(user.id, (client) => client.query('select sfx_refund_complete($1, $2, $3) as r', [String(returnId), k.amount, body.id]))
      .catch((e) => { throw new HttpError(400, 'Razorpay refunded ' + k.amount + ' (refund id ' + body.id + ') but the return could not be marked refunded here: ' + (e.message || 'unknown error') + '. The money has already moved; record it manually.'); });
    return reply(200, { ok: true, rzpRefundId: body.id, amount: k.amount });
  }
  // AUZslab storefront platform: card/UPI/net banking with the STORE'S OWN Razorpay keys (db/372) -- the
  // exact same shape as AUZsStyle's /payments/sty/start+verify above, for the exact same reason (a signed
  // HMAC confirm, not a webhook, because this product also lets each store use its own Razorpay account).
  // The owner pastes their Razorpay keys: check them against Razorpay BEFORE saving, so a wrong secret is caught here and not by a customer at checkout.
  if (url.pathname === '/payments/sfx/razorpay/check' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    if (rateLimited(`sfxrzpchk:${ip}`, 15, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    const { keyId, secret } = await readJsonBody(req);
    const kid = String(keyId || '').trim(), sec = String(secret || '').trim();
    if (!/^rzp_(live|test)_[A-Za-z0-9]{8,}$/.test(kid) || sec.length < 12) throw new HttpError(400, 'Enter the Key ID (rzp_live_... or rzp_test_...) and the Key Secret from your Razorpay dashboard.');
    const res = await fetch(`${process.env.RAZORPAY_API_URL || 'https://api.razorpay.com/v1'}/orders?count=1`, { headers: { authorization: 'Basic ' + Buffer.from(`${kid}:${sec}`).toString('base64') } }).catch(() => null);
    if (!res) throw new HttpError(400, 'Could not reach Razorpay to check the keys. Try again in a moment.');
    if (res.status === 401 || res.status === 403) {
      const b = await res.json().catch(() => ({}));
      throw new HttpError(400, 'Razorpay did not accept these keys' + (b && b.error && b.error.description ? ' (' + b.error.description + ')' : '') + '. Copy the Key ID and the Key Secret from the same mode (Test or Live) in your Razorpay dashboard, and make sure the secret is complete.');
    }
    return reply(200, { ok: true, mode: kid.startsWith('rzp_live_') ? 'live' : 'test' });
  }
  // Test the keys already saved for this store (the "Check connection" button), so the owner sees Razorpay's own answer.
  if (url.pathname === '/payments/sfx/razorpay/test' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    if (rateLimited(`sfxrzptest:${ip}`, 15, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    const { rows } = await withAuth(user.id, (client) => client.query('select sfx_razorpay_keys() as k')).catch((e) => { throw new HttpError(400, e.message || 'not allowed'); });
    const k = rows[0] && rows[0].k; if (!k) throw new HttpError(400, 'Razorpay is not connected for this store yet.');
    const res = await fetch(`${process.env.RAZORPAY_API_URL || 'https://api.razorpay.com/v1'}/orders?count=1`, { headers: { authorization: 'Basic ' + Buffer.from(`${k.key}:${k.secret}`).toString('base64') } }).catch(() => null);
    if (!res) throw new HttpError(400, 'Could not reach Razorpay. Try again in a moment.');
    if (!res.ok) { const b = await res.json().catch(() => ({})); throw new HttpError(400, 'Razorpay says: ' + ((b && b.error && b.error.description) || ('error ' + res.status)) + '. Disconnect and connect again with the correct Key ID and Key Secret (same mode: Test or Live).'); }
    return reply(200, { ok: true, mode: k.key.startsWith('rzp_live_') ? 'live' : 'test' });
  }
  if (url.pathname === '/payments/sfx/start' && req.method === 'POST') {
    if (rateLimited(`sfxrzp:${ip}`, 20, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    const { token } = await readJsonBody(req);
    const { rows } = await pool.query('select sfx_online_start($1) as r', [String(token || '')]).catch((e) => { throw new HttpError(400, e.message || 'could not start payment'); });
    const k = rows[0].r;
    const res = await fetch(`${process.env.RAZORPAY_API_URL || 'https://api.razorpay.com/v1'}/orders`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Basic ' + Buffer.from(`${k.key}:${k.secret}`).toString('base64') },
      body: JSON.stringify({ amount: Math.round(Number(k.total) * (k.currency === 'JPY' ? 1 : 100)), currency: k.currency || 'INR', receipt: String(k.number).slice(0, 40) }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.id) { console.error('[sfx card payment] Razorpay refused the order for ' + k.number + ': ' + res.status + ' ' + JSON.stringify((body && body.error) || body).slice(0, 300)); throw new HttpError(400, 'The store\'s card payment is not working right now. Please choose another way to pay.'); }
    await pool.query('select sfx_online_set_order($1, $2)', [String(token), body.id]);
    return reply(200, { key: k.key, orderId: body.id, amount: body.amount, currency: k.currency || 'INR', name: k.name, phone: k.phone, email: k.email, number: k.number });
  }
  if (url.pathname === '/payments/sfx/verify' && req.method === 'POST') {
    if (rateLimited(`sfxrzpv:${ip}`, 30, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    const b = await readJsonBody(req);
    const { rows } = await pool.query('select sfx_online_confirm($1, $2, $3, $4) as r', [String(b.token || ''), String(b.razorpay_order_id || ''), String(b.razorpay_payment_id || ''), String(b.razorpay_signature || '')])
      .catch((e) => { throw new HttpError(400, e.message || 'could not verify payment'); });
    return reply(200, rows[0].r);
  }

  // Booking deposit (db/527): same flow as a store order, paid into the shop's own Razorpay account.
  if (url.pathname === '/payments/sfx/booking/start' && req.method === 'POST') {
    if (rateLimited(`sfxbkp:${ip}`, 20, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    const { token } = await readJsonBody(req);
    const { rows } = await pool.query('select sfx_booking_pay_start($1) as r', [String(token || '')]).catch((e) => { throw new HttpError(400, e.message || 'could not start payment'); });
    const k = rows[0].r;
    const res = await fetch(`${process.env.RAZORPAY_API_URL || 'https://api.razorpay.com/v1'}/orders`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Basic ' + Buffer.from(`${k.key}:${k.secret}`).toString('base64') },
      body: JSON.stringify({ amount: Math.round(Number(k.total) * 100), currency: 'INR', receipt: String(k.number).slice(0, 40) }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.id) { console.error('[sfx booking deposit] Razorpay refused the order: ' + res.status + ' ' + JSON.stringify((body && body.error) || body).slice(0, 300)); throw new HttpError(400, 'The deposit payment is not working right now. Please contact the shop.'); }
    await pool.query('select sfx_booking_pay_set_order($1, $2)', [String(token), body.id]);
    return reply(200, { key: k.key, orderId: body.id, amount: body.amount, currency: 'INR', name: k.name, number: k.desc || k.number, desc: k.desc });
  }
  if (url.pathname === '/payments/sfx/booking/verify' && req.method === 'POST') {
    if (rateLimited(`sfxbkv:${ip}`, 30, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    const b = await readJsonBody(req);
    const { rows } = await pool.query('select sfx_booking_pay_confirm($1, $2, $3, $4) as r', [String(b.token || ''), String(b.razorpay_order_id || ''), String(b.razorpay_payment_id || ''), String(b.razorpay_signature || '')])
      .catch((e) => { throw new HttpError(400, e.message || 'could not verify payment'); });
    return reply(200, rows[0].r);
  }

  // ---- Renewals and auto-renewal (db/201): provider-agnostic front door for the apps' "Plan & account" sheet.
  // Razorpay Subscriptions when Razorpay is configured, else the older Cashfree code. Owner-only, gated in the SQL/route. ----
  if (url.pathname === '/payments/autorenew/config' && req.method === 'GET') {
    return reply(200, { enabled: razorpayConfigured() || cashfreeConfigured(), provider: razorpayConfigured() ? 'razorpay' : cashfreeConfigured() ? 'cashfree' : null, renewOnline: razorpayConfigured() });
  }
  if (url.pathname === '/payments/renew/create' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    if (rateLimited(`renewpay:${ip}`, 10, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    if (!razorpayConfigured()) throw new HttpError(400, 'Online payment is not switched on yet.');
    try { return reply(200, await createRenewalOrder({ userId: user.id })); }
    catch (err) { throw new HttpError(err.status || 400, err.message || 'could not start the renewal'); }
  }
  // Storefront plan: pay AUZslab (its own platform keys, not the store's own) to reactivate a paused/trial
  // store once a real price is set (db/374) -- throws (and this becomes a plain error) while the price is
  // still ₹0/unset, same "dormant until configured" discipline as every other product.
  if (url.pathname === '/payments/sfx/plan/create' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    if (rateLimited(`sfxplanpay:${ip}`, 10, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    if (!razorpayConfigured()) throw new HttpError(400, 'Online payment is not switched on yet. Please ask us to reactivate your store.');
    try { return reply(200, await createStorefrontPlanOrder({ userId: user.id })); }
    catch (err) { throw new HttpError(err.status || 400, err.message || 'could not start payment'); }
  }
  // Premium storefront theme: the shop pays AUZslab (platform keys); the signed webhook unlocks + installs it (db/405).
  if (url.pathname === '/payments/sfx/theme/create' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    if (rateLimited(`sfxthemepay:${ip}`, 15, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    if (!razorpayConfigured()) throw new HttpError(400, 'Online payment is not switched on yet. Please contact AUZslab to unlock this theme.');
    const b = await readJsonBody(req);
    if (!/^[0-9a-f-]{36}$/i.test(String(b.themeId || ''))) throw new HttpError(400, 'choose a theme');
    try { return reply(200, await createThemeOrder({ userId: user.id, themeId: b.themeId })); }
    catch (err) { throw new HttpError(err.status || 400, err.message || 'could not start payment'); }
  }
  if (url.pathname === '/payments/autorenew/start' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    if (rateLimited(`arstart:${ip}`, 10, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    if (razorpayConfigured()) {
      try { return reply(200, await startRazorpayAutorenew({ userId: user.id, email: user.email })); }
      catch (err) { throw new HttpError(err.status || 400, err.message || 'could not start auto-renewal'); }
    }
    const profC = await withAuth(user.id, (client) => client.query('select tenant_id, role from profiles where id = $1', [user.id]));
    const pc = profC.rows[0];
    if (!pc || pc.role !== 'owner') throw new HttpError(403, 'owner access required');
    const trC = await pool.query('select name from tenants where id = $1', [pc.tenant_id]);
    try { return reply(200, await startAutorenew({ userId: user.id, tenantId: pc.tenant_id, tenantName: trC.rows[0]?.name || 'business', email: user.email, phone: user.phone })); }
    catch (err) { throw new HttpError(400, err.message || 'could not start auto-renewal'); }
  }
  if (url.pathname === '/payments/autorenew/cancel' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    const prof = await withAuth(user.id, (client) => client.query('select tenant_id, role from profiles where id = $1', [user.id]));
    const p = prof.rows[0];
    if (!p || p.role !== 'owner') throw new HttpError(403, 'owner access required');
    const row = (await pool.query(`select provider, provider_sub_id from subscriptions where tenant_id = $1 and status <> 'cancelled' order by created_at desc limit 1`, [p.tenant_id])).rows[0];
    if (row && row.provider === 'razorpay') {
      await cancelRazorpayAutorenew({ subId: row.provider_sub_id });
      await pool.query(`update subscriptions set status = 'cancelled', cancelled_at = now() where provider = 'razorpay' and provider_sub_id = $1`, [row.provider_sub_id]);
    } else await cancelAutorenew({ tenantId: p.tenant_id });
    return reply(200, { ok: true });
  }
  // Razorpay calls this directly, server-to-server -- no Bearer token,
  // no Origin, no rate limit by IP (it's always Razorpay's own IPs).
  // The signature check below is the only authentication this endpoint
  // has, and it is the ONLY thing allowed to ever mark a payment paid
  // and auto-provision a tenant -- see payments.js's own comment.
  if (url.pathname === '/payments/webhook' && req.method === 'POST') {
    const raw = await readRawBody(req, 1_000_000);
    if (!verifyWebhookSignature(raw, req.headers['x-razorpay-signature'])) {
      throw new HttpError(400, 'invalid signature');
    }
    let event;
    try { event = JSON.parse(raw.toString('utf8')); } catch { throw new HttpError(400, 'bad json'); }
    await handleWebhookEvent(event);
    return reply(200, { ok: true });
  }

  // ---- Cashfree auto-renewal (db/116) -- dormant until CASHFREE_APP_ID/
  // CASHFREE_SECRET_KEY are set (see cashfree.js). Offered to every
  // tenant, not just new signups; a failed charge only flags the
  // business for the owner to chase, never suspends anything. ----
  if (url.pathname === '/payments/cashfree/config' && req.method === 'GET') {
    return reply(200, { enabled: cashfreeConfigured() });
  }
  if (url.pathname === '/payments/cashfree/start' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    if (rateLimited(`cfautorenew:${ip}`, 10, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    const prof = await withAuth(user.id, (client) => client.query('select tenant_id, role from profiles where id = $1', [user.id]));
    const p = prof.rows[0];
    if (!p || p.role !== 'owner') throw new HttpError(403, 'owner access required');
    const tr = await pool.query('select name from tenants where id = $1', [p.tenant_id]);
    let result;
    try {
      result = await startAutorenew({ userId: user.id, tenantId: p.tenant_id, tenantName: tr.rows[0]?.name || 'business', email: user.email, phone: user.phone });
    } catch (err) {
      throw new HttpError(400, err.message || 'could not start auto-renewal');
    }
    return reply(200, result);
  }
  if (url.pathname === '/payments/cashfree/cancel' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    const prof = await withAuth(user.id, (client) => client.query('select tenant_id, role from profiles where id = $1', [user.id]));
    const p = prof.rows[0];
    if (!p || p.role !== 'owner') throw new HttpError(403, 'owner access required');
    await cancelAutorenew({ tenantId: p.tenant_id });
    return reply(200, { ok: true });
  }
  // Cashfree calls this server-to-server -- the signature check is the
  // only authentication it has, same discipline as the Razorpay webhook above.
  if (url.pathname === '/payments/cashfree/webhook' && req.method === 'POST') {
    const raw = await readRawBody(req, 1_000_000);
    if (!verifyCashfreeSignature(raw, req.headers['x-webhook-signature'], req.headers['x-webhook-timestamp'])) {
      throw new HttpError(400, 'invalid signature');
    }
    let event;
    try { event = JSON.parse(raw.toString('utf8')); } catch { throw new HttpError(400, 'bad json'); }
    await handleCashfreeWebhookEvent(event);
    return reply(200, { ok: true });
  }
  return false;
}
