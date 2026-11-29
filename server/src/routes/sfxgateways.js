import { pool, withAuth } from '../db.js';
import { DOMAIN } from '../config.js';
import { HttpError, rateLimited, readJsonBody } from '../lib/http.js';

// Storefront payment gateways beyond Razorpay (Razorpay keeps its own routes in payments.js). Each store connects its OWN account; the money goes
// straight to the store. A customer is sent to the gateway's hosted page and comes back to the order page, which asks us to VERIFY with the gateway
// (we ask the gateway directly; the browser's word is never trusted). To add a gateway: one adapter below (start + check) and its name in db/485.
const STRIPE = () => process.env.STRIPE_API_URL || 'https://api.stripe.com';
const PAYPAL = (mode) => process.env.PAYPAL_API_URL || (mode === 'test' ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com');
const minor = (amount, cur) => Math.round(Number(amount) * (String(cur).toUpperCase() === 'JPY' ? 1 : 100));
const major = (amount, cur) => (String(cur).toUpperCase() === 'JPY' ? String(Math.round(Number(amount))) : Number(amount).toFixed(2));

// where the customer comes back to: the store's own address only
function returnBase(req, slug) {
  const o = String(req.headers.origin || '');
  const own = DOMAIN ? 'https://' + slug + '.' + DOMAIN : '';
  if (own && o === own) return o;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o) || /^https?:\/\/[a-z0-9-]+\.(localhost|test|local)(:\d+)?$/.test(o)) return o;
  if (own) return own;
  throw new HttpError(400, 'Could not work out where to return you to');
}
async function jfetch(url, opts) {
  const res = await fetch(url, opts).catch(() => null);
  if (!res) throw new HttpError(400, 'Could not reach the payment provider. Try again in a moment.');
  const body = await res.json().catch(() => ({}));
  return { res, body };
}
async function paypalToken(cred, mode) {
  const { res, body } = await jfetch(PAYPAL(mode) + '/v1/oauth2/token', { method: 'POST', headers: { authorization: 'Basic ' + Buffer.from(`${cred.clientId}:${cred.secret}`).toString('base64'), 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials' });
  if (!res.ok || !body.access_token) throw new HttpError(400, 'PayPal refused these keys' + (body.error_description ? ': ' + body.error_description : '') + '.');
  return body.access_token;
}

const adapters = {
  async stripe(k, token, base) {
    const sk = k.credentials.secretKey;
    const f = new URLSearchParams({ mode: 'payment', success_url: `${base}/store.html?gw=ok#/order/${token}`, cancel_url: `${base}/store.html?gw=cancel#/order/${token}`,
      'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': String(k.currency).toLowerCase(), 'line_items[0][price_data][unit_amount]': String(minor(k.total, k.currency)),
      'line_items[0][price_data][product_data][name]': 'Order ' + k.number, client_reference_id: k.number });
    if (k.email) f.set('customer_email', k.email);
    const { res, body } = await jfetch(STRIPE() + '/v1/checkout/sessions', { method: 'POST', headers: { authorization: 'Bearer ' + sk, 'content-type': 'application/x-www-form-urlencoded' }, body: f.toString() });
    if (!res.ok || !body.id || !body.url) throw new HttpError(400, 'Stripe says: ' + ((body.error && body.error.message) || 'error ' + res.status));
    return { url: body.url, ref: body.id };
  },
  async paypal(k, token, base) {
    const at = await paypalToken(k.credentials, k.mode);
    const { res, body } = await jfetch(PAYPAL(k.mode) + '/v2/checkout/orders', { method: 'POST', headers: { authorization: 'Bearer ' + at, 'content-type': 'application/json' },
      body: JSON.stringify({ intent: 'CAPTURE', purchase_units: [{ reference_id: String(k.number).slice(0, 40), amount: { currency_code: String(k.currency).toUpperCase(), value: major(k.total, k.currency) } }],
        payment_source: { paypal: { experience_context: { return_url: `${base}/store.html?gw=ok#/order/${token}`, cancel_url: `${base}/store.html?gw=cancel#/order/${token}`, user_action: 'PAY_NOW' } } } }) });
    const link = (body.links || []).find((l) => l.rel === 'payer-action' || l.rel === 'approve');
    if (!res.ok || !body.id || !link) throw new HttpError(400, 'PayPal says: ' + ((body.message) || 'error ' + res.status));
    return { url: link.href, ref: body.id };
  },
};

const checks = {
  // true + the provider's payment id when the gateway says this exact order is paid in full
  async stripe(k) {
    const { res, body } = await jfetch(STRIPE() + '/v1/checkout/sessions/' + encodeURIComponent(k.ref), { headers: { authorization: 'Bearer ' + k.credentials.secretKey } });
    if (!res.ok) return null;
    if (body.payment_status === 'paid' && Number(body.amount_total) === minor(k.total, k.currency) && String(body.currency).toLowerCase() === String(k.currency).toLowerCase()) return String(body.payment_intent || k.ref);
    return null;
  },
  async paypal(k) {
    const at = await paypalToken(k.credentials, k.mode);
    const h = { authorization: 'Bearer ' + at, 'content-type': 'application/json' };
    let { res, body } = await jfetch(PAYPAL(k.mode) + '/v2/checkout/orders/' + encodeURIComponent(k.ref), { headers: h });
    if (res.ok && body.status === 'APPROVED') ({ res, body } = await jfetch(PAYPAL(k.mode) + '/v2/checkout/orders/' + encodeURIComponent(k.ref) + '/capture', { method: 'POST', headers: h, body: '{}' }));
    if (!res.ok || body.status !== 'COMPLETED') return null;
    const cap = ((((body.purchase_units || [])[0] || {}).payments || {}).captures || [])[0];
    if (!cap || cap.status !== 'COMPLETED' || String((cap.amount || {}).currency_code).toUpperCase() !== String(k.currency).toUpperCase() || Number(cap.amount.value) !== Number(major(k.total, k.currency))) return null;
    return String(cap.id);
  },
};

export async function handle(ctx) {
  const { req, url, user, ip, reply } = ctx;
  if (url.pathname === '/payments/sfx/gw/start' && req.method === 'POST') {
    if (rateLimited(`sfxgwstart:${ip}`, 20, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    const { token } = await readJsonBody(req, 5_000);
    const { rows } = await pool.query('select sfx_gateway_start($1) as r', [String(token || '')]).catch((e) => { throw new HttpError(400, e.message || 'could not start payment'); });
    const k = rows[0].r; const adapter = adapters[k.provider];
    if (!adapter) throw new HttpError(400, 'This payment method is not available');
    if (!(Number(k.total) > 0)) throw new HttpError(400, 'Nothing to pay for this order');
    const out = await adapter(k, String(token), returnBase(req, k.slug));
    await pool.query('select sfx_gateway_set_ref($1, $2)', [String(token), out.ref]);
    return reply(200, { url: out.url });
  }
  if (url.pathname === '/payments/sfx/gw/verify' && req.method === 'POST') {
    if (rateLimited(`sfxgwverify:${ip}`, 40, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    const { token } = await readJsonBody(req, 5_000);
    const cur = (await pool.query('select public_sfx_order($1) as o', [String(token || '')])).rows[0]?.o;
    if (!cur) throw new HttpError(404, 'Order not found');
    if (cur.paymentStatus === 'paid') return reply(200, { paid: true, order: cur });
    const { rows } = await pool.query('select sfx_gateway_start($1) as r', [String(token)]).catch((e) => { throw new HttpError(400, e.message || 'could not check payment'); });
    const k = rows[0].r; if (!k.ref || !checks[k.provider]) return reply(200, { paid: false, order: cur });
    const payId = await checks[k.provider](k);
    if (!payId) return reply(200, { paid: false, order: cur });
    const done = (await pool.query('select sfx_gateway_confirm($1, $2, $3) as r', [String(token), k.ref, payId])).rows[0].r;
    return reply(200, { paid: true, order: done });
  }
  // the owner checks a connection: the provider must accept the saved keys
  if (url.pathname === '/payments/sfx/gw/test' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    if (rateLimited(`sfxgwtest:${ip}`, 20, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    const { provider } = await readJsonBody(req, 2_000);
    const { rows } = await withAuth(user.id, (c) => c.query('select sfx_gateway_keys($1) as k', [String(provider || '')])).catch((e) => { throw new HttpError(400, e.message || 'not allowed'); });
    const k = rows[0] && rows[0].k; if (!k) throw new HttpError(400, 'That gateway is not connected yet.');
    if (k.provider === 'stripe') {
      const { res, body } = await jfetch(STRIPE() + '/v1/balance', { headers: { authorization: 'Bearer ' + k.credentials.secretKey } });
      if (!res.ok) throw new HttpError(400, 'Stripe says: ' + ((body.error && body.error.message) || 'error ' + res.status));
      return reply(200, { ok: true, mode: body.livemode ? 'live' : 'test' });
    }
    if (k.provider === 'paypal') { await paypalToken(k.credentials, k.mode); return reply(200, { ok: true, mode: k.mode }); }
    throw new HttpError(400, 'Use the Razorpay check for Razorpay.');
  }
  return false;
}
