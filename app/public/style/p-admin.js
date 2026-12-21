// Admin tab: the account features inside the app. Owner only; staff only when the owner approves them (admin_tab_access).
page('admin', {
  title: 'Admin', perm: () => !!S.adminOk,
  async render(v) {
    v.header({ title: t('Admin') });
    const host = h('div', { class: 'page-pad pv-page'+(window.nlOn&&window.nlOn()?' nl-admin-page':'') });
    v.root.append(host);
    window.auzAdminTab.mount(host, { rpc: (fn, args) => api(fn, args), toast: (m, err) => toast(m, err ? { err: true } : {}), isOwner: !!S.adminOwner, staffExtra: () => { const wrap = h('div', { class: 'pv-page' }); const draw = () => { wrap.replaceChildren(rolesCard({ refresh: draw })); }; draw(); return wrap; }, isolatePane: !!(window.nlOn&&window.nlOn()), sb });
  },
});
