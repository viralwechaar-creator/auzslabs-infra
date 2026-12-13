import { pool, withAuth } from '../db.js';
import { savePlatformUpload, saveSiteUpload, saveCadUpload, saveDocUpload, readDocUpload } from '../storage.js';
import { myProfile } from '../lib/guards.js';
import { HttpError, clientIp, rateLimited, readRawBody } from '../lib/http.js';

// Returns false when none of this module's routes matched, so the dispatcher in index.js tries the next module;
// any other return (including the undefined that `return reply(...)` gives) means the request was handled.
export async function handle(ctx) {
  const { req, res, url, user, ip, meta, reply, origin } = ctx;
  // ---- storage: POST /storage/platform/:prefix (platform admin only, marketing-site pictures) ----
  const platMatch = url.pathname.match(/^\/storage\/platform\/([a-zA-Z0-9_-]+)$/);
  if (platMatch && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    const { rows } = await withAuth(user.id, (client) => client.query('select is_platform_admin() as a'));
    if (!rows[0]?.a) throw new HttpError(403, 'platform admin only');
    const buffer = await readRawBody(req, 8_000_000);
    return reply(200, await savePlatformUpload({ prefix: platMatch[1], buffer }));
  }

  // ---- storage: POST /storage/site/:prefix (raw image body) ----
  const storageMatch = url.pathname.match(/^\/storage\/site\/([a-zA-Z0-9_-]+)$/);
  if (storageMatch && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    const profile = await myProfile(user.id);
    if (!profile?.tenant_id || (profile.role !== 'owner' && !(profile.role === 'manager' && ['style', 'storefront'].includes(storageMatch[1])))) throw new HttpError(403, 'owner only');
    if (!(await pool.query('select tenant_cap($1, $2) as ok', [profile.tenant_id, 'images'])).rows[0].ok) throw new HttpError(403, 'Picture upload is not part of your plan. Ask AUZslab to upgrade.');
    const buffer = await readRawBody(req, 8_000_000); // 8MB cap -- client already compresses to well under this
    const result = await saveSiteUpload({ tenantId: profile.tenant_id, uid: user.id, prefix: storageMatch[1], buffer });
    return reply(200, result);
  }

  // ---- storage: POST /storage/sfx-cad (3D product model, .glb). Owner/manager only, same gate as the
  // storefront's own picture upload above -- storefront_cap('images') doubles as "can upload store media"
  // for this product; a tenant with no storefront feature at all is refused here the same way. ----
  if (url.pathname === '/storage/sfx-cad' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    const profile = await myProfile(user.id);
    if (!profile?.tenant_id || (profile.role !== 'owner' && profile.role !== 'manager')) throw new HttpError(403, 'owner only');
    if (!(await pool.query('select tenant_cap($1, $2) as ok', [profile.tenant_id, 'images'])).rows[0].ok) throw new HttpError(403, 'Picture upload is not part of your plan. Ask AUZslab to upgrade.');
    const buffer = await readRawBody(req, 40_000_000); // 40MB cap -- a .glb is not shrunk the way a picture is
    const result = await saveCadUpload({ tenantId: profile.tenant_id, uid: user.id, buffer });
    return reply(200, result);
  }

  // ---- storage: employee documents (private -- never under
  // Caddy's public /uploads/* file_server rule, see storage.js).
  // Payroll v2 decides with pay_doc_check(): people staff of the
  // business, or the employee themself. The old check (can this
  // session read the hr_employee record) is kept for documents of
  // the old Payroll. ----
  if (url.pathname === '/storage/doc' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    const profile = await myProfile(user.id);
    const tenantId = profile?.tenant_id;
    const empId = url.searchParams.get('empId');
    if (!tenantId || !empId) throw new HttpError(400, !tenantId ? 'could not resolve your tenant -- sign in again' : 'empId is required');
    const { rows } = await withAuth(user.id, (client) =>
      client.query(`select 1 where pay_doc_check($2) or exists (select 1 from records where tenant_id = $1 and kind = 'hr_employee' and id = $2 and not deleted)`, [tenantId, empId]),
    );
    if (!rows.length) throw new HttpError(403, 'not authorized for this employee');
    const buffer = await readRawBody(req, 10_000_000);
    const result = await saveDocUpload({ tenantId, empId, buffer });
    return reply(200, result);
  }
  const docMatch = url.pathname.match(/^\/storage\/doc\/([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_.-]+)$/);
  if (docMatch && req.method === 'GET') {
    if (!user) throw new HttpError(401, 'authentication required');
    const [, tenantId, empId, filename] = docMatch;
    const profile = await myProfile(user.id);
    if (profile?.tenant_id !== tenantId) throw new HttpError(403, 'not authorized');
    const { rows } = await withAuth(user.id, (client) =>
      client.query(`select 1 where pay_doc_check($2) or exists (select 1 from records where tenant_id = $1 and kind = 'hr_employee' and id = $2 and not deleted)`, [tenantId, empId]),
    );
    if (!rows.length) throw new HttpError(403, 'not authorized for this employee');
    const doc = await readDocUpload({ tenantId, empId, filename });
    if (!doc) throw new HttpError(404, 'not found');
    res.writeHead(200, { 'Content-Type': doc.type, 'Cache-Control': 'private, max-age=31536000', ...(origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}) });
    res.end(doc.buffer);
    return;
  }

  // ---- accounting attachments: private storage (never under Caddy's public /uploads), tenant resolved from the session.
  // acc_storage_check() raises unless accounting is on for the tenant and the caller's role may attach. ----
  if (url.pathname === '/storage/acc' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    const profile = await myProfile(user.id);
    const tenantId = profile?.tenant_id;
    if (!tenantId) throw new HttpError(400, 'could not resolve your tenant -- sign in again');
    await withAuth(user.id, (client) => client.query('select acc_storage_check() as ok'));
    const buffer = await readRawBody(req, 10_000_000);
    const saved = await saveDocUpload({ tenantId, empId: 'acc', buffer });
    return reply(200, { url: `/storage/acc/${saved.path.split('/')[0]}/${saved.path.split('/')[2]}`, contentType: saved.contentType });
  }
  // ---- AUZsFinance's own files: separate folder from AUZsLedger. Pictures are squeezed here again (the phone already shrinks them);
  // a PDF may be at most 10 KB so nobody stores big scans. fin_storage_check() re-checks entitlement and role. ----
  if (url.pathname === '/storage/fin' && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    const profile = await myProfile(user.id);
    const tenantId = profile?.tenant_id;
    if (!tenantId) throw new HttpError(400, 'could not resolve your business -- sign in again');
    await withAuth(user.id, (client) => client.query('select fin_storage_check() as ok'));
    let buffer = await readRawBody(req, 4_000_000);
    if (buffer.slice(0, 4).toString() === '%PDF') {
      if (buffer.length > 10240) throw new HttpError(400, 'A PDF can be up to 10 KB. Use a photo instead (it is made small automatically).');
    } else {
      try {
        const sharp = (await import('sharp')).default;
        buffer = await sharp(buffer).rotate().resize({ width: 1280, height: 1280, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 60, mozjpeg: true }).toBuffer();
      } catch { throw new HttpError(400, 'Send a photo (JPEG or PNG) or a PDF up to 10 KB'); }
    }
    const saved = await saveDocUpload({ tenantId, empId: 'fin', buffer });
    return reply(200, { url: `/storage/fin/${saved.path.split('/')[0]}/${saved.path.split('/')[2]}`, contentType: saved.contentType, size: buffer.length });
  }
  const finMatch = url.pathname.match(/^\/storage\/fin\/([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_.-]+)$/);
  if (finMatch && req.method === 'GET') {
    if (!user) throw new HttpError(401, 'authentication required');
    const [, tenantId, filename] = finMatch;
    const profile = await myProfile(user.id);
    if (profile?.tenant_id !== tenantId) throw new HttpError(403, 'not authorized');
    await withAuth(user.id, (client) => client.query(`select fin_guard('view')`));
    const doc = await readDocUpload({ tenantId, empId: 'fin', filename });
    if (!doc) throw new HttpError(404, 'not found');
    res.writeHead(200, { 'Content-Type': doc.type, 'Cache-Control': 'private, max-age=31536000', ...(origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}) });
    res.end(doc.buffer);
    return;
  }
  const accMatch = url.pathname.match(/^\/storage\/acc\/([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_.-]+)$/);
  if (accMatch && req.method === 'GET') {
    if (!user) throw new HttpError(401, 'authentication required');
    const [, tenantId, filename] = accMatch;
    const profile = await myProfile(user.id);
    if (profile?.tenant_id !== tenantId) throw new HttpError(403, 'not authorized');
    await withAuth(user.id, (client) => client.query(`select acc_guard('acc_view')`));
    const doc = await readDocUpload({ tenantId, empId: 'acc', filename });
    if (!doc) throw new HttpError(404, 'not found');
    res.writeHead(200, { 'Content-Type': doc.type, 'Cache-Control': 'private, max-age=31536000', ...(origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}) });
    res.end(doc.buffer);
    return;
  }

  // ---- client orders: the payment screenshot (private; the secret link is the credential) ----
  const proofPost = url.pathname.match(/^\/storage\/order-proof\/([a-f0-9]{32})$/);
  if (proofPost && req.method === 'POST') {
    if (rateLimited(`orderproof:${clientIp(req)}`, 20, 60 * 60_000)) throw new HttpError(429, 'too many uploads, try again later');
    const { rows } = await pool.query('select order_proof_target($1) as id', [proofPost[1]]);
    const orderId = rows[0] && rows[0].id;
    if (!orderId) throw new HttpError(404, 'This link is not waiting for a payment.');
    const buffer = await readRawBody(req, 6_000_000);
    const saved = await saveDocUpload({ tenantId: 'orders', empId: orderId, buffer });
    await pool.query('select order_proof_record($1, $2)', [orderId, saved.path.split('/')[2]]);
    return reply(200, { ok: true });
  }
  const proofGet = url.pathname.match(/^\/storage\/order-proof\/([0-9a-f-]{36})$/);
  if (proofGet && req.method === 'GET') {
    if (!user) throw new HttpError(401, 'authentication required');
    const { rows } = await withAuth(user.id, (client) => client.query('select admin_order_proof($1) as f', [proofGet[1]]));
    const file = rows[0] && rows[0].f;
    if (!file) throw new HttpError(404, 'no screenshot');
    const doc = await readDocUpload({ tenantId: 'orders', empId: proofGet[1], filename: file });
    if (!doc) throw new HttpError(404, 'not found');
    res.writeHead(200, { 'Content-Type': doc.type, 'Cache-Control': 'private, max-age=3600', ...(origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}) });
    res.end(doc.buffer);
    return;
  }

  // ---- job applications: the resume (public upload, platform-admin-only read) ----
  const resumePost = url.pathname.match(/^\/storage\/job-application-resume\/([0-9a-f-]{36})$/);
  if (resumePost && req.method === 'POST') {
    if (rateLimited(`jobresume:${clientIp(req)}`, 10, 60 * 60_000)) throw new HttpError(429, 'too many uploads, try again later');
    const buffer = await readRawBody(req, 6_000_000);
    const saved = await saveDocUpload({ tenantId: 'applications', empId: resumePost[1], buffer });
    const { rows } = await pool.query('select submit_job_application_resume($1, $2) as ok', [resumePost[1], saved.path.split('/')[2]]);
    if (!rows[0]?.ok) throw new HttpError(404, 'This application is not waiting for a resume.');
    return reply(200, { ok: true });
  }
  const resumeGet = url.pathname.match(/^\/storage\/job-application-resume\/([0-9a-f-]{36})$/);
  if (resumeGet && req.method === 'GET') {
    if (!user) throw new HttpError(401, 'authentication required');
    const { rows } = await withAuth(user.id, (client) => client.query('select admin_job_application_resume($1) as f', [resumeGet[1]]));
    const file = rows[0] && rows[0].f;
    if (!file) throw new HttpError(404, 'no resume');
    const doc = await readDocUpload({ tenantId: 'applications', empId: resumeGet[1], filename: file });
    if (!doc) throw new HttpError(404, 'not found');
    res.writeHead(200, { 'Content-Type': doc.type, 'Cache-Control': 'private, max-age=3600', ...(origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}) });
    res.end(doc.buffer);
    return;
  }

  // ---- SalesOS: field expense receipts (private; authenticated both ways -- the staffer who
  // filed the expense, or a manager, via the sos_expense_* SECURITY DEFINER checks) ----
  const sosReceiptPost = url.pathname.match(/^\/storage\/sos-expense-receipt\/([0-9a-f-]{36})$/);
  if (sosReceiptPost && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    const buffer = await readRawBody(req, 6_000_000);
    const saved = await saveDocUpload({ tenantId: 'sos-expenses', empId: sosReceiptPost[1], buffer });
    const { rows } = await withAuth(user.id, (client) => client.query('select sos_expense_attach_receipt($1, $2) as ok', [sosReceiptPost[1], saved.path.split('/')[2]]));
    if (!rows[0]?.ok) throw new HttpError(404, 'This expense is not waiting for a receipt.');
    return reply(200, { ok: true });
  }
  const sosReceiptGet = url.pathname.match(/^\/storage\/sos-expense-receipt\/([0-9a-f-]{36})$/);
  if (sosReceiptGet && req.method === 'GET') {
    if (!user) throw new HttpError(401, 'authentication required');
    const { rows } = await withAuth(user.id, (client) => client.query('select sos_expense_receipt($1) as f', [sosReceiptGet[1]]));
    const file = rows[0] && rows[0].f;
    if (!file) throw new HttpError(404, 'no receipt');
    const doc = await readDocUpload({ tenantId: 'sos-expenses', empId: sosReceiptGet[1], filename: file });
    if (!doc) throw new HttpError(404, 'not found');
    res.writeHead(200, { 'Content-Type': doc.type, 'Cache-Control': 'private, max-age=3600', ...(origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}) });
    res.end(doc.buffer);
    return;
  }

  // ---- SalesOS: personal staff documents (ID proof, resume, certificates, ...) -- private,
  // authenticated both ways: the owning staffer, or a manager, via the sos_document_* checks ----
  const sosDocPost = url.pathname.match(/^\/storage\/sos-staff-doc\/([0-9a-f-]{36})$/);
  if (sosDocPost && req.method === 'POST') {
    if (!user) throw new HttpError(401, 'authentication required');
    const buffer = await readRawBody(req, 10_000_000);
    const saved = await saveDocUpload({ tenantId: 'sos-documents', empId: sosDocPost[1], buffer });
    const { rows } = await withAuth(user.id, (client) => client.query('select sos_document_mark_uploaded($1, $2) as ok', [sosDocPost[1], saved.path.split('/')[2]]));
    if (!rows[0]?.ok) throw new HttpError(404, 'This document is not waiting for an upload.');
    return reply(200, { ok: true });
  }
  const sosDocGet = url.pathname.match(/^\/storage\/sos-staff-doc\/([0-9a-f-]{36})$/);
  if (sosDocGet && req.method === 'GET') {
    if (!user) throw new HttpError(401, 'authentication required');
    const { rows } = await withAuth(user.id, (client) => client.query('select sos_document_file($1) as f', [sosDocGet[1]]));
    const file = rows[0] && rows[0].f;
    if (!file) throw new HttpError(404, 'no file');
    const doc = await readDocUpload({ tenantId: 'sos-documents', empId: sosDocGet[1], filename: file });
    if (!doc) throw new HttpError(404, 'not found');
    res.writeHead(200, { 'Content-Type': doc.type, 'Cache-Control': 'private, max-age=3600', ...(origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}) });
    res.end(doc.buffer);
    return;
  }

  // ---- SalesOS: staff document read for a platform admin with no SalesOS profile at all
  // (site/admin.html's SalesOS tab) -- sos_document_file above requires sos_perm('sos_manage'),
  // which a bare platform admin doesn't have, so this goes through admin_sos_document_file instead ----
  const sosDocAdminGet = url.pathname.match(/^\/storage\/sos-staff-doc-admin\/([0-9a-f-]{36})$/);
  if (sosDocAdminGet && req.method === 'GET') {
    if (!user) throw new HttpError(401, 'authentication required');
    const { rows } = await withAuth(user.id, (client) => client.query('select admin_sos_document_file($1) as f', [sosDocAdminGet[1]]));
    const file = rows[0] && rows[0].f;
    if (!file) throw new HttpError(404, 'no file');
    const doc = await readDocUpload({ tenantId: 'sos-documents', empId: sosDocAdminGet[1], filename: file });
    if (!doc) throw new HttpError(404, 'not found');
    res.writeHead(200, { 'Content-Type': doc.type, 'Cache-Control': 'private, max-age=3600', ...(origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}) });
    res.end(doc.buffer);
    return;
  }

  return false;
}
