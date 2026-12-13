/* Vishwakarma Equipment storefront theme (renderer).
   Loaded by store.js ONLY when the store's active theme is 'vishwakarma' (loadBespokeChrome, generic since
   db/468's theme registry -- this file needed no change to store.js to be wired in). Draws every page inside
   a shadow root, same isolation as kaarigari.js/outpace.js/studs.js.
   Visual source: the approved Vishwakarma preview (site/vishwakarma-preview/, already on main) -- its real
   header/nav/footer markup is reused verbatim below, and vishwakarma.css is its style.css converted to run
   inside a shadow root (see that file's own header comment). The preview's sample catalogue, procedural CAD
   geometry fallback (product-cad.js/pump.js) and 3D viewer (viewer.js, adapted only to be callable on demand
   instead of self-triggering off the whole document -- see that file's own header comment) are reused as-is.
   Every product, its real photos and its real uploaded .glb 3D model (extra.cadUrl, db/533) come from the
   merchant's own real catalogue through window.StoreHost, never the preview's fixed sample data.
   This client explicitly does NOT want checkout or payment anywhere (CLAUDE.md "catalogue-only mode",
   db/532): there is no bag, no "Add to cart" button and no link to checkout anywhere in this file. The
   server-side refusal (sfx_orders_catalogue_block) is the real safety net regardless of what this UI shows.
   Contact/quotation enquiries go to a real admin inbox (public_sfx_enquiry_submit, db/534) -- nothing here
   is a mailto: link or a form with action="#" like the approved preview's own contact.html. */
(function () {
  'use strict';
  const H = window.StoreHost;
  if (!H) return;
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const safeUrl = (u) => (/^(https?:)?\/\/|^\//.test(String(u || '')) ? String(u) : '');
  const nl2br = (t) => esc(t).replace(/\n/g, '<br>');

  // ---------- data from the store, in the shape this theme's pages use ----------
  function products() {
    const cols = H.D.collections || [];
    return H.STY().map((s) => {
      const mine = cols.filter((c) => (c.styleIds || []).includes(s.id));
      const files = H.photos(s).map(safeUrl).filter(Boolean);
      return {
        id: s.id, slug: s.id, name: s.name, category: mine[0] ? mine[0].name : (s.category || 'Components'),
        categories: mine.map((c) => c.name), files, description: s.description || '', cadUrl: safeUrl(s.cadUrl || ''), createdAt: s.createdAt || '',
      };
    });
  }
  const categoriesOf = (all) => [...new Set(all.map((p) => p.category).filter(Boolean))];
  const bySlug = (all, id) => all.find((p) => p.slug === id);
  // Live preview of an unpublished draft's page copy (the storefront admin's editor, ?preview=vishwakarma
  // inside an iframe on the same address) overlays the published config -- same postMessage shape as
  // Studs' own waitStudsPreview(), kept local to this file so store.js never needs to know this theme has
  // owner-editable settings at all.
  let PREVIEW_PAGES = null;
  const inPreviewFrame = () => { try { return new URLSearchParams(location.search).get('preview') === 'vishwakarma' && window.parent !== window; } catch (e) { return false; } };
  if (inPreviewFrame()) {
    window.addEventListener('message', (e) => { if (e.origin === location.origin && e.data && e.data.type === 'vishwakarma-settings') { PREVIEW_PAGES = (e.data.settings || {}).pages || {}; if (main) render(lastPath); } });
    try { window.parent.postMessage({ type: 'vishwakarma-ready' }, location.origin); } catch (e) { /* not framed yet */ }
  }
  const pageCopy = (slug) => (PREVIEW_PAGES && PREVIEW_PAGES[slug]) || ((H.cfg().vishwakarma || {}).pages || {})[slug] || {};

  const PAGES = [
    ['our-story', 'Our Story', 'Who we are, our history and the people behind the work.'],
    ['industries', 'Industries', 'The sectors we build tooling, dies, fixtures and assemblies for.'],
    ['infrastructure', 'Infrastructure', 'Our machines, floor space and manufacturing capability.'],
    ['quality', 'Quality', 'How every part is inspected, measured and signed off.'],
    ['legacy', 'Legacy', 'Our history and the milestones that got us here.'],
    ['news', 'News', 'Recent updates from the works.'],
    ['gallery', 'Gallery', 'A look inside the works and finished work.'],
    ['work-culture', 'Work Culture', 'How our team works, and what we value.'],
    ['faq', 'FAQ', 'Common questions about ordering, drawings and delivery.'],
    ['portfolio', 'Portfolio', 'A selection of completed projects.'],
  ];

  // ---------- shadow root ----------
  let host = null, root = null, main = null, menuDrawer = null, cssText = null, ready = null, lastPath = [];
  const $ = (s) => root.querySelector(s);
  const $$ = (s) => [...root.querySelectorAll(s)];

  async function load() {
    if (ready) return ready;
    ready = (async () => {
      if (!document.getElementById('vishwakarma-global')) {
        const g = document.createElement('style'); g.id = 'vishwakarma-global';
        g.textContent = 'body.vishwakarma-on #app{display:none!important}#vishwakarma-host{display:block}#vishwakarma-host[hidden]{display:none!important}';
        document.head.append(g);
      }
      // Bump this whenever vishwakarma.css changes -- a browser that already loaded this theme once caches
      // this exact URL (same stale-cache class as every other bespoke theme's own cssText fetch).
      cssText = await (await fetch('/store/vishwakarma.css?v=1')).text();
    })();
    return ready;
  }
  function mount() {
    if (host) return;
    host = document.createElement('div'); host.id = 'vishwakarma-host'; document.body.append(host);
    root = host.attachShadow({ mode: 'open' });
    const wrap = document.createElement('div'); wrap.className = 'vk-root';
    const st = document.createElement('style'); st.textContent = cssText;
    root.append(st, wrap);
    wrap.innerHTML = SHELL();
    menuDrawer = wrap.querySelector('#menu-drawer');
    main = wrap.querySelector('#main');
    root.addEventListener('click', onClick);
    root.addEventListener('error', (e) => { const im = e.target; if (im && im.tagName === 'IMG' && im.dataset.orig && im.src !== im.dataset.orig) im.src = im.dataset.orig; }, true);
    root.addEventListener('submit', (e) => { if (e.target.id === 'vk-enquiry') { e.preventDefault(); submitEnquiry(e.target); } });
  }

  // ---------- header / nav / footer (reuses the approved preview's real markup, see contact.html) ----------
  function navLinks() {
    return '<a href="#/">Home</a><a href="#/products">Products</a>' + PAGES.map(([slug, label]) => '<a href="#/' + slug + '">' + esc(label) + '</a>').join('') + '<a href="#/contact">Contact</a>';
  }
  const SHELL = () => `
    <a class="skip" href="#main">Skip to content</a>
    <header class="top public-top"><div class="top-inner">
      <a href="#/" class="brand" aria-label="${esc(H.D.shop.name)} home"><span class="mark" aria-hidden="true"></span><span>${esc(H.D.shop.name)}</span></a>
      <nav class="primary-nav" aria-label="Main navigation">${navLinks()}</nav>
      <div class="nav-actions">
        <a href="#/contact" class="nav-icon nav-quote" aria-label="Request a quotation" title="Request a quotation"><span>Request a quotation</span><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 19 19 5M9 5h10v10"/></svg></a>
        <button class="menu nav-icon" type="button" data-action="menu" aria-expanded="false" aria-controls="menu-drawer" aria-label="Open menu"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>
      </div>
    </div></header>
    <nav id="menu-drawer" aria-label="Explore the website" hidden>
      <div class="menu-group"><p>Products</p><a href="#/products">All products</a>${categoriesOf(products()).map((c) => '<a href="#/products?cat=' + encodeURIComponent(c) + '">' + esc(c) + '</a>').join('')}</div>
      <div class="menu-group"><p>Company</p>${PAGES.map(([slug, label]) => '<a href="#/' + slug + '">' + esc(label) + '</a>').join('')}</div>
      <div class="menu-group"><p>Resources</p><a href="#/contact">Contact</a></div>
    </nav>
    <main id="main" tabindex="-1"></main>
    <footer class="site-footer" id="site-footer"><div class="wrap footer-panel">
      <div class="footer-callout"><div><p class="kicker">Discuss a project</p><h2>Bring us a drawing or a part.</h2><p>Send your requirements, quantity and delivery destination for a quotation.</p><a class="button footer-quote" href="#/contact">Request a quotation ↗</a></div></div>
      <div class="footer-grid">
        <div class="footer-brand"><a href="#/" class="brand" aria-label="${esc(H.D.shop.name)} home"><span class="mark" aria-hidden="true"></span><span>${esc(H.D.shop.name)}</span></a><p>Custom industrial components, dies, fixtures and assemblies.</p></div>
        <nav aria-label="Company"><h3>Company</h3>${PAGES.slice(0, 5).map(([slug, label]) => '<a class="plain" href="#/' + slug + '">' + esc(label) + '</a>').join('')}</nav>
        <nav aria-label="More information"><h3>Explore</h3><a class="plain" href="#/products">Products</a>${PAGES.slice(5).map(([slug, label]) => '<a class="plain" href="#/' + slug + '">' + esc(label) + '</a>').join('')}</nav>
        <div class="footer-contact"><h3>Contact</h3><a class="footer-contact-pill" href="#/contact"><span>Send an enquiry</span><span aria-hidden="true">→</span></a></div>
      </div>
      <div class="footer-end"><span>${esc(H.D.shop.name)}</span><a class="footer-back" href="#page-top">Back to top <span aria-hidden="true">↑</span></a></div>
    </div></footer>`;

  // ---------- pages ----------
  function pageHero(kicker, title, text) {
    return '<section class="page-hero page-hero--center"><div class="wrap"><div><p class="kicker">' + esc(kicker) + '</p><h1>' + esc(title) + '</h1>' + (text ? '<p>' + esc(text) + '</p>' : '') + '</div></div></section>';
  }
  function productCard(p) {
    return '<article class="product-card"><a href="#/products/' + encodeURIComponent(p.slug) + '">' + (p.files[0] ? '<img src="' + esc(p.files[0]) + '" alt="" loading="lazy">' : '<div class="product-card-ph" aria-hidden="true"></div>') +
      '<span class="kicker">' + esc(p.category) + '</span><h3>' + esc(p.name) + '</h3></a></article>';
  }
  function home(all) {
    const hero = pageCopy('home');
    const featured = all.slice(0, 6);
    return pageHero('Vishwakarma Equipment', hero.heading || H.D.shop.name, hero.body || 'Custom industrial components, dies, fixtures and assemblies.') +
      '<section class="section"><div class="wrap"><div class="section-head"><p class="kicker">Catalogue</p><h2>Explore our products</h2></div><div class="entries">' + featured.map(productCard).join('') + '</div><p><a class="button" href="#/products">View all products ↗</a></p></div></section>' +
      PAGES.slice(0, 3).map(([slug, label, fallback]) => { const c = pageCopy(slug); return c.heading || c.body ? '<section class="section"><div class="wrap"><p class="kicker">' + esc(label) + '</p><h2>' + esc(c.heading || label) + '</h2><p>' + nl2br(c.body || fallback) + '</p><p><a class="button" href="#/' + slug + '">Read more ↗</a></p></div></section>' : ''; }).join('');
  }
  function productsPage(all, query) {
    const cat = new URLSearchParams(query || '').get('cat') || '';
    const list = cat ? all.filter((p) => p.category === cat) : all;
    const cats = categoriesOf(all);
    return pageHero('Products', 'Our product catalogue', 'Custom components, dies, fixtures and assemblies, each with a 3D model you can inspect.') +
      '<section class="section"><div class="wrap">' +
      (cats.length ? '<div class="filters"><a href="#/products"' + (!cat ? ' aria-current="page"' : '') + '>All</a>' + cats.map((c) => '<a href="#/products?cat=' + encodeURIComponent(c) + '"' + (c === cat ? ' aria-current="page"' : '') + '>' + esc(c) + '</a>').join('') + '</div>' : '') +
      (list.length ? '<div class="entries">' + list.map(productCard).join('') + '</div>' : '<p class="empty">No products in this category yet.</p>') +
      '</div></section>';
  }
  function viewerFigure(p) {
    return '<figure class="viewer" data-viewer data-demo="flanged-housing" data-source="' + esc(p.cadUrl) + '" data-parts="[]" data-compact="false">' +
      '<div class="viewer-header"><span>' + esc(p.name) + '</span><span class="viewer-caption">' + (p.cadUrl ? 'Uploaded CAD model' : 'Illustrative CAD model') + '</span></div>' +
      '<div class="viewer-area"><canvas tabindex="0" aria-label="3D model. Arrow keys rotate. Plus and minus zoom. R resets the view."></canvas><p class="viewer-status" role="status">Loading model…</p></div>' +
      '<div class="viewer-tools"><button type="button" data-action="explode">Explode</button><button type="button" data-action="reset">Reset view</button><button type="button" data-action="zoom-in" aria-label="Zoom in">+</button><button type="button" data-action="zoom-out" aria-label="Zoom out">−</button><label><span class="visually-hidden">Component</span><select data-components><option value="">All components</option></select></label><button type="button" data-action="wire">Wireframe</button></div>' +
      '<figcaption class="part-info" aria-live="polite">Drag to orbit. Use the zoom controls to move closer.</figcaption></figure>';
  }
  function productDetail(p, all) {
    if (!p) return pageHero('Not found', 'This product could not be found.', '') + '<section class="section"><div class="wrap"><a class="button" href="#/products">Back to products ↗</a></div></section>';
    return '<section class="section"><div class="wrap product-detail">' +
      '<div class="product-gallery">' + (p.files.length ? p.files.map((f) => '<img src="' + esc(f) + '" alt="">').join('') : '') + '</div>' +
      '<div class="product-info"><p class="kicker">' + esc(p.category) + '</p><h1>' + esc(p.name) + '</h1><p>' + nl2br(p.description || 'No description yet.') + '</p>' +
      '<a class="button" href="#/contact?product=' + encodeURIComponent(p.name) + '">Request a quotation ↗</a></div></div>' +
      '<header class="section-head"><p class="kicker">Interactive CAD</p><h2>Inspect the assembly</h2><p>Rotate the model, separate the assembly or select an individual component.</p></header>' +
      viewerFigure(p) +
      '</div></section>' +
      '<section class="section"><div class="wrap"><div class="section-head"><h2>More products.</h2><a href="#/products">All products ↗</a></div><div class="entries">' + all.filter((x) => x.id !== p.id).slice(0, 3).map(productCard).join('') + '</div></div></section>';
  }
  function genericPage(slug, fallbackLabel, fallbackText) {
    const c = pageCopy(slug);
    return pageHero('Vishwakarma Equipment', c.heading || fallbackLabel, c.subheading || '') +
      '<section class="section"><div class="wrap"><p>' + nl2br(c.body || fallbackText) + '</p>' + (c.image ? '<img src="' + esc(c.image) + '" alt="">' : '') + '</div></section>';
  }
  let enquirySent = false;
  function contactPage(query) {
    const presetProduct = new URLSearchParams(query || '').get('product') || '';
    if (enquirySent) return pageHero('Contact', 'Thank you', '') + '<section class="section"><div class="wrap"><p>Your enquiry has been sent. We will get back to you shortly.</p><a class="button" href="#/">Back to home ↗</a></div></section>';
    return pageHero('Contact', 'Request a quote for your part or tooling', 'We welcome domestic and international project enquiries. Share a drawing or describe the part you need.') +
      '<section class="section"><div class="wrap"><form id="vk-enquiry" class="form" novalidate>' +
      '<div id="vk-enquiry-error" class="form-error" role="alert" hidden></div>' +
      '<div class="form-grid">' +
      '<label>Name<input name="name" required maxlength="100" autocomplete="name"></label>' +
      '<label>Work email<input name="email" type="email" maxlength="254" autocomplete="email"></label>' +
      '<label>Company<input name="company" maxlength="150" autocomplete="organization"></label>' +
      '<label>Phone, including country code<input name="phone" type="tel" maxlength="40" placeholder="+ country code"></label>' +
      '<label>Delivery country or region<input name="destination" maxlength="100"></label>' +
      '<label>Estimated quantity<input name="quantity" maxlength="75" placeholder="e.g. 200 pieces"></label>' +
      '</div>' +
      '<label>Enquiry type<select name="type"><option value="general">General enquiry</option><option value="product"' + (presetProduct ? ' selected' : '') + '>Product enquiry</option><option value="quotation">Request a quotation</option><option value="careers">Career enquiry</option></select></label>' +
      '<label>Product or project reference<input name="reference" maxlength="200" value="' + esc(presetProduct) + '"></label>' +
      '<label>Requirements<textarea name="message" required minlength="12" maxlength="5000" rows="5" placeholder="Application, key dimensions, material, drawing revision and target delivery date"></textarea></label>' +
      '<label class="trap" aria-hidden="true">Leave empty<input name="website" tabindex="-1" autocomplete="off"></label>' +
      '<label class="check"><input type="checkbox" name="consent" value="yes" required> I agree to be contacted about this enquiry.</label>' +
      '<button class="button primary" type="submit"><span>Send enquiry</span> <span aria-hidden="true">↗</span></button>' +
      '</form></div></section>';
  }
  async function submitEnquiry(form) {
    const err = form.querySelector('#vk-enquiry-error') || root.querySelector('#vk-enquiry-error');
    err.hidden = true; err.textContent = '';
    const btn = form.querySelector('button[type=submit]'); if (btn) btn.disabled = true;
    const fd = new FormData(form);
    const p = { name: fd.get('name') || '', email: fd.get('email') || '', company: fd.get('company') || '', phone: fd.get('phone') || '',
      destination: fd.get('destination') || '', quantity: fd.get('quantity') || '', type: fd.get('type') || 'general', reference: fd.get('reference') || '', message: fd.get('message') || '', website: fd.get('website') || '' };
    try {
      const r = await H.rpc('public_sfx_enquiry_submit', { p_slug: H.SLUG, p });
      if (!r || !r.ok) { err.textContent = (r && r.error) || 'Something went wrong. Please try again.'; err.hidden = false; if (btn) btn.disabled = false; return; }
      enquirySent = true; render(['contact']);
    } catch (e) { err.textContent = 'Could not reach the server. Check your connection and try again.'; err.hidden = false; if (btn) btn.disabled = false; }
  }

  function onClick(event) {
    const t = event.target;
    if (t.closest && t.closest('[data-action="menu"]')) { event.preventDefault(); menuDrawer.hidden = !menuDrawer.hidden; return; }
    if (t.closest && t.closest('#menu-drawer a')) { menuDrawer.hidden = true; return; }
  }

  function render(parts) {
    const all = products();
    const [id, arg] = parts; const key = id || 'home';
    enquirySent = key === 'contact' ? enquirySent : false;
    if (key === 'home') main.innerHTML = home(all);
    else if (key === 'products' && arg) main.innerHTML = productDetail(bySlug(all, arg), all);
    else if (key === 'products') main.innerHTML = productsPage(all, parts._query);
    else if (key === 'contact') main.innerHTML = contactPage(parts._query);
    else if (PAGES.some(([slug]) => slug === key)) { const pg = PAGES.find(([slug]) => slug === key); main.innerHTML = genericPage(key, pg[1], pg[2]); }
    else main.innerHTML = pageHero('Not found', 'This page could not be found.', '') + '<section class="section"><div class="wrap"><a class="button" href="#/">Back to home ↗</a></div></section>';
    window.scrollTo(0, 0);
    // start the 3D viewer for whichever figure this render just produced (dynamic import -- see
    // store/vishwakarma/viewer.js's own header comment on why this cannot be the preview's self-triggering version)
    const figure = main.querySelector('[data-viewer]');
    if (figure) import('/store/vishwakarma/viewer.js').then((m) => m.initViewer(figure)).catch(() => {
      const st = figure.querySelector('.viewer-status'); if (st) { st.hidden = false; st.textContent = 'The 3D viewer could not load.'; }
    });
  }

  // ---------- routing ----------
  const OWN = new Set(['home', 'products', 'contact', ...PAGES.map(([slug]) => slug)]);
  function owns(id) { return OWN.has(id); }

  window.VishwakarmaTheme = {
    owns,
    async show(parts) {
      await load(); mount(); host.hidden = false; document.body.classList.add('vishwakarma-on');
      const query = (location.hash.split('?')[1] || '');
      lastPath = [...parts]; lastPath._query = query;
      render(lastPath);
    },
    hide() { if (host) host.hidden = true; document.body.classList.remove('vishwakarma-on'); },
    // This theme owns every real page a visitor can reach (no checkout/account to frame -- the client has no
    // checkout at all), so frame() is never actually used by store.js's router, but every bespoke theme must
    // expose it (the contract in docs/STOREFRONT_THEME_CONTRACT.md).
    async frame() { await load(); mount(); host.hidden = false; document.body.classList.add('vishwakarma-on'); },
    refresh() { if (host && !host.hidden && lastPath) { const parts = lastPath; host.remove(); host = null; mount(); host.hidden = false; render(parts); } },
    ready: load,
  };
})();
