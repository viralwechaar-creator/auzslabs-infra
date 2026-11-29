import crypto from 'node:crypto';
import { pool, withAuth } from '../db.js';
import { HttpError, rateLimited, readJsonBody } from '../lib/http.js';

// Storefront: (1) a read-only API for a shop's own data, called with a key the owner made; (2) Razorpay Route onboarding.
// Returns false when no route matched (see index.js).
// Route is on only when the server has the platform keys AND the platform switch (platform_flags route_enabled) is on.
const ROUTE_ENV = () => process.env.RAZORPAY_ROUTE_ENABLED === '1' && !!process.env.RAZORPAY_KEY_ID && !!process.env.RAZORPAY_KEY_SECRET;
const ROUTE_ON = async () => ROUTE_ENV() && (await pool.query("select value from platform_flags where key = 'route_enabled'")).rows[0]?.value === 'on';
const RZP_ROOT = () => (process.env.RAZORPAY_API_URL || 'https://api.razorpay.com/v1').replace(/\/v1$/, '');
const rzp = async (method, path, body) => {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
  const r = await fetch(RZP_ROOT() + path, { method, headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }).catch(() => null);
  if (!r) throw new HttpError(400, 'Could not reach Razorpay. Try again in a moment.');
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new HttpError(400, (j && j.error && j.error.description) || 'Razorpay did not accept this (error ' + r.status + ')');
  return j;
};
const mapActivation = (a) => ({ activated: 'active', needs_clarification: 'needs_info', suspended: 'suspended', rejected: 'suspended' }[String(a || '')] || 'pending');

export async function handle(ctx) {
  const { req, url, user, ip, reply } = ctx;

  // ---- read-only API: GET /storefront-api/v1/{orders|products|inventory}?limit=&after= with Authorization: Bearer sfx_live_...
  const m = url.pathname.match(/^\/storefront-api\/v1\/(orders|products|inventory)$/);
  if (m) {
    if (req.method !== 'GET') throw new HttpError(405, 'This API is read only');
    if (rateLimited(`sfxapi-ip:${ip}`, 300, 60_000)) throw new HttpError(429, 'too many requests');
    const key = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
    if (!/^sfx_live_[a-f0-9]{48}$/.test(key)) throw new HttpError(401, 'A valid API key is required');
    if (rateLimited(`sfxapi-key:${key.slice(0, 20)}`, 120, 60_000)) throw new HttpError(429, 'too many requests for this key');
    const t = (await pool.query('select sfx_api_key_tenant($1) as t', [key])).rows[0]?.t;
    if (!t) throw new HttpError(401, 'That API key is not valid or was revoked');
    const limit = Number(url.searchParams.get('limit') || 50);
    const after = url.searchParams.get('after');
    if (after && Number.isNaN(Date.parse(after))) throw new HttpError(400, 'after must be a date like 2026-11-01T00:00:00Z');
    const data = (await pool.query('select sfx_api_read($1, $2, $3, $4) as d', [t, m[1], limit, after || null])).rows[0]?.d;
    return reply(200, { data });
  }

  // ---- Razorpay Route onboarding: account, owner (stakeholder), the Route product, then the bank account for payouts. Each step is remembered, so a retry
  // carries on where it stopped. Dormant until AUZslab switches Route on. Only the last four bank digits are kept here (the rest goes straight to Razorpay).
  if (url.pathname === '/payments/sfx/route/start' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'sign in first');
    if (rateLimited(`sfxroute:${user.id}`, 12, 60 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    const p = await readJsonBody(req, 20_000);
    const tenant = (await pool.query('select sfx_route_owner_ok($1) as t', [user.id])).rows[0]?.t;
    if (!tenant) throw new HttpError(403, 'Only the owner or a manager can set up payouts');
    if (!(await ROUTE_ON())) throw new HttpError(400, 'Payouts through AUZslab are not switched on yet. AUZslab will tell you when they are.');
    const legal = String(p.legalName || '').trim().slice(0, 120); const email = String(p.email || '').trim().slice(0, 120); const phone = String(p.phone || '').replace(/\D/g, '').slice(-10);
    if (legal.length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || phone.length !== 10) throw new HttpError(400, 'Enter the legal business name, an email and a 10 digit phone number');
    const pan = String(p.pan || '').trim().toUpperCase(); const ifsc = String(p.ifsc || '').trim().toUpperCase(); const acct = String(p.bankAccount || '').replace(/\D/g, '');
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) throw new HttpError(400, 'Enter the PAN of the business or its owner (like ABCDE1234F)');
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc) || acct.length < 6 || acct.length > 18) throw new HttpError(400, 'Enter the bank account number and its IFSC code');
    const gst = String(p.gst || '').trim().toUpperCase();
    let have = (await pool.query('select sfx_route_account_get($1) as r', [tenant])).rows[0].r || {};
    if (!have.account) {
      const a = await rzp('POST', '/v2/accounts', { email, phone, type: 'route', reference_id: String(tenant).replace(/-/g, '').slice(0, 20), legal_business_name: legal, business_type: String(p.businessType || 'individual').slice(0, 40), contact_name: legal,
        profile: { category: 'ecommerce', subcategory: 'fashion_and_lifestyle', addresses: { registered: { street1: String(p.street || 'Not given').slice(0, 100), street2: String(p.street2 || '-').slice(0, 100), city: String(p.city || '').slice(0, 40), state: String(p.state || '').slice(0, 40), postal_code: String(p.pin || '').slice(0, 6), country: 'IN' } } },
        legal_info: { pan, ...(gst ? { gst } : {}) } });
      await pool.query('select sfx_route_set($1, $2::jsonb)', [tenant, JSON.stringify({ accountId: a.id, status: 'pending', legalName: legal, businessType: p.businessType, email, phone, note: 'Creating your payout account.' })]);
      have = { account: a.id };
    }
    if (!have.stakeholder) {
      const st = await rzp('POST', `/v2/accounts/${encodeURIComponent(have.account)}/stakeholders`, { name: legal, email, relationship: { director: true, executive: true }, phone: { primary: phone }, kyc: { pan } });
      await pool.query('select sfx_route_progress($1, null, $2, null, null, $3)', [tenant, st.id, 'Owner details sent.']); have.stakeholder = st.id;
    }
    if (!have.product) {
      const pd = await rzp('POST', `/v2/accounts/${encodeURIComponent(have.account)}/products`, { product_name: 'route', tnc_accepted: true });
      await pool.query('select sfx_route_progress($1, null, null, $2, null, $3)', [tenant, pd.id, 'Payout product requested.']); have.product = pd.id;
    }
    const fin = await rzp('PATCH', `/v2/accounts/${encodeURIComponent(have.account)}/products/${encodeURIComponent(have.product)}`, { settlements: { account_number: acct, ifsc_code: ifsc, beneficiary_name: legal }, tnc_accepted: true });
    const status = mapActivation(fin.activation_status);
    await pool.query('select sfx_route_set($1, $2::jsonb)', [tenant, JSON.stringify({ accountId: have.account, status, legalName: legal, businessType: p.businessType, email, phone, bankAccount: acct, ifsc,
      note: status === 'active' ? 'Payouts are on.' : 'Razorpay is checking your details. This can take a few days; it may ask for more documents.' })]);
    return reply(200, { ok: true, status });
  }
  // the owner asks Razorpay for the account's current state
  if (url.pathname === '/payments/sfx/route/refresh' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'sign in first');
    if (rateLimited(`sfxrouter:${user.id}`, 30, 60 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    const tenant = (await pool.query('select sfx_route_owner_ok($1) as t', [user.id])).rows[0]?.t;
    if (!tenant) throw new HttpError(403, 'Only the owner or a manager can check payouts');
    if (!(await ROUTE_ON())) throw new HttpError(400, 'Payouts through AUZslab are not switched on yet.');
    const have = (await pool.query('select sfx_route_account_get($1) as r', [tenant])).rows[0].r || {};
    if (!have.account) throw new HttpError(400, 'Set up payouts first.');
    const a = await rzp('GET', `/v2/accounts/${encodeURIComponent(have.account)}`);
    const status = { activated: 'active', suspended: 'suspended', needs_clarification: 'needs_info', rejected: 'suspended' }[String(a.status || '')] || 'pending';
    await pool.query('select sfx_route_progress($1, null, null, null, $2, null)', [tenant, status]);
    return reply(200, { ok: true, status });
  }

  // ---- paying an order through AUZslab's Razorpay account: the shop's share is transferred to its linked account in the same order.
  if (url.pathname === '/payments/sfx/rp/start' && req.method === 'POST') {
    if (rateLimited(`sfxrp:${ip}`, 20, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    const { token } = await readJsonBody(req, 5_000);
    if (!(await ROUTE_ON())) throw new HttpError(400, 'This payment method is not available right now');
    const { rows } = await pool.query('select sfx_route_pay_start($1) as r', [String(token || '')]).catch((e) => { throw new HttpError(400, e.message || 'could not start payment'); });
    const k = rows[0].r; const amount = Math.round(Number(k.total) * 100);
    const o = await rzp('POST', '/v1/orders', { amount, currency: 'INR', receipt: String(k.number).slice(0, 40), transfers: [{ account: k.account, amount: Number(k.netPaise), currency: 'INR', notes: { order: String(k.number) }, on_hold: 0 }] });
    await pool.query('select sfx_online_set_order($1, $2)', [String(token), o.id]);
    return reply(200, { key: process.env.RAZORPAY_KEY_ID, orderId: o.id, amount, currency: 'INR', name: k.name, phone: k.phone, email: k.email, number: k.number });
  }
  if (url.pathname === '/payments/sfx/rp/verify' && req.method === 'POST') {
    if (rateLimited(`sfxrpv:${ip}`, 30, 15 * 60_000)) throw new HttpError(429, 'too many attempts, try again later');
    const b = await readJsonBody(req, 5_000);
    const oid = String(b.razorpay_order_id || ''), pid = String(b.razorpay_payment_id || ''), sig = String(b.razorpay_signature || '');
    const want = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '').update(`${oid}|${pid}`).digest('hex');
    if (!sig || sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) throw new HttpError(400, 'Payment could not be verified');
    // the amount comes from Razorpay, never from the browser
    const pay = await rzp('GET', `/v1/payments/${encodeURIComponent(pid)}`);
    if (pay.order_id !== oid) throw new HttpError(400, 'Payment could not be verified');
    if (pay.status !== 'captured') return reply(200, { paid: false, pending: true });
    const r = (await pool.query('select sfx_route_confirm($1, $2, $3) as r', [oid, pid, Number(pay.amount)])).rows[0].r;
    if (!r.ok) throw new HttpError(400, r.reason === 'amount mismatch' ? 'The payment did not match the order, so the store will check it.' : 'Payment could not be verified');
    return reply(200, { paid: true });
  }
  return false;
}
