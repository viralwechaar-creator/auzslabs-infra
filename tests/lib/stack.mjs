// Starts the real API server against the TEST database, plus a tiny static server that behaves like
// our Caddy config (per-tenant subdomains via *.localhost, /api -> /salon-api, /i/<token>, land.html fallback).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PG } from './db.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.xml': 'application/xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };

function serveFile(res, file) {
  const ext = path.extname(file).toLowerCase();
  res.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream', 'cache-control': 'no-cache' });
  fs.createReadStream(file).pipe(res);
}
const isFile = (p) => { try { return fs.statSync(p).isFile(); } catch { return false; } };

function proxy(req, res, port, newUrl) {
  const p = http.request({ host: '127.0.0.1', port, path: newUrl, method: req.method, headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
  p.on('error', () => { res.writeHead(502); res.end('bad gateway'); });
  req.pipe(p);
}

import net from 'node:net';
const freePort = () => new Promise((ok) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });

export async function startStack({ apiPort, webPort, log = () => {} } = {}) {
  apiPort = apiPort || await freePort(); webPort = webPort || await freePort();
  const uploads = fs.mkdtempSync('/tmp/auz-uploads-');
  // A stand-in for Meta's WhatsApp Graph API: records every send, answers per `wa.script` (first item used once, then 'ok').
  const wa = { calls: [], script: [], goodToken: 'goodtoken-goodtoken-1234' };
  const waSrv = http.createServer((rq, rs) => {
    let b = ''; rq.on('data', (d) => (b += d)); rq.on('end', () => {
      const send = (code, obj) => { rs.writeHead(code, { 'content-type': 'application/json' }); rs.end(JSON.stringify(obj)); };
      const auth = String(rq.headers.authorization || '').replace('Bearer ', '');
      if (rq.method === 'GET') return auth === wa.goodToken ? send(200, { display_phone_number: '+91 98765 00000', verified_name: 'Test Shop' }) : send(401, { error: { message: 'Invalid OAuth access token', code: 190 } });
      const call = { path: rq.url, auth, body: b ? JSON.parse(b) : null }; wa.calls.push(call);
      const mode = wa.script.shift() || 'ok';
      if (mode === 'fail500') return send(500, { error: { message: 'temporary glitch', code: 2 } });
      if (mode === 'badnumber') return send(400, { error: { message: 'Recipient phone number not in allowed list', code: 131030 } });
      send(200, { messages: [{ id: 'wamid.' + wa.calls.length + Math.random().toString(36).slice(2, 8) }] });
    });
  });
  await new Promise((ok) => waSrv.listen(0, '127.0.0.1', ok));
  // A stand-in for Anthropic's messages API (AUZsReviews): records calls, answers by what the prompt asks for; ai.mode='down' answers 500.
  const ai = { calls: [], mode: 'ok' };
  const aiSrv = http.createServer((rq, rs) => {
    let b = ''; rq.on('data', (d) => { b += d; }); rq.on('end', () => {
      const body = b ? JSON.parse(b) : {}; ai.calls.push({ key: rq.headers['x-api-key'], body });
      if (ai.mode === 'down') { rs.writeHead(500, { 'content-type': 'application/json' }); return rs.end('{"error":"down"}'); }
      const sys = String(body.system || ''), user = String((body.messages || [])[0]?.content || '');
      let text = 'ok';
      if (/label customer reviews/.test(sys)) text = JSON.stringify({ sentiment: /slow|wait/i.test(user) ? 'mixed' : 'positive', topics: ['food', 'wait'], urgency: /food poison/i.test(user) ? 'high' : 'low', safety: /food poison/i.test(user), summary: 'AI summary', language: 'en' });
      else if (/write replies to customer reviews/.test(sys)) text = 'AI reply: thank you for your feedback.';
      else if (/first reply to an unhappy customer/.test(sys)) text = 'AI follow-up: sorry about this. What happened?';
      else if (/resolve an unhappy customer/.test(sys)) text = JSON.stringify({ steps: ['Call the customer', 'Fix the cause'], message: 'AI suggested message to the customer.' });
      else if (/put their own experience/.test(sys)) text = JSON.stringify(['AI draft one', 'AI draft two', 'AI draft three']);
      rs.writeHead(200, { 'content-type': 'application/json' }); rs.end(JSON.stringify({ content: [{ type: 'text', text }] }));
    });
  });
  await new Promise((ok) => aiSrv.listen(0, '127.0.0.1', ok));
  // A stand-in for Google Business Profile + its OAuth token endpoint (AUZsReviews): google.reviews is what Google "has", google.replies what was posted.
  const google = { reviews: [], replies: [], mode: 'ok' };
  const googleSrv = http.createServer((rq, rs) => {
    let b = ''; rq.on('data', (d) => { b += d; }); rq.on('end', () => {
      const send = (c, o) => { rs.writeHead(c, { 'content-type': 'application/json' }); rs.end(JSON.stringify(o)); };
      const u = rq.url.split('?')[0];
      if (u === '/token') { const f = new URLSearchParams(b); if (google.mode === 'revoked' && f.get('grant_type') === 'refresh_token') return send(400, { error: 'invalid_grant' }); return send(200, { access_token: 'at-1', refresh_token: f.get('grant_type') === 'authorization_code' ? 'rt-1' : undefined, id_token: 'x.' + Buffer.from(JSON.stringify({ email: 'owner@gmail.test' })).toString('base64url') + '.y' }); }
      if (rq.headers.authorization !== 'Bearer at-1') return send(401, { error: { message: 'bad token' } });
      if (google.mode === 'forbidden') return send(403, { error: { message: 'API not approved' } });
      if (u === '/v1/accounts') return send(200, { accounts: [{ name: 'accounts/1' }] });
      if (u === '/v1/accounts/1/locations') return send(200, { locations: [{ name: 'locations/9', title: 'Test Cafe', storefrontAddress: { addressLines: ['1 Main Rd'], locality: 'Jodhpur' }, metadata: { newReviewUri: 'https://g.page/r/test9/review' } }] });
      if (u === '/v4/accounts/1/locations/locations/9/reviews' || u === '/v4/accounts/1/locations/9/reviews') return send(200, { reviews: google.reviews });
      const m = u.match(/\/reviews\/([^/]+)\/reply$/);
      if (m && rq.method === 'PUT') { google.replies.push({ id: m[1], comment: JSON.parse(b).comment }); const r = google.reviews.find((x) => x.reviewId === m[1]); if (r) r.reviewReply = { comment: JSON.parse(b).comment }; return send(200, {}); }
      send(404, {});
    });
  });
  await new Promise((ok) => googleSrv.listen(0, '127.0.0.1', ok));
  // A stand-in for Razorpay's orders API: hands back an order id and remembers it (rzp.orders).
  const rzp = { orders: [], plans: [], subs: [], cancelled: [], webhookSecret: 'rzp-webhook-secret-test', accounts: [], steps: [], activation: 'under_review', accountStatus: 'created', pays: {} };
  const rzpSrv = http.createServer((rq, rs) => {
    let b = ''; rq.on('data', (d) => (b += d)); rq.on('end', () => {
      const body = b ? JSON.parse(b) : {}; const rnd = Math.random().toString(36).slice(2, 7); const send = (o) => { rs.writeHead(200, { 'content-type': 'application/json' }); rs.end(JSON.stringify(o)); };
      if (/^\/v2\/accounts/.test(rq.url)) { rzp.steps.push(rq.method + ' ' + rq.url); let m2;
        if (rq.method === 'POST' && rq.url === '/v2/accounts') { const id = 'acc_T' + rnd; rzp.accounts.push({ id, ...body }); return send({ id, status: 'created' }); }
        if (rq.method === 'POST' && /\/stakeholders$/.test(rq.url)) return send({ id: 'sth_T' + rnd });
        if (rq.method === 'POST' && /\/products$/.test(rq.url)) return send({ id: 'acc_prd_T' + rnd, activation_status: 'needs_clarification' });
        if (rq.method === 'PATCH') { rzp.patched = body; return send({ activation_status: rzp.activation }); }
        if (rq.method === 'GET' && (m2 = rq.url.match(/^\/v2\/accounts\/([^/]+)$/))) return send({ id: m2[1], status: rzp.accountStatus }); }
      let mp = rq.method === 'GET' && rq.url.match(/^\/v1\/payments\/([^/]+)$/); if (mp) { const x = rzp.pays[mp[1]]; if (!x) { rs.writeHead(404, { 'content-type': 'application/json' }); return rs.end('{"error":{"description":"not found"}}'); } return send({ id: mp[1], ...x }); }
      if (/\/plans$/.test(rq.url)) { const id = 'plan_TEST' + rnd; rzp.plans.push({ id, ...body }); return send({ id }); }
      if (/\/subscriptions$/.test(rq.url)) { const id = 'sub_TEST' + rnd; rzp.subs.push({ id, ...body }); return send({ id, short_url: 'https://rzp.io/i/' + id, status: 'created' }); }
      if (/\/subscriptions\/[^/]+\/cancel$/.test(rq.url)) { rzp.cancelled.push(rq.url); return send({ status: 'cancelled' }); }
      if (/\/payments\/[^/]+\/refund$/.test(rq.url)) { const id = 'rfnd_TEST' + rnd; (rzp.refunds ||= []).push({ id, url: rq.url, auth: rq.headers.authorization, ...body }); return send({ id, amount: body.amount }); }
      const id = 'order_TEST' + (rzp.orders.length + 1) + rnd;
      rzp.orders.push({ id, auth: rq.headers.authorization, ...body });
      send({ id, amount: body.amount, currency: body.currency || 'INR' });
    });
  });
  await new Promise((ok) => rzpSrv.listen(0, '127.0.0.1', ok));
  // A stand-in for Stripe and PayPal: remembers what it was asked and says "paid" only for ids the test approves (gw.paid).
  const gw = { stripe: [], paypal: [], paid: new Set(), amounts: {}, refunds: [] };
  const gwSrv = http.createServer((rq, rs) => {
    let b = ''; rq.on('data', (d) => (b += d)); rq.on('end', () => {
      const send = (o, code = 200) => { rs.writeHead(code, { 'content-type': 'application/json' }); rs.end(JSON.stringify(o)); }; const rnd = Math.random().toString(36).slice(2, 8);
      if (rq.url === '/v1/balance') return send({ livemode: false });
      if (rq.url === '/v1/checkout/sessions' && rq.method === 'POST') { const f = Object.fromEntries(new URLSearchParams(b)); const id = 'cs_test_' + rnd; gw.stripe.push({ id, auth: rq.headers.authorization, ...f });
        gw.amounts[id] = { amount: Number(f['line_items[0][price_data][unit_amount]']), currency: f['line_items[0][price_data][currency]'] }; return send({ id, url: 'https://checkout.stripe.test/' + id }); }
      let m = rq.url.match(/^\/v1\/checkout\/sessions\/([^/]+)$/);
      if (m) { const a = gw.amounts[m[1]]; if (!a) return send({ error: { message: 'No such session' } }, 404); return send({ id: m[1], payment_status: gw.paid.has(m[1]) ? 'paid' : 'unpaid', amount_total: a.amount, currency: a.currency, payment_intent: 'pi_' + m[1] }); }
      if (rq.url === '/v1/refunds' && rq.method === 'POST') { const f = Object.fromEntries(new URLSearchParams(b)); const id = 're_test_' + rnd; gw.refunds.push({ id, provider: 'stripe', auth: rq.headers.authorization, ...f }); return send({ id, status: 'succeeded' }); }
      m = rq.url.match(/^\/v2\/payments\/captures\/([^/]+)\/refund$/);
      if (m) { const id = 'RF' + rnd; gw.refunds.push({ id, provider: 'paypal', capture: m[1], ...JSON.parse(b || '{}') }); return send({ id, status: 'COMPLETED' }); }
      if (rq.url === '/v1/oauth2/token') return send({ access_token: 'AT_' + rnd });
      if (rq.url === '/v2/checkout/orders' && rq.method === 'POST') { const body = JSON.parse(b || '{}'); const id = 'PP' + rnd; gw.paypal.push({ id, ...body }); const u = body.purchase_units[0].amount; gw.amounts[id] = u;
        return send({ id, status: 'CREATED', links: [{ rel: 'payer-action', href: 'https://paypal.test/approve/' + id }] }); }
      m = rq.url.match(/^\/v2\/checkout\/orders\/([^/]+)(\/capture)?$/);
      if (m) { const u = gw.amounts[m[1]]; if (!u) return send({ message: 'not found' }, 404);
        if (m[2]) return send({ status: 'COMPLETED', purchase_units: [{ payments: { captures: [{ id: 'CAP' + m[1], status: 'COMPLETED', amount: u }] } }] });
        return send({ id: m[1], status: gw.paid.has(m[1]) ? 'APPROVED' : 'CREATED' }); }
      send({ error: 'unknown' }, 404);
    });
  });
  await new Promise((ok) => gwSrv.listen(0, '127.0.0.1', ok));
  const env = { GOOGLE_BP_CLIENT_ID: 'gid', GOOGLE_BP_CLIENT_SECRET: 'gsecret', GOOGLE_BP_BASE: 'http://127.0.0.1:' + googleSrv.address().port, GOOGLE_OAUTH_TOKEN_URL: 'http://127.0.0.1:' + googleSrv.address().port + '/token', GOOGLE_BP_REDIRECT: 'http://127.0.0.1/cb', ANTHROPIC_API_KEY: 'test-ai-key', ANTHROPIC_API_URL: 'http://127.0.0.1:' + aiSrv.address().port + '/v1/messages', WEBHOOK_ALLOW_PRIVATE: '1', WEBHOOK_WORKER_MS: '300', RAZORPAY_API_URL: 'http://127.0.0.1:' + rzpSrv.address().port + '/v1', STRIPE_API_URL: 'http://127.0.0.1:' + gwSrv.address().port, PAYPAL_API_URL: 'http://127.0.0.1:' + gwSrv.address().port, RAZORPAY_ROUTE_ENABLED: '1', RAZORPAY_KEY_ID: 'rzp_test_TESTKEY', RAZORPAY_KEY_SECRET: 'rzp-test-secret', RAZORPAY_WEBHOOK_SECRET: rzp.webhookSecret, WA_GRAPH_URL: 'http://127.0.0.1:' + waSrv.address().port, WA_PHONE_NUMBER_ID: 'PLATFORM1', WA_ACCESS_TOKEN: 'platform-token-platform-token', WA_APP_SECRET: 'wa-app-secret', WA_VERIFY_TOKEN: 'wa-verify', WA_WORKER_MS: '250', WA_RETRY_BASE_S: '0', ...process.env, PORT: String(apiPort), PGHOST: PG.host, PGPORT: String(PG.port), POSTGRES_APP_PASSWORD: PG.appPassword, POSTGRES_DB: PG.db,
    JWT_SECRET: 'test-secret-test-secret-test-secret-123', DOMAIN: 'localhost', APP_ROOT: path.join(root, 'app/public'), DISABLE_RATE_LIMIT: '1', UPLOAD_ROOT: uploads, DOC_UPLOAD_ROOT: uploads + '-private' };
  const api = spawn('node', ['src/index.js'], { cwd: path.join(root, 'server'), env, stdio: ['ignore', 'pipe', 'pipe'] });
  process.on('exit', () => { try { api.kill('SIGKILL'); } catch {} });
  let apiLog = '';
  api.stdout.on('data', (d) => (apiLog += d)); api.stderr.on('data', (d) => (apiLog += d));
  await new Promise((ok, no) => {
    const t0 = Date.now();
    const tick = () => { if (/listening/.test(apiLog)) return ok(); if (api.exitCode !== null) return no(new Error('API exited: ' + apiLog)); if (Date.now() - t0 > 15000) return no(new Error('API start timeout: ' + apiLog)); setTimeout(tick, 150); };
    tick();
  });
  log('api up on ' + apiPort);

  const web = http.createServer((req, res) => {
    const host = String(req.headers.host || '').split(':')[0];
    const sub = host.endsWith('.localhost') ? host.slice(0, -'.localhost'.length) : '';
    const u = new URL(req.url, 'http://x');
    let p = decodeURIComponent(u.pathname);
    if (p.includes('..')) { res.writeHead(400); return res.end(); }
    if (!sub) { // marketing site (auzslab.in)
      let f = path.join(root, process.env.SITE_DIR || 'site', p);
      if (p.endsWith('/')) f = path.join(f, 'index.html');
      if (!isFile(f) && isFile(f + '.html')) f += '.html';
      return isFile(f) ? serveFile(res, f) : (res.writeHead(404, { 'content-type': 'text/html' }), res.end('<h1>404</h1>'));
    }
    // tenant subdomain (<slug>.auzslab.in)
    if (p.startsWith('/api/')) return proxy(req, res, apiPort, '/salon-api' + req.url.slice(4));
    if (p.startsWith('/uploads/')) { const f = path.join(uploads, p.slice(9)); return isFile(f) ? serveFile(res, f) : (res.writeHead(404), res.end()); }
    const app = path.join(root, 'app', 'public');
    let m;
    if ((m = /^(\/salon(?:\/[a-z]+)?)\/?$/.exec(p))) p = m[1] + '/index.html';
    if (/^\/i\/[a-f0-9]{8,32}$/.test(p)) p = '/salon/invoice.html';
    const f = path.join(app, p);
    return serveFile(res, isFile(f) ? f : path.join(app, 'land.html'));
  });
  await new Promise((ok) => web.listen(webPort, '127.0.0.1', ok));
  log('web up on ' + webPort);

  const apiBase = 'http://127.0.0.1:' + apiPort;
  // Pages on the marketing site and the POS apps talk to https://api.auzslab.in; send that to the local API instead.
  async function attach(context) {
    await context.route('https://api.auzslab.in/**', async (route) => {
      const r = route.request();
      const url = new URL(r.url());
      try {
        const resp = await fetch(apiBase + url.pathname + url.search, { method: r.method(), headers: { ...r.headers(), host: '127.0.0.1' }, body: ['GET', 'HEAD'].includes(r.method()) ? undefined : r.postDataBuffer() });
        const headers = {}; resp.headers.forEach((v, k) => { if (!['content-encoding', 'content-length', 'transfer-encoding'].includes(k)) headers[k] = v; });
        await route.fulfill({ status: resp.status, headers, body: Buffer.from(await resp.arrayBuffer()) });
      } catch (e) { await route.abort(); }
    });
  }
  return {
    apiPort, webPort, apiBase,
    url: (sub, p = '/') => `http://${sub ? sub + '.' : ''}localhost:${webPort}${p}`,
    attach, getLog: () => apiLog, wa, rzp, gw, ai, google,
    async stop() { api.kill('SIGTERM'); waSrv.close(); aiSrv.close(); googleSrv.close(); rzpSrv.close(); gwSrv.close(); await new Promise((ok) => web.close(ok)); fs.rmSync(uploads, { recursive: true, force: true }); },
  };
}
