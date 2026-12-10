// Online manager for service businesses, step 2 (db/523): one Bookings list for salon appointments and dance trial classes.
import { suite, watch, assert } from '../../lib/harness.mjs';
import { newCtx } from '../../lib/common.mjs';
import { q, USERS, PASSWORD } from '../../lib/db.mjs';

export default async function run({ browser, stack }) {
  const s = suite('Storefront bookings', 'Salon appointments and dance trials in one list, with confirm, finish and cancel.');
  await q("update tenant_settings set features = features || '{\"storefront\":true,\"dance\":true}' where tenant_id = (select id from tenants where slug='testcafe')");
  await q("insert into sfx_stores (tenant_id, published) select id, true from tenants where slug='testcafe' on conflict (tenant_id) do update set published=true");
  const tid = (await q("select id from tenants where slug='testcafe'"))[0].id;
  await q("delete from bookings where tenant_id=$1 and customer_name like 'BK %'", [tid]);
  const bk = (await q("insert into bookings (tenant_id, customer_name, customer_phone, date, time, items, total) values ($1,'BK Salon','9990000001', current_date+1, '11:00', '[{\"name\":\"Haircut\"}]', 400) returning id", [tid]))[0].id;
  const st = (await q("insert into dance_students (tenant_id, name, phone) values ($1,'BK Dancer','9990000002') returning id", [tid]))[0].id;
  const co = (await q("insert into dance_courses (tenant_id, name, price) values ($1,'BK Hip-hop',500) returning id", [tid]))[0].id;
  const ba = (await q("insert into dance_batches (tenant_id, course_id, name, start_date, weekdays) values ($1,$2,'BK batch', current_date, '{2}') returning id", [tid, co]))[0].id;
  const en = (await q("insert into dance_enrollments (tenant_id, student_id, batch_id, status, trial, trial_date, trial_followup_status) values ($1,$2,$3,'trial',true,current_date+1,'pending') returning id", [tid, st, ba]))[0].id;
  const ctx = await newCtx(browser, stack, { w: 1280, h: 900 }); const page = await ctx.newPage(); const errs = watch(page);
  await page.goto(stack.url('testcafe', '/storefront.html'), { waitUntil: 'load' }); await page.waitForTimeout(800);
  const out = await page.evaluate(async ([e, p, bk, en]) => {
    const c = window.supabase.createClient(CFG.url, CFG.key); await c.auth.signInWithPassword({ email: e, password: p });
    const l1 = await c.rpc('sfx_bookings_list'); if (l1.error) return { error: l1.error.message };
    const r = [];
    r.push((await c.rpc('sfx_booking_set', { p_source: 'salon', p_id: bk, p_status: 'confirmed' })).error?.message || 'ok');
    r.push((await c.rpc('sfx_booking_set', { p_source: 'dance', p_id: en, p_status: 'confirmed' })).error?.message || 'ok');
    r.push((await c.rpc('sfx_booking_set', { p_source: 'dance', p_id: en, p_status: 'bogus' })).error?.message || 'ACCEPTED');
    r.push((await c.rpc('sfx_booking_set', { p_source: 'salon', p_id: '00000000-0000-0000-0000-000000000000', p_status: 'confirmed' })).error?.message || 'ACCEPTED');
    const l2 = await c.rpc('sfx_bookings_list');
    await c.rpc('sfx_booking_set', { p_source: 'dance', p_id: en, p_status: 'cancelled' });
    const l3 = await c.rpc('sfx_bookings_list');
    return { first: l1.data, second: l2.data, third: l3.data, r };
  }, [USERS.cafeOwner, PASSWORD, bk, en]);
  const find = (l, n) => (l || []).find((x) => x.name === n);
  await s.check('The list shows both a salon appointment and a dance trial, waiting', async () => {
    assert(!out.error, out.error);
    const a = find(out.first, 'BK Salon'), b = find(out.first, 'BK Dancer');
    assert(a && a.source === 'salon' && a.status === 'pending' && /Haircut/.test(a.what), JSON.stringify(a));
    assert(b && b.source === 'dance' && b.status === 'pending' && /Trial: BK Hip-hop/.test(b.what), JSON.stringify(b));
  }, 'critical');
  await s.check('Confirming and cancelling change the right record; bad input is refused', async () => {
    assert(out.r[0] === 'ok' && out.r[1] === 'ok', JSON.stringify(out.r));
    assert(/Unknown status/.test(out.r[2]) && /not found/.test(out.r[3]), JSON.stringify(out.r));
    assert(find(out.second, 'BK Salon').status === 'confirmed' && find(out.second, 'BK Dancer').status === 'confirmed', 'not confirmed');
    assert(find(out.third, 'BK Dancer').status === 'cancelled', 'not cancelled');
    assert((await q("select status from dance_enrollments where id=$1", [en]))[0].status === 'cancelled', 'enrollment not cancelled');
  }, 'critical');
  await s.check('The Bookings page opens in the dashboard and lists them', async () => {
    errs.length = 0; await page.goto('about:blank'); await page.goto(stack.url('testcafe', '/storefront.html#/bookings'), { waitUntil: 'load' }); await page.waitForTimeout(2500);
    const t = await page.locator('main, body').first().innerText();
    assert(/Bookings/.test(t) && /BK Salon/.test(t) && /BK Dancer/.test(t), t.slice(0, 300));
    assert(errs.length === 0, errs.join(' | '));
  });
  await s.check('Customers are messaged when a booking is confirmed or cancelled (salon and dance), once each', async () => {
    await q("insert into wa_tenant_settings (tenant_id, enabled) values ($1, true) on conflict (tenant_id) do update set enabled = true", [tid]);
    await q("delete from wa_outbox where tenant_id=$1", [tid]);
    const b2 = (await q("insert into bookings (tenant_id, customer_name, customer_phone, date, time) values ($1,'BK Msg','9990000011', current_date+2, '10:00') returning id", [tid]))[0].id;
    await q("update bookings set status='confirmed' where id=$1", [b2]); await q("update bookings set status='cancelled' where id=$1", [b2]); await q("update bookings set status='cancelled' where id=$1", [b2]);
    const st2 = (await q("insert into dance_students (tenant_id, name, phone) values ($1,'BK Msg Dancer','9990000012') returning id", [tid]))[0].id;
    const e2 = (await q("insert into dance_enrollments (tenant_id, student_id, batch_id, status, trial, trial_date, trial_followup_status) values ($1,$2,$3,'trial',true,current_date+2,'pending') returning id", [tid, st2, ba]))[0].id;
    await q("update dance_enrollments set trial_followup_status='contacted' where id=$1", [e2]);
    await q("update dance_enrollments set status='cancelled', trial_followup_status='declined' where id=$1", [e2]);
    const rows = await q("select template, to_phone, params from wa_outbox where tenant_id=$1 order by created_at", [tid]);
    const c = (t, ph) => rows.filter((r) => r.template === t && r.to_phone.endsWith(ph)).length;
    assert(c('booking_confirmed', '9990000011') === 1 && c('booking_cancelled', '9990000011') === 1, JSON.stringify(rows.map((r) => [r.template, r.to_phone])));
    assert(c('booking_confirmed', '9990000012') === 1 && c('booking_cancelled', '9990000012') === 1, JSON.stringify(rows.map((r) => [r.template, r.to_phone])));
    const d = rows.find((r) => r.template === 'booking_confirmed' && r.to_phone.endsWith('9990000012'));
    assert(d.params[0] === 'BK Msg Dancer' && d.params.length === 4, JSON.stringify(d.params));
  }, 'critical');
  await s.check('Starters for a salon and a dance studio make a full page that uses the Classes and services section', async () => {
    const out2 = await page.evaluate(async ([e, p2]) => {
      const c = window.supabase.createClient(CFG.url, CFG.key); await c.auth.signInWithPassword({ email: e, password: p2 });
      const res = {};
      for (const k of ['salon', 'classes']) {
        const made = await c.rpc('sfx_theme_install_create', { p: { name: 'Starter ' + k, starter: k, base: 'minimal' } });
        if (made.error) { res[k] = made.error.message; continue; }
        res[k] = made.data.installId;
      }
      return res;
    }, [USERS.cafeOwner, PASSWORD]);
    for (const k of ['salon', 'classes']) {
      const row = (await q('select draft_content from sfx_theme_installs where id=$1', [out2[k]]))[0];
      const types = row.draft_content.sections.map((x) => x.type);
      assert(types.includes('offerings') && types.includes('faq') && types.length >= 5, k + ': ' + JSON.stringify(types));
    }
  }, 'critical');
  await s.check('Membership plans: owner saves a plan, visitors see it and sign up, owner follows up', async () => {
    await q("delete from sfx_plans where tenant_id=$1", [tid]);
    const o3 = await page.evaluate(async ([e, p2, slug]) => {
      const c = window.supabase.createClient(CFG.url, CFG.key); await c.auth.signInWithPassword({ email: e, password: p2 });
      const r = {};
      const bad = await c.rpc('sfx_plan_save', { p_id: null, p: { name: '', price: 5 } }); r.bad = bad.error ? bad.error.message : 'ACCEPTED';
      const sv = await c.rpc('sfx_plan_save', { p_id: null, p: { name: 'Gold', price: 999, period: 'month', description: 'All access', features: 'Gym\nPool\n', status: 'active' } }); r.save = sv.error ? sv.error.message : sv.data;
      const pub = await c.rpc('public_sfx_plans', { p_slug: slug }); r.pub = pub.data;
      const planId = sv.data && sv.data.id;
      const su = await c.rpc('public_sfx_plan_signup', { p_slug: slug, p: { planId, name: 'Plan Person', phone: '9990000099', hp: '' } }); r.signup = su.error ? su.error.message : su.data;
      const bot = await c.rpc('public_sfx_plan_signup', { p_slug: slug, p: { planId, name: 'Bot', phone: '9990000098', hp: 'x' } }); r.bot = bot.error ? bot.error.message : bot.data;
      const badp = await c.rpc('public_sfx_plan_signup', { p_slug: slug, p: { planId: '00000000-0000-0000-0000-000000000000', name: 'X Y', phone: '9990000097', hp: '' } }); r.badplan = badp.error ? badp.error.message : 'ACCEPTED';
      const l = await c.rpc('sfx_plan_signup_list'); r.list = l.data;
      const sid = (l.data || []).find((x) => x.name === 'Plan Person');
      r.set = sid ? (await c.rpc('sfx_plan_signup_set', { p_id: sid.id, p_status: 'active' })).error?.message || 'ok' : 'none';
      r.after = (await c.rpc('sfx_plan_signup_list')).data;
      return r;
    }, [USERS.cafeOwner, PASSWORD, 'testcafe']);
    assert(/name/i.test(o3.bad), o3.bad);
    assert(o3.pub && o3.pub.length === 1 && o3.pub[0].features.length === 2 && o3.pub[0].price === 999, JSON.stringify(o3.pub));
    assert(o3.signup && o3.signup.ok === true, JSON.stringify(o3.signup));
    assert(o3.bot && o3.bot.ok === true && !(o3.list || []).some((x) => x.name === 'Bot'), 'bot not ignored');
    assert(/not found/i.test(o3.badplan), o3.badplan);
    assert(o3.set === 'ok' && o3.after.find((x) => x.name === 'Plan Person').status === 'active', JSON.stringify(o3.after));
  }, 'critical');
  await s.check('Starters for a gym and a restaurant use the new sections', async () => {
    const ids = await page.evaluate(async ([e, p2]) => {
      const c = window.supabase.createClient(CFG.url, CFG.key); await c.auth.signInWithPassword({ email: e, password: p2 });
      const res = {}; for (const k of ['membership', 'restaurant']) { const m = await c.rpc('sfx_theme_install_create', { p: { name: 'Starter ' + k, starter: k, base: 'minimal' } }); res[k] = m.error ? m.error.message : m.data.installId; }
      return res;
    }, [USERS.cafeOwner, PASSWORD]);
    const want = { membership: ['plans'], restaurant: ['menu', 'reservation'] };
    for (const k of Object.keys(want)) {
      const row = (await q('select draft_content from sfx_theme_installs where id=$1', [ids[k]]))[0];
      const types = row.draft_content.sections.map((x) => x.type);
      for (const w of want[k]) assert(types.includes(w), k + ': ' + JSON.stringify(types));
    }
  }, 'critical');
  await s.check('Booking deposits are flexible: none, fixed, percent, full, and a rule for one item; payment is only accepted with a valid signature', async () => {
    const crypto = await import('node:crypto');
    await q("delete from sfx_booking_payments where tenant_id=$1", [tid]); await q("delete from sfx_booking_settings where tenant_id=$1", [tid]); await q("delete from sfx_booking_overrides where tenant_id=$1", [tid]); await q("delete from sfx_store_secrets where tenant_id=$1", [tid]);
    await q("update dance_courses set price = 1000 where id = $1", [co]);
    const call = (fn, args) => page.evaluate(async ([e, p2, fn, args]) => { const c = window.supabase.createClient(CFG.url, CFG.key); await c.auth.signInWithPassword({ email: e, password: p2 }); const r = await c.rpc(fn, args); return { data: r.data, error: r.error && r.error.message }; }, [USERS.cafeOwner, PASSWORD, fn, args]);
    assert(/Razorpay/i.test((await call('sfx_booking_settings_save', { p: { dance: { mode: 'fixed', value: 200 } } })).error || ''), 'saved without keys');
    assert((await call('sfx_booking_settings_save', { p: { dance: { mode: 'none', value: 0 } } })).error === null, 'none should save without keys');
    await q("insert into sfx_store_secrets (tenant_id, rzp_key_id, rzp_secret) values ($1, 'rzp_test_x', 'sekret')", [tid]);
    assert(/not valid/i.test((await call('sfx_booking_settings_save', { p: { dance: { mode: 'percent', value: 150 } } })).error || ''), 'percent over 100 accepted');
    const book = async (phone) => (await call('public_sfx_book', { p_slug: 'testcafe', p: { source: 'dance', name: 'Dep ' + phone, phone, batchId: ba, hp: '' } })).data;
    const rule = async (dance, overrides) => (await call('sfx_booking_settings_save', { p: { dance, overrides: overrides || [] } })).error;
    assert(await rule({ mode: 'none', value: 0 }) === null && !(await book('9990000050')).token, 'none should not ask for a deposit');
    assert(await rule({ mode: 'fixed', value: 250 }) === null && (await book('9990000051')).deposit === 250, 'fixed');
    assert(await rule({ mode: 'percent', value: 20 }) === null && (await book('9990000052')).deposit === 200, 'percent of 1000');
    assert(await rule({ mode: 'full', value: 0 }) === null && (await book('9990000053')).deposit === 1000, 'full');
    assert(await rule({ mode: 'full', value: 0 }, [{ source: 'dance', ref: ba, mode: 'fixed', value: 75 }]) === null && (await book('9990000054')).deposit === 75, 'per-item override');
    const got = (await call('sfx_booking_settings_get', {})).data;
    assert(got.cardsReady && got.dance.mode === 'full' && got.items.some((x) => x.source === 'dance' && x.mode === 'fixed' && Number(x.value) === 75), JSON.stringify(got));
    const res = await book('9990000055'); const tok = res.token; assert(tok && res.deposit === 75, JSON.stringify(res));
    const start = (await q("select sfx_booking_pay_start($1) r", [tok]))[0].r; assert(start.key === 'rzp_test_x' && Number(start.total) === 75, JSON.stringify(start));
    await q("select sfx_booking_pay_set_order($1, 'order_123')", [tok]);
    let bad = 'ACCEPTED'; try { await q("select sfx_booking_pay_confirm($1, 'order_123', 'pay_1', 'deadbeef')", [tok]); } catch (e) { bad = e.message; }
    assert(/could not be verified/.test(bad) && (await q("select status from sfx_booking_payments where token=$1", [tok]))[0].status === 'due', bad);
    await q("select sfx_booking_pay_confirm($1, 'order_123', 'pay_1', $2)", [tok, crypto.createHmac('sha256', 'sekret').update('order_123|pay_1').digest('hex')]);
    assert((await q("select status from sfx_booking_payments where token=$1", [tok]))[0].status === 'paid', 'not paid');
    assert((await q("select e.trial_followup_status f from dance_enrollments e join dance_students s on s.id=e.student_id where s.phone='9990000055'"))[0].f === 'contacted', 'booking not confirmed');
    const row = (await call('sfx_bookings_list', {})).data.find((x) => x.phone === '9990000055'); assert(row && row.deposit && row.deposit.status === 'paid' && row.status === 'confirmed', JSON.stringify(row));
  }, 'critical');
  await ctx.close();
  return s.done();
}
