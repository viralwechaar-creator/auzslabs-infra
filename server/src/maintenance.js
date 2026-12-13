// Daily housekeeping so small tables never grow without limit. Runs once a minute after boot, then every 24 hours.
// Only deletes rows that can no longer matter: a session token lasts 7 days (30 is generous), one-time codes and
// links are useless once expired. Failures are logged and never stop the server.
import { pool } from './db.js';
import { sendRenewalEmail } from './mail.js';
import { runClientGreetings, runLapsedClientWinback, runMembershipExpiryReminders, runPaymentDueReminders, runPostVisitReviews, runSalonDailySummaries } from './salon/automations.js';
import { metricsReport } from './metrics.js';
import { checkDomain } from './lib/domaincheck.js';
import { DOMAIN } from './config.js';

const DAY = 24 * 60 * 60 * 1000;

export async function runMaintenance() {
  const jobs = [
    ['old sessions', `delete from auth_sessions where created_at < now() - interval '30 days'`],
    ['old phone codes', `delete from phone_otps where created_at < now() - interval '2 days'`],
    ['old password-reset links', `delete from password_resets where expires_at < now() - interval '7 days'`],
    ['old email-confirmation links', `delete from email_verifications where expires_at < now() - interval '7 days'`],
  ];
  for (const [name, sql] of jobs) {
    try {
      const r = await pool.query(sql);
      if (r.rowCount) console.log(`maintenance: removed ${r.rowCount} ${name}`);
    } catch (err) {
      console.warn(`maintenance: ${name} failed:`, err.message);
    }
  }
}

// Renewal reminders (db/098): creates the in-app notifications, then emails each owner for the stages that are new today.
export async function runRenewals() {
  try {
    const { rows } = await pool.query('select renewal_notify_run() as r');
    for (const n of rows[0]?.r || []) {
      console.log(`renewal: ${n.tenant} stage ${n.stage}`);
      for (const to of n.emails || []) await sendRenewalEmail({ to, business: n.tenant, days: n.days, renewalDate: n.renewal_date }).catch(() => {});
    }
  } catch (err) { console.warn('renewal run failed:', err.message); }
}

// WhatsApp booking reminders (db/191): a shop's own customers, one day before a confirmed booking.
export async function runBookingReminders() {
  try {
    const { rows } = await pool.query('select booking_reminder_run() as r');
    const sent = rows[0]?.r?.sent || 0;
    if (sent) console.log(`booking reminders: queued ${sent}`);
  } catch (err) { console.warn('booking reminder run failed:', err.message); }
}

// AUZsLedger automatic overdue reminders (db/285): only shops that switched it on.
export async function runLedgerReminders() {
  try {
    const { rows } = await pool.query('select acc_auto_remind_run() as r');
    const sent = rows[0]?.r?.sent || 0;
    if (sent) console.log(`ledger reminders: queued ${sent}`);
  } catch (err) { console.warn('ledger reminder run failed:', err.message); }
}

// Post POS and AUZsMob sales into the Ledger books for businesses that switched it on (db/288). Already-posted sales are skipped.
export async function runSalesSync() {
  try {
    const { rows } = await pool.query('select acc_sales_sync_auto() as r');
    const r = rows[0]?.r || {};
    if (r.tenants || r.failed) console.log(`sales sync: ${r.tenants} business(es), ${r.failed} failed`);
  } catch (err) { console.warn('sales sync run failed:', err.message); }
}

// Unpaid-quote reminders to the client (and a note to the admin) after 2 and 5 days, db/205.
export async function runQuoteFollowups() {
  try {
    const { rows } = await pool.query('select quote_followup_run() as r');
    const n = rows[0]?.r?.followed_up || 0;
    if (n) console.log(`quote follow-ups: ${n}`);
  } catch (err) { console.warn('quote follow-up run failed:', err.message); }
}

// One summary for the AUZslab owner each day: a push notification, and WhatsApp when platform_flags.admin_phone is set.
export async function runAdminSummary() {
  try { await pool.query('select admin_daily_summary_run()'); }
  catch (err) { console.warn('admin summary failed:', err.message); }
}

// AUZsStyle: birthday / anniversary greetings and win-back (db/226). Quiet unless the shop turned WhatsApp on.
export async function runStyleGreetings() {
  try { await pool.query('select sty_wa_daily_run()'); }
  catch (err) { console.warn('style greetings failed:', err.message); }
}

// AUZsStyle store: abandoned-bag reminders (db/232). Only for shops that switched them on.
export async function runStyleAbandoned() {
  try { await pool.query('select sty_abandoned_run()'); }
  catch (err) { console.warn('style abandoned bags failed:', err.message); }
}

// Daily server health check (db/243): tells the admin when the database or the API needs attention.
// Verified store domains: re-check once a day that DNS still points at the store and the certificate works; the owner is told when it stops.
export async function runDomainHealth() {
  try {
    const { rows } = await pool.query('select id, hostname, slug from sfx_domains_to_check(200)');
    for (const r of rows) {
      try { const result = await checkDomain(r.hostname, { slug: r.slug, base: DOMAIN, ip: process.env.SERVER_IPV4 || '' }); await pool.query('select sfx_domain_set_check_sys($1, $2::jsonb)', [r.id, JSON.stringify(result)]); }
      catch (e) { console.error('[domain health]', r.hostname, e.message); }
    }
  } catch (e) { console.error('[domain health]', e.message); }
}

export async function runHealthAlert() {
  try {
    const m = await metricsReport();
    const tot = m.families.reduce((a, f) => a + f.count, 0), err = m.families.reduce((a, f) => a + f.errors, 0);
    const p95 = Math.max(0, ...m.families.filter((f) => f.count >= 20).map((f) => f.p95_ms));
    await pool.query('select health_alert_run($1::jsonb)', [JSON.stringify({ lag_ms: m.process.loop_lag_p99_ms, rss_mb: Math.round(m.process.rss / 1048576), error_pct: tot >= 50 ? +(100 * err / tot).toFixed(1) : 0, p95_ms: p95 })]);
  } catch (err) { console.warn('health alert failed:', err.message); }
}

// Self-serve trials (db/262): lock every 3-day trial that has run out. Runs every 5 minutes.
export async function runTrialLock() {
  try { const { rows } = await pool.query('select trial_lock_run() as n'); if (rows[0]?.n) console.log(`trials locked: ${rows[0].n}`); }
  catch (err) { console.warn('trial lock failed:', err.message); }
}

// AUZsLedger / AUZsFinance notifications (db/295): due dates, cash, budgets, GST dates, summaries. Every hour; each notice carries its own
// once-only reference, so running it again never repeats one.
export async function runAlerts() {
  try {
    const { rows } = await pool.query('select alerts_run() as r');
    const r = rows[0]?.r || {};
    if (r.problems?.length) console.warn('alerts: problems', JSON.stringify(r.problems).slice(0, 400));
  } catch (err) { console.warn('alerts run failed:', err.message); }
}

// AUZsReviews (db/538): reviews whose delay has passed go live on the business's own review page. Every 5 minutes.
export async function runReviewsPublish() {
  try { const { rows } = await pool.query('select rev_publish_run() as n'); if (rows[0]?.n) console.log(`reviews published: ${rows[0].n}`); }
  catch (err) { console.warn('reviews publish failed:', err.message); }
}

// AUZsReviews (db/540): read new Google reviews, draft replies, and post the safe ones when the owner turned autopilot on. Every 5 minutes (a run that is still going is not started twice).
let reviewsGoogleBusy = false;
export async function runReviewsGoogle() {
  if (reviewsGoogleBusy) return; reviewsGoogleBusy = true;
  try { const { syncAll } = await import('./google-bp.js'); await syncAll(); }
  catch (err) { console.warn('reviews google run failed:', err.message); }
  finally { reviewsGoogleBusy = false; }
}

// AUZsReviews (db/541): send the review requests that are due after a paid bill. Every 10 minutes.
export async function runReviewAsks() {
  try { const { rows } = await pool.query('select rev_ask_run() as n'); if (rows[0]?.n) console.log(`review requests queued: ${rows[0].n}`); }
  catch (err) { console.warn('review asks failed:', err.message); }
}

export function startMaintenance() {
  if (process.env.DISABLE_MAINTENANCE === '1') return;
  const runAll = () => {
    runMaintenance(); runRenewals(); runBookingReminders(); runLedgerReminders(); runSalesSync(); runQuoteFollowups(); runAdminSummary();
    runSalonDailySummaries(); runLapsedClientWinback(); runPostVisitReviews(); runPaymentDueReminders();
    runClientGreetings(); runMembershipExpiryReminders(); runStyleGreetings(); runStyleAbandoned(); runHealthAlert(); runDomainHealth();
  };
  setTimeout(() => { runAll(); setInterval(runAll, DAY).unref(); }, 60_000).unref();
  setTimeout(() => { runTrialLock(); setInterval(runTrialLock, 5 * 60_000).unref(); }, 30_000).unref();
  setTimeout(() => { runReviewsPublish(); setInterval(runReviewsPublish, 5 * 60_000).unref(); }, 45_000).unref();
  setTimeout(() => { runReviewsGoogle(); setInterval(runReviewsGoogle, 5 * 60_000).unref(); }, 120_000).unref();
  setTimeout(() => { runReviewAsks(); setInterval(runReviewAsks, 10 * 60_000).unref(); }, 100_000).unref();
  setTimeout(() => { runAlerts(); setInterval(runAlerts, 60 * 60_000).unref(); }, 90_000).unref();
}
