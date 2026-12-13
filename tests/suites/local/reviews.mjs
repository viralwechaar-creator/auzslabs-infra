// AUZsReviews: reviews inbox, AI analysis and reply drafts, review links and the customer's own page.
// Checked through the real API (with a stand-in for the AI service) and then in a real browser.
import { suite, watch, assert } from '../../lib/harness.mjs';
import { newCtx } from '../../lib/common.mjs';
import { rpc } from '../../lib/api.mjs';
import { q, PASSWORD, USERS, TENANTS } from '../../lib/db.mjs';

export default async function run({ browser, stack }) {
  const s = suite('AUZsReviews: customer reviews, AI replies, review links', 'Each business sees only its own reviews; AI only drafts; the customer page always shows the Google link.');
  const [owner, manager, staff, cafe] = await Promise.all([USERS.revOwner, USERS.revManager, USERS.revStaff, USERS.cafeOwner].map(async (e) => { const d = await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: e, password: PASSWORD }) })).json(); return (d.data || d).access_token; }));
  const call = async (tok, fn, args) => { const r = await rpc(stack, fn, args || {}, tok); return { ok: r.status === 200, status: r.status, data: r.data && r.data.data !== undefined ? r.data.data : r.data, error: r.data && (r.data.error && (r.data.error.message || r.data.error) || r.data.message) }; };
  const ok = async (tok, fn, args) => { const r = await call(tok, fn, args); assert(r.ok, `${fn}: ${r.status} ${JSON.stringify(r.error)}`); return r.data; };
  const fails = async (tok, fn, args, re) => { const r = await call(tok, fn, args); assert(!r.ok, `${fn} should have been refused`); if (re) assert(re.test(String(r.error || '')), `${fn} refused with the wrong reason: ${r.error}`); };
  const post = async (tok, path, body) => { const r = await fetch(stack.apiBase + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(tok ? { authorization: 'Bearer ' + tok } : {}) }, body: JSON.stringify(body) }); let d = null; try { d = await r.json(); } catch {} return { status: r.status, data: d && d.data !== undefined ? d.data : d }; };
  const tid = (await q('select id from tenants where slug=$1', [TENANTS.rev]))[0].id;
  let ctx, loc, rv1, rv2;

  await s.check('Only a business that bought AUZsReviews can open it; staff can read but not change', async () => {
    await fails(cafe, 'rev_context', {}, /not enabled/i);
    await fails(null, 'rev_context', {});
    ctx = await ok(owner, 'rev_context', {});
    assert(ctx.perms.rev_manage && ctx.locations.length === 1 && ctx.locations[0].code.length === 8, 'owner context wrong');
    loc = ctx.locations[0];
    const sc = await ok(staff, 'rev_context', {});
    assert(sc.perms.rev_view && !sc.perms.rev_data && !sc.perms.rev_manage, 'staff perms wrong');
    await fails(staff, 'rev_add_review', { p: { rating: 5, text: 'x' } }, /does not allow/i);
    await fails(manager, 'rev_save_settings', { p: { tone: 'formal' } }, /does not allow/i);
    await fails(manager, 'rev_location_save', { p: { name: 'X' } }, /does not allow/i);
  }, 'critical');

  await s.check('Adding and importing reviews: duplicates skipped, bad rows counted, same file twice is safe', async () => {
    rv1 = await ok(manager, 'rev_add_review', { p: { rating: 5, reviewer: 'Asha Rao', text: 'Lovely food and friendly staff, will come again.', locationId: loc.id } });
    rv2 = await ok(manager, 'rev_add_review', { p: { rating: 1, reviewer: 'Vik', text: 'Got food poisoning after eating here. Very slow service too.', locationId: loc.id } });
    await fails(manager, 'rev_add_review', { p: { rating: 9, text: 'x' } }, /rating/i);
    const rows = [{ reviewer: 'A', rating: '4', text: 'Good coffee', date: '2026-10-01' }, { reviewer: 'B', rating: '2', text: 'Waited long', date: '2026-10-02' }, { reviewer: 'C', rating: '', text: 'no rating' }];
    const a = await ok(manager, 'rev_import_reviews', { p_rows: rows, p_source: 'csv' });
    assert(a.added === 2 && a.bad === 1 && a.skipped === 0, JSON.stringify(a));
    const b = await ok(manager, 'rev_import_reviews', { p_rows: rows, p_source: 'csv' });
    assert(b.added === 0 && b.skipped === 2, 'same file twice added again: ' + JSON.stringify(b));
    await fails(manager, 'rev_import_reviews', { p_rows: Array(501).fill({ rating: 5 }) }, /500/);
    const all = await ok(staff, 'rev_list', {});
    assert(all.length === 4, 'list has ' + all.length);
    assert((await ok(staff, 'rev_list', { p: { rating: 1 } })).length === 1 && (await ok(staff, 'rev_list', { p: { q: 'coffee' } })).length === 1, 'filters wrong');
  });

  await s.check('The AI step saves analysis (safety review makes one task); the review text goes in the user part, never the instructions', async () => {
    stack.ai.calls.length = 0;
    const r = await post(owner, '/reviews/ai/analyse', { ids: [rv1.id, rv2.id] });
    assert(r.status === 200 && r.data.done === 2 && r.data.ai === true, JSON.stringify(r));
    const a = await ok(staff, 'rev_get', { p_id: rv2.id });
    assert(a.safety === true && a.urgency === 'high' && a.sentiment === 'mixed' && a.topics.includes('food') && a.flagged, 'analysis not saved: ' + JSON.stringify(a));
    assert((await q("select count(*)::int n from rev_tasks where tenant_id=$1 and auto", [tid]))[0].n === 1, 'safety task not made once');
    await post(owner, '/reviews/ai/analyse', { ids: [rv2.id] });
    assert((await q("select count(*)::int n from rev_tasks where tenant_id=$1 and auto", [tid]))[0].n === 1, 'a second analysis duplicated the task');
    const c = stack.ai.calls[0].body;
    assert(c.system && !/poisoning/.test(c.system) && /<review>/.test(c.messages[0].content), 'review text leaked into the instructions');
    assert(stack.ai.calls[0].key === 'test-ai-key', 'no key sent');
    await fails(staff, 'rev_set_analysis', { p_id: rv1.id, p: { sentiment: 'negative' } }, /does not allow/i);
  }, 'critical');

  await s.check('Reply drafts: AI writes a draft, nothing is posted, only a person marks it replied; works with plain rules when the AI is down', async () => {
    let r = await post(manager, '/reviews/ai/reply', { id: rv1.id });
    assert(r.status === 200 && /AI reply/.test(r.data.draft) && r.data.ai === true, JSON.stringify(r));
    let g = await ok(staff, 'rev_get', { p_id: rv1.id });
    assert(g.status === 'drafted' && g.draft === r.data.draft && !g.reply, 'draft not kept');
    assert((await post(staff, '/reviews/ai/reply', { id: rv1.id })).status >= 400, 'staff could draft');
    stack.ai.mode = 'down';
    r = await post(manager, '/reviews/ai/reply', { id: rv2.id });
    assert(r.status === 200 && r.data.ai === false && /sorry/i.test(r.data.draft) && !/refund/i.test(r.data.draft), 'fallback draft wrong: ' + JSON.stringify(r.data));
    const an = await post(manager, '/reviews/ai/analyse', { ids: [rv1.id] }); assert(an.data.done === 1, 'analyse failed when AI down');
    stack.ai.mode = 'ok';
    await fails(staff, 'rev_mark_replied', { p_id: rv1.id, p_text: 'Thanks' }, /does not allow/i);
    await fails(manager, 'rev_mark_replied', { p_id: rv1.id, p_text: '  ' }, /reply first/i);
    const d = await ok(manager, 'rev_mark_replied', { p_id: rv1.id, p_text: 'Thank you Asha!' });
    assert(d.status === 'replied' && d.reply === 'Thank you Asha!', 'not replied');
    const t = await ok(manager, 'rev_mark_replied', { p_id: rv2.id, p_text: 'We are sorry. Please call us.' });
    assert((await q("select status from rev_tasks where tenant_id=$1 and auto", [tid]))[0].status === 'done', 'task not closed on reply');
  }, 'critical');

  await s.check('AI daily limit stops AI calls but the owner can still write replies; AI can be switched off', async () => {
    await q('update rev_settings set ai_daily_limit=1 where tenant_id=$1', [tid]); await q('delete from rev_usage where tenant_id=$1', [tid]);
    const x = await ok(manager, 'rev_add_review', { p: { rating: 4, reviewer: 'Z', text: 'Nice place' } });
    assert((await post(manager, '/reviews/ai/analyse', { ids: [x.id] })).data.done === 1, 'first call refused');
    const r = await post(manager, '/reviews/ai/reply', { id: x.id });
    assert(r.status === 429, 'limit not enforced: ' + r.status);
    await ok(manager, 'rev_set_draft', { p_id: x.id, p_text: 'Thanks for visiting' });
    await q('update rev_settings set ai_daily_limit=300, ai_on=false where tenant_id=$1', [tid]); stack.ai.calls.length = 0;
    const r2 = await post(manager, '/reviews/ai/reply', { id: x.id });
    assert(r2.status === 200 && r2.data.ai === false && stack.ai.calls.length === 0, 'AI used while switched off');
    await q('update rev_settings set ai_on=true where tenant_id=$1', [tid]);
  });

  await s.check('Dashboard numbers match the reviews; settings and Google link rules', async () => {
    const d = await ok(staff, 'rev_dashboard', { p: { days: 365 } });
    const list = await ok(staff, 'rev_list', { p: { status: 'all', limit: 300 } });
    assert(d.total === list.length, `total ${d.total} vs list ${list.length}`);
    assert(Number(d.avg) === Math.round(list.reduce((a, r) => a + r.rating, 0) / list.length * 100) / 100, 'average wrong: ' + d.avg);
    assert(Object.values(d.byRating).reduce((a, b) => a + b, 0) === d.total, 'rating split does not add up');
    await fails(owner, 'rev_location_save', { p: { id: loc.id, name: 'Main', googleReviewUrl: 'http://bad' } }, /https/i);
    await fails(owner, 'rev_location_save', { p: { id: loc.id, name: 'Main', googleReviewUrl: 'javascript:alert(1)' } }, /https/i);
    const l = await ok(owner, 'rev_location_save', { p: { id: loc.id, name: 'Main', googleReviewUrl: 'https://g.page/r/abc123/review' } });
    assert(l.googleReviewUrl === 'https://g.page/r/abc123/review', 'link not saved');
    const st = await ok(owner, 'rev_save_settings', { p: { businessName: 'Test Reviews Cafe', tone: 'warm', guidelines: 'Invite them to call us.' } });
    assert(st.tone === 'warm', 'settings not saved');
  });

  await s.check('Another business never sees these reviews', async () => {
    const other = (await q("insert into tenants (slug,name,niche,plan,status) values ('testrev2','Other Reviews','general','pro','active') returning id"))[0].id;
    await q("insert into tenant_settings (tenant_id, features) values ($1, '{\"reviews\":true}')", [other]);
        await q("insert into auth_users (email, password_hash, app_metadata) select 'owner-rev2@test.local', password_hash, $1::jsonb from auth_users where email=$2", [JSON.stringify({ tenant_id: other, role: 'owner' }), USERS.revOwner]);
    const o2 = (await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'owner-rev2@test.local', password: PASSWORD }) })).json());
    const t2 = (o2.data || o2).access_token;
    await ok(t2, 'rev_context', {});
    assert((await ok(t2, 'rev_list', { p: { status: 'all' } })).length === 0, 'other business sees reviews');
    await fails(t2, 'rev_get', { p_id: rv1.id }, /not found/i);
    await fails(t2, 'rev_mark_replied', { p_id: rv1.id, p_text: 'hack' }, /not found/i);
    await fails(t2, 'rev_delete_review', { p_id: rv1.id }); // owner role but not their review: nothing deleted
    assert((await q('select count(*)::int n from rev_reviews where id=$1', [rv1.id]))[0].n === 1, 'review deleted by another business');
    await post(t2, '/reviews/ai/analyse', { ids: [rv1.id] }); // must change nothing of ours
    assert((await ok(owner, 'rev_get', { p_id: rv1.id })).analysedAt, 'other business changed the analysis');
  }, 'critical');

  await s.check('Google review text is kept 30 days only, then cleared', async () => {
    const g = await ok(manager, 'rev_import_reviews', { p_rows: [{ reviewer: 'G', rating: 5, text: 'From Google', date: '2026-10-05', id: 'ggl-1' }], p_source: 'google' });
    assert(g.added === 1, 'not added');
    const row = (await q("select id, retention_expires_at from rev_reviews where external_id='ggl-1'"))[0];
    assert(row.retention_expires_at, 'no retention date');
    await q("update rev_reviews set retention_expires_at = now() - interval '1 day' where id=$1", [row.id]);
    await ok(owner, 'rev_context', {});
    const a = await ok(owner, 'rev_get', { p_id: row.id });
    assert(a.text === null && a.rating === 5, 'text not cleared: ' + JSON.stringify(a));
  });

  await s.check('The customer page: always the Google link, drafts from taps, private note, closed when switched off', async () => {
    const p = await ok(null, 'public_rev_page', { p_code: loc.code });
    assert(p.ok && p.business === 'Test Reviews Cafe' && p.googleUrl === 'https://g.page/r/abc123/review', JSON.stringify(p));
    assert((await ok(null, 'public_rev_page', { p_code: 'nope1234' })).ok === false, 'bad code opened');
    stack.ai.calls.length = 0;
    const d1 = await post(null, '/reviews/public/draft', { code: loc.code, taps: { rating: 5, good: ['food', 'staff', '<script>'], item: 'masala chai <b>', lang: 'en' } });
    assert(d1.status === 200 && d1.data.drafts.length === 3 && /AI draft/.test(d1.data.drafts[0]), JSON.stringify(d1));
    const body = stack.ai.calls[0].body.messages[0].content;
    assert(/Rating: 5\/5/.test(body) && /food, staff/.test(body) && !/<script>|<b>/.test(body), 'junk taps reached the AI: ' + body);
    assert(!/Asha|Vik|\d{10}/.test(JSON.stringify(stack.ai.calls[0].body)), 'customer data in the AI call');
    stack.ai.mode = 'down';
    const d2 = await post(null, '/reviews/public/draft', { code: loc.code, taps: { rating: 1, good: ['speed'], lang: 'en' } });
    assert(d2.status === 200 && d2.data.drafts.length === 3 && /disappoint|not happy|improv/i.test(d2.data.drafts.join(' ')) && !/great|loved|recommend/i.test(d2.data.drafts.join(' ')), 'a 1-star draft sounds happy: ' + JSON.stringify(d2.data));
    stack.ai.mode = 'ok';
    assert((await post(null, '/reviews/public/draft', { code: 'bad', taps: {} })).status === 404, 'draft for a bad code');
    const n0 = (await q('select count(*)::int n from rev_reviews where tenant_id=$1', [tid]))[0].n;
    await fails(null, 'public_rev_private', { p_code: loc.code, p: { rating: 3, text: '' } }, /few words/i);
    await ok(null, 'public_rev_private', { p_code: loc.code, p: { rating: 2, name: 'Meena', text: 'Table was dirty.' } });
    const nr = (await q("select source, flagged, rating from rev_reviews where tenant_id=$1 and reviewer_name='Meena'", [tid]))[0];
    assert(nr.source === 'feedback' && nr.flagged && nr.rating === 2, 'private note not stored');
    assert((await q('select count(*)::int n from rev_reviews where tenant_id=$1', [tid]))[0].n === n0 + 1, 'count');
    assert((await q("select count(*)::int n from notifications where tenant_id=$1 and type='rev_private'", [tid]))[0].n === 1, 'owner not told');
    await ok(null, 'public_rev_event', { p_code: loc.code, p_kind: 'copied' });
    assert((await ok(owner, 'rev_dashboard', {})).collection.private === 1, 'collection counts missing');
    await q("update tenant_settings set enabled_features = '{\"reviews\":false}' where tenant_id=$1", [tid]);
    assert((await ok(null, 'public_rev_page', { p_code: loc.code })).ok === false, 'page open while switched off');
    assert((await post(null, '/reviews/public/draft', { code: loc.code, taps: { rating: 5 } })).status === 404, 'draft while switched off');
    await q("update tenant_settings set enabled_features = '{}' where tenant_id=$1", [tid]);
  }, 'critical');

  await s.check('The shared demo business has AUZsReviews with sample reviews, and its demo review link works', async () => {
    const dt = (await q("select id from tenants where slug='demo'"))[0];
    assert(dt, 'no demo tenant');
    await q("update auth_users set password_hash=(select password_hash from auth_users where email=$1) where email='demo@auzslab.in'", [USERS.revOwner]);
    const dtok = (await (await fetch(stack.apiBase + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'demo@auzslab.in', password: PASSWORD }) })).json()); const demo = (dtok.data || dtok).access_token;
    const c = await ok(demo, 'rev_context', {});
    assert(c.locations[0].code === 'demo0001' && c.settings.businessName === 'AUZslab Demo Cafe', JSON.stringify(c.locations));
    const rows = await ok(demo, 'rev_list', { p: { status: 'all', limit: 50 } });
    assert(rows.length === 10 && rows.some((r) => r.safety) && rows.some((r) => r.status === 'replied'), 'sample reviews wrong: ' + rows.length);
    assert((await ok(null, 'public_rev_page', { p_code: 'demo0001' })).ok, 'demo link closed');
    assert((await ok(demo, 'rev_task_list', {})).length === 2, 'demo tasks missing');
  });

  // ---------- in a real browser ----------
  const ctx2 = await newCtx(browser, stack, { w: 1280, h: 900 }); const page = await ctx2.newPage(); const errs = watch(page);
  await s.check('The app opens: overview, reviews, detail with a reply draft, get reviews, settings', async () => {
    await page.goto(stack.url(TENANTS.rev, '/reviews.html'));
    await page.waitForSelector('input[type=password]'); await page.fill('input[type=email]', USERS.revOwner); await page.fill('input[type=password]', PASSWORD);
    await page.locator('button.btn.fill.wide').first().click(); await page.waitForSelector('.shell', { timeout: 15000 });
    await page.waitForSelector('.dx-figs', { timeout: 10000 });
    assert(/Average rating/.test(await page.locator('.dx-figs').innerText()), 'overview figures missing');
    await page.goto(stack.url(TENANTS.rev, '/reviews.html#/inbox')); await page.waitForSelector('.list .li', { timeout: 10000 });
    assert(/Meena|Asha|Vik/.test(await page.locator('.list').innerText()), 'inbox empty');
    await page.locator('.list .li', { hasText: 'Meena' }).first().click(); await page.waitForSelector('.rv-text');
    await page.getByRole('button', { name: /Write with AI/ }).click(); await page.waitForFunction(() => document.querySelector('textarea') && /AI reply/.test(document.querySelector('textarea').value), null, { timeout: 10000 });
    await page.goto(stack.url(TENANTS.rev, '/reviews.html#/collect')); await page.waitForSelector('.link-box');
    assert(/auzslab\.in\/r\/[a-z0-9]{8}/.test(await page.locator('.link-box').first().innerText()), 'link missing');
    await page.getByRole('button', { name: /QR card/ }).first().click(); await page.waitForSelector('.qr-card img');
    await page.keyboard.press('Escape');
    await page.goto(stack.url(TENANTS.rev, '/reviews.html#/settings')); await page.waitForSelector('text=Your reply voice');
    await page.goto(stack.url(TENANTS.rev, '/reviews.html#/insights')); await page.waitForSelector('.page');
  });
  await s.check('The customer taps stars and points, gets drafts, copies one and the Google link opens; nothing leaks to the page', async () => {
    const cp = await (await newCtx(browser, stack, { w: 390, h: 800 })).newPage(); const e2 = watch(cp);
    await cp.goto(stack.url(TENANTS.rev, '/r.html?c=' + loc.code)); await cp.waitForSelector('.stars button');
    const bz = await cp.locator('.biz').innerText(); assert(/test reviews/i.test(bz), 'business name missing: ' + bz);
    await cp.locator('.stars button').nth(4).click(); await cp.locator('.chip', { hasText: 'Friendly staff' }).click(); await cp.locator('#mk').click();
    await cp.waitForSelector('.draft'); assert((await cp.locator('.draft').count()) === 3, 'no drafts');
    assert(/g\.page\/r\/abc123/.test(await cp.locator('a.btn.ghost').first().getAttribute('href')), 'google link missing');
    await cp.locator('.stars button').nth(0).click();
    assert(/What went wrong/.test(await cp.locator('body').innerText()) && (await cp.locator('a.btn.ghost').count()) >= 1, 'a 1-star visitor must still get the Google link');
    assert((await cp.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)), 'sideways scroll on a phone');
    assert(!e2.length, JSON.stringify(e2.slice(0, 3)));
  });
  await s.check('No script errors in the app', async () => { assert(!errs.length, JSON.stringify(errs.slice(0, 3))); });
  return s;
}
