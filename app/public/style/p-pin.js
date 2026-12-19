/* AUZsStyle: Overview PIN. The owner sets a 4-digit PIN; opening Overview (and its Payments / Analytics views) asks for it
   first. Changing or removing it asks for the old PIN. The PIN is stored hashed on the server; wrong tries are counted there. */
'use strict';
const OVP = { on: false, t: 0 };
function pinInput(ph) { return h('input', { class: 'input pinbox', type: 'password', inputmode: 'numeric', autocomplete: 'off', maxlength: '4', pattern: '[0-9]*', placeholder: ph || '••••', 'aria-label': ph || 'PIN' }); }
// Returns true when the page may show; otherwise draws the PIN screen into v.root and returns false.
async function overviewGate(v, title) {
  clearTimeout(OVP.t);
  if (OVP.on) { v.onLeave(() => { OVP.t = setTimeout(() => { OVP.on = false; }, 800); }); return true; }
  let st; try { st = await api('sty_overview_pin_status'); } catch (e) { return true; }   // no connection or no PIN function yet: do not lock anyone out
  if (!st || !st.set) return true;
  v.header({ title: title || t('Overview') });
  const pin = pinInput(), msg = h('div', { class: 'small', role: 'alert', style: { color: 'var(--red)', minHeight: '20px', textAlign: 'center' } }, '');
  let busy = false;
  async function check() {
    if (busy || pin.value.length !== 4) return; busy = true; msg.textContent = '';
    try {
      const r = await api('sty_overview_pin_verify', { p_pin: pin.value });
      if (r && r.ok) { OVP.on = true; v.refresh(); return; }
      pin.value = '';
      msg.textContent = r && r.locked ? t('Too many wrong tries. Please wait a few minutes and try again.') : t('Wrong PIN') + (r && r.left != null ? ' · ' + r.left + ' ' + t('tries left') : '');
    } catch (e) { msg.textContent = t('Could not check the PIN. Check your connection and try again.'); }
    busy = false; pin.focus();
  }
  pin.oninput = () => { pin.value = pin.value.replace(/\D/g, '').slice(0, 4); if (pin.value.length === 4) check(); };
  clear(v.root).append(h('div', { class: 'pinlock pv-page pv-card' }, icon('lock', 34), h('h2', null, (title || t('Overview')) + ' ' + t('is locked')), h('p', { class: 'muted' }, t('Enter the 4-digit PIN to open it.')), pin, msg,
    h('button', { class: 'btn fill', type: 'button', onclick: check }, t('Open'))));
  setTimeout(() => pin.focus(), 50);
  return false;
}
// Settings card: set, change or remove the PIN (owner only).
function overviewPinCard() {
  const host = h('div', { class: 'card grid pv-card pv-form' });
  async function paint() {
    let st; try { st = await api('sty_overview_pin_status'); } catch (e) { return clear(host).append(h('div', { class: 'muted small' }, t('Needs a connection.'))); }
    clear(host);
    host.append(h('div', { class: 'muted small' }, t('A 4-digit PIN that is asked every time someone opens a tab that shows sales or earnings: Overview, Buying intelligence, GST, Accounts, Money received and Expenses. Only the owner can set or change it.')),
      h('div', { class: 'row pv-row', style: { gap: '8px', alignItems: 'center' } }, icon('lock', 18), h('b', null, st.set ? t('PIN is on') : t('No PIN set'))));
    if (!st.canManage) { host.append(h('div', { class: 'muted small' }, t('Ask the owner to set or change the PIN.'))); return; }
    host.append(h('div', { class: 'row pv-actions', style: { gap: '8px', flexWrap: 'wrap' } },
      h('button', { class: 'btn fill', type: 'button', onclick: () => pinSheet(st.set ? 'change' : 'set', paint) }, st.set ? t('Change PIN') : t('Set PIN')),
      st.set ? h('button', { class: 'btn danger', type: 'button', onclick: () => pinSheet('remove', paint) }, t('Remove PIN')) : null));
  }
  paint(); return host;
}
function pinSheet(mode, done) {
  const oldP = pinInput(t('Old PIN')), p1 = pinInput(t('New PIN')), p2 = pinInput(t('Repeat new PIN'));
  [oldP, p1, p2].forEach((x) => { x.oninput = () => { x.value = x.value.replace(/\D/g, '').slice(0, 4); }; });
  const title = mode === 'set' ? t('Set Overview PIN') : mode === 'change' ? t('Change Overview PIN') : t('Remove Overview PIN');
  sheet({ title, closeLabel: t('Cancel'), body: h('div', { class: 'grid pv-sheet pv-form' },
    mode !== 'set' ? field(t('Old PIN'), oldP) : null,
    mode !== 'remove' ? [field(t('New PIN (4 digits)'), p1), field(t('Repeat new PIN'), p2)] : h('div', { class: 'muted small' }, t('Enter the current PIN to remove it. Anyone will then be able to open the Overview.'))),
    actions: [{ label: mode === 'remove' ? t('Remove PIN') : t('Save PIN'), primary: true, onclick: async (close) => {
      if (mode !== 'set' && oldP.value.length !== 4) { toast(t('Enter the old 4-digit PIN'), { err: true }); return false; }
      if (mode !== 'remove') {
        if (p1.value.length !== 4) { toast(t('The PIN must be exactly 4 digits'), { err: true }); return false; }
        if (p1.value !== p2.value) { toast(t('The two PINs do not match'), { err: true }); return false; }
      }
      await api('sty_overview_pin_set', { p_new: mode === 'remove' ? null : p1.value, p_old: mode === 'set' ? null : oldP.value });
      OVP.on = false; toast(mode === 'remove' ? t('PIN removed') : t('PIN saved')); close(); done && done();
    } }] });
}
