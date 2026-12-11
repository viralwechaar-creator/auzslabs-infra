/* Visit stamp card (punch card): a customer scans one QR code at the counter, signs up once with
   their phone, and gets a digital card -- one stamp per visit, a free reward after N stamps, an
   optional smaller milestone reward partway there, and a bonus stamp for referring a friend.
   Different mechanic from the existing spend-based points (cfg().loyaltyOn / loyaltyOf() in
   core.js, redeemed as a bill discount on the Sell screen) -- that system is untouched; this one
   lives in its own 'stampcard' records kind and its own tab, so neither can be confused with the
   other in the data or the UI. db/530_restaurant_stamp_card.sql has the full design note. */
'use strict';
const stampCfg = () => ({
  active: true, stampsRequired: 10, reward: 'A free item on us', milestoneAt: null, milestoneReward: '',
  referralBonus: true, cardTitle: 'Loyalty card',
  ...(rec('stampconfig') || {}),
});
const allStampCards = () => L('stampcard').slice().sort((a, b) => (b.lastStampAt || b.createdAt || '').localeCompare(a.lastStampAt || a.createdAt || ''));
const stampCard = (phone) => rec(digits(phone));

function stampGrid(stamps, required) {
  const cells = []; for (let i = 0; i < required; i++) cells.push(h('span', { class: 'stamp-cell' + (i < stamps ? ' on' : '') }, icon(i < stamps ? 'star' : 'gift', 16)));
  return h('div', { class: 'stamp-grid' }, cells);
}

async function addStamp(card) {
  const c = stampCfg(), next = Math.min((card.stamps || 0) + 1, 999);
  const hist = [...(card.history || []), { at: now(), type: 'stamp', by: myName() }];
  const data = { ...card, stamps: next, lifetimeStamps: (card.lifetimeStamps || 0) + 1, lastStampAt: now(), history: hist.slice(-40) };
  await save('stampcard', data, digits(card.phone));
  toast('Stamp added · ' + next + ' of ' + c.stampsRequired);
  if (c.milestoneAt && next === c.milestoneAt && !(data.milestonesClaimed || []).includes(data.lifetimeStamps)) {
    toast('Milestone reached: ' + (c.milestoneReward || 'a bonus'), { ok: true });
  }
  render();
}
async function redeemReward(card) {
  const c = stampCfg();
  if (!(await confirmBox('Give the reward?', 'Marks ' + (c.reward || 'the reward') + ' as given to ' + (card.name || card.phone) + ' and carries over any extra stamps.', 'Give it', false))) return;
  const left = Math.max(0, (card.stamps || 0) - c.stampsRequired);
  const hist = [...(card.history || []), { at: now(), type: 'redeem', by: myName() }];
  await save('stampcard', { ...card, stamps: left, rewardsRedeemed: (card.rewardsRedeemed || 0) + 1, history: hist.slice(-40) }, digits(card.phone));
  toast('Reward given'); render();
}
async function claimMilestone(card) {
  const c = stampCfg();
  const hist = [...(card.history || []), { at: now(), type: 'milestone', by: myName() }];
  const claimed = [...(card.milestonesClaimed || []), card.lifetimeStamps];
  await save('stampcard', { ...card, milestonesClaimed: claimed, history: hist.slice(-40) }, digits(card.phone));
  toast('Milestone marked given'); render();
}
function newCardSheet(prefillPhone) {
  const ph = input({ placeholder: 'Phone number', mode: 'tel', value: prefillPhone || '' }), nm = input({ placeholder: 'Name (optional)' });
  sheet({ title: 'Add a loyalty card', narrow: true, body: h('div', { class: 'stack s16' }, field('Phone', ph), field('Name', nm),
    h('div', { class: 'hint' }, 'Usually a customer does this themselves by scanning the counter QR code. Use this only when they ask you to set it up for them.')),
    actions: [{ label: 'Create card', primary: true, run: async () => {
      const p = digits(ph.value); if (p.length < 10) { toast('Enter a valid phone number', { err: true }); return false; }
      if (rec(p)) { toast('This phone already has a card'); S.stampSearch = p; render(); return; }
      await save('stampcard', { phone: p, name: nm.value.trim() || undefined, stamps: 0, lifetimeStamps: 0, rewardsRedeemed: 0, milestonesClaimed: [], createdAt: now(), history: [{ at: now(), type: 'signup' }] }, p);
      toast('Card created'); S.stampSearch = p; render();
    } }] });
}
function stampConfigSheet() {
  const c = stampCfg();
  const req = h('input', { class: 'input', type: 'number', min: 2, max: 50, value: c.stampsRequired });
  const rw = input({ placeholder: 'e.g. A free coffee', value: c.reward });
  const msAt = h('input', { class: 'input', type: 'number', min: 0, max: 50, placeholder: 'off', value: c.milestoneAt || '' });
  const msRw = input({ placeholder: 'e.g. A free size upgrade', value: c.milestoneReward || '' });
  const title = input({ placeholder: 'Loyalty card', value: c.cardTitle });
  let refOn = c.referralBonus !== false;
  sheet({ title: 'Loyalty card settings', body: h('div', { class: 'stack s20' },
    field('Stamps needed for the reward', req), field('Reward', rw),
    field('Card title customers see', title),
    h('div', { class: 'sec' }, h('div', { class: 'sec-h' }, h('h3', null, 'Optional halfway bonus')),
      field('Milestone stamp count (blank to turn off)', msAt), field('Milestone reward', msRw)),
    h('div', { class: 'list' }, liRow({ title: 'Bonus stamp for referrals', sub: 'A new customer can enter an existing member’s phone when they sign up; that member gets +1 stamp.', right: switchEl(refOn, (v) => (refOn = v)) }))),
    actions: [{ label: 'Save', primary: true, run: async () => {
      await save('stampconfig', { active: true, stampsRequired: Math.max(2, +req.value || 10), reward: rw.value.trim() || 'A free item on us',
        milestoneAt: msAt.value ? Math.max(1, +msAt.value) : null, milestoneReward: msRw.value.trim(), referralBonus: refOn, cardTitle: title.value.trim() || 'Loyalty card' }, 'stampconfig');
      toast('Saved'); render();
    } }] });
}
function showCounterQr() {
  // window.TENANT_SLUG is '' on AUZsPOS's shared auzspos.auzslab.in address -- S.tenantSlug (set at
  // login from my_dashboard()) is the real business slug this customer-facing link needs.
  const slug = S.tenantSlug || window.TENANT_SLUG || '';
  if (!slug) { toast('Could not find this business\'s link -- try signing out and back in', { err: true }); return; }
  const url = location.origin + '/stampcard.html?b=' + encodeURIComponent(slug);
  let svg = ''; try { const q = qrcode(0, 'M'); q.addData(url); q.make(); svg = q.createSvgTag(5); } catch (e) {}
  const html = '<div class="c" style="text-align:center;padding:20px"><b style="font-size:18px">' + esc(cfg().name) + '</b><br><span>Scan for your loyalty card</span><div style="margin:16px auto">' + svg + '</div><div style="font-size:11px;word-break:break-all">' + esc(url) + '</div></div>';
  const qrBox = h('div', { style: { padding: '16px', background: '#fff', borderRadius: '12px', display: 'inline-block', margin: '0 auto' } });
  qrBox.innerHTML = svg;
  sheet({ title: 'Counter QR code', narrow: true, body: h('div', { class: 'stack s16', style: { textAlign: 'center' } },
    qrBox, h('div', { class: 'sub small' }, url)),
    actions: [{ label: 'Print', icon: 'printer', run: () => { prn(html); return false; } }] });
}

V.stampcard = () => {
  if (!featureOn('stampcard')) return h('div', { class: 'page' }, h('div', { class: 'page-head' }, h('h1', null, 'Loyalty card')), empty('gift', 'Not part of your plan', 'Ask AUZslab to switch on the visit stamp card for this business.'));
  const c = stampCfg();
  const searchVal = S.stampSearch || '';
  const searchEl = input({ placeholder: 'Search by phone', mode: 'tel', value: searchVal, oninput: (e) => { S.stampSearch = e.target.value; render(); } });
  const foundPhone = digits(searchVal);
  const found = foundPhone.length >= 10 ? stampCard(foundPhone) : null;

  const top = h('div', { class: 'row wrap' }, searchEl,
    foundPhone.length >= 10 && !found ? h('button', { class: 'btn', onclick: () => newCardSheet(foundPhone) }, icon('plus', 18), 'Add card') : null,
    h('button', { class: 'btn', onclick: showCounterQr }, icon('qr', 18), 'Counter QR'),
    can('settings') ? h('button', { class: 'btn', onclick: stampConfigSheet }, icon('gear', 18), 'Settings') : null);

  let detail = null;
  if (found) {
    const milestoneReady = c.milestoneAt && found.stamps >= c.milestoneAt && !(found.milestonesClaimed || []).includes(found.lifetimeStamps) && found.stamps < c.stampsRequired;
    const rewardReady = found.stamps >= c.stampsRequired;
    detail = h('div', { class: 'card pad stack s16' },
      h('div', { class: 'row sp' }, h('div', null, h('h3', null, found.name || 'Customer'), h('div', { class: 'sub small' }, found.phone)),
        h('span', { class: 'sub small' }, (found.rewardsRedeemed || 0) ? found.rewardsRedeemed + ' redeemed' : 'New member')),
      stampGrid(Math.min(found.stamps, c.stampsRequired), c.stampsRequired),
      h('div', { class: 'sub' }, rewardReady ? h('b', null, 'Reward ready: ' + c.reward) : (c.stampsRequired - found.stamps) + ' more visit' + (c.stampsRequired - found.stamps === 1 ? '' : 's') + ' for ' + c.reward),
      milestoneReady ? h('div', { class: 'banner ok' }, icon('star', 18), h('div', { class: 'grow' }, h('b', null, 'Milestone reached'), h('div', { class: 'small' }, c.milestoneReward || 'A bonus for them')), h('button', { class: 'btn sm', onclick: () => claimMilestone(found) }, 'Mark given')) : null,
      h('div', { class: 'row wrap' }, h('button', { class: 'btn fill', onclick: () => addStamp(found) }, icon('plus', 18), 'Add stamp'),
        h('button', { class: rewardReady ? 'btn fill' : 'btn', disabled: !rewardReady, onclick: () => redeemReward(found) }, icon('gift', 18), 'Give reward')),
      (found.history || []).length ? h('div', { class: 'sec' }, h('div', { class: 'sec-h' }, h('h3', null, 'Recent activity')),
        h('div', { class: 'list' }, found.history.slice().reverse().slice(0, 8).map((x) => liRow({
          ic: x.type === 'redeem' ? 'gift' : x.type === 'milestone' ? 'star' : 'plus', title: { stamp: 'Stamp added', redeem: 'Reward given', milestone: 'Milestone given', referral_bonus: 'Referral bonus', signup: 'Signed up' }[x.type] || x.type,
          sub: fmtTime(x.at) + (x.by ? ' · ' + x.by : ''),
        })))) : null);
  } else if (foundPhone.length >= 10) {
    detail = h('div', { class: 'card pad' }, empty('gift', 'No card for this number', 'Tap "Add card" to set one up, or ask the customer to scan the counter QR code.'));
  }

  const list = allStampCards();
  const closest = list.filter((x) => (x.stamps || 0) < c.stampsRequired).sort((a, b) => (b.stamps || 0) - (a.stamps || 0)).slice(0, 10);
  const ready = list.filter((x) => (x.stamps || 0) >= c.stampsRequired);

  return h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, c.cardTitle || 'Loyalty card'), h('div', { class: 'sub' }, list.length + ' member' + (list.length === 1 ? '' : 's') + (ready.length ? ' · ' + ready.length + ' reward' + (ready.length === 1 ? '' : 's') + ' ready' : ''))), top),
    detail,
    !detail && ready.length ? h('div', { class: 'sec' }, h('div', { class: 'sec-h' }, h('h3', null, 'Reward ready')), h('div', { class: 'list' }, ready.slice(0, 10).map((x) => liRow({ ic: 'gift', tone: 'green', title: x.name || x.phone, sub: x.phone, value: x.stamps + '/' + c.stampsRequired, chev: true, onclick: () => { S.stampSearch = x.phone; render(); } })))) : null,
    !detail && closest.length ? h('div', { class: 'sec' }, h('div', { class: 'sec-h' }, h('h3', null, 'Closest to a reward')), h('div', { class: 'list' }, closest.map((x) => liRow({ ic: 'star', title: x.name || x.phone, sub: x.phone, value: x.stamps + '/' + c.stampsRequired, chev: true, onclick: () => { S.stampSearch = x.phone; render(); } })))) : null,
    !detail && !list.length ? empty('gift', 'No members yet', 'Print the counter QR code so customers can sign themselves up.') : null);
};
