import { pool, withAuth } from '../db.js';
import { createUser, resetToRandomPassword, signToken, listSessions, revokeAllSessionsForUser } from '../auth.js';
import { saveSiteUpload, getUploadsDiskUsage, getTenantFileSizes } from '../storage.js';
import { metricsReport, tenantUsage } from '../metrics.js';
import { sendStaffInviteEmail } from '../mail.js';
import { safeResetBase } from '../config.js';
import { myProfile } from '../lib/guards.js';
import { HttpError, rateLimited, readJsonBody, readRawBody } from '../lib/http.js';
import { buildStaffPdf, pairsOf } from '../lib/staffpdf.js';
import { readDocUpload } from '../storage.js';
import { signLicence, verifyLicence, publicFromPrivate, PRODUCTS } from '../licence.js';

// Returns false when none of this module's routes matched, so the dispatcher in index.js tries the next module;
// any other return (including the undefined that `return reply(...)` gives) means the request was handled.
export async function handle(ctx) {
  const { req, res, url, user, ip, meta, reply, origin } = ctx;
  // ---- admin: one PDF with a SalesOS staff member's whole profile and every uploaded document ----
  const staffPdf = url.pathname.match(/^\/admin\/sos-staff-pdf\/([0-9a-f-]{36})$/i);
  if (staffPdf && req.method === 'GET') {
    if (!user) throw new HttpError(401, 'unauthorized');
    if (rateLimited(`staffpdf:${user.id}`, 30, 10 * 60_000)) throw new HttpError(429, 'too many requests, try again later');
    const staffId = staffPdf[1];
    const data = await withAuth(user.id, async (client) => {
      const one = async (sql) => { try { const { rows } = await client.query(sql, [staffId]); return rows[0] ? rows[0].r : null; } catch (e) { if (/not authorized|not a platform admin/i.test(e.message)) throw new HttpError(403, 'forbidden'); throw e; } };
      const profile = await one('select admin_sos_staff_profile_get($1::uuid) as r');
      const sens = await one('select admin_sos_staff_sensitive_get($1::uuid) as r');
      const assets = await one('select admin_sos_staff_assets_list($1::uuid) as r');
      const exit = await one('select admin_sos_staff_exit_get($1::uuid) as r');
      const docs = (await one('select admin_sos_staff_documents($1::uuid) as r')) || [];
      const files = [];
      for (const d of docs) { let f = null; try { const { rows } = await client.query('select admin_sos_document_file($1::uuid) as f', [d.id]); f = rows[0] && rows[0].f; } catch { /* no file */ } files.push(f); }
      return { profile, sens, assets, exit, docs, files };
    });
    const name = String(url.searchParams.get('name') || (data.profile && (data.profile.name || data.profile.employee_code)) || 'Staff member').slice(0, 80);
    const docs = [];
    for (let i = 0; i < data.docs.length; i++) {
      const d = data.docs[i]; const f = data.files[i]; let up = null;
      if (f) up = await readDocUpload({ tenantId: 'sos-documents', empId: d.id, filename: f });
      docs.push({ label: d.label, category: d.category, uploaded: d.uploaded, buffer: up && up.buffer, type: up && up.type });
    }
    const sections = [
      { title: 'Job and company', rows: pairsOf(data.profile) },
      { title: 'Identity, salary and bank', rows: pairsOf(data.sens) },
      { title: 'Company assets', rows: (data.assets || []).map((a) => [a.assetType || 'Asset', [a.assetDetail, a.status === 'returned' ? 'Returned ' + (a.returnDate || '') : 'Issued ' + (a.issueDate || '')].filter(Boolean).join(' - ')]) },
      { title: 'Exit record', rows: pairsOf(data.exit) },
    ];
    const buf = await buildStaffPdf({ name, sections, docs });
    const h = { 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="staff-profile.pdf"', 'Cache-Control': 'no-store', 'Content-Length': buf.length };
    // the admin page is on another address, so the browser needs these or it blocks the download ("Failed to fetch")
    if (origin) { h['Access-Control-Allow-Origin'] = origin; h['Vary'] = 'Origin'; h['Access-Control-Expose-Headers'] = 'Content-Disposition'; }
    res.writeHead(200, h);
    res.end(buf); return;
  }
  // ---- admin: open a business's apps as its owner (limited 8 h session, audit-logged) ----
  if (url.pathname === '/admin/login-as' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'unauthorized');
    if (rateLimited(`loginas:${user.id}`, 60, 60 * 60_000)) throw new HttpError(429, 'too many requests, try again later');
    const body = await readJsonBody(req);
    if (!/^[0-9a-f-]{36}$/i.test(String(body.tenant_id || ''))) throw new HttpError(400, 'tenant_id is required');
    let ctxRow;
    try {
      const { rows } = await withAuth(user.id, (client) => client.query('select admin_login_as_context($1::uuid) as r', [body.tenant_id]));
      ctxRow = rows[0] && rows[0].r;
    } catch (e) {
      if (/not authorized/i.test(e.message)) throw new HttpError(403, 'forbidden -- not a platform admin');
      throw new HttpError(400, e.message);
    }
    const token = await signToken(ctxRow.user, meta, { limited: true });
    return reply(200, { access_token: token, user: ctxRow.user, slug: ctxRow.slug, name: ctxRow.name, features: ctxRow.features });
  }
  // ---- admin: provision-owner (was a Supabase Edge Function) ----
  if (url.pathname === '/admin/provision-owner' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'unauthorized');
    // platform_admins has RLS (id = app_uid()) -- a bare pool.query here
    // never sets app.uid, so the row is invisible and this check fails
    // for every caller regardless of admin status. Must go through
    // withAuth like every other query that touches an RLS-protected table.
    const { rows } = await withAuth(user.id, (client) =>
      client.query('select 1 from platform_admins where id = $1', [user.id]),
    );
    if (!rows.length) throw new HttpError(403, 'forbidden -- not a platform admin');
    const body = await readJsonBody(req);
    const tenantId = String(body.tenant_id || '');
    const email = String(body.email || '').trim().toLowerCase();
    if (!/^[0-9a-f-]{36}$/i.test(tenantId)) throw new HttpError(400, 'tenant_id is required');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'a valid owner email is required');
    // Idempotent + repair: onboarding creates the tenant first, so this
    // step must never leave it orphaned. Re-running it (retry button,
    // Create owner login on an existing client) links an existing login
    // that has no profile, or resets the existing owner's password.
    // tenants + profiles have RLS (admin_all / owner policies keyed on
    // app.uid): a bare pool.query has no app.uid set, so the tenant row
    // is invisible and this 404s 'client not found' for a client that
    // was just created. Every lookup/link below must run withAuth.
    const { tRows, owners, existing } = await withAuth(user.id, async (client) => {
      const t = await client.query('select id, name from tenants where id = $1', [tenantId]);
      const o = await client.query(
        "select p.id, lower(p.email) as email from profiles p where p.tenant_id = $1 and p.role = 'owner' order by p.id limit 1", [tenantId]);
      const e = o.rows.length ? { rows: [] } : await client.query(
        `select au.id, p.tenant_id, p.role from auth_users au
         left join profiles p on p.id = au.id
         where lower(au.email) = $1 and au.deleted_at is null limit 1`, [email]);
      return { tRows: t.rows, owners: o.rows, existing: e.rows };
    });
    if (!tRows.length) throw new HttpError(404, 'client not found -- refresh Clients and use Create owner login on that client');
    let userId;
    if (owners.length) {
      if (owners[0].email !== email) throw new HttpError(409, 'this client already has an owner login (' + owners[0].email + ') -- use Reset password for that login');
      userId = owners[0].id;
    } else {
      if (existing.length && existing[0].tenant_id) {
        throw new HttpError(409, 'that email already belongs to another business -- use a different owner email');
      }
      if (existing.length) {
        userId = existing[0].id;
        await withAuth(user.id, async (client) => {
          await client.query(
            `update auth_users set email = $2, app_metadata = coalesce(app_metadata,'{}'::jsonb) || $3::jsonb,
               email_verified_at = coalesce(email_verified_at, now()) where id = $1`,
            [userId, email, JSON.stringify({ tenant_id: tenantId, role: 'owner' })]);
          await client.query(
            "insert into profiles (id, tenant_id, email, role) values ($1,$2,$3,'owner') on conflict (id) do update set tenant_id = excluded.tenant_id, email = excluded.email, role = 'owner'",
            [userId, tenantId, email]);
        });
      } else {
        try {
          const createdUser = await createUser({
            email,
            password: Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2),
            app_metadata: { tenant_id: tenantId, role: 'owner' },
            user_metadata: { name: body.name || tRows[0].name || '' },
            verified: true,
          });
          userId = createdUser.id;
        } catch (e) {
          if (/duplicate|unique/i.test(e.message || '')) throw new HttpError(409, 'that email already has a login -- retry Create owner login to link it, or use a different email');
          throw e;
        }
      }
    }
    const tempPassword = await resetToRandomPassword(userId);
    const created = { id: userId };

    // shared with the new owner directly (e.g. over WhatsApp) -- see
    // resetToRandomPassword's own note on why this replaces a
    // recovery-link email.
    return reply(200, { user_id: created.id, temp_password: tempPassword });
  }

  // ---- staff invite: send the verification email (Resend) ----
  // Separate from invite_staff itself because Postgres can't make an
  // outbound HTTPS call -- invite_staff (db/044) only ever creates
  // the token; this is what actually emails it, from account.html
  // right after that RPC succeeds.
  if (url.pathname === '/staff/send-invite-email' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    const profile = await myProfile(user.id);
    if (profile?.role !== 'owner') throw new HttpError(403, 'owner only');
    const body = await readJsonBody(req);
    if (!body.email || !body.verify_link) throw new HttpError(400, 'email and verify_link are required');
    // Not an open mail relay: the link in the mail must open on our own site, and one owner can only send so many a day.
    if (rateLimited(`staffinvite:${user.id}`, 30, 24 * 60 * 60_000)) throw new HttpError(429, 'too many invites sent today');
    if (safeResetBase(body.verify_link) !== (() => { try { const u = new URL(String(body.verify_link)); return u.origin + u.pathname + u.search; } catch { return null; } })()) throw new HttpError(400, 'invalid link');
    const sent = await sendStaffInviteEmail({ to: body.email, name: body.name || '', verifyLink: body.verify_link });
    return reply(200, sent);
  }

  // ---- admin: uploads disk usage (System resources panel) ----
  // Not a Postgres RPC like the rest of that panel -- Postgres has no
  // way to stat a directory on the API container's filesystem, so
  // this stays a plain HTTP endpoint the admin.html page fetches
  // alongside admin_system_stats and merges into the same display.
  if (url.pathname === '/admin/uploads-usage' && req.method === 'GET') {
    if (!user) throw new HttpError(401, 'unauthorized');
    const { rows } = await withAuth(user.id, (client) =>
      client.query('select 1 from platform_admins where id = $1', [user.id]),
    );
    if (!rows.length) throw new HttpError(403, 'forbidden -- not a platform admin');
    return reply(200, await getUploadsDiskUsage());
  }

  // ---- admin: make a licence code for the installed (offline) AUZsStyle. Signed with LICENCE_PRIVATE_KEY (server .env only). ----
  if (url.pathname === '/admin/licence/issue' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'unauthorized');
    const { rows: adm } = await withAuth(user.id, (client) => client.query('select 1 from platform_admins where id = $1', [user.id]));
    if (!adm.length) throw new HttpError(403, 'forbidden -- not a platform admin');
    if (!process.env.LICENCE_PRIVATE_KEY) throw new HttpError(400, 'Licence signing is not set up on the server yet (LICENCE_PRIVATE_KEY).');
    const b = await readJsonBody(req);
    const shop = String(b.shop || '').trim(); if (!shop) throw new HttpError(400, 'Shop name is required');
    const prodKey = PRODUCTS[b.product] ? String(b.product) : 'style';
    const addons = { cloud: !!(b.addons && b.addons.cloud), whatsapp: !!(b.addons && b.addons.whatsapp), store: !!(b.addons && b.addons.store), sync: prodKey === 'style' && !!(b.addons && b.addons.sync) }; // live cloud sync exists only for AUZsStyle
    let code; const product = PRODUCTS[b.product] ? String(b.product) : 'style';
    try { code = signLicence({ shop, end: String(b.end || ''), addons, product }, process.env.LICENCE_PRIVATE_KEY); } catch (e) { throw new HttpError(400, e.message); }
    await withAuth(user.id, (client) => client.query('select admin_log_licence($1::jsonb) as r', [JSON.stringify({ shop, product, end: b.end, addons, note: b.note || '', tenantId: b.tenantId || null, code, codeId: verifyLicence(code, publicFromPrivate(process.env.LICENCE_PRIVATE_KEY)).id, renewOf: b.renewOf || null })]));
    return reply(200, { code });
  }

  // ---- admin: what each client costs us (System resources). Combines database usage, files on disk and request time kept in memory. ----
  if (url.pathname === '/admin/costs' && req.method === 'GET') {
    if (!user) throw new HttpError(401, 'unauthorized');
    const { rows: adm } = await withAuth(user.id, (client) => client.query('select 1 from platform_admins where id = $1', [user.id]));
    if (!adm.length) throw new HttpError(403, 'forbidden -- not a platform admin');
    const [{ rows: u }, { rows: s }, files] = await Promise.all([
      withAuth(user.id, (client) => client.query('select admin_client_usage() as r')),
      withAuth(user.id, (client) => client.query('select admin_cost_settings() as r')),
      getTenantFileSizes(),
    ]);
    const m = await metricsReport();
    return reply(200, { settings: s[0].r, usage: u[0].r, files, requests: tenantUsage(), since: m.since, minutes: m.minutes });
  }

  // ---- admin: product load (System resources panel): request metrics kept in memory by metrics.js ----
  if (url.pathname === '/admin/load' && req.method === 'GET') {
    if (!user) throw new HttpError(401, 'unauthorized');
    const { rows } = await withAuth(user.id, (client) => client.query('select 1 from platform_admins where id = $1', [user.id]));
    if (!rows.length) throw new HttpError(403, 'forbidden -- not a platform admin');
    return reply(200, await metricsReport());
  }

  // ---- admin: Users directory -- list a user's active sessions (same
  // data as their own "Where you're signed in" card, listSessions is
  // already a plain function with no owner-check built in). ----
  const userSessionsMatch = url.pathname.match(/^\/admin\/users\/([0-9a-f-]{36})\/sessions$/);
  if (userSessionsMatch && req.method === 'GET') {
    if (!user) throw new HttpError(401, 'unauthorized');
    const { rows } = await withAuth(user.id, (client) =>
      client.query('select 1 from platform_admins where id = $1', [user.id]),
    );
    if (!rows.length) throw new HttpError(403, 'forbidden -- not a platform admin');
    return reply(200, { sessions: await listSessions(userSessionsMatch[1]) });
  }

  // ---- admin: Users directory -- sign a user out of every device at once
  // (db/087). Not a Postgres RPC: revoking has to update auth.js's
  // in-memory revokedJtis Set synchronously (see revokeSession's own
  // comment) or the running server keeps honouring the token until its
  // next restart -- the same reason the self-service version
  // (/auth/sessions/:jti/revoke) isn't a generic RPC either. ----
  const revokeUserSessionsMatch = url.pathname.match(/^\/admin\/users\/([0-9a-f-]{36})\/revoke-sessions$/);
  if (revokeUserSessionsMatch && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'unauthorized');
    const { rows } = await withAuth(user.id, (client) =>
      client.query('select 1 from platform_admins where id = $1', [user.id]),
    );
    if (!rows.length) throw new HttpError(403, 'forbidden -- not a platform admin');
    const targetId = revokeUserSessionsMatch[1];
    const count = await revokeAllSessionsForUser(targetId);
    await withAuth(user.id, (client) =>
      client.query('select admin_log($1, $2, $3, $4::jsonb)', ['revoke_sessions', 'user', targetId, JSON.stringify({ count })]),
    );
    return reply(200, { ok: true, count });
  }
  return false;
}
