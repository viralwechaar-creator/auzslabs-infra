/* AUZsStyle approval PIN at the till. Off until the owner switches it on in Settings. When a staff login hits a manager-only step
   (a price change, a discount above the limit, an old return), a manager types their PIN; the SERVER checks it and gives a one-use,
   10-minute approval that the sale or return then carries. */
const APV = { on: false, loaded: false };
async function apvLoad() { try { const r = await api('sty_approval_status'); APV.on = !!r.on; APV.hasPin = !!r.hasPin; APV.anyPin = !!r.anyPin; } catch { /* keep off */ } APV.loaded = true; return APV; }
(function () { let n = 0; const iv = setInterval(() => { n++; if (typeof S !== 'undefined' && S.ctx) { clearInterval(iv); apvLoad(); } else if (n > 60) clearInterval(iv); }, 500); })();
function apvAction(msg) { return /only \d+ in stock/i.test(msg) ? 'stock' : /cancelling a bill/i.test(msg) ? 'cancel' : /price/i.test(msg) ? 'price' : /discount/i.test(msg) ? 'discount' : /return/i.test(msg) ? 'return' : null; }
function askApprovalPin(action) {
  return new Promise((resolve) => {
    const pin = input({ type: 'password', mode: 'numeric', placeholder: '••••' }); const note = h('div', { class: 'small', role: 'alert', style: { color: 'var(--red)', minHeight: '18px' } });
    let done = false; const finish = (v, close) => { if (done) return; done = true; close && close(); resolve(v); };
    const sh = sheet({ title: t('Manager approval'), closeLabel: t('Cancel'), onClose: () => finish(null), body: h('div', { class: 'grid pv-sheet pv-form' }, h('div', { class: 'hint pv-hint' }, t('Ask a manager or the owner to type their approval PIN.')), field(t('Approval PIN'), pin), note),
      actions: [{ label: t('Approve'), primary: true, onclick: async () => {
        note.textContent = ''; let r; try { r = await api('sty_approval_request', { p: { pin: pin.value, action } }); } catch (e) { note.textContent = e.message || t('Failed'); return false; }
        if (r && r.error) { note.textContent = t(r.error); pin.value = ''; return false; }
        finish(r.approval, sh.close); } }] });
    setTimeout(() => pin.focus(), 80);
  });
}
// send a sale or return; if the server says a manager is needed and PIN approval is on, ask for the PIN once and send again with it
async function sendWithApproval(fn, args) {
  try { return await sendOrQueue(fn, args); } catch (e) {
    const act = apvAction(e && e.message || ''); if (!(act && APV.on && (act === 'stock' ? true : /manager/i.test(e.message || '') && !can('sty_manage')))) throw e;
    const id = await askApprovalPin(act); if (!id) throw e;
    return sendOrQueue(fn, { p: { ...args.p, approvalId: id } });
  }
}
// Settings card: switch on or off, and set my own PIN (owner or manager)
function approvalCard(feat) {
  const host = h('div', { class: 'card pv-card pv-form' });
  const paint = async () => {
    const st = await api('sty_approval_status').catch(() => ({})); APV.on = !!st.on; APV.hasPin = !!st.hasPin; APV.anyPin = !!st.anyPin;
    clear(host).append(h('div', { class: 'hint pv-hint' }, t('Lets staff ask a manager to approve a price change, a big discount or an old return by typing the manager\'s PIN, instead of the manager signing in. Off by default.')),
      h('div', { class: 'row pv-row', style: { justifyContent: 'space-between' } }, h('b', null, t('Approval by PIN')), (() => { const apvSeg = seg([['off', t('Off')], ['on', t('On')]], st.on ? 'on' : 'off', async (x) => {
        if (x === 'on' && !st.anyPin && !st.hasPin) { toast(t('Set a PIN first'), { err: true }); return paint(); }
        try { const cur = await api('sty_context'); const f = Object.assign({}, (cur.settings && cur.settings.features) || feat || {}, { approvalPin: x === 'on' }); S.ctx = await api('sty_save_settings', { p: { features: f } }); toast(t('Saved')); } catch (e) { toast(e.message || t('Failed'), { err: true }); } paint(); }); apvSeg.classList.add('pv-seg'); return apvSeg; })()),
      h('button', { class: 'btn', type: 'button', onclick: () => setPinSheet(paint) }, icon('lock', 16), st.hasPin ? t('Change my PIN') : t('Set my PIN')));
  };
  paint(); return host;
}
function setPinSheet(done) {
  const a = input({ type: 'password', mode: 'numeric', placeholder: '4 to 8 digits' }), b = input({ type: 'password', mode: 'numeric', placeholder: t('Type it again') });
  sheet({ title: t('My approval PIN'), body: h('div', { class: 'grid pv-sheet pv-form' }, field(t('New PIN'), a), field(t('Again'), b)), actions: [{ label: t('Save'), primary: true, onclick: async (close) => {
    if (a.value !== b.value) { toast(t('The two PINs differ'), { err: true }); return false; } await api('sty_approval_pin_set', { p: { pin: a.value } }); toast(t('Saved')); close(); done(); } }] });
}
