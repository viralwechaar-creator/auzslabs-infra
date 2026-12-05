'use strict';
page('settings', {
  title: 'Settings', icon: 'gear', perm: 'dance_manage',
  async render(v) {
    v.header({ title: 'Studio settings' });
    const s = S.ctx.settings;
    const studioName = input({ value: s.studioName, placeholder: 'Studio name' });
    const address = input({ value: s.address, placeholder: 'Address' });
    const phone = input({ value: s.phone, placeholder: 'Phone', type: 'tel' });
    const email = input({ value: s.email, placeholder: 'Email', type: 'email' });
    const brandPrimary = h('input', { type: 'color', value: s.brandPrimary || '#800020', class: 'input', style: { padding: '2px', height: '44px' } });
    const currency = selectEl([['INR', 'INR (₹)']], s.currency || 'INR');
    const gstin = input({ value: s.gstin, placeholder: 'GSTIN (if registered)' });
    const gstPct = input({ value: s.gstPct, placeholder: 'GST %', type: 'number' });
    const billPrefix = input({ value: s.billPrefix, placeholder: 'Invoice prefix (e.g. INV)' });
    const policyUrl = input({ value: s.policyUrl, placeholder: 'Policy page link' });

    const holidayDate = input({ type: 'date' }); const holidayNote = input({ placeholder: 'Note' });
    const holidaysBody = h('div');
    async function loadHolidays() {
      try { const rows = await api('dance_list_holidays'); clear(holidaysBody).append(!rows.length ? empty('calendar', 'No holidays added') : h('div', { class: 'list' }, rows.map((r) => liRow({ icon: 'calendar', title: fmtD(r.date), sub: r.note })))); } catch (e) { clear(holidaysBody).append(empty('alert', 'Could not load', e.message)); }
    }
    loadHolidays();

    const announceTitle = input({ placeholder: 'Title' }); const announceBody = h('textarea', { class: 'input', rows: 2, placeholder: 'Message' });
    const announcementsBody = h('div');
    async function loadAnnouncements() {
      try { const rows = await api('dance_list_announcements', { p_limit: 20 }); clear(announcementsBody).append(!rows.length ? empty('info', 'No announcements yet') : h('div', { class: 'list' }, rows.map((r) => liRow({ icon: 'info', title: r.title, sub: r.body, value: fmtDT(r.at) })))); } catch (e) { clear(announcementsBody).append(empty('alert', 'Could not load', e.message)); }
    }
    loadAnnouncements();

    clear(v.root).append(
      S.ctx.tenant && S.ctx.tenant.is_demo ? banner('warn', 'alert', 'This is demo data. Changes here are safe to try but will be reset periodically.') : null,
      section('Studio', field('Studio name', studioName), h('div', { class: 'two' }, field('Phone', phone), field('Email', email)), field('Address', address), field('Brand colour', brandPrimary)),
      section('Billing', h('div', { class: 'two' }, field('Currency', currency), field('GST %', gstPct)), h('div', { class: 'two' }, field('GSTIN', gstin), field('Invoice number prefix', billPrefix)), field('Policy page link', policyUrl)),
      h('button', { class: 'btn fill wide', onclick: async () => {
        try {
          await api('dance_save_settings', { p: { studioName: studioName.value, address: address.value, phone: phone.value, email: email.value, brandPrimary: brandPrimary.value, currency: currency.value, gstin: gstin.value, gstPct: gstPct.value, billPrefix: billPrefix.value, policyUrl: policyUrl.value } });
          S.ctx = await api('dance_context'); toast('Settings saved');
        } catch (e) { fail(e); }
      } }, 'Save settings'),
      section('More to manage', h('div', { class: 'list' },
        liRow({ icon: 'users', title: 'Instructors', chevron: true, onclick: () => go('instructors') }),
        liRow({ icon: 'tag', title: 'Event packages', chevron: true, onclick: () => go('packages') }),
        liRow({ icon: 'globe', title: 'Website integration', chevron: true, onclick: () => go('widgets') }))),
      section('Holidays', h('div', { class: 'row', style: { gap: '8px' } }, holidayDate, holidayNote, h('button', { class: 'btn', onclick: async () => {
        if (!holidayDate.value) { toast('Pick a date', { err: true }); return; }
        await api('dance_save_holiday', { p: { date: holidayDate.value, note: holidayNote.value } }); holidayDate.value = ''; holidayNote.value = ''; loadHolidays();
      } }, 'Add')), holidaysBody),
      section('Announcements', h('div', { class: 'grid', style: { gap: '8px' } }, announceTitle, announceBody, h('button', { class: 'btn', onclick: async () => {
        if (!announceTitle.value.trim()) { toast('Give it a title', { err: true }); return; }
        await api('dance_save_announcement', { p: { title: announceTitle.value, body: announceBody.value } }); announceTitle.value = ''; announceBody.value = ''; loadAnnouncements();
      } }, 'Post announcement')), announcementsBody),
      can('dance_reports') ? section('Books health check', h('button', { class: 'btn sm', onclick: async () => {
        try { const r = await api('dance_integrity_check'); alertBox({ title: r.ok ? 'All checks passed' : 'Issues found', message: r.ok ? 'No problems found.' : r.problems.map((p) => p.check + ' (' + p.count + ')').join('\n'), cancel: false }); } catch (e) { fail(e); }
      } }, 'Run check')) : null);
  },
});
