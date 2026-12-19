/* AUZsStyle — consistency guard.
   One task, one button, one behaviour:
   - the page header owns the primary action (hero / quick-add / header-save
     duplicates injected by the old new-look layer are removed);
   - page tabs live in the page on phone and desktop (no second sidebar copy);
   - if the same labelled action is rendered twice inside one action bar,
     the first (canonical) one stays and the copy is hidden, so the same
     button can never react in two different ways.
   Per-row buttons (Edit / Delete on each row) are never touched: dedupe only
   looks at direct children of a single action container. */
(function () {
  'use strict';
  document.documentElement.classList.add('apple-ui');
  try { localStorage.setItem('sty.newlook', '1'); } catch (e) {}

  /* v43 ROOT CAUSE: newlook.js appends newlook-art.css to <head> at
     runtime, AFTER apple-ui.css, so the art skin won by order and
     every patch left gaps. Keep this design system LAST in <head>
     permanently; idempotent, no loop (only moves when not last). */
  function ensureAppleLast() {
    var links = document.querySelectorAll('link[rel="stylesheet"][href*="apple-ui.css"]');
    if (!links.length) return;
    var mine = links[links.length - 1];
    for (var i = 0; i < links.length - 1; i++) links[i].remove();
    if (document.head.lastElementChild !== mine) document.head.appendChild(mine);
  }
  ensureAppleLast();
  new MutationObserver(ensureAppleLast).observe(document.head, { childList: true });

  var ACTION_BARS = '.topbar .r, .sheet-f, .pp-f, .dock, .selbar, .toolbar, .sheet-h, .alert .acts';
  var INJECTED_DUPES = '.nl-hero .hb, .nl-quick, .nl-hsave';

  function labelOf(el) {
    var raw = el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '';
    return raw.replace(/\s+/g, ' ').trim().toLowerCase();
  }
  function visible(el) {
    return !el.hidden && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden';
  }

  function dedupeBar(bar) {
    var seen = {};
    Array.prototype.forEach.call(bar.children, function (el) {
      if (!/^(BUTTON|A)$/.test(el.tagName)) return;
      if (el.classList.contains('li') || el.getAttribute('role') === 'tab') return;
      var label = labelOf(el);
      if (!label || label.length < 2 || /^[+\-−\d\s.,₹%]+$/.test(label)) return;
      if (seen[label] && visible(seen[label])) {
        el.setAttribute('data-apple-duplicate', label);
        el.setAttribute('aria-hidden', 'true');
        el.tabIndex = -1;
      } else if (!seen[label]) {
        seen[label] = el;
        el.removeAttribute('data-apple-duplicate');
      }
    });
  }

  function clean() {
    document.querySelectorAll(INJECTED_DUPES).forEach(function (el) { el.remove(); });
    document.querySelectorAll('.nl-barhid').forEach(function (el) { el.classList.remove('nl-barhid'); });
    var shell = document.getElementById('shell');
    if (shell) shell.classList.remove('subm');
    subNav(shell);
    foldGroups();
    hoverInfo();
    markMore();
    declutterCart();
    headerOverflow();
    titleChevron();
    pinAdmin();
    reveal();
    /* primary stays in fixed header */
    document.querySelectorAll(ACTION_BARS).forEach(dedupeBar);
    /* tabs: exactly one selected tab per tablist, announced the same way */
    document.querySelectorAll('.seg[role=tablist], .nl-stabs, .nl-set, .nl-et').forEach(function (bar) {
      var tabs = bar.querySelectorAll(':scope > button');
      var selected = Array.prototype.filter.call(tabs, function (b) {
        return b.getAttribute('aria-selected') === 'true' || b.classList.contains('on');
      });
      if (tabs.length && selected.length !== 1) {
        tabs.forEach(function (b, i) { b.setAttribute('aria-selected', String(i === 0)); });
      }
    });
  }

  /* Sub-tabs live ONLY in the sidebar, nested under their section and
     foldable there — never inside the page, no separate panel. The page's
     own tab bar MOVES into the sidebar (same buttons/handlers, no copy);
     on phone it moves back into the page. */
  var movedSeg = null, segHome = null;
  /* v42 sidebar-duplicate fix. Root cause: subNav MOVED the page tab bar
     into the sidebar; newlook-pages stockTabs()/settingsTabs() then saw no
     bar in the page and created a fresh one on every mutation, which subNav
     moved again -- Stock/Tags/Movement stacked up in the sidebar, and stale
     bars from previous pages were never removed. Fix: leave a hidden
     placeholder with the bar's classes in the page (creators see it and do
     not recreate), stamp the moved bar with its owner page, and purge any
     other in-sidebar bar / duplicate nav item / extra fold toggle on every
     pass. Idempotent on re-render and route change. */
  function purgeSidebar(side, keep) {
    side.querySelectorAll('.seg.in-sidebar, .nl-stabs.in-sidebar, .nl-set.in-sidebar, .nl-pt.in-sidebar').forEach(function (el) {
      if (el !== keep) el.remove();
    });
    var seen = {};
    side.querySelectorAll('.nav-i[data-nav]').forEach(function (el) {
      var id = el.getAttribute('data-nav');
      if (seen[id]) el.remove(); else seen[id] = el;
    });
    var toggles = side.querySelectorAll('.subfold-toggle');
    toggles.forEach(function (el, i) { if (i > 0) el.remove(); });
  }
  function subNav(shell) {
    if (!shell) return;
    var desk = window.matchMedia('(min-width:900px)').matches;
    var side = shell.querySelector(':scope > .side');
    if (!desk || !side) {
      if (movedSeg && segHome && segHome.parentNode) { segHome.parentNode.insertBefore(movedSeg, segHome); segHome.remove(); }
      if (movedSeg) movedSeg.classList.remove('in-sidebar');
      if (side) purgeSidebar(side, null);
      movedSeg = null; segHome = null;
      return;
    }
    var page = document.querySelector('.page[data-p]');
    var owner = page && page.getAttribute('data-p');
    var seg = page && page.querySelector(':scope > .seg:not([data-apple-placeholder]), :scope > .nl-stabs:not([data-apple-placeholder]), :scope > .nl-set:not([data-apple-placeholder]), :scope > .nl-pt:not([data-apple-placeholder])');
    if (!seg && movedSeg && movedSeg.isConnected && side.contains(movedSeg) && movedSeg.getAttribute('data-apple-owner') === owner) seg = movedSeg;
    var current = side.querySelector('.nav-i[aria-current="page"]');
    if (!seg || seg.querySelectorAll(':scope > button').length < 2 || !current) {
      purgeSidebar(side, null);
      movedSeg = null; segHome = null;
      return;
    }
    purgeSidebar(side, seg);
    if (!side.contains(seg)) {
      var ph = document.createElement('div');
      ph.className = seg.className.replace(/\bin-sidebar\b/g, '').trim();
      ph.setAttribute('data-apple-placeholder', '1');
      ph.hidden = true;
      seg.parentNode.insertBefore(ph, seg);
      segHome = ph;
      seg.setAttribute('data-apple-owner', owner || '');
      current.after(seg);
      seg.classList.add('in-sidebar');
      movedSeg = seg;
    } else if (seg.previousElementSibling !== current && !(seg.previousElementSibling && seg.previousElementSibling.classList.contains('subfold-toggle'))) {
      current.after(seg);
    }
    var btn = side.querySelector('.subfold-toggle');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'subfold-toggle';
      btn.setAttribute('aria-label', 'Fold sub-tabs');
      btn.textContent = '\u203a';
      btn.addEventListener('click', function () {
        var f = seg.classList.toggle('sub-folded');
        btn.classList.toggle('folded', f);
        try { localStorage.setItem('apple.subfold', f ? '1' : '0'); } catch (e) {}
      });
      current.after(btn);
      try {
        if (localStorage.getItem('apple.subfold') === '1') { seg.classList.add('sub-folded'); btn.classList.add('folded'); }
      } catch (e) {}
    }
  }

  /* Foldable sidebar groups: click a group caption to fold its items. */
  function foldGroups() {
    document.querySelectorAll('.side .nav-group-lbl:not([data-fold])').forEach(function (lbl) {
      lbl.setAttribute('data-fold', '1');
      lbl.setAttribute('role', 'button');
      lbl.setAttribute('tabindex', '0');
      var toggle = function () {
        var folded = lbl.classList.toggle('folded');
        var el = lbl.nextElementSibling;
        while (el && !el.classList.contains('nav-group-lbl') && !el.classList.contains('foot')) {
          el.classList.toggle('fold-hide', folded);
          el = el.nextElementSibling;
        }
      };
      lbl.addEventListener('click', toggle);
      lbl.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    });
  }

  /* Hover info tab: pointing at a nav item, KPI or product card shows a
     small floating card with its full info. */
  var infoEl = null, infoTimer = null, infoBound = false;
  function hoverInfo() {
    if (infoBound || !window.matchMedia('(hover:hover)').matches) return;
    infoBound = true;
    infoEl = document.createElement('div');
    infoEl.className = 'apple-info';
    infoEl.setAttribute('role', 'tooltip');
    document.body.appendChild(infoEl);
    var show = function (target, text) {
      clearTimeout(infoTimer);
      infoTimer = setTimeout(function () {
        infoEl.textContent = text;
        var r = target.getBoundingClientRect();
        infoEl.classList.add('on');
        var w = infoEl.offsetWidth, h = infoEl.offsetHeight;
        var x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8);
        var y = r.top - h - 10;
        if (y < 8) y = r.bottom + 10;
        infoEl.style.left = x + 'px';
        infoEl.style.top = y + 'px';
      }, 350);
    };
    var hide = function () { clearTimeout(infoTimer); infoEl.classList.remove('on'); };
    document.addEventListener('mouseover', function (e) {
      var t = e.target.closest && e.target.closest('[title], .kpi, .scard, .nav-i');
      if (!t) { hide(); return; }
      var text = t.getAttribute && t.getAttribute('title');
      if (!text && t.classList.contains('scard')) {
        var nm = t.querySelector('.nm'), pr = t.querySelector('.pr');
        text = [nm && nm.textContent, pr && pr.textContent.trim()].filter(Boolean).join(' \u00b7 ');
      }
      if (!text && t.classList.contains('kpi')) text = t.textContent.trim().replace(/\s+/g, ' ');
      if (text) show(t, text); else hide();
    });
    document.addEventListener('mouseout', hide);
    document.addEventListener('scroll', hide, true);
    document.addEventListener('click', hide, true);
  }

  /* Mobile More menu becomes a black left drawer (Muse-style). */
  function markMore() {
    if (window.matchMedia('(min-width:900px)').matches) return;
    document.querySelectorAll('.sheet[aria-label]').forEach(function (el) {
      var label = el.getAttribute('aria-label') || '';
      if (/^(more|और)$/i.test(label.trim())) el.classList.add('apple-more');
    });
  }

  /* Cart declutter: keep Discount + Hold inline, the rest behind More. */
  function declutterCart() {
    document.querySelectorAll('.nl-more:not([data-decluttered])').forEach(function (row) {
      var btns = Array.prototype.slice.call(row.querySelectorAll(':scope > button'));
      if (btns.length <= 3) return;
      row.setAttribute('data-decluttered', '1');
      var extra = document.createElement('div');
      extra.className = 'cart-more-pop';
      extra.hidden = true;
      btns.slice(2).forEach(function (b) { extra.appendChild(b); });
      var more = document.createElement('button');
      more.type = 'button';
      more.className = 'btn sm';
      more.textContent = 'More \u2022\u2022\u2022';
      more.setAttribute('aria-expanded', 'false');
      more.addEventListener('click', function () {
        extra.hidden = !extra.hidden;
        more.setAttribute('aria-expanded', String(!extra.hidden));
      });
      row.appendChild(more);
      row.after(extra);
    });
  }

  /* Scroll reveal: cards fade/rise in once as they enter view. */
  var revealObs = null;
  function reveal() {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!revealObs) revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); revealObs.unobserve(en.target); } });
    }, { threshold: 0.08 });
    document.querySelectorAll('.page .card, .page .kpi, .page .scard, .page .list').forEach(function (el) {
      if (!el.classList.contains('reveal')) { el.classList.add('reveal'); revealObs.observe(el); }
    });
  }

  /* Primary blue action lives in the page head, not the app header. */
  function movePrimary() {
    var btn = document.querySelector('.topbar .primary-action');
    if (!btn || btn.dataset.pagePrimary) return;
    var head = document.querySelector('.page .nl-hero, .page .hero, .page .sec-h, .page');
    if (!head) return;
    btn.dataset.pagePrimary = '1';
    btn.classList.add('page-primary');
    head.appendChild(btn);
  }


  /* v37 preview parity: light default, container layout, Admin pinned.
     UI layer only -- no API, login or data flow touched. */
  try {
    if (!localStorage.getItem('apple.themeDefaulted')) {
      var savedTheme = localStorage.getItem('auz.theme');
      if (!savedTheme || savedTheme === 'system') {
        localStorage.setItem('auz.theme', 'light');
        document.documentElement.setAttribute('data-theme', 'light');
      }
      localStorage.setItem('apple.themeDefaulted', '1');
    }
  } catch (e) {}
  function containerLayout() {
    var host = document.getElementById('app') || document.body;
    if (!host || !('ResizeObserver' in window)) return;
    var apply = function (w, h) {
      var root = document.documentElement;
      root.classList.toggle('cw-phone', w <= 700);
      root.classList.toggle('cw-panel', w > 700 && w <= 1200);
      root.classList.toggle('cw-wide', w > 1200);
      root.style.setProperty('--app-w', w + 'px');
      root.style.setProperty('--app-h', h + 'px');
    };
    new ResizeObserver(function (es) {
      var r = es[0].contentRect; apply(r.width, r.height);
    }).observe(host);
    apply(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
  }
  function pinAdmin() {
    var admin = document.querySelector('.side .nav-i[data-nav="admin"]');
    var foot = document.querySelector('.side .foot');
    if (admin && foot && admin.parentNode !== foot) foot.insertBefore(admin, foot.firstChild);
  }

  var queued = false;
  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; try { clean(); } catch (e) {} });
  }
  if (document.body) {
    new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
  } else {
    document.addEventListener('DOMContentLoaded', function () {
      new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
      queue();
    });
  }
  window.addEventListener('hashchange', queue);
  window.addEventListener('resize', queue);
  containerLayout();
  queue();
  /* v38: header crowding — primary + at most two secondary stay visible,
     the rest move (same buttons/handlers) behind one ••• overflow. */
  function headerOverflow() {
    var r = document.querySelector('.topbar .r');
    if (!r) return; if (r.dataset.overflowDone && r.querySelector('.apple-overflow-pop')) return;
    var btns = Array.prototype.slice.call(r.querySelectorAll(':scope > button'));
    if (btns.length <= 3) return;
    r.dataset.overflowDone = '1';
    var primary = btns.filter(function (b) { return b.classList.contains('primary-action'); });
    var rest = btns.filter(function (b) { return !b.classList.contains('primary-action'); });
    var extra = rest.slice(2);
    if (!extra.length) return;
    var pop = document.createElement('div');
    pop.className = 'apple-overflow-pop'; pop.hidden = true;
    extra.forEach(function (b) { pop.appendChild(b); });
    var more = document.createElement('button');
    more.type = 'button'; more.className = 'btn plain icon';
    more.textContent = '\u2022\u2022\u2022'; more.setAttribute('aria-label', 'More actions');
    more.setAttribute('aria-expanded', 'false');
    more.addEventListener('click', function (e) {
      e.stopPropagation(); pop.hidden = !pop.hidden;
      more.setAttribute('aria-expanded', String(!pop.hidden));
    });
    document.addEventListener('click', function () { pop.hidden = true; });
    r.appendChild(more); r.appendChild(pop);
    if (primary[0]) r.appendChild(primary[0]);
  }

  /* v38: mobile title chevron switches sub-tabs (same seg buttons). */
  function titleChevron() {
    if (window.matchMedia('(min-width:900px)').matches) return;
    var tt = document.querySelector('.topbar .tt');
    var seg = document.querySelector('.page > .seg:not([data-apple-placeholder]), .page > .nl-stabs:not([data-apple-placeholder]), .page > .nl-set:not([data-apple-placeholder])');
    if (!tt || !seg || tt.dataset.chevDone) return;
    if (seg.querySelectorAll(':scope > button').length < 2) return;
    tt.dataset.chevDone = '1';
    var chev = document.createElement('button');
    chev.type = 'button'; chev.className = 'apple-title-chev';
    chev.textContent = '\u2304'; chev.setAttribute('aria-label', 'Switch section');
    chev.addEventListener('click', function () {
      seg.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      seg.classList.toggle('apple-seg-open');
    });
    tt.after(chev);
  }

  /* v46 sliding pill for seg/sub-tabs */
  function slidingPills(){
    document.querySelectorAll('.seg,.nl-stabs').forEach(function(seg){
      if(seg.closest('.side')||seg.dataset.applePlaceholder) return;
      var btns=[].slice.call(seg.querySelectorAll(':scope > button'));
      if(btns.length<2) return;
      var pill=seg.querySelector(':scope > .apple-pill');
      if(!pill){pill=document.createElement('span');pill.className='apple-pill';seg.prepend(pill);}
      var on=btns.find(function(b){return b.getAttribute('aria-selected')==='true'||b.classList.contains('on')||b.classList.contains('active')})||btns[0];
      pill.style.left=on.offsetLeft+'px';pill.style.width=on.offsetWidth+'px';
      btns.forEach(function(b){ if(!b.dataset.pillBound){b.dataset.pillBound='1';b.addEventListener('click',function(){setTimeout(slidingPills,30);});}});
    });
  }
  setInterval(slidingPills,800); document.addEventListener('click',function(){setTimeout(slidingPills,60);});
})();
