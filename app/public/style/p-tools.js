/* AUZsStyle Tools page (new look): one place for data import/export, alerts, guides, printers and device settings.
   It only opens things that already exist elsewhere in the app. */
page('tools', {
  title: 'Tools', icon: 'gear',
  async render(v) {
    v.header({ title: t('Tools') });
    const isNl=!!(window.nlOn&&window.nlOn());
    const row = (ic, title, sub, run, tone) => isNl?
      h('button',{class:'nl-tool-card pv-plain',type:'button',onclick:run},h('span',{class:'nl-tool-icon'},icon(ic,21)),h('span',{class:'nl-tool-copy'},h('b',null,t(title)),sub?h('small',null,t(sub)):null)):
      liRow({ icon: ic, tone: tone || 'gray', title: t(title), onclick: run });
    const keys = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: '?', bubbles: true }));
    const grp = (title, rows) => rows.filter(Boolean).length ? section(t(title), h('div', { class: isNl?'nl-tool-grid':'list pv-list' }, rows.filter(Boolean))) : null;
    v.root.append(h('div', { class: 'grid pv-page'+(isNl?' nl-tools-page':'') },
      grp('Excel and your data', [
        can('sty_manage') ? row('download', 'Export stock to Excel', 'Every style, size and price', () => exportInventoryExcel(), 'blue') : null,
        can('sty_stock') ? row('upload', 'Import stock from Excel', 'Add or update styles from a sheet', () => importInventorySheet(() => {}), 'blue') : null,
        can('sty_manage') ? row('tag', 'Price lists', 'Special prices for chosen customers', () => priceListsSheet(), 'blue') : null,
        can('sty_stock') ? row('clock', 'Batches and expiry', 'Batch numbers and what expires soon', () => batchesSheet(), 'blue') : null,
        can('sty_stock') ? row('upload', 'Add new styles from Excel', 'One row per colour and size', () => importNewStyles(() => {}), 'blue') : null,
        can('sty_manage') ? row('upload', 'Add customers from Excel', 'Name, phone, GSTIN, address', () => importParties('customer'), 'blue') : null,
        can('sty_purchase') ? row('upload', 'Add suppliers from Excel', 'Name, phone, GSTIN, address', () => importParties('supplier'), 'blue') : null,
        S.user.role === 'owner' ? row('download', 'Backup, export or clear data', 'Owner only', () => auzMyData(sb)) : null]),
      grp('Messages and alerts', [
        can('sty_manage') ? row('phone', 'WhatsApp messages', 'Bill links and greetings. Set up in Settings', () => go('settings')) : null,
        row('bell', 'Alerts', 'Things that need you', () => notesSheet()),
        window.nlOn && window.nlOn() ? row('swap', 'Switch to the classic look', 'The older screens. You can come back to the new look any time', () => window.nlSet(false)) : null,
        can('sty_manage') ? row('bolt', 'AI connector', 'Ask questions or connect an AI app', () => go('ai')) : null]),
      grp('Guides', [
        row('book', 'User manual', 'Works offline, no internet needed', () => manualSheet()),
        row('code', 'Keyboard shortcuts', 'For a PC with a keyboard or scanner', keys),
        row('info', 'Help and report a problem', '', () => auzHelp.open(sb))]),
      grp('This device', [
        isNl ? row('search','Search everything','Products, bills, customers and suppliers',()=>globalSearchSheet()) : null,
        isNl && can('sty_manage') ? row('monitor','Customer display','Show the bill and payment QR to the customer',()=>openCustomerDisplay()) : null,
        row('refresh', 'Waiting changes', 'Changes saved here, not sent yet', () => waitingSheet()),
        row('barcode', 'Tag printing', 'Design, size, what shows on a tag, printer checklist', () => tagSettingsSheet(), 'blue'),
        row('print', 'Printers and label designs', '', () => { location.href = '/hw.html?from=style'; }),
        !isNl ? liRow({ icon: 'globe', tone: 'gray', title: t('Language'), badge: h('div', { class: 'pv-seg' }, seg([['en', 'EN'], ['hi', 'HI']], S_LANG, (x) => { setLang(x); buildShell(); route_(); })) }) : null]),
      isNl ? h('div',{class:'nl-tool-preferences'},section(t('Appearance'),h('div',{class:'card pv-card'},seg([['system',t('Auto')],['light',t('Light')],['dark',t('Dark')]],auzThemeGet(),(x,el)=>auzTheme(x,el),{full:true}))),section(t('Language'),h('div',{class:'card pv-card'},seg([['en','English'],['hi','हिंदी']],S_LANG,x=>{setLang(x);buildShell();route_();},{full:true})))) : null,
      isNl&&can('sty_view') ? section(t('Cash drawer'),h('div',{class:'list pv-list'},liRow({icon:'drawer',title:t('Open cash drawer'),chevron:true,onclick:()=>go('drawer')}))) : null));
  },
});
