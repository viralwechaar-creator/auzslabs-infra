/* AUZsStyle new look — ONE clean chrome system (frontend only).
   Idempotent by design: every pass purges duplicates and keeps exactly
   one bell / one chrome row, so re-renders can never stack elements.
   Owns: mobile header (Overview account/store/bell; other pages name +
   chevron sub-tab popup, actions right), sidebar sub-tabs/groups/search,
   header overflow + order, glass nav pill, cart tab, sliding segmented
   pills, More drawer, dedupe (one task, one button). API, handlers,
   routes and data are the app's own — never touched here. Classic
   untouched: this file loads only in the opt-in new look (?ui=new). */
(function () {
  'use strict';
  document.documentElement.classList.add('apple-ui', 'nl');
  /* ONE system: newlook.js is no longer loaded (it runtime-injected
     newlook-art.css after this system). Features across p-*.js gate on
     window.nlOn() (accounts tabs, price lists, credit check, tools nav),
     so it stays permanently on in new look; nlSet switches back to classic. */
  window.nlOn = function () { return true; };
  /* Self-update (new look only): a stale service worker / cached
     style.html kept serving an old build after merge. Check for an
     update, but never force a reload -- someone could be mid-sale or
     mid-form entry. Show a small dismissable banner instead and let
     them choose when to refresh. */
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistration().then(function (reg) { if (reg) reg.update().catch(function () {}); }).catch(function () {});
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      try { if (sessionStorage.getItem('nl-sw-reloaded') || document.querySelector('.nl-sw-banner')) return; } catch (e) {}
      var b = document.createElement('div');
      b.className = 'nl-sw-banner';
      b.innerHTML = '<span>' + 'A newer version is ready.' + '</span>' +
        '<button type="button" data-a="refresh">Refresh</button>' +
        '<button type="button" data-a="dismiss" aria-label="Dismiss">\u2715</button>';
      b.querySelector('[data-a="refresh"]').addEventListener('click', function () {
        try { sessionStorage.setItem('nl-sw-reloaded', '1'); } catch (e) {}
        location.reload();
      });
      b.querySelector('[data-a="dismiss"]').addEventListener('click', function () { b.remove(); });
      document.body.appendChild(b);
    });
  }
  window.nlSet = function (v) { try { localStorage.setItem('sty.ui', v ? 'new' : 'classic'); localStorage.setItem('sty.newlook', v ? '1' : '0'); } catch (e) {} location.reload(); };
  /* Neutralise competing skins if a stale cached style.html still links
     them: they must never load alongside the one design system. */
  document.querySelectorAll('link[rel="stylesheet"][href*="newlook"],link[rel="stylesheet"][href*="style.fine"],link[rel="stylesheet"][href*="ds/ux.css"],link[rel="stylesheet"][href*="ds/rules.css"]').forEach(function (l) { l.remove(); });

  var ACTION_BARS = '#tb-r, .sheet-f, .pp-f, .dock, .selbar, .toolbar, .sheet-h, .alert .acts';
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
    if (shell?.classList.contains('subm')) shell.classList.remove('subm');
    watchShell(shell);
    subNav(shell);
    foldGroups();
    hoverInfo();
    markMore();
    declutterCart();
    headerOverflow();
    titleChevron();
    searchTab();
    navPill();
    headerOrder();
    mobileChrome();
    sideSearch();
    sideLayout();
    slidingPills();
    pinAdmin();
    moreFoot(); cartTab();
    /* primary stays in fixed header */
    document.querySelectorAll(ACTION_BARS).forEach(dedupeBar);
    // Selection belongs to the page/form handler; never guess a tab or change its state here.
    bindTabKeys();
  }

  /* Sub-tabs live ONLY in the sidebar, nested under their section and
     foldable there — never inside the page, no separate panel. The page's
     own tab bar MOVES into the sidebar (same buttons/handlers, no copy);
     on phone it moves back into the page. */
  var movedSeg = null, segHome = null;
  /* sidebar-duplicate fix. Root cause: subNav MOVED the page tab bar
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
    toggles.forEach(function (el, i) { if (i > 0 || !keep) el.remove(); });
  }
  function subNav(shell) {
    if (!shell) return;
    var desk = window.matchMedia('(min-width:900px)').matches && !shell.classList.contains('min');
    var side = shell.querySelector(':scope > .side');
    if (!desk || !side) {
      if (movedSeg && segHome && segHome.parentNode) { segHome.parentNode.insertBefore(movedSeg, segHome); segHome.remove(); }
      if (movedSeg) { movedSeg.classList.remove('in-sidebar','sub-folded'); movedSeg.removeAttribute('data-apple-owner'); }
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
      if (movedSeg && segHome && segHome.isConnected) { segHome.replaceWith(movedSeg); movedSeg.classList.remove('in-sidebar','sub-folded'); movedSeg.removeAttribute('data-apple-owner'); }
      purgeSidebar(side, null);
      movedSeg = null; segHome = null;
      return;
    }
    if(movedSeg && movedSeg!==seg && segHome) segHome.remove();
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
      btn.setAttribute('aria-expanded', 'true');
      btn.textContent = '\u203a';
      btn.addEventListener('click', function () {
        var f = seg.classList.toggle('sub-folded');
        btn.classList.toggle('folded', f);
        btn.setAttribute('aria-expanded', String(!f));
        try { localStorage.setItem('apple.subfold', f ? '1' : '0'); } catch (e) {}
      });
      current.after(btn);
      try {
        if (localStorage.getItem('apple.subfold') === '1') { seg.classList.add('sub-folded'); btn.classList.add('folded'); btn.setAttribute('aria-expanded', 'false'); }
      } catch (e) {}
    }
  }

  /* Sidebar basic structure: brand + search stay pinned at the top, the
     nav (sections, items, nested sub-tabs) scrolls in the middle, and the
     footer (sync, email, language, Auto/Light/Dark, Switch classic,
     Help/Sign out) stays pinned at the bottom -- never below the fold.
     Same nodes/handlers, only wrapped. Fold choice persists. */
  function sideLayout() {
    var side = document.querySelector('.side');
    if (!side) return;
    var foot = side.querySelector(':scope > .foot');
    var nav = side.querySelector(':scope > .side-nav');
    if (!nav) {
      nav = document.createElement('nav');
      nav.className = 'side-nav';
      nav.setAttribute('aria-label', 'Sections');
      var anchor = side.querySelector(':scope > .side-search') || side.querySelector(':scope > .brand');
      if (anchor) anchor.after(nav); else side.prepend(nav);
    }
    Array.prototype.slice.call(side.children).forEach(function (el) {
      if (el === nav || el === foot) return;
      if (el.classList.contains('brand') || el.classList.contains('side-search')) return;
      nav.appendChild(el);
    });
    var tg = side.querySelector('.side-tg');
    if (tg && !tg.dataset.appleFold) {
      tg.dataset.appleFold = '1';
      tg.setAttribute('aria-expanded', String(!document.getElementById('shell').classList.contains('min')));
      tg.addEventListener('click', function () {
        var min = document.getElementById('shell').classList.contains('min');
        tg.setAttribute('aria-expanded', String(!min));
        try { localStorage.setItem('sty.side', JSON.stringify(min ? 'min' : '')); } catch (e) {}
      });
    }
  }

  /* Foldable sidebar groups: click a group caption to fold its items. */
  function foldGroups() {
    document.querySelectorAll('.side .nav-group-lbl:not([data-fold])').forEach(function (lbl) {
      lbl.setAttribute('data-fold', '1');
      lbl.setAttribute('role', 'button');
      lbl.setAttribute('tabindex', '0');
      lbl.setAttribute('aria-expanded', 'true');
      var toggle = function () {
        var folded = lbl.classList.toggle('folded');
        lbl.setAttribute('aria-expanded', String(!folded));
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

  function moreFoot(){
    var sh=document.querySelector('.sheet.apple-more');
    if(!sh||sh.classList.contains('nl-more-managed')||sh.querySelector('.apple-more-foot'))return;
    var foot=document.createElement('div');foot.className='apple-more-foot';
    var gear=document.createElement('button');gear.type='button';gear.className='mf-round';gear.setAttribute('aria-label','Settings');gear.textContent='\u2699';
    gear.addEventListener('click',function(){location.hash='#/settings';});
    var search=document.createElement('button');search.type='button';search.className='mf-search';search.textContent='Search';
    search.addEventListener('click',function(){if(window.auzPalette&&window.auzPalette.open)window.auzPalette.open();else location.hash='#/stock';});
    var edit=document.createElement('button');edit.type='button';edit.className='mf-round';edit.setAttribute('aria-label','Edit');edit.textContent='\u270e';
    edit.addEventListener('click',function(){location.hash='#/settings';});
    foot.appendChild(gear);foot.appendChild(search);foot.appendChild(edit);sh.appendChild(foot);
  }
  var lastCart='';
  function cartTab(){
    var bar=document.querySelector('.cartbar,.pv-cartbar');if(!bar)return;
    var txt=bar.textContent.replace(/\s+/g,' ').trim();
    var empty=/^0\b/.test(txt)||txt.indexOf('0 Units')===0;
    bar.style.display=empty?'none':'';
    if(!empty&&txt!==lastCart){bar.classList.remove('apple-cart-in');void bar.offsetWidth;bar.classList.add('apple-cart-in');}
    lastCart=txt;
  }
  /* Cart declutter: keep Discount + Hold inline, the rest behind More. */
  function declutterCart() {
    document.querySelectorAll('.nl-more:not([data-decluttered])').forEach(function (row) {
      var btns = Array.prototype.slice.call(row.querySelectorAll(':scope > button'));
      var mobile=window.matchMedia('(max-width:899px)').matches; if (btns.length <= (mobile?2:3)) return;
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


  /* preview parity: light default, container layout, Admin pinned.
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
  /* New Look appearance switch, independent of the shared Classic/staff-app
     theme handler. The requested mode is persisted immediately; only the
     newest transition may paint it. The entire viewport is revealed from
     the clicked control without replacing the page, losing scroll, or
     resetting the open sheet. */
  (function installNewLookTheme() {
    const root = document.documentElement;
    const KEY = 'auz.theme';
    let requested = window.auzThemeGet(), generation = 0, active = null;
    const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;
    const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const effective = mode => mode === 'dark' || (mode === 'system' && systemDark());
    const actual = () => root.getAttribute('data-theme') || 'system';
    function syncControls(mode) {
      document.querySelectorAll('.seg').forEach(seg => {
        const buttons = [...seg.querySelectorAll(':scope > button[data-v]')];
        if (buttons.length !== 3 || !['system','light','dark'].every(v => buttons.some(b => b.dataset.v === v))) return;
        buttons.forEach(b => b.setAttribute('aria-selected', String(b.dataset.v === mode)));
      });
    }
    function apply(mode) {
      if(mode === 'system') root.removeAttribute('data-theme');
      else root.setAttribute('data-theme', mode);
    }
    function cancelActive() {
      const old=active;active=null;
      if(old)old.stop();
      root.classList.remove('nl-theme-transition');
    }
    function switchTheme(mode, origin) {
      mode = mode === 'dark' || mode === 'light' ? mode : 'system';
      const ticket=++generation;
      cancelActive();
      requested=mode;
      try { localStorage.setItem(KEY, mode); } catch (_) {}
      syncControls(mode);
      const commit=()=>{if(ticket===generation)apply(mode);};
      if(reduce() || effective(actual())===effective(mode) || !document.body || typeof root.animate!=='function'){
        commit();return mode;
      }
      let x=innerWidth/2,y=innerHeight/2;
      if(origin && origin.getBoundingClientRect){
        const r=origin.getBoundingClientRect();if(r.width||r.height){x=r.left+r.width/2;y=r.top+r.height/2;}
      }else if(origin && Number.isFinite(origin.x)&&Number.isFinite(origin.y)){x=origin.x;y=origin.y;}
      x=Math.max(0,Math.min(innerWidth,x));y=Math.max(0,Math.min(innerHeight,y));
      const radius=Math.ceil(Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)))+2;
      // Prefer an actual old/new snapshot circular clip. A UA that cannot
      // animate transition pseudo-elements gets a real, timed liquid overlay.
      let capable=false;
      if(typeof document.startViewTransition==='function'){
        try{
          const probe=root.animate({opacity:[1,1]},{duration:1,pseudoElement:'::view-transition-new(root)'});
          capable=probe.effect?.pseudoElement==='::view-transition-new(root)';probe.cancel();
        }catch(_){}
      }
      if(capable){
        root.classList.add('nl-theme-transition');
        try{
          const vt=document.startViewTransition(commit);
          let animation, timer;
          const finish=()=>{if(ticket===generation){commit();cancelActive();}};
          active={stop(){clearTimeout(timer);try{animation?.cancel();}catch(_){}try{vt.skipTransition();}catch(_){}}};
          timer=setTimeout(finish,1200);
          vt.ready.then(()=>{
            if(ticket!==generation)return;
            try{
              animation=root.animate({clipPath:['circle(0px at '+x+'px '+y+'px)','circle('+radius+'px at '+x+'px '+y+'px)']},{duration:640,easing:'cubic-bezier(.22,.9,.3,1)',pseudoElement:'::view-transition-new(root)'});
            }catch(_){finish();}
          }).catch(finish);
          vt.finished.then(finish,finish);
          return mode;
        }catch(_){root.classList.remove('nl-theme-transition');}
      }
      const overlay=document.createElement('div');overlay.className='nl-theme-reveal';overlay.setAttribute('aria-hidden','true');
      overlay.style.left=x+'px';overlay.style.top=y+'px';overlay.style.background=effective(mode)?'#161616':'#fff';
      document.body.appendChild(overlay);
      let grow,fade,timer;
      const finish=()=>{if(ticket===generation){commit();cancelActive();}};
      active={stop(){clearTimeout(timer);try{grow?.cancel();fade?.cancel();}catch(_){}overlay.remove();}};
      timer=setTimeout(finish,1100);
      try{
        grow=overlay.animate([{transform:'translate(-50%,-50%) scale(0)'},{transform:'translate(-50%,-50%) scale('+radius/12+')'}],{duration:540,easing:'cubic-bezier(.22,.9,.3,1)',fill:'forwards'});
        grow.finished.then(()=>{
          if(ticket!==generation)return;
          commit();
          fade=overlay.animate([{opacity:1},{opacity:0}],{duration:240,easing:'ease',fill:'forwards'});
          return fade.finished.then(finish,finish);
        }).catch(finish);
      }catch(_){finish();}
      return mode;
    }
    window.auzThemeGet=()=>requested;
    window.auzTheme=switchTheme;
    window.auzThemeToggle=origin=>switchTheme(effective(requested)?'light':'dark',origin);
    // Respect OS changes in Auto; when reduced motion is enabled mid-flight,
    // finish immediately with the most recent setting.
    try{window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>{if(e.matches){generation++;cancelActive();apply(requested);}});}catch(_){}
  })();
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

  var observedShell = null, lastCollapsed = false;
  var shellObserver = new MutationObserver(()=>{const collapsed=!!observedShell?.classList.contains('min');if(collapsed!==lastCollapsed){lastCollapsed=collapsed;queue();}});
  function watchShell(shell){
    if(shell===observedShell)return;
    shellObserver.disconnect();observedShell=shell;lastCollapsed=!!shell?.classList.contains('min');
    if(shell)shellObserver.observe(shell,{attributes:true,attributeFilter:['class']});
  }
  var queued = false;
  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; try { clean(); } catch (e) {} });
  }
  if (document.body) {
    new MutationObserver(queue).observe(document.body, { childList: true, subtree: true, attributes:true, attributeFilter:['aria-selected'] });
  } else {
    document.addEventListener('DOMContentLoaded', function () {
      new MutationObserver(queue).observe(document.body, { childList: true, subtree: true, attributes:true, attributeFilter:['aria-selected'] });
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
    var r = document.getElementById('tb-r');
    if (!r || r.dataset.nlActions) return; if (r.querySelector('.apple-overflow-pop') && !r.querySelector(':scope > button:not(.primary-action):not(.bell):not(.icon):not(.apple-overflow-btn)')) return;
    var btns = Array.prototype.slice.call(r.querySelectorAll(':scope > button'));
    var mobile=window.matchMedia('(max-width:899px)').matches; if (btns.length <= (mobile?2:3)) return;
    r.dataset.overflowDone = '1';
    var primary = btns.filter(function (b) { return b.classList.contains('primary-action'); });
    var rest = btns.filter(function (b) { return !b.classList.contains('primary-action'); });
    var extra = rest.slice(mobile?0:2).filter(function(b){return !b.classList.contains('bell')&&!b.classList.contains('icon');});
    if (!extra.length) return;
    var pop = document.createElement('div');
    pop.className = 'apple-overflow-pop'; pop.hidden = true;
    extra.forEach(function (b) { pop.appendChild(b); });
    var more = document.createElement('button');
    more.type = 'button'; more.className = 'btn plain icon apple-overflow-btn';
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

  /* Mobile title chevron: sub-tabs are NOT a row in the page. The page
     seg stays in DOM (same buttons/handlers, hidden by CSS on phone);
     the chevron beside the header title opens a small glass popup that
     proxies the real buttons, check on the current one. The header
     title element is reused across routes, so ownership is tracked by
     route and rebuilt -- the old chevDone flag meant only the first
     page ever got a chevron and every later seg stayed in the page. */
  var titlePopClose=null;
  function titleChevron() {
    var tt=document.getElementById('tb-t'),page=document.querySelector('.page[data-p]');
    var route=page?page.getAttribute('data-p'):'',old=document.querySelector('.apple-title-chev');
    function removeOld(){if(titlePopClose)titlePopClose(false);if(old){old._seg?.removeAttribute('data-apple-proxied');old.remove();}}
    if(window.matchMedia('(min-width:900px)').matches||!tt||!page){removeOld();return;}
    var seg=page.querySelector(':scope > .seg:not([data-apple-placeholder]), :scope > .nl-stabs:not([data-apple-placeholder]), :scope > .nl-set:not([data-apple-placeholder]), :scope > .nl-pt:not([data-apple-placeholder])');
    if(!seg||seg.querySelectorAll(':scope > button').length<2){removeOld();return;}
    var selected=seg.querySelector(':scope > button[aria-selected="true"], :scope > button.on');
    if(selected){var label=selected.textContent.replace(/\s+/g,' ').trim();if(tt.textContent!==label)tt.textContent=label;}
    // A same-route refresh replaces the actual tab nodes; never retain their old handlers.
    if(old&&old.dataset.route===route&&old.previousElementSibling===tt&&old._seg===seg){seg.setAttribute('data-apple-proxied','1');return;}
    removeOld();
    var chev=document.createElement('button');chev.type='button';chev.className='apple-title-chev';chev.dataset.route=route;chev._seg=seg;
    chev.textContent='⌄';chev.setAttribute('aria-label','Switch section');chev.setAttribute('aria-haspopup','menu');chev.setAttribute('aria-expanded','false');
    chev.addEventListener('click',function(e){
      e.stopPropagation();
      if(titlePopClose){titlePopClose(true);return;}
      var pop=document.createElement('div');pop.className='apple-subpop';pop.setAttribute('role','menu');
      var items=[];
      function close(restore){
        if(titlePopClose!==close)return;
        titlePopClose=null;document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',keys,true);window.removeEventListener('resize',place);window.visualViewport?.removeEventListener('resize',place);window.visualViewport?.removeEventListener('scroll',place);
        chev.setAttribute('aria-expanded','false');pop.remove();
        if(restore&&chev.isConnected)chev.focus({preventScroll:true});
      }
      function outside(ev){if(!pop.contains(ev.target)&&!chev.contains(ev.target))close(false);}
      function keys(ev){
        if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();close(true);return;}
        var enabled=items.filter(b=>!b.disabled);if(!enabled.length)return;var i=enabled.indexOf(document.activeElement),n=ev.key==='ArrowDown'?(i+1)%enabled.length:ev.key==='ArrowUp'?(i<0?enabled.length-1:(i+enabled.length-1)%enabled.length):ev.key==='Home'?0:ev.key==='End'?enabled.length-1:-1;
        if(n>=0){ev.preventDefault();enabled[n].focus({preventScroll:true});}
        if(ev.key==='Tab')close(false);
      }
      seg.querySelectorAll(':scope > button').forEach(function(b){
        var item=document.createElement('button');item.type='button';item.disabled=b.disabled;item.setAttribute('role','menuitemradio');
        var on=b.getAttribute('aria-selected')==='true'||b.classList.contains('on');item.setAttribute('aria-checked',String(on));
        item.textContent=(on?'✓ ':'')+b.textContent.replace(/\s+/g,' ').trim();
        item.addEventListener('click',function(){close(false);if(b.isConnected)b.click();if(chev.isConnected)chev.focus({preventScroll:true});});
        items.push(item);pop.appendChild(item);
      });
      document.body.appendChild(pop);
      function place(){
        if(!chev.isConnected){close(false);return;}
        var v=window.visualViewport,r=chev.getBoundingClientRect(),left=v?.offsetLeft||0,top=v?.offsetTop||0,w=v?.width||innerWidth,h=v?.height||innerHeight;
        pop.style.maxHeight=Math.max(72,h-24)+'px';
        pop.style.left=Math.max(left+10,Math.min(left+w-pop.offsetWidth-10,r.left-6))+'px';
        pop.style.top=Math.max(top+8,Math.min(top+h-pop.offsetHeight-8,r.bottom+8))+'px';
      }
      place();window.addEventListener('resize',place);window.visualViewport?.addEventListener('resize',place);window.visualViewport?.addEventListener('scroll',place);
      chev.setAttribute('aria-expanded','true');titlePopClose=close;
      document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',keys,true);
      (items.find(b=>!b.disabled&&b.getAttribute('aria-checked')==='true')||items.find(b=>!b.disabled))?.focus({preventScroll:true});
    });
    tt.after(chev);
    seg.setAttribute('data-apple-proxied','1');
  }

  /* Bottom nav: More circle left, tabs centre, search circle right.
     Search focuses the page search if there is one, else opens the
     command palette (ds/palette.js), else goes to Stock search. */
  function searchTab() {
    var bar = document.querySelector('.tabbar');
    if (!bar || bar.querySelector('[data-apple-search]')) return;
    var btn = document.createElement('button');
    btn.type = 'button'; btn.setAttribute('data-apple-search', '1');
    btn.setAttribute('aria-label', 'Search'); btn.title = 'Search';
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
    btn.addEventListener('click', function () {
      var inp = document.querySelector('.page .search input, .page input[type="search"]');
      if (inp) { inp.focus(); inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      if (window.auzPalette && window.auzPalette.open) { window.auzPalette.open(); return; }
      location.hash = '#/stock';
    });
    bar.appendChild(btn);
  }


  /* nav: More circle left, centre pill with sliding thumb, search right */
  function navPill() {
    var bar = document.querySelector('.tabbar');
    if (!bar) return;
    var more = bar.querySelector('[data-tab="more"]');
    var search = bar.querySelector('[data-apple-search]');
    if (more) {
      more.classList.add('tabround');
      /* Designed glass nav: hamburger circle left, box for Stock centre. */
      if (!more.dataset.appleBurger) {
        more.dataset.appleBurger = '1';
        more.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
      }
      if (bar.firstElementChild !== more) bar.prepend(more);
    }
    var stockTab = bar.querySelector('[data-tab="stock"]');
    if (stockTab && !stockTab.dataset.appleBox) {
      stockTab.dataset.appleBox = '1';
      var sic = stockTab.querySelector('.ic, svg');
      if (sic) sic.outerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 21 7.5v9L12 21l-9-4.5v-9L12 3Z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/></svg>';
    }
    if (search) { search.classList.add('tabround'); bar.appendChild(search); }
    var pill = bar.querySelector(':scope > .tabpill');
    if (!pill) {
      pill = document.createElement('div'); pill.className = 'tabpill';
      var thumb = document.createElement('span'); thumb.className = 'tabthumb'; pill.appendChild(thumb);
      Array.prototype.slice.call(bar.querySelectorAll(':scope > button:not(.tabround)')).forEach(function (b) { pill.appendChild(b); });
      if (search) bar.insertBefore(pill, search); else bar.appendChild(pill);
    }
    var btns = Array.prototype.slice.call(pill.querySelectorAll(':scope > button'));
    var idx = btns.findIndex(function (b) { return b.getAttribute('aria-current') === 'page'; });
    var th = pill.querySelector('.tabthumb');
    if (th && btns.length) {
      th.style.width = 'calc((100% - 12px)/' + btns.length + ')';
      th.style.opacity = idx < 0 ? '0' : '1';
      th.style.transform = 'translateX(' + Math.max(0, idx) * 100 + '%)';
    }
  }
  /* header order: bell, overflow, primary rightmost */
  function headerOrder() {
    var r = document.getElementById('tb-r');
    if (!r) return;
    var primary = r.querySelector(':scope > .primary-action');
    if (primary && r.lastElementChild !== primary && !(r.lastElementChild && r.lastElementChild.classList.contains('apple-overflow-pop'))) r.appendChild(primary);
    var bell = r.querySelector(':scope > .bell');
    var pop = r.querySelector(':scope > .apple-overflow-pop');
    if (bell && pop && bell.compareDocumentPosition(pop) & Node.DOCUMENT_POSITION_PRECEDING) r.insertBefore(bell, pop);
  }
  /* clean curvy mobile header (Ashish 2026-12-19): ONE black row
     -- avatar left, shop name centre, bell right -- then the white
     sheet curves over the black (rounded top corners) and the page
     title + actions (scan / overflow / blue primary) live INSIDE the
     sheet. No hamburger/avatar/overflow top row, no duplicate title
     row in the black. Title/actions nodes are the shell's own
     (#tb-l/#tb-t/#tb-r, same handlers) moved into a persistent sheet
     row inside .main, so they survive route changes; desktop moves
     them back into the topbar untouched. */
  function mobileChrome() {
    var bar = document.querySelector('.topbar');
    if (!bar) return;
    var main = bar.parentElement;
    var l = document.getElementById('tb-l');
    var tt = document.getElementById('tb-t');
    var r = document.getElementById('tb-r');
    /* Idempotent chrome (v72): header() clears #tb-r and appends a
       FRESH bell on every render, while the previous bell sits in the
       chrome slot outside #tb-r -- appending each new one stacked
       bells down the right edge. Purge duplicate chrome rows and keep
       exactly one bell (the newest) on every pass. */
    var tops = bar.querySelectorAll(':scope > .apple-chrome-top');
    tops.forEach(function (el, i) { if (i > 0) el.remove(); });
    var top = tops[0] || null;
    var rows = main ? main.querySelectorAll(':scope > .apple-pagerow') : [];
    rows.forEach(function (el, i) { if (i > 0) el.remove(); });
    var row = rows[0] || null;
    if (!window.matchMedia('(max-width:899px)').matches) {
      var bellsBack = top ? top.querySelectorAll('.btn.bell') : [];
      if (bellsBack.length && r) r.appendChild(bellsBack[bellsBack.length - 1]);
      bellsBack.forEach(function (b) { if (b.parentElement !== r) b.remove(); });
      if (top) top.remove();
      if (l) bar.appendChild(l);
      if (tt) bar.appendChild(tt);
      if (r) bar.appendChild(r);
      if (row) row.remove();
      bar.classList.remove('apple-chrome');
      return;
    }
    bar.classList.add('apple-chrome');
    if (!top) {
      top = document.createElement('div');
      top.className = 'apple-chrome-top';
      var av = document.createElement('button');
      av.type = 'button'; av.className = 'apple-chrome-avatar'; av.setAttribute('aria-label', 'Account');
      av.addEventListener('click', function () { location.hash = '#/settings'; });
      var name = document.createElement('div');
      name.className = 'apple-chrome-shop';
      var slot = document.createElement('div');
      slot.className = 'apple-chrome-bell';
      var pageLeft = document.createElement('div');
      pageLeft.className = 'apple-chrome-pageleft';
      top.appendChild(av); top.appendChild(name); top.appendChild(slot); top.appendChild(pageLeft);
      bar.prepend(top);
    }
    if (!top.querySelector('.apple-chrome-pageleft')) {
      var pl = document.createElement('div');
      pl.className = 'apple-chrome-pageleft';
      top.appendChild(pl);
    }
    ['.apple-chrome-avatar', '.apple-chrome-shop', '.apple-chrome-bell', '.apple-chrome-pageleft'].forEach(function (sel) {
      top.querySelectorAll(sel).forEach(function (el, i) { if (i > 0) el.remove(); });
    });
    /* exact header: Overview/home ONLY gets account left, store
       name centre, bell right. Every other page uses the same black
       curvy header with page name + sub-tab chevron left and
       bell / scan / overflow / solid blue primary right. */
    var pageEl = document.querySelector('.page[data-p]');
    var routeId = pageEl ? pageEl.getAttribute('data-p') : '';
    var isHome = routeId === 'home';
    top.classList.toggle('is-home', isHome);
    top.classList.toggle('is-page', !isHome);
    bar.dataset.appleRoute = routeId;
    /* avatar = shop logo when uploaded, else shop initial; name centre */
    var logo = document.querySelector('.side .brand-logo');
    var brandSpan = document.querySelector('.side .brand span');
    var shop = (brandSpan && brandSpan.textContent.trim()) || 'AUZsStyle';
    var avEl = top.querySelector('.apple-chrome-avatar');
    var acct=(window.S&&S.user&&S.user.email)?S.user.email:shop; var key = logo ? logo.getAttribute('src') : 'initial:' + acct.charAt(0).toUpperCase();
    if (avEl.dataset.key !== key) {
      avEl.dataset.key = key;
      avEl.textContent = '';
      if (logo) { var img = document.createElement('img'); img.src = logo.getAttribute('src'); img.alt = ''; avEl.appendChild(img); }
      else avEl.textContent = acct.charAt(0).toUpperCase();
    }
    var nameEl = top.querySelector('.apple-chrome-shop');
    if (nameEl.dataset.shop !== shop) { nameEl.dataset.shop = shop; nameEl.innerHTML = ''; if (window.icon) nameEl.appendChild(icon('building', 14)); var sp=document.createElement('span'); sp.textContent=shop; nameEl.appendChild(sp); }
    /* Bell: exactly one, newest wins. The fresh bell from #tb-r
       replaces any older bells already in the slot (and any strays in
       the pagerow/topbar); with no fresh bell, keep the slot's last. */
    var slotEl = top.querySelector('.apple-chrome-bell');
    var fresh = r ? r.querySelectorAll(':scope > .btn.bell') : [];
    var keep = fresh.length ? fresh[fresh.length - 1] : null;
    if (!keep) {
      var inSlot = slotEl.querySelectorAll('.btn.bell');
      keep = inSlot.length ? inSlot[inSlot.length - 1] : null;
    }
    [bar, row].forEach(function (scope) {
      if (!scope) return;
      scope.querySelectorAll('.btn.bell').forEach(function (b) { if (b !== keep) b.remove(); });
    });
    if (keep) {
      if (isHome) { if (keep.parentElement !== slotEl) slotEl.appendChild(keep); }
      else if (r && keep.parentElement !== r) r.prepend(keep);
    }
    /* sheet row: back + title + chevron left, actions right */
    if (!row && main) {
      row = document.createElement('div');
      row.className = 'apple-pagerow';
      bar.after(row);
    }
    var chev = document.querySelector('.apple-title-chev');
    if (isHome) {
      /* Title/actions parked in the (hidden) sheet row; the visible
         Overview header is account / store / bell only, and the page
         sheet itself provides the white curve. */
      if (row) {
        if (l && l.parentElement !== row) row.appendChild(l);
        if (tt && tt.parentElement !== row) row.appendChild(tt);
        if (chev && tt && chev.previousElementSibling !== tt) tt.after(chev);
        if (r && r.parentElement !== row) row.appendChild(r);
      }
    } else {
      var leftEl = top.querySelector('.apple-chrome-pageleft');
      if (leftEl) {
        if (l && l.parentElement !== leftEl) leftEl.appendChild(l);
        if (tt && tt.parentElement !== leftEl) leftEl.appendChild(tt);
        if (chev && tt && chev.previousElementSibling !== tt) tt.after(chev);
      }
      if (r && r.parentElement !== top) top.appendChild(r);
      /* Designed right-side order: bell, scan/icon actions,
         overflow, solid blue primary last. Same nodes/handlers. */
      if (r) {
        var kids = Array.prototype.slice.call(r.children);
        var rank = function (el) {
          if (el.classList.contains('bell')) return 0;
          if (el.classList.contains('primary-action')) return 3;
          if (el.classList.contains('apple-overflow-pop')) return 4;
          if (el.classList.contains('apple-overflow-btn') || el.classList.contains('nv-headmore')) return 2;
          return 1;
        };
        kids.sort(function (a, b) { return rank(a) - rank(b); });
        kids.forEach(function (el) { r.appendChild(el); });
      }
    }
    if (tt) tt.style.display = '';
  }
  /* sidebar search row (Ctrl K palette) */
  function sideSearch() {
    var side = document.querySelector('.side');
    if (!side || side.querySelector('.side-search')) return;
    var brand = side.querySelector('.brand');
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'side-search';
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span class="lbl-t">Search</span><kbd>Ctrl K</kbd>';
    btn.addEventListener('click', function () {
      if (window.auzPalette && window.auzPalette.open) window.auzPalette.open();
      else location.hash = '#/stock';
    });
    if (brand) brand.after(btn); else side.prepend(btn);
  }
  /* Keyboard selection calls existing handlers; no duplicate tab state.
     Only bind actual tablists, not independent status chips or action buttons. */
  function bindTabKeys(){
    document.querySelectorAll('[role=tablist]').forEach(bar=>{
      if(bar.dataset.nlKeys)return;bar.dataset.nlKeys='1';
      bar.addEventListener('keydown',e=>{
        if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
        const buttons=[...bar.querySelectorAll(':scope > button[role=tab]:not([disabled])')];
        const i=buttons.indexOf(e.target);if(i<0||!buttons.length)return;
        const n=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)+buttons.length)%buttons.length;
        e.preventDefault();buttons[n].focus({preventScroll:true});buttons[n].click();
      });
    });
  }
  /* Sliding indicator follows the actual active button, including wrapped or
     scrolled nested tabs. Never animate a hidden bar or manufacture selection. */
  function slidingPills(){
    document.querySelectorAll('.seg,.nl-stabs,.nl-set,.nl-pt,.nl-et').forEach(seg=>{
      if(seg.closest('.side')||seg.dataset.applePlaceholder||!seg.getClientRects().length)return;
      const btns=[...seg.querySelectorAll(':scope > button')];
      if(btns.length<2)return;
      const on=btns.find(b=>b.getAttribute('aria-selected')==='true'||b.classList.contains('on')||b.classList.contains('active'));
      let pill=seg.querySelector(':scope > .apple-pill');
      if(!on||!on.offsetWidth){if(pill)pill.hidden=true;return;}
      if(!pill){pill=document.createElement('span');pill.className='apple-pill';pill.setAttribute('aria-hidden','true');seg.prepend(pill);}
      pill.hidden=false;
      pill.style.left=on.offsetLeft+'px';pill.style.width=on.offsetWidth+'px';
      pill.style.top=on.offsetTop+'px';pill.style.height=on.offsetHeight+'px';pill.style.bottom='auto';
      btns.forEach(b=>{if(!b.dataset.pillBound){b.dataset.pillBound='1';b.addEventListener('click',()=>requestAnimationFrame(slidingPills));}});
    });
  }
  document.addEventListener('click',()=>requestAnimationFrame(slidingPills));
})();
