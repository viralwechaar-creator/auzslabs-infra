// Preview stand-in for the server: the real site is rendered by Express + a database.
// Here every page is a saved copy, so forms are handled in the browser.
(function () {
  window.confirm = function () { return true; };
  window.alert = function () {};

  function toast(msg) {
    var t = document.getElementById('pv-toast');
    if (!t) {
      t = document.createElement('div'); t.id = 'pv-toast';
      t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#16191c;color:#fff;border:1px solid #3a8bff;padding:12px 18px;border-radius:6px;font:14px/1.4 system-ui,sans-serif;z-index:99999;max-width:88vw;box-shadow:0 8px 30px rgba(0,0,0,.4);opacity:0;transition:opacity .2s';
      t.setAttribute('role', 'status');
      document.body.appendChild(t);
    }
    t.textContent = msg; t.style.opacity = '1';
    clearTimeout(t._h); t._h = setTimeout(function () { t.style.opacity = '0'; }, 3200);
  }

  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }

  ready(function () {
    var isAdmin = !!document.querySelector('.admin-shell, [data-admin], aside') && /admin/.test(location.pathname);

    // Sign-in page: prefill and explain
    var login = document.querySelector('form input[name="password"]');
    if (login) {
      var f = login.form, em = f.querySelector('input[name="email"]');
      if (em && !em.value) em.value = 'owner@vishwakarma.example';
      login.value = 'preview-only-password-1';
      var note = document.createElement('p');
      note.textContent = 'Preview: the sign-in is pre-filled. Press Sign in to open the admin.';
      note.style.cssText = 'font-size:13px;opacity:.75;margin-top:10px';
      f.appendChild(note);
    }

    // Products filter, done in the page
    document.querySelectorAll('form.filters').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var q = (form.elements.q && form.elements.q.value || '').trim().toLowerCase();
        var cat = form.elements.category ? form.elements.category.value : '';
        var sort = form.elements.sort ? form.elements.sort.value : '';
        var box = document.querySelector('.entries');
        if (!box) return;
        var cards = Array.prototype.slice.call(box.children);
        if (!box._orig) box._orig = cards.slice();
        var list = box._orig.filter(function (c) {
          var text = c.textContent.toLowerCase();
          var small = c.querySelector('summary small');
          var okCat = !cat || (small && small.textContent === cat);
          return okCat && (!q || text.indexOf(q) > -1);
        });
        if (sort === 'name') list.sort(function (a, b) { return a.querySelector('.product-card-title').textContent.localeCompare(b.querySelector('.product-card-title').textContent); });
        box.innerHTML = '';
        list.forEach(function (c) { box.appendChild(c); });
        var count = document.querySelector('.result-count');
        if (count) count.textContent = list.length + (list.length === 1 ? ' result' : ' results');
        if (!list.length) box.innerHTML = '<p class="empty">No products match these filters.</p>';
      });
    });

    // All other forms
    document.querySelectorAll('form').forEach(function (form) {
      if (form.classList.contains('filters')) return;
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!form.checkValidity()) { form.reportValidity(); return; }
        var method = (form.getAttribute('method') || 'get').toLowerCase();
        // enquiry form
        if (form.querySelector('[name="consent"]') && form.querySelector('[name="type"]')) { location.href = 'contact__sent.html'; return; }
        // sign in
        if (form.querySelector('input[name="password"]') && !form.querySelector('[name="csrf"]')) { location.href = 'admin.html'; return; }
        // sign out
        var btn = form.querySelector('button');
        if (btn && /sign out/i.test(btn.textContent)) { location.href = 'admin__login.html'; return; }
        if (method === 'get') { toast('Preview: filters in the admin list are not active here.'); return; }
        toast('Preview only: this change was not saved.');
      });
    });
  });
})();
