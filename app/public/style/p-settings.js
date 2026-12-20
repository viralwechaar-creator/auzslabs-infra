/* AUZsStyle: Settings (manager). Shop details, selling rules, tax, loyalty, analytics tuning, branches, day close, health check. */
'use strict';
// Offline Windows install only: /licence/status reports it; on the cloud this whole section quietly removes itself
// (same pattern as the other offline-only cards below). Lets the owner type a new code -- to renew the plan or add
// an extra -- without going near the data folder; licenceScreen() (shell.js) is the exact same screen first-run
// activation uses, just reachable here too, with a Cancel link back to the app since nothing is actually locked.
function licenceCard() {
  const host = h('div', { class: 'card grid pv-card pv-form' }, h('div', { class: 'spin', style: { color: 'var(--tint)', margin: '12px auto' } }));
  (async () => {
    let s;
    try { const r = await fetch('/licence/status'); if (!r.ok) throw 0; s = await r.json(); } catch (e) { const sec = host.closest('.sec'); if (sec) sec.remove(); return; }
    if (!s.offline) { const sec = host.closest('.sec'); if (sec) sec.remove(); return; }
    const ADDON_LABEL = { cloud: t('Cloud storage'), whatsapp: t('WhatsApp'), store: t('Online store'), sync: t('Cloud sync') };
    const extras = s.addons ? Object.keys(s.addons).filter((k) => s.addons[k]).map((k) => ADDON_LABEL[k] || k).join(', ') : '';
    clear(host).append(
      s.state === 'none' ? h('p', { class: 'muted small' }, t('Not activated yet.')) : h('div', { class: 'grid pv-form' },
        h('p', null, t('Licensed to') + ' ' + (s.shop || '')),
        h('p', { class: 'muted small' }, t('Plan ends') + ' ' + s.end + (s.daysLeft != null ? ' (' + (s.daysLeft >= 0 ? s.daysLeft + ' ' + t('days left') : t('ended')) + ')' : '')),
        extras ? h('p', { class: 'muted small' }, t('Extras') + ': ' + extras) : null),
      h('button', { class: 'btn', type: 'button', onclick: () => licenceScreen(s, { optional: s.state !== 'none' }) }, s.state === 'none' ? t('Activate') : t('Change licence code')));
  })();
  return host;
}
function installCard() {
  const box = h('div', { class: 'card grid pv-card pv-form' });
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const draw = async () => {
    clear(box);
    let cached = false;
    try { cached = !!(await caches.match('/style.html')); } catch {}
    box.append(h('p', { class: 'muted small' }, t('Install AUZsStyle on this computer. It opens in its own window like any program and keeps selling when the internet is off. Bills made offline are sent by themselves when the internet is back.')));
    box.append(banner(cached ? 'ok' : 'warn', cached ? 'check' : 'alert', cached ? t('Ready to work offline on this computer') : t('Open this page once with internet so it can get ready for offline use')));
    if (standalone) box.append(h('div', { class: 'cap pv-cap pv-card-h' }, t('You are using the installed app')));
    else if (window.AUZ_INSTALL) box.append(h('button', { class: 'btn', type: 'button', onclick: async () => { const e = window.AUZ_INSTALL; e.prompt(); try { await e.userChoice; } catch {} window.AUZ_INSTALL = null; draw(); } }, t('Install on this computer')));
    else box.append(h('div', { class: 'cap pv-cap pv-card-h' }, t('In Chrome or Edge: open the menu (three dots) and choose Install AUZsStyle, or press the install icon at the right end of the address bar.')));
  };
  document.addEventListener('auz:installable', draw);
  draw();
  return box;
}
// Offline Windows install only: /offline/lan-info (server/src/routes/offline.js) exists and answers once a licence
// is active; on the cloud it 404s/fails and this whole section quietly removes itself (same dormant-until-
// applicable pattern as waCard() below). Lets a phone on the same WiFi reach this computer to add product photos
// straight into the gallery -- no cloud, no app to install on the phone, same page the PC already runs.
function phoneUploadCard() {
  const host = h('div', { class: 'card grid pv-card pv-form' }, h('div', { class: 'spin', style: { color: 'var(--tint)', margin: '12px auto' } }));
  (async () => {
    let info;
    try { const r = await fetch('/offline/lan-info'); if (!r.ok) throw 0; info = await r.json(); } catch (e) { const sec = host.closest('.sec'); if (sec) sec.remove(); return; }
    const ip = (info.ips || [])[0];
    if (!ip || !info.port) { clear(host).append(h('p', { class: 'muted small' }, t('Could not find this computer\'s WiFi address. Make sure it is connected to the shop\'s WiFi (not just a wired/ethernet connection), then come back to this screen.'))); return; }
    const url = 'http://' + ip + ':' + info.port + '/';
    let img = null;
    try { const q = qrcode(0, 'M'); q.addData(url); q.make(); img = q.createDataURL(6, 2); } catch (e) { /* no QR library */ }
    clear(host).append(
      h('p', { class: 'muted small' }, t('Scan this with your phone\'s camera while it is on the same WiFi as this computer. It opens the same AUZsStyle you already use -- sign in once, then open a style and add photos straight from the phone\'s camera. No app to install, nothing leaves this computer.')),
      h('div', { style: { display: 'flex', justifyContent: 'center', padding: '10px' } }, img ? h('img', { src: img, alt: t('Scan to open AUZsStyle on your phone'), style: { width: '180px', height: '180px' } }) : h('div', { class: 'muted small' }, url)),
      h('div', { class: 'mono small', style: { textAlign: 'center' } }, url),
      (info.ips || []).length > 1 ? h('p', { class: 'muted small' }, t('This computer has more than one network address; if the QR code does not work, try typing the address by hand on the phone.')) : null);
  })();
  return host;
}
// Offline Windows install with the 'sync' licence add-on only: /licence/status (server/src/routes/licence.js)
// reports it; on the cloud, or without the add-on, this whole section quietly removes itself (same pattern as
// phoneUploadCard() above). Lets the owner give this shop's data a remote sign-in -- the Windows PC keeps being
// the one real copy (Cloud Sync Stage 1 already pushes its changes up), this just opens a window into it.
// Sets a new password for one remote login (needs this computer to be online). The person is signed out everywhere else.
function changeRemotePassword(email) {
  const pass = input({ type: 'password', value: '' }), again = input({ type: 'password', value: '' });
  sheet({ title: t('New password for') + ' ' + email, body: h('div', { class: 'grid pv-sheet pv-form' }, field(t('New password (8 or more characters)'), pass), field(t('Type it again'), again)),
    actions: [{ label: t('Save'), primary: true, onclick: async (close) => {
      if (pass.value.length < 8) { toast(t('Password must be at least 8 characters.'), { err: true }); return false; }
      if (pass.value !== again.value) { toast(t('The two passwords are not the same.'), { err: true }); return false; }
      try {
        const r = await fetch('/offline/cloud-sync-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pass.value }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || t('Could not change the password.'));
        close(); toast(t('Password changed'));
      } catch (e) { toast(e.message || t('Failed'), { err: true }); return false; }
    } }] });
}
function remoteAccessCard() {
  const host = h('div', { class: 'card grid pv-card pv-form' }, h('div', { class: 'spin', style: { color: 'var(--tint)', margin: '12px auto' } }));
  const ago = (iso) => { if (!iso) return t('never'); const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000); return m < 1 ? t('just now') : m < 60 ? m + ' ' + t('min ago') : Math.round(m / 60) + ' ' + t('hr ago'); };
  const roleLabel = { owner: t('Owner'), manager: t('Manager'), cashier: t('Cashier') };
  async function paint() {
    const lic = await (await fetch('/licence/status')).json();
    if (!lic.offline || !(lic.addons && lic.addons.sync) || (lic.state !== 'active' && lic.state !== 'grace')) { const sec = host.closest('.sec'); if (sec) sec.remove(); return; }
    let ss; try { ss = await (await fetch('/offline/sync-status')).json(); } catch (e) { ss = null; }
    const syncNowBtn = h('button', { class: 'btn sm', type: 'button', onclick: async (ev) => {
      ev.currentTarget.disabled = true; ev.currentTarget.textContent = t('Syncing…');
      try { await fetch('/offline/sync-now', { method: 'POST' }); } catch (e) { /* status banner below shows the error after repaint */ }
      paint();
    } }, t('Sync now'));
    const statusNode = ss && ss.available ? h('div', { class: 'grid pv-form', style: { gap: '6px' } },
      ss.lastError ? banner('warn', 'alert', t('Last sync tried') + ' ' + ago(ss.lastTriedAt) + ': ' + ss.lastError)
        : banner('ok', 'check', t('Last synced') + ' ' + ago(ss.lastOkAt) + (ss.pending ? ' · ' + ss.pending + ' ' + t('change(s) waiting to go up') : '')),
      syncNowBtn) : null;
    let logins = []; try { logins = (await (await fetch('/offline/cloud-sync-logins')).json()).logins || []; } catch (e) { /* treated as none yet */ }
    const listHost = h('div', { class: 'list pv-list' });
    const paintList = () => clear(listHost).append(...logins.map((l) => liRow({
      icon: 'user', title: l.email, sub: roleLabel[l.role] || l.role,
      right: h('div', { class: 'pv-actions', style: { display: 'flex', gap: '6px' } }, h('button', { class: 'btn sm', type: 'button', onclick: () => changeRemotePassword(l.email) }, icon('lock', 16), t('Password')), h('button', { class: 'btn sm danger', type: 'button', onclick: async (ev) => {
        if (!await confirmBox(t('Remove this login?'), l.email + ' ' + t('will no longer be able to sign in remotely.'), t('Remove'), true)) return;
        ev.currentTarget.disabled = true;
        try {
          const r = await fetch('/offline/cloud-sync-logins?email=' + encodeURIComponent(l.email), { method: 'DELETE' });
          const d = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(d.error || t('Could not remove that login.'));
          toast(d.removed === false ? t('That login was already removed.') : t('Login removed')); paint();
        } catch (e) { toast(e.message || t('Failed'), { err: true }); ev.currentTarget.disabled = false; }
      } }, icon('trash', 16))),
    })));
    paintList();
    const out = h('div', { class: 'muted small' });
    let formNode;
    if (!logins.length) {
      const email = input({ value: '', placeholder: 'you@email.com', mode: 'email' }), pass = input({ type: 'password', value: '' }), name = input({ value: '' });
      const go = h('button', { class: 'btn fill', type: 'button', onclick: async () => {
        go.disabled = true; out.textContent = '';
        try {
          const r = await fetch('/offline/cloud-sync-register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.value, password: pass.value, name: name.value }) });
          const d = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(d.error || t('Could not turn on remote access.'));
          toast(t('Remote access is on') + (d.url ? ' · ' + d.url : '')); paint();
        } catch (e) { out.textContent = e.message || t('Failed'); }
        go.disabled = false;
      } }, t('Turn on remote access'));
      formNode = h('div', { class: 'grid pv-form' },
        h('p', { class: 'muted small' }, t('Set an email and password for this shop\'s data in the cloud, so you (or anyone you trust) can check it from a phone or another computer anywhere, over the internet. This computer stays the one that actually runs the shop -- the cloud copy only follows along.')),
        field(t('Email'), email), field(t('Password'), pass), field(t('Your name (optional)'), name), out, go);
    } else {
      const email = input({ value: '', placeholder: 'you@email.com', mode: 'email' }), pass = input({ type: 'password', value: '' }), name = input({ value: '' }), role = selectEl([['cashier', t('Cashier')], ['manager', t('Manager')]], 'cashier');
      const go = h('button', { class: 'btn', type: 'button', onclick: async () => {
        go.disabled = true; out.textContent = '';
        try {
          const r = await fetch('/offline/cloud-sync-logins', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.value, password: pass.value, name: name.value, role: role.value }) });
          const d = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(d.error || t('Could not add that login.'));
          toast(d.already ? t('That login already has access') : t('Login added')); paint();
        } catch (e) { out.textContent = e.message || t('Failed'); }
        go.disabled = false;
      } }, t('Add a login'));
      formNode = h('div', { class: 'grid pv-form' },
        h('p', { class: 'muted small' }, t('Add another email and password -- for staff or anyone else who should also be able to check this shop remotely. Each gets their own login; remove one any time with no effect on the others.')),
        field(t('Email'), email), field(t('Password'), pass), field(t('Name (optional)'), name), field(t('Role'), role), out, go);
    }
    clear(host).append(statusNode, listHost.children.length ? h('div', { class: 'cap pv-cap pv-card-h' }, t('Who has remote access')) : null, listHost, formNode);
  }
  paint().catch(() => { const sec = host.closest('.sec'); if (sec) sec.remove(); });
  return host;
}
// New Look: keep the original DOM controls (including draft values and listeners) in stable groups.
let NL_SETTINGS_TAB='shop';
function nlSettingsLayout(v, grid, save, st) {
  grid.classList.add('nl-settings-layout');
  const config=[['shop',t('General'),'gear'],['sell',t('Selling & billing'),'receipt'],['books',t('Books & more'),'book']];
  const panels=new Map(config.map(([id])=>[id,h('div',{class:'nl-settings-panel','data-settings-panel':id,role:'tabpanel',id:'nl-settings-'+id,'aria-labelledby':'nl-settings-tab-'+id})]));
  const cols=new Map(config.map(([id])=>[id,[h('div',{class:'nl-settings-col'}),h('div',{class:'nl-settings-col'})]]));
  // A section stays intact so async cards can still remove their closest .sec.
  [...grid.children].forEach(node=>{
    if(node===save)return;
    const id=node.dataset.settingsGroup||'books', col=node.dataset.settingsCol==='1'?1:0;
    cols.get(id)[col].append(node);
  });
  const shop=cols.get('shop')[0], prefs=cols.get('shop')[1];
  const name=st.shopName||t('Shop');
  const profile=h('header',{class:'nl-settings-profile'},h('span',{class:'nl-settings-avatar','aria-hidden':'true'},st.logoUrl?h('img',{src:st.logoUrl,alt:''}):name.slice(0,1).toUpperCase()),
    h('div',{class:'nl-settings-identity'},h('h2',null,name),h('p',null,[st.address,st.phone].filter(Boolean).join(' · '))),st.gstin?h('span',{class:'nl-settings-gstin'},'GSTIN '+st.gstin):null);
  // Device preferences use the same working theme and language handlers as the More drawer.
  const language=seg([['en','English'],['hi','हिंदी']],S_LANG,async (next)=>{
    if(next===S_LANG)return;
    if(!await confirmBox(t('Change language?'),t('Save settings first if you have made changes. Unsaved changes will be lost.'),t('Change language'))){
      language.querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.v===S_LANG)));return;
    }
    setLang(next);buildShell();route_();
  },{full:true,label:t('Language')});
  const appearance=section(t('Appearance'),h('div',{class:'card grid pv-card pv-form'},seg([['system',t('Auto')],['light',t('Light')],['dark',t('Dark')]],auzThemeGet(),(mode,el)=>auzTheme(mode,el),{full:true,label:t('Appearance')}),h('div',{class:'nl-settings-label'},t('Language')),language));
  prefs.prepend(appearance,section(t('Notifications'),h('div',{class:'list pv-list'},liRow({icon:'bell',title:t('Notifications'),sub:t('View shop alerts'),chevron:true,onclick:()=>notesSheet()}))));
  const tabs=h('div',{class:'seg nl-set',role:'tablist','aria-label':t('Settings')});
  let current=config.some(([id])=>id===NL_SETTINGS_TAB)?NL_SETTINGS_TAB:'shop';
  function paint(id, focus=false) {
    current=id;NL_SETTINGS_TAB=id;
    tabs.querySelectorAll('button').forEach(b=>{
      const on=b.dataset.v===id;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;
      if(on&&focus)b.focus({preventScroll:true});
    });
    panels.forEach((panel,key)=>{panel.hidden=key!==id;});
    profile.hidden=id!=='shop';
  }
  config.forEach(([id,label,ic],i)=>tabs.append(h('button',{type:'button',role:'tab',id:'nl-settings-tab-'+id,'data-v':id,'aria-controls':'nl-settings-'+id,
    onclick:()=>{paint(id);const main=document.getElementById('main');if(main)main.scrollTop=0;},
    onkeydown:e=>{const n=e.key==='ArrowRight'?(i+1)%config.length:e.key==='ArrowLeft'?(i+config.length-1)%config.length:e.key==='Home'?0:e.key==='End'?config.length-1:-1;if(n>=0){e.preventDefault();paint(config[n][0],true);}}},
    h('span',{class:'nl-ti'},icon(ic,16)),label)));
  for(const [id] of config) panels.get(id).append(...cols.get(id));
  save.classList.add('nl-settings-save');
  // One Save button for all three panels. Never recreate inputs or change RPC payloads.
  clear(grid).append(profile,...panels.values(),h('div',{class:'nl-settings-savebar'},save));
  v.root.append(tabs,grid);paint(current);
}
function nlSettingSection(group,col,title,...kids) {
  const node=section(title,...kids);node.dataset.settingsGroup=group;node.dataset.settingsCol=String(col);return node;
}
page('settings', {
  title: 'Settings', perm: 'sty_manage',
  async render(v) {
    v.header({ title: t('Settings') });
    const st = S.ctx.settings;
    const feat = (st.features && typeof st.features === 'object') ? st.features : {};
    // Multiple UPI accounts (switchable at billing, p-sell.js): feat.upiAccounts is the list; feat.upiId/upiName
    // (the single-account fields this used to be) are kept in sync with whichever account is active, purely so
    // anything still reading those two directly (the online store toggle in p-store.js, this page's own old
    // data) keeps working without its own migration -- a tenant that never had more than one UPI id just sees
    // that same id as its only, active account.
    let upiAccounts = Array.isArray(feat.upiAccounts) && feat.upiAccounts.length ? feat.upiAccounts.map((a) => ({ ...a })) :
      (feat.upiId ? [{ id: uid(), label: t('Default'), upiId: feat.upiId, upiName: feat.upiName || '' }] : []);
    let activeUpiId = feat.activeUpiAccountId && upiAccounts.some((a) => a.id === feat.activeUpiAccountId) ? feat.activeUpiAccountId : (upiAccounts[0] && upiAccounts[0].id) || null;
    const upiHost = h('div', { class: 'list pv-list' });
    const paintUpi = () => clear(upiHost).append(upiAccounts.length ? null : h('p', { class: 'muted small' }, t('Add a UPI id to show a QR at billing.')),
      ...upiAccounts.map((a) => liRow({
        icon: 'wallet', title: a.label || a.upiId, sub: a.upiId + (a.id === activeUpiId ? ' · ' + t('Default') : ''),
        onclick: () => upiForm(a),
        right: h('div', { class: 'row pv-actions', style: { gap: '4px' } },
          a.id !== activeUpiId ? h('button', { class: 'btn sm', type: 'button', onclick: (ev) => { ev.stopPropagation(); activeUpiId = a.id; paintUpi(); } }, t('Make default')) : null,
          h('button', { class: 'btn sm danger', type: 'button', onclick: (ev) => { ev.stopPropagation(); upiAccounts = upiAccounts.filter((x) => x.id !== a.id); if (activeUpiId === a.id) activeUpiId = (upiAccounts[0] && upiAccounts[0].id) || null; paintUpi(); } }, icon('trash', 16))),
      })));
    function upiForm(a) {
      const label = input({ value: a ? a.label || '' : '', placeholder: t('e.g. Main counter, Store 2') }), id = input({ value: a ? a.upiId || '' : '', placeholder: 'name@bank', mode: 'email' }), name = input({ value: a ? a.upiName || '' : '', placeholder: t('Name shown to the customer') });
      sheet({ title: a ? t('Edit UPI account') : t('Add UPI account'), body: h('div', { class: 'grid pv-sheet pv-form' }, field(t('Label (for your own reference)'), label), field(t('UPI id'), id), field(t('Shown as'), name)),
        actions: [{ label: t('Save'), primary: true, onclick: (close) => {
          const v = id.value.trim(); if (!/^[\w.\-]{2,}@[\w.\-]{2,}$/.test(v)) { toast(t('That UPI id does not look right. It looks like name@bank.'), { err: true }); return false; }
          if (a) { a.label = label.value.trim(); a.upiId = v; a.upiName = name.value.trim(); }
          else { const na = { id: uid(), label: label.value.trim(), upiId: v, upiName: name.value.trim() }; upiAccounts.push(na); if (!activeUpiId) activeUpiId = na.id; }
          paintUpi(); close();
        } }] });
    }
    paintUpi();
    const F = {
      shopName: input({ value: st.shopName || '' }), address: input({ value: st.address || '' }), phone: input({ value: st.phone || '', mode: 'tel' }), gstin: input({ value: st.gstin || '' }), billFooter: input({ value: st.billFooter || '', placeholder: 'Thank you, visit again' }), billPrefix: input({ value: st.billPrefix || 'AS', max: 6 }),
      maxDiscountPct: input({ type: 'number', mode: 'decimal', value: st.maxDiscountPct }), returnDays: input({ type: 'number', mode: 'numeric', value: st.returnDays }),
      defaultTaxPct: input({ type: 'number', mode: 'decimal', value: st.defaultTaxPct }), loyaltyEarnPct: input({ type: 'number', mode: 'decimal', value: st.loyaltyEarnPct }), loyaltyPointValue: input({ type: 'number', mode: 'decimal', value: st.loyaltyPointValue }),
      leadDays: input({ type: 'number', mode: 'numeric', value: st.leadDays }), coverDays: input({ type: 'number', mode: 'numeric', value: st.coverDays }), slowDays: input({ type: 'number', mode: 'numeric', value: st.slowDays }),
    };
    const sw = (key, label, hint) => { const c = h('input', { type: 'checkbox', checked: !!st[key], onchange: () => { st[key] = c.checked; } }); return h('label', { class: 'swrow pv-row' }, h('div', { class: 'grow' }, h('div', null, label), hint ? h('div', { class: 'muted small' }, hint) : null), c); };
    // shop logo: becomes the home-screen icon (the picture is centred on a tile) and is kept on the shop's own bills later
    let logoUrl = st.logoUrl || '';
    const logoImg = h('div', { class: 'logo-prev pv-card pv-preview' }), logoBtns = h('div', { class: 'row pv-actions', style: { gap: '8px' } });
    const paintLogo = () => {
      clear(logoImg).append(logoUrl ? h('img', { src: logoUrl, alt: '' }) : icon('shirt', 26));
      const file = h('input', { type: 'file', accept: 'image/*', class: 'hidden', onchange: async (e) => { const f = e.target.files[0]; if (!f) return; try { logoUrl = await uploadPhoto(f); paintLogo(); toast(t('Logo ready, press Save settings')); } catch (er) { fail(er); } } });
      clear(logoBtns).append(file, h('button', { class: 'btn sm', type: 'button', onclick: () => file.click() }, icon('camera', 16), logoUrl ? t('Change logo') : t('Upload logo')), logoUrl ? h('button', { class: 'btn sm danger', type: 'button', onclick: () => { logoUrl = ''; paintLogo(); } }, t('Remove')) : null);
    };
    // separate home-screen icon: used exactly as uploaded, edge to edge (a square picture, 512 x 512 is ideal)
    let appIcon = feat.appIcon || '';
    const iconImg = h('div', { class: 'logo-prev pv-card pv-preview' }), iconBtns = h('div', { class: 'row pv-actions', style: { gap: '8px' } });
    const paintIcon = () => {
      clear(iconImg).append(appIcon ? h('img', { src: appIcon, alt: '', style: { objectFit: 'cover' } }) : icon('shirt', 26));
      const file = h('input', { type: 'file', accept: 'image/*', class: 'hidden', onchange: async (e) => { const f = e.target.files[0]; if (!f) return; try { appIcon = await uploadPhoto(f); paintIcon(); toast(t('Icon ready, press Save settings')); } catch (er) { fail(er); } } });
      clear(iconBtns).append(file, h('button', { class: 'btn sm', type: 'button', onclick: () => file.click() }, icon('camera', 16), appIcon ? t('Change app icon') : t('Upload app icon')), appIcon ? h('button', { class: 'btn sm danger', type: 'button', onclick: () => { appIcon = ''; paintIcon(); } }, t('Remove')) : null);
    };
    paintIcon();
    const waCard = () => {
      const host = h('div', { class: 'card grid pv-card pv-form' }, h('div', { class: 'spin', style: { color: 'var(--tint)', margin: '12px auto' } }));
      const EV = [['invoice_link', t('Bill link after every bill')], ['birthday_greeting', t('Birthday wishes')], ['anniversary_greeting', t('Anniversary wishes')], ['style_winback', t('We miss you (not back in 60 days)')]];
      (async () => {
        let w; try { w = await api('wa_my_status'); } catch (e) { clear(host).append(h('p', { class: 'muted small' }, t('Only the owner or manager can change WhatsApp settings.'))); return; }
        const on = h('input', { type: 'checkbox', checked: !!w.enabled && w.automation_allowed, disabled: !w.automation_allowed }), ev = {};
        const rows = EV.map(([k, l]) => { const c = h('input', { type: 'checkbox', checked: (w.events || {})[k] !== false, disabled: !w.automation_allowed }); ev[k] = c; return h('label', { class: 'swrow pv-row' }, h('div', { class: 'grow' }, l), c); });
        clear(host).append(
          w.automation_allowed ? null : banner('warn', 'alert', t('Ask AUZslab to approve WhatsApp automation for your business first. Until then this switch does nothing.')),
          w.allow_platform ? banner('ok', 'check', t('AUZslab has allowed this shop to send from the AUZslab WhatsApp number.')) : banner('warn', 'alert', t('Ask AUZslab to allow this shop first. Until then nothing is sent.')),
          h('label', { class: 'swrow pv-row' }, h('div', { class: 'grow' }, h('b', null, t('Send messages automatically')), h('div', { class: 'muted small' }, t('Needs both: AUZslab allowing the shop, and this switch.'))), on), ...rows,
          h('p', { class: 'muted small' }, t('Messages go only to customers who have a phone number and have not turned messages off.')),
          h('button', { class: 'btn', type: 'button', disabled: !w.automation_allowed, onclick: async () => { try { const evs = {}; EV.forEach(([k]) => { evs[k] = ev[k].checked; }); await api('wa_save_settings', { p: { enabled: on.checked, events: evs } }); toast(t('Saved')); } catch (e) { fail(e); } } }, t('Save WhatsApp settings')));
      })();
      return host;
    };
    const billTplSel = selectEl(RECEIPT_TEMPLATES.map((d) => [d.id, d.name]), receiptTemplateId());
    const billPrev = h('div', { class: 'tagprev pv-card pv-preview' });
    const paintBillPrev = () => { const sample = { number: 'AS-0001', at: Date.now(), lines: [{ name: 'Classic Shirt', colour: 'Blue', size: 'M', qty: 1, price: 999, net: 999, tax: 47.5 }], subtotal: 999, discount: 0, tax: 47.5, rounding: 0, total: 999, payments: [{ mode: 'cash', amount: 999 }], balance: 0 }; clear(billPrev).append(receiptNode(sample, billTplSel.value)); };
    billTplSel.onchange = paintBillPrev; paintBillPrev();
    const slabs = Array.isArray(st.taxSlabs) ? st.taxSlabs : [];
    const s1 = input({ type: 'number', mode: 'decimal', value: slabs[0] ? slabs[0].upto : '', placeholder: '2500' }), r1 = input({ type: 'number', mode: 'decimal', value: slabs[0] ? slabs[0].rate : '', placeholder: '5' }), r2_ = input({ type: 'number', mode: 'decimal', value: slabs[1] ? slabs[1].rate : '', placeholder: '18' });
    const brHost = h('div', { class: 'list pv-list' });
    const paintBr = () => clear(brHost).append(...(S.ctx.branches || []).map((b) => liRow({ icon: 'building', title: b.name, sub: (b.kind === 'warehouse' ? t('Warehouse') : t('Shop')) + (b.isMain ? ' · ' + t('Main') : ''), chevron: true, onclick: () => branchForm(b) })));
    function branchForm(b) {
      const nm = input({ value: b ? b.name : '' }), kd = selectEl([['shop', t('Shop')], ['warehouse', t('Warehouse')]], b ? b.kind : 'shop'), ad = input({ value: b ? b.address || '' : '' });
      sheet({ title: b ? t('Edit branch') : t('New branch'), body: h('div', { class: 'grid pv-sheet pv-form' }, field(t('Name'), nm), field(t('Type'), kd), field(t('Address'), ad)), actions: [{ label: t('Save'), primary: true, onclick: async (close) => { S.ctx = await api('sty_save_branch', { p: { id: b && b.id, newId: b ? undefined : uid(), name: nm.value, kind: kd.value, address: ad.value } }); close(); location.reload(); } }] });
    }
    paintBr();
    const fyMonth = selectEl([[1, t('January')], [4, t('April')], [7, t('July')], [10, t('October')]], st.fyStartMonth || 4);
    const fyHost = h('div', { class: 'list pv-list' });
    async function closeYear(f) {
      if (!await confirmBox(t('Close this financial year?'), t('Bills dated inside') + ' ' + f.label + ' ' + t('cannot be added after this.'), t('Close year'), true)) return;
      try { S.ctx = await api('sty_close_fy', { p_fy: f.id }); toast(t('Financial year closed')); paintFy(); } catch (e) { fail(e); }
    }
    function fyForm() {
      const last = (S.ctx.fys || [])[0];
      const start = input({ type: 'date', value: last ? new Date(new Date(last.endDate).getTime() + 86400000).toISOString().slice(0, 10) : '' });
      const end = input({ type: 'date', value: '' });
      sheet({ title: t('Add financial year'), body: h('div', { class: 'grid pv-sheet pv-form' }, field(t('Starts'), start), field(t('Ends'), end)),
        actions: [{ label: t('Save'), primary: true, onclick: async (close) => {
          if (!start.value || !end.value) { toast(t('Enter both dates'), { err: true }); return false; }
          try { S.ctx = await api('sty_save_fy', { p: { startDate: start.value, endDate: end.value } }); } catch (e) { fail(e); return false; }
          close(); toast(t('Saved')); paintFy();
        } }] });
    }
    const paintFy = () => clear(fyHost).append(...(S.ctx.fys || []).length ? S.ctx.fys.map((f) => liRow({ icon: 'calendar', title: f.label, sub: fmtDay(f.startDate) + ' – ' + fmtDay(f.endDate), value: f.status === 'open' ? t('Open') : t('Closed'), chevron: f.status === 'open', onclick: f.status === 'open' ? () => closeYear(f) : null })) : [empty('calendar', t('No financial years yet'), t('One is created automatically the first time you bill.'))]);
    paintFy();
    const dc = input({ type: 'date', value: st.dayCloseDate ? String(st.dayCloseDate).slice(0, 10) : '' });
    const save = h('button', { class: 'btn fill wide', type: 'button', onclick: async (ev) => {
      const saveButton=ev.currentTarget; saveButton.disabled = true;
      try {
        const sl = []; if (N(s1.value) && N(r1.value) >= 0) sl.push({ upto: N(s1.value), rate: N(r1.value) }); if (r2_.value !== '') sl.push({ rate: N(r2_.value) });
        const activeAcc = upiAccounts.find((a) => a.id === activeUpiId) || upiAccounts[0];
        const p = { features: Object.assign({}, feat, { upiAccounts, activeUpiAccountId: activeAcc ? activeAcc.id : null, upiId: activeAcc ? activeAcc.upiId : '', upiName: activeAcc ? activeAcc.upiName : '', appIcon, receiptTemplate: billTplSel.value }), logoUrl, shopName: F.shopName.value, address: F.address.value, phone: F.phone.value, gstin: F.gstin.value, billFooter: F.billFooter.value, billPrefix: F.billPrefix.value, fyStartMonth: N(fyMonth.value), maxDiscountPct: N(F.maxDiscountPct.value), returnDays: Math.round(N(F.returnDays.value)),
          defaultTaxPct: N(F.defaultTaxPct.value), loyaltyEarnPct: N(F.loyaltyEarnPct.value), loyaltyPointValue: N(F.loyaltyPointValue.value), leadDays: Math.round(N(F.leadDays.value)), coverDays: Math.round(N(F.coverDays.value)), slowDays: Math.round(N(F.slowDays.value)),
          allowNegativeStock: st.allowNegativeStock, roundOff: st.roundOff, requireCustomerPhone: st.requireCustomerPhone, staffSeeCost: st.staffSeeCost, allowReturnRequests: st.allowReturnRequests, priceIncludesTax: st.priceIncludesTax, taxSlabs: sl };
        S.ctx = await api('sty_save_settings', { p }); S.perms = S.ctx.perms; toast(t('Saved')); setTimeout(() => location.reload(), 350);
      } catch (e) { fail(e); } finally { if(window.nlOn&&window.nlOn())saveButton.disabled=false;else ev.currentTarget && (ev.currentTarget.disabled = false); }
    } }, t('Save settings'));
    function resetDataSheet(shopName) {
      const i = input({ placeholder: shopName });
      sheet({ title: t('Reset all data?'), body: h('div', { class: 'grid pv-sheet pv-form' },
        banner('warn', 'alert', t('This cannot be undone. Every product, bill, purchase, customer, supplier, payment, quotation, hold and expense is deleted for good.')),
        field(t('Type') + ' "' + shopName + '" ' + t('to confirm'), i)),
        actions: [{ label: t('Delete everything, permanently'), danger: true, onclick: async (close) => {
          if (i.value.trim().toLowerCase() !== shopName.trim().toLowerCase()) { toast(t('Type the shop name exactly to confirm'), { err: true }); return false; }
          try { await api('sty_reset_data', { p_confirm_name: i.value }); } catch (e) { return fail(e); }
          close(); toast(t('All data has been reset')); setTimeout(() => location.reload(), 500);
        } }] });
    }
    const isNl=!!(window.nlOn&&window.nlOn());
    const makeSection=isNl?nlSettingSection:(_group,_col,...args)=>section(...args);
    const settingsGrid = h('div', { class: 'grid setg pv-page' },
      makeSection('shop',0,t('Shop'), h('div', { class: 'card grid pv-card pv-form' }, h('div', { class: 'logo-row pv-row' }, logoImg, h('div', { class: 'grow' }, h('div', { class: 'cap pv-cap pv-card-h' }, t('Shop logo') + ' · ' + t('used for the home-screen icon')), logoBtns)), h('div', { class: 'logo-row pv-row' }, iconImg, h('div', { class: 'grow' }, h('div', { class: 'cap pv-cap pv-card-h' }, t('App icon (home screen)') + ' · ' + t('fills the whole icon')), iconBtns)), field(t('Shop name'), F.shopName), field(t('Address'), F.address), h('div', { class: 'two pv-two' }, field(t('Phone'), F.phone), field('GSTIN', F.gstin)), h('div', { class: 'two pv-two' }, field(t('Bill prefix'), F.billPrefix), field(t('Bill footer'), F.billFooter)))),
      makeSection('sell',0,t('Bill template'), h('div', { class: 'card grid pv-card pv-form' }, h('div', { class: 'muted small' }, t('Switch the look of every printed/shared bill. Turn it on here -- nothing else to install.')), field(t('Design'), billTplSel), isNl ? h('div',{class:'nl-settings-label'},t('Sample receipt preview')) : null, billPrev)),
      makeSection('sell',0,t('Custom bill design'), hwBillCard()),
      makeSection('sell',1,t('Pay by UPI'), h('div', { class: 'card grid pv-card pv-form' }, h('div', { class: 'muted small' }, t('Add one or more UPI ids. At billing, the cashier can switch between them before showing the QR.')), upiHost, h('button', { class: 'btn', type: 'button', onclick: () => upiForm() }, icon('plus', 16), t('Add UPI account')))),
      makeSection('shop',0,t('Customer-facing screen'), h('div', { class: 'card grid pv-card pv-form' },
        h('div', { class: 'muted small' }, t('If you have a second screen (USB or HDMI) pointed at the customer, this shows them the UPI QR automatically while you bill -- no turning your own screen around. Open it once, drag the window onto that screen, and leave it there; it updates on its own from now on.')),
        h('button', { class: 'btn fill', type: 'button', onclick: openCustomerDisplay }, icon('monitor', 16), t('Open customer display')),
        usbDisplaySupported() ? h('div', { class: 'grid pv-form', style: { marginTop: '4px' } },
          h('div', { class: 'muted small' }, t('Or, a small USB customer-display unit (plugged into this computer) -- connect it once below; it then shows the QR automatically from now on, with no further setup.')),
          h('button', { class: 'btn', type: 'button', onclick: async (ev) => {
            // ev.currentTarget is only valid for the synchronous part of event dispatch --
            // the browser nulls it out once this handler yields at an await (real crash,
            // caught by Sentry: "Cannot set properties of null" trying to re-enable it after
            // the connect finished). Capture the element itself first, use that from here on.
            const btn = ev.currentTarget; btn.disabled = true;
            await usbDisplayConnect();
            btn.disabled = false; v.refresh();
          } }, icon('monitor', 16), usbDisplayConnected() ? t('Reconnect USB display') : t('Connect USB display')),
          h('a', { class: 'btn', href: '/flash-display.html', target: '_blank', rel: 'noopener', style: { marginLeft: '8px' } }, t('Setting up a brand-new display?')),
          !usbDisplayConnected() ? null : (() => {
            const wSsid = input({ placeholder: t('WiFi name (SSID)') });
            const wPass = input({ type: 'password', placeholder: t('WiFi password') });
            return h('div', { class: 'grid pv-form', style: { marginTop: '8px', borderTop: '1px solid var(--sep2, rgba(0,0,0,.1))', paddingTop: '8px' } },
              h('div', { class: 'muted small' }, t('So the screen can fetch its own future updates by itself -- this never touches billing, which always stays on this USB cable.')),
              h('div', { class: 'two pv-two' }, field(t('WiFi name'), wSsid), field(t('WiFi password'), wPass)),
              h('div', { class: 'pv-actions', style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
                h('button', { class: 'btn', type: 'button', onclick: async (ev) => {
                  const btn = ev.currentTarget; btn.disabled = true;
                  const ok = await usbDisplaySetWifi(wSsid.value.trim(), wPass.value);
                  btn.disabled = false;
                  toast(ok ? t('Saved -- the screen will try to connect now') : t('Could not reach the display'), { err: !ok });
                } }, t('Save WiFi')),
                h('button', { class: 'btn', type: 'button', onclick: async (ev) => {
                  const btn = ev.currentTarget; btn.disabled = true;
                  const s = await usbDisplayStatus();
                  btn.disabled = false;
                  toast(!s ? t('No reply from the display') : (s.wifi ? t('Connected') + ' (' + s.ip + ')' : t('Not connected to WiFi')) + ' -- ' + t('firmware') + ' v' + (s.fw ?? '?'));
                } }, t('Check status'))));
          })())
          : h('div', { class: 'muted small' }, t('A plug-in USB customer-display unit needs Chrome or Edge, on a computer or Android phone -- not available in this browser.')))),
      makeSection('shop',1,t('Pictures'), h('div', { class: 'card grid pv-card pv-form' }, h('div', { class: 'mut small' }, t('New pictures are shrunk automatically. Press this once to shrink the old, heavy ones so they load fast on every phone.')), (() => { const out = h('div', { class: 'mut small' }); const b = h('button', { class: 'btn', type: 'button', onclick: async () => { b.disabled = true; try { const r = await lightenPictures((d, n) => { out.textContent = d + ' / ' + n; }); out.textContent = r.changed + ' ' + t('styles lightened') + ' · ' + r.savedKb + ' KB ' + t('saved') + (r.failed ? ' · ' + r.failed + ' ' + t('could not be read') : ''); } catch (e) { toast(e.message || t('Failed'), { err: true }); } b.disabled = false; } }, icon('camera', 16), t('Make old pictures lighter')); return h('div', { class: 'grid pv-form' }, b, out); })())),
      makeSection('shop',0,t('Overview PIN'), overviewPinCard()),
      can('sty_manage') ? makeSection('sell',0,t('Approval PIN'), approvalCard(feat)) : null,
      makeSection('sell',0,t('Selling rules'), h('div', { class: 'card grid pv-card pv-form' }, h('div', { class: 'two pv-two' }, field(t('Staff can give discount up to') + ' %', F.maxDiscountPct), field(t('Returns allowed for (days)'), F.returnDays)),
        sw('allowNegativeStock', t('Allow selling with no stock'), t('Useful while stock is not entered yet')), sw('roundOff', t('Round bills to the nearest rupee')), sw('requireCustomerPhone', t('Ask for the customer phone on every bill')), sw('staffSeeCost', t('Let staff see purchase cost and profit')),
        sw('allowReturnRequests', t('Let customers request a return or exchange online'), t('A button appears on their bill link while it is inside the returns window above. You still verify it in the shop before anything is taken back.')))),
      makeSection('sell',0,t('Tax (GST)'), h('div', { class: 'card grid pv-card pv-form' }, sw('priceIncludesTax', t('Prices already include tax')), field(t('Default tax %'), F.defaultTaxPct),
        h('div', { class: 'cap pv-cap pv-card-h' }, t('Clothing and footwear slabs. Ask your accountant, rates change.')), h('div', { class: 'three pv-grid' }, field(t('Up to price ₹'), s1), field(t('Tax % up to there'), r1), field(t('Tax % above'), r2_)))),
      makeSection('sell',0,t('Loyalty'), h('div', { class: 'card grid two pv-card pv-form pv-two' }, field(t('Points earned (% of bill)'), F.loyaltyEarnPct), field(t('1 point is worth ₹'), F.loyaltyPointValue))),
      makeSection('sell',1,t('Analytics tuning'), h('div', { class: 'card grid pv-card pv-form' }, h('div', { class: 'three pv-grid' }, field(t('Supplier delivery (days)'), F.leadDays), field(t('Reorder should cover (days)'), F.coverDays), field(t('Slow if unsold (days)'), F.slowDays)))),
      save,
      makeSection('books',0,t('Branches and warehouses'), h('div', { class: 'pv-card pv-form' }, brHost, h('button', { class: 'btn', type: 'button', onclick: () => branchForm(null) }, icon('plus', 18), t('New branch')))),
      makeSection('books',0,t('Day close'), h('div', { class: 'card grid pv-card pv-form' }, h('p', { class: 'muted small' }, t('Closing a day stops anyone adding or changing bills on or before that date.')), field(t('Closed up to'), dc),
        h('button', { class: 'btn', type: 'button', onclick: async () => { if (!dc.value) return; if (!await confirmBox(t('Close the books?'), t('Bills on or before') + ' ' + dc.value + ' ' + t('cannot be changed after this.'), t('Close day'), true)) return; S.ctx = await api('sty_day_close', { p_date: dc.value }); toast(t('Day closed')); } }, t('Close day')))),
      makeSection('books',0,t('Financial years'), h('div', { class: 'card grid pv-card pv-form' },
        h('p', { class: 'muted small' }, t('Bill numbers restart each financial year, like') + ' PREFIX/2026-27/00001. ' + t('A new one is created automatically the first time you bill into it; close one here once it is fully done.')),
        field(t('Financial year starts in'), fyMonth)),
        h('div', { class: 'pv-card pv-form' }, fyHost, h('button', { class: 'btn', type: 'button', onclick: fyForm }, icon('plus', 18), t('Add financial year')))),
      makeSection('books',1,t('Backup'), h('div', { class: 'card grid pv-card pv-form' },
        h('p', { class: 'muted small' }, t('Download everything -- your inventory, customers and bills -- as one Excel file you can open directly in Excel or Google Sheets. It is a real spreadsheet, not a code file; keep a copy somewhere safe (a pendrive, email, cloud drive).')),
        (() => { const out = h('div', { class: 'muted small' }); const b = h('button', { class: 'btn fill', type: 'button', onclick: async () => { b.disabled = true; out.textContent = t('Preparing…'); try { await backupExcel(); out.textContent = t('Downloaded'); } catch (e) { out.textContent = ''; fail(e); } b.disabled = false; } }, icon('download', 18), t('Download Excel backup')); return h('div', { class: 'grid pv-form' }, b, out); })())),
      makeSection('books',1,t('Danger zone'), h('div', { class: 'card grid pv-card pv-form' },
        h('p', { class: 'muted small' }, t('Permanently deletes every product, bill, purchase, customer, supplier, payment, quotation, hold and expense -- for good, with no undo. Your shop settings, branding, branches, staff logins and uploaded photos are kept, so the shop is ready to use again right after. Download a backup first if you might want this data later.')),
        h('button', { class: 'btn danger', type: 'button', onclick: () => resetDataSheet(st.shopName || '') }, icon('trash', 18), t('Reset all data')))),
      makeSection('shop',1,t('Add photos from your phone'), phoneUploadCard()),
      makeSection('shop',1,t('Remote access'), remoteAccessCard()),
      makeSection('books',1,t('Licence'), licenceCard()),
      makeSection('shop',1,t('Install on this computer'), installCard()),
      makeSection('sell',1,t('WhatsApp messages'), waCard()),
      makeSection('books',1,t('Health check'), h('div', { class: 'card grid pv-card pv-form' }, h('p', { class: 'muted small' }, t('Checks that bill totals, stock and returns all agree.')), h('div', { id: 'hc' }),
        h('button', { class: 'btn', type: 'button', onclick: async () => { const r = await api('sty_integrity_check'); const el = $('#hc'); clear(el).append(r.ok ? banner('ok', 'check', t('Everything agrees')) : banner('warn', 'alert', r.problems.map((p) => p.check + ' (' + p.count + ')').join('; '))); } }, t('Run check')),
        h('button', { class: 'btn', type: 'button', onclick: async () => { await api('sty_load_sample'); S.catAt = 0; toast(t('Sample added')); } }, t('Add sample styles')))),
    );
    if(isNl)nlSettingsLayout(v,settingsGrid,save,st);else v.root.append(settingsGrid);
  },
});
