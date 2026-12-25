/* Drop-in replacement for the supabase-js CDN script this app used to
 * load. Implements only the subset of its API this app actually calls
 * (checked against every .from()/.rpc()/.auth./.channel()/.storage.
 * call site in index.html, site.html, i.html, admin/onboard.html) --
 * talking to this project's own API server (server/) instead of a
 * Supabase project. Same global shape (`window.supabase.createClient`),
 * so every page needs only its <script src> swapped, nothing else.
 */
(function () {
  const LS_KEY = 'auz_session';

  function loadSession() {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch { return null; }
  }
  function saveSession(s) {
    try { s ? localStorage.setItem(LS_KEY, JSON.stringify(s)) : localStorage.removeItem(LS_KEY); } catch {}
  }

  // Google sign-in happens on https://auzslab.in/signin.html (Google cannot allow every shop subdomain). It sends the user back
  // here with the session in the URL fragment (#auz_gt=...), which never reaches any server or log. Take it once, then remove it.
  (function takeHandoff() {
    try {
      const m = /[#&]auz_gt=([^&]+)/.exec(location.hash || ''); if (!m) return;
      const p = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')))));
      if (p && p.t && p.u) saveSession({ access_token: p.t, user: p.u });
      const rest = (location.hash || '').replace(/^#auz_gt=[^&]*&?/, '#').replace(/&auz_gt=[^&]*/, '');
      history.replaceState(null, '', location.pathname + location.search + (rest === '#' ? '' : rest));
    } catch {}
  })();


  // One address per app (auzspos, auzsstyle, auzsmob, auzspay, auzsledger, auzsscan, auzsfinance; app = the hub). A link to a page of ANOTHER
  // app goes to that app's own address and takes the sign-in along: the session lives in this address's own browser storage, so it is handed
  // over in the URL fragment (#auz_gt=...), which no server ever sees. Off auzslab.in (tests, localhost) addresses are left alone.
  const APP_ADDR = [
    ['auzspos', /^\/(index|dashboard|backoffice)\.html$|^\/(pos|console)\//],
    ['auzsstyle', /^\/style\.html$|^\/style\//], ['auzsmob', /^\/mob\.html$|^\/mob\//], ['auzspay', /^\/payroll\.html$|^\/payroll\//],
    ['auzsledger', /^\/accounts\.html$/], ['auzsscan', /^\/scan\.html$/], ['auzsfinance', /^\/finance\.html$|^\/finance\//], ['auzsshop', /^\/storefront\.html$|^\/storefront\//],
    ['auzsdance', /^\/dance(-public)?\.html$|^\/dance\//],
    ['auzsreviews', /^\/(reviews|r|rw)\.html$|^\/reviews\//],
    ['app', /^\/(start|my)\.html$/],
  ];
  function appUrlFor(hostname, protocol, page, sess) {
    const parts = String(hostname).split('.'); const root = parts.slice(-2).join('.');
    // the main site (auzslab.in itself) has its own /index.html etc.: its links are never rewritten
    if (root !== 'auzslab.in' || parts.length < 3 || !/^\/[^/]/.test(page)) return page;
    const path = page.split(/[?#]/)[0]; let app = null;
    for (const [a, re] of APP_ADDR) if (re.test(path)) { app = a; break; }
    if (!app || (parts.length > 2 && parts[0] === app)) return page;
    const hi = page.indexOf('#'); const frag = hi >= 0 ? page.slice(hi + 1) : ''; const main = hi >= 0 ? page.slice(0, hi) : page;
    // the storefront lives on the main address itself (auzslab.in/storefront.html), so reaching it never changes the address of an installed web app
    let url = app === 'auzsshop' ? protocol + '//' + root + main : protocol + '//' + app + '.' + root + main;
    if (sess && sess.access_token) {
      const tok = btoa(unescape(encodeURIComponent(JSON.stringify({ t: sess.access_token, u: sess.user })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      url += '#auz_gt=' + tok + (frag ? '&' + frag : '');
    } else if (frag) url += '#' + frag;
    return url;
  }
  // A customer's bill link. On auzslab.in it is the short main-site link auzslab.in/b/<code> (the server finds the bill and forwards to the
  // page that shows it); anywhere else (tests, local) it is the page on this same address. noShort: a code that is not a share token
  // (an old order number) goes straight to the page on the hub address.
  window.auzBillLink = (kind, token, noShort) => {
    const t = encodeURIComponent(token); const root = location.hostname.split('.').slice(-2).join('.');
    const pg = { style: '/b/' + t, ledger: '/bill.html?t=' + t, mob: '/mobbill.html?t=' + t, pos: '/i.html?o=' + t }[kind];
    if (root !== 'auzslab.in') return location.origin + pg;
    return noShort ? 'https://app.auzslab.in' + (kind === 'style' ? '/stybill.html?t=' + t : pg) : 'https://auzslab.in/b/' + t;
  };
  window.auzAppUrlFor = appUrlFor;
  window.auzAppUrl = (page) => appUrlFor(location.hostname, location.protocol, page, loadSession());
  window.auzGo = (page) => { location.href = window.auzAppUrl(page); };
  window.auzHandoffUrl = (url) => {
    const sess = loadSession(); if (!sess || !sess.access_token) return url;
    const tok = btoa(unescape(encodeURIComponent(JSON.stringify({ t: sess.access_token, u: sess.user })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return url + '#auz_gt=' + tok;
  };
  // an ordinary link to another app's page is rewritten at the moment it is used (the token never sits in the page)
  document.addEventListener('click', (e) => {
    const a = e.target && e.target.closest ? e.target.closest('a[href^="/"]') : null; if (!a) return;
    const old = a.getAttribute('href'); const url = window.auzAppUrl(old); if (url === old) return;
    a.setAttribute('href', url); setTimeout(() => a.setAttribute('href', old), 0);
  }, true);


  // Auto-compress an image blob before it leaves the device -- payment
  // screenshots, logos, gallery/hero photos, product images, etc. all
  // go through storage.from().upload() below, so this one place covers
  // nearly every image upload in every app. PNG stays PNG (logos,
  // signatures, stamps rely on transparency); everything else becomes
  // a smaller JPEG. Never blocks an upload: any failure just falls
  // back to the original file. Also exposed as window.auzCompressImage
  // for the handful of upload paths that post raw bytes directly
  // (pay.html's payment screenshot)
  // instead of going through storage.from().upload().
  async function compressUploadBlob(blob, opts) {
    try {
      if (!blob || typeof blob.type !== 'string' || !blob.type.startsWith('image/') || blob.type === 'image/svg+xml') return blob;
      if (blob.size <= 180000) return blob;
      const maxW = (opts && opts.maxW) || 1600;
      const quality = (opts && opts.quality) || 0.82;
      const keepPng = blob.type === 'image/png';
      const url = URL.createObjectURL(blob);
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('bad image')); i.src = url; });
      const sc = Math.min(1, maxW / img.width);
      const w = Math.max(1, Math.round(img.width * sc)), h = Math.max(1, Math.round(img.height * sc));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      const out = await new Promise((res) => c.toBlob((b) => res(b), keepPng ? 'image/png' : 'image/jpeg', keepPng ? undefined : quality));
      return (out && out.size < blob.size) ? out : blob;
    } catch { return blob; }
  }
  try { window.auzCompressImage = compressUploadBlob; } catch {}

  function createClient(url, _key) {
    const base = url.replace(/\/$/, '');
    let session = loadSession();

    async function request(path, { method = 'GET', body, auth = true, raw } = {}) {
      const headers = {};
      if (auth && session?.access_token) headers['Authorization'] = 'Bearer ' + session.access_token;
      if (!raw) headers['Content-Type'] = 'application/json';
      // A weak/congested mobile connection can leave fetch() hanging far longer than anyone would wait, with
      // no error, nothing retried, nothing shown -- this used to have no timeout at all, so a stuck request on
      // a phone that LOOKS connected (full signal bars measure radio strength, not real reachability) looked
      // identical to the page doing nothing. 20s is generous for a real RPC but still fails fast enough to retry.
      const ac = new AbortController(); const bump = setTimeout(() => ac.abort(), 20000);
      let res;
      try { res = await fetch(base + path, { method, headers, body: raw ? body : (body !== undefined ? JSON.stringify(body) : undefined), signal: ac.signal }); }
      catch (e) { throw Object.assign(new Error(e.name === 'AbortError' ? 'The connection is too slow or unreachable.' : 'Could not reach the server.'), { networkError: true }); }
      finally { clearTimeout(bump); }
      let json = null;
      try { json = await res.json(); } catch {}
      if (!res.ok) {
        // A 401 on an authed request means the stored token itself is
        // dead (expired, or its account was deleted server-side) --
        // drop it immediately so it's never resent, instead of leaving
        // the page stuck showing "signed in" against a token every
        // future request will also fail.
        if (res.status === 401 && auth && session) { session = null; saveSession(null); }
        return { data: null, error: { message: json?.error || res.statusText, status: res.status } };
      }
      return { data: json?.data !== undefined ? json.data : json, error: null };
    }

    // ---- query builder: enough of .from(table).select().eq().gte().order().limit()/.single()/.insert()/.update()/.upsert() to cover this app's actual usage ----
    function from(table) {
      const state = { filters: [], select: '*', order: null, limit: null, single: false, onConflict: null };
      const qs = () => {
        const p = new URLSearchParams();
        p.set('select', state.select);
        for (const f of state.filters) p.set(`${f.op}.${f.col}`, f.val);
        if (state.order) p.set('order', state.order);
        if (state.limit) p.set('limit', state.limit);
        if (state.single) p.set('single', '1');
        return p.toString();
      };
      const builder = {
        select(cols) { state.select = cols || '*'; return builder; },
        eq(col, val) { state.filters.push({ op: 'eq', col, val }); return builder; },
        gte(col, val) { state.filters.push({ op: 'gte', col, val }); return builder; },
        lte(col, val) { state.filters.push({ op: 'lte', col, val }); return builder; },
        order(col) { state.order = col; return builder; },
        limit(n) { state.limit = n; return builder; },
        single() { state.single = true; return then(); },
        // The server's `single=1` already returns rows[0] || null on
        // zero rows (server/src/index.js) rather than erroring -- real
        // Supabase's actual .single()/.maybeSingle() split (error vs.
        // null on zero rows) was never reproduced server-side, so
        // there's nothing to distinguish here; this alias exists only
        // because payroll.html calls .maybeSingle() and the shim's
        // comment above claimed to cover every call site but was never
        // actually checked against payroll.html when they
        // were added, so this one was missing outright -- not a
        // behavior difference from .single(), just the missing name.
        maybeSingle() { state.single = true; return then(); },
        insert(values) { return request(`/db/${table}`, { method: 'POST', body: values }); },
        upsert(values, opts) { return request(`/db/${table}?onConflict=${encodeURIComponent(opts?.onConflict || 'id')}`, { method: 'POST', body: values }); },
        update(values) {
          return {
            eq(col, val) {
              const p = new URLSearchParams(); p.set(`eq.${col}`, val);
              return request(`/db/${table}?${p.toString()}`, { method: 'PATCH', body: values });
            },
          };
        },
        then(resolve, reject) { return then().then(resolve, reject); },
      };
      function then() { return request(`/db/${table}?${qs()}`); }
      return builder;
    }

    async function rpc(fn, args) {
      return request(`/rpc/${fn}`, { method: 'POST', body: args || {}, auth: true });
    }

    // Two-factor authentication (db/117): every sign-in method below can
    // come back with {requires2fa:true, challenge} instead of a real
    // session -- this one place decides which, so a page that already
    // checks `.data.session` for "signed in" doesn't need to change at
    // all; it just also gets `.data.requires2fa` to show a code box when
    // the account has 2FA turned on. (Staff username+PIN logins never
    // trigger this server-side, but routing through the same helper is harmless.)
    function applySignInResult(data, error) {
      if (error) return { data: { session: null }, error };
      if (!data) return { data: { session: null }, error: { message: 'Could not sign in. Please try again.' } };
      if (data.requires2fa) return { data: { session: null, requires2fa: true, challenge: data.challenge }, error: null };
      session = { access_token: data.access_token, user: data.user };
      saveSession(session);
      return { data: { session, user: data.user }, error: null };
    }

    const auth = {
      async getSession() {
        return { data: { session } };
      },
      // build page: username + password + the trial details in one call; signs the new person in
      async trialAccount(p) {
        const { data, error } = await request('/auth/trial-account', { method: 'POST', body: p, auth: false });
        return applySignInResult(data, error);
      },
      // One login, several businesses (db/528): makes this business the one being worked in. The server ends the person's other sessions and
      // returns a fresh token for this device; other tabs of this browser notice the new token and reload (see the storage listener below).
      async switchBusiness(tenantId) {
        const { data, error } = await request('/auth/switch-business', { method: 'POST', body: { tenant_id: tenantId } });
        if (error) return { data: null, error };
        session = { access_token: data.access_token, user: data.user };
        saveSession(session);
        return { data: { session }, error: null };
      },
      // Add another business to this login by typing that business's own login email + password (db/529).
      async linkBusiness(email, password) {
        return request('/auth/link-business', { method: 'POST', body: { email, password } });
      },
      async signInWithPassword({ email, password }) {
        const { data, error } = await request('/auth/login', { method: 'POST', body: { email, password }, auth: false });
        return applySignInResult(data, error);
      },
      // Step 2 of a 2FA sign-in: the challenge + code from any method above that returned requires2fa.
      async confirm2fa(challenge, code) {
        const { data, error } = await request('/auth/2fa/challenge', { method: 'POST', body: { challenge, code }, auth: false });
        return applySignInResult(data, error);
      },
      async get2faStatus() {
        return request('/auth/2fa/status', { method: 'GET' });
      },
      async setup2fa() {
        return request('/auth/2fa/setup', { method: 'POST', body: {} });
      },
      async confirm2faSetup(code) {
        return request('/auth/2fa/confirm', { method: 'POST', body: { code } });
      },
      async disable2fa(password, code) {
        return request('/auth/2fa/disable', { method: 'POST', body: { password, code } });
      },
      // Public self-serve account creation (POST /auth/signup) -- distinct
      // from admin-provisioned tenant-staff logins, which never call this.
      async signUp({ email, password }) {
        const { data, error } = await request('/auth/signup', { method: 'POST', body: { email, password }, auth: false });
        if (error) return { data: { session: null }, error };
        session = { access_token: data.access_token, user: data.user };
        saveSession(session);
        return { data: { session, user: data.user }, error: null };
      },
      async signOut() {
        session = null;
        saveSession(null);
        return { error: null };
      },
      // ---- real identity providers (db/069) -- same {session,user}/
      // {data,error} shape as signInWithPassword/signUp above, so a page
      // treats every sign-in method identically from here on. ----
      // staff: username + PIN (db/096), no email involved
      async signInWithStaffPin(username, pin) {
        const { data, error } = await request('/auth/staff-login', { method: 'POST', body: { username, pin }, auth: false });
        return applySignInResult(data, error);
      },
      async signInWithGoogle(idToken) {
        const { data, error } = await request('/auth/google', { method: 'POST', body: { id_token: idToken }, auth: false });
        return applySignInResult(data, error);
      },
      async signInWithApple(code) {
        const { data, error } = await request('/auth/apple', { method: 'POST', body: { code }, auth: false });
        return applySignInResult(data, error);
      },
      async sendPhoneOtp(phone) {
        return request('/auth/phone/send', { method: 'POST', body: { phone }, auth: false });
      },
      async verifyPhoneOtp(phone, code) {
        const { data, error } = await request('/auth/phone/verify', { method: 'POST', body: { phone, code }, auth: false });
        return applySignInResult(data, error);
      },
      // resetLinkBase: the page the reset link should open (this page's
      // own URL, typically) -- the server appends ?token=... to it.
      async forgotPassword(email, resetLinkBase) {
        return request('/auth/forgot', { method: 'POST', body: { email, reset_link_base: resetLinkBase }, auth: false });
      },
      async resetPassword(token, password) {
        return request('/auth/reset', { method: 'POST', body: { token, password }, auth: false });
      },
      async requestEmailChange(newEmail, password) {
        return request('/auth/change-email/request', { method: 'POST', body: { new_email: newEmail, password } });
      },
      async confirmEmailChange(token) {
        return request('/auth/change-email/confirm', { method: 'POST', body: { token }, auth: false });
      },
      async requestRecoveryEmail(email) {
        return request('/auth/recovery-email/request', { method: 'POST', body: { email } });
      },
      async confirmRecoveryEmail(token) {
        return request('/auth/recovery-email/confirm', { method: 'POST', body: { token }, auth: false });
      },
      async removeRecoveryEmail() {
        return request('/auth/recovery-email/remove', { method: 'POST', body: {} });
      },
      async listSessions() {
        const { data, error } = await request('/auth/sessions', { method: 'GET' });
        return { data: data?.sessions || null, error };
      },
      async revokeSession(jti) {
        return request(`/auth/sessions/${encodeURIComponent(jti)}/revoke`, { method: 'POST' });
      },
      // Apple App Store Guideline 5.1.1(v): self-service account deletion.
      // password is only checked server-side for an account that has one.
      async deleteAccount(password) {
        const { data, error } = await request('/auth/delete-account', { method: 'POST', body: { password } });
        if (!error) { session = null; saveSession(null); }
        return { data, error };
      },
    };

    // Silent session renewal (owner report: clients using the POS were getting logged out
    // "again and again" mid-shift) -- nothing ever refreshed a token before this, so it
    // expired exactly 7 days after the last LOGIN no matter how actively someone kept using
    // the app since. An active session now renews itself in the background every few hours,
    // so the 7-day cliff is only ever hit by a session that's genuinely gone unused -- a
    // truly expired/revoked token still gets a real 401 here and has to sign in again.
    async function silentRefresh() {
      if (!session) return;
      try {
        const { data, error } = await request('/auth/refresh', { method: 'POST', body: {} });
        if (!error && data && data.access_token) { session = { access_token: data.access_token, user: data.user || session.user }; saveSession(session); }
      } catch {}
    }
    // another tab of this browser switched business: this tab would be showing one business while the server works in another, so reload it
    window.addEventListener('storage', (e) => {
      if (e.key !== LS_KEY) return;
      try {
        const was = session && session.user && session.user.app_metadata && session.user.app_metadata.tenant_id;
        const now = e.newValue ? JSON.parse(e.newValue) : null;
        const to = now && now.user && now.user.app_metadata && now.user.app_metadata.tenant_id;
        if (was && to && was !== to) location.reload();
      } catch {}
    });
        window.addEventListener('storage', (e) => {
      if (e.key !== LS_KEY) return;
      try {
        const was = session && session.user && session.user.app_metadata && session.user.app_metadata.tenant_id;
        const now = e.newValue ? JSON.parse(e.newValue) : null;
        const to = now && now.user && now.user.app_metadata && now.user.app_metadata.tenant_id;
        if (was && to && was !== to) location.reload();
      } catch {}
    });
    setInterval(silentRefresh, 6 * 60 * 60 * 1000);
    if (session) silentRefresh();

    // The server picks the actual stored filename (never a client-
    // supplied one, to keep paths unpredictable/uncollidable) -- so
    // getPublicUrl(path) can't derive a URL from the path it's given
    // the way real Supabase Storage could. Every call site in this app
    // calls upload() then getPublicUrl() back to back on the same
    // bucket handle, so caching the just-uploaded path here and having
    // getPublicUrl() return that (ignoring its argument) matches actual
    // usage exactly.
    let lastUploadedPath = null;
    const storage = {
      from(bucket) {
        return {
          async upload(clientPath, blob) {
            const prefix = (clientPath.split('/')[0] || 'file').replace(/[^a-zA-Z0-9_-]/g, '') || 'file';
            const { data, error } = await request(`/storage/${bucket}/${prefix}`, {
              method: 'POST', body: await compressUploadBlob(blob), raw: true,
            });
            if (data?.path) lastUploadedPath = data.path;
            return { data, error };
          },
          getPublicUrl(_path) {
            // /uploads/* is served from this same api.$DOMAIN origin --
            // see the Caddyfile.
            return { data: { publicUrl: lastUploadedPath ? base + lastUploadedPath : '' } };
          },
        };
      },
    };

    // ---- realtime: postgres_changes -> WebSocket "changed" relay.
    // Every call site here just wants "something changed, go refetch"
    // (`() => sync()`), not the row itself, so that's all this sends. ----
    function channel(_name) {
      let ws = null;
      let handler = null;
      let wantedTable = null;
      return {
        on(_event, filter, cb) { handler = cb; wantedTable = filter?.table || null; return this; },
        subscribe() {
          if (!session?.access_token) return this;
          const wsUrl = base.replace(/^http/, 'ws') + '/ws';
          ws = new WebSocket(wsUrl, ['auz.' + session.access_token]); // the sign-in token travels as a subprotocol, not in the address (addresses end up in logs)
          ws.onmessage = (ev) => {
            try {
              const msg = JSON.parse(ev.data);
              if (msg.type === 'changed' && handler && (!wantedTable || msg.table === wantedTable)) handler(msg);
            } catch {}
          };
          ws.onclose = () => setTimeout(() => { if (session?.access_token) this.subscribe(); }, 5000);
          return this;
        },
      };
    }

    // ---- Cashfree auto-renewal (db/116) -- dormant until the owner sets
    // CASHFREE_APP_ID/SECRET_KEY; ds/plan.js's "Plan & account" sheet
    // checks config().enabled before showing the toggle at all. ----
    const autorenew = {
      async config() { return request('/payments/autorenew/config', { method: 'GET', auth: false }); },
      async status() { return rpc('my_autorenew'); },
      async start() { return request('/payments/autorenew/start', { method: 'POST' }); },
      async cancel() { return request('/payments/autorenew/cancel', { method: 'POST' }); },
      async renewNow() { return request('/payments/renew/create', { method: 'POST' }); },
    };

    // ---- WhatsApp automation (db/184): connecting a shop's own number goes through the server (the token is stored
    // encrypted there and never sent back); everything else is a normal rpc (wa_my_status, wa_save_settings ...). ----
    const whatsapp = {
      async connect(body) { return request('/whatsapp/connect', { method: 'POST', body, auth: true }); },
    };

    // ---- AUZsStyle: refunding a received return/exchange that was paid online, through the shop's OWN
    // Razorpay account (db/248) -- needs a real outbound HTTP call to Razorpay, so this goes through the
    // server (same reason autorenew/whatsapp above do), not a plain rpc(). ----
    const styRefund = {
      async start(returnId, amount) { return request('/payments/sty/refund/start', { method: 'POST', body: { returnId, amount }, auth: true }); },
    };

    // GSTIN details lookup (AUZsLedger / AUZsScan / AUZsFinance): the provider key stays on the server.
    const gst = {
      async config() { return request('/gst/config', { method: 'GET', auth: false }); },
      async lookup(gstin) { return request('/gst/lookup', { method: 'POST', body: { gstin }, auth: true }); },
    };

    // AUZsReviews AI steps (analyse reviews, draft a reply) and the customer page's own draft helper: the AI key stays on the server.
    const reviews = {
      async config() { return request('/reviews/config', { auth: false }); },
      async analyse(ids) { return request('/reviews/ai/analyse', { method: 'POST', body: { ids }, auth: true }); },
      async resolve(id) { return request('/reviews/ai/resolve', { method: 'POST', body: { id }, auth: true }); },
      async reply(id, hint, tone, answers, language) { return request('/reviews/ai/reply', { method: 'POST', body: { id, hint, tone, answers: answers || [], language: language || '' }, auth: true }); },
      async pasteReply(body) { return request('/reviews/ai/paste-reply', { method: 'POST', body, auth: true }); },
      async insights(days) { return request('/reviews/ai/insights', { method: 'POST', body: { days: days || 90 }, auth: true }); },
      async googleStart() { return request('/reviews/google/start', { method: 'POST', body: {}, auth: true }); },
      async googleLocations() { return request('/reviews/google/locations', { auth: true }); },
      async googleSync() { return request('/reviews/google/sync', { method: 'POST', body: {}, auth: true }); },
      async googleReply(id, text) { return request('/reviews/google/reply', { method: 'POST', body: { id, text }, auth: true }); },
      async publicDraft(code, taps) { return request('/reviews/public/draft', { method: 'POST', body: { code, taps }, auth: false }); },
      async background(blob) { return request('/reviews/background', { method: 'POST', body: blob, auth: true, raw: true }); },
      // Own API plan: the key goes to the server once (stored encrypted); only last-4 comes back
      async aiKeySave(key) { return request('/reviews/ai/key', { method: 'POST', body: { key }, auth: true }); },
      async aiKeyTest(key) { return request('/reviews/ai/key/test', { method: 'POST', body: { key: key || '' }, auth: true }); },
      async aiKeyRemove() { return request('/reviews/ai/key/remove', { method: 'POST', body: {}, auth: true }); },
    };

    // One request for a whole queue (POST /sync): see server/src/index.js. Resolves {data:{results:[{id,ok,data|status,error|skipped}]}}.
    async function sync(ops) { return request('/sync', { method: 'POST', body: { ops }, auth: true }); }
    return { auth, from, rpc, sync, storage, channel, autorenew, whatsapp, styRefund, gst, reviews };
  }

  window.supabase = { createClient };
})();
