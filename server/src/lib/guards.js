import { withAuth } from '../db.js';
import { emailVerificationState, emailVerificationRequired } from '../auth.js';
import { HttpError } from './http.js';
import { captureError } from '../errors.js';

// user.app_metadata.tenant_id/role come from the JWT -- a snapshot from
// whenever that token was issued. profiles is the actual live source of
// truth (same lesson as db/038_client_setup_handoff.sql's app_metadata
// fix on the auth side): a caller whose profile changed since their last
// login -- or, real incident, an owner uploading an employee document
// whose token predates some other profile update -- gets a stale
// tenant_id here and a misleading "empId is required" 400, since the
// actual missing piece was tenantId, not empId. Look it up fresh instead.
export async function myProfile(userId) {
  const { rows } = await withAuth(userId, (client) =>
    client.query('select tenant_id, role from profiles where id = $1', [userId]),
  );
  return rows[0] || null;
}

// Actions that start a real business relationship (a signup request, an add-on request, a payment) need a proven
// email address, once the owner has switched the requirement on (platform_flags, db/092). Off by default.
export async function requireVerifiedEmail(userId) {
  if (!userId || !(await emailVerificationRequired())) return;
  const st = await emailVerificationState(userId);
  if (st && !st.verified) throw new HttpError(403, 'Please confirm your email address first. We sent you a link when you signed up; you can ask for a new one from your account page.');
}

// Tenant-wide pause (db/529): a client who hasn't paid gets their WHOLE business's access paused, without
// deleting any data -- set by the platform admin (admin_set_tenant_suspended) via tenants.suspended_at. Checked
// here, the one real choke point every authenticated /db/:table, /rpc/<fn> and /sync op passes through
// (server/src/routes/data.js), never only in a client's UI -- the same "enforce at the real choke point" rule
// this codebase already applies to feature flags (db/018) and session revocation. my_dashboard is the one
// bootstrap call every staff app makes right after sign-in (POS, AUZsStyle, AUZsMob, AUZsLedger/AUZsScan, the
// admin console, AUZsDance, the storefront dashboard all call it first), so it is exempted here -- the server
// still answers it truthfully (with `tenant.suspended_at`, my_dashboard() itself, db/529) so the app can show its
// own calm "subscription paused" screen instead of this function's generic refusal.
// Fail-safe discipline (this project's own standing rule): if the check itself errors for any reason, never lock
// out an active, paying client because of a bug in this one feature -- treat as NOT suspended, but log it loudly
// so the failure is visible, never swallowed silently.
export const SUSPENSION_BYPASS_RPC = new Set(['my_dashboard']);
export async function checkTenantSuspension(userId, fnName) {
  if (!userId) return; // anonymous/public calls are never tenant-scoped by this check
  if (fnName && SUSPENSION_BYPASS_RPC.has(fnName)) return;
  try {
    const { rows } = await withAuth(userId, (client) =>
      client.query('select t.suspended_at from profiles p join tenants t on t.id = p.tenant_id where p.id = $1', [userId]),
    );
    const row = rows[0];
    if (row && row.suspended_at) {
      throw new HttpError(402, 'Your subscription is paused. Please contact the AUZslab team to restore access.');
    }
  } catch (err) {
    if (err instanceof HttpError) throw err;
    console.error('[tenant-suspension] check failed -- treating this request as NOT suspended so a working client is never locked out by a bug here:', err);
    captureError(err, { method: 'checkTenantSuspension', path: fnName || '', user_id: userId });
  }
}
