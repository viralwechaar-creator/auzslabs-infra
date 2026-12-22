/* Bailamos Cafe & Bistro storefront theme (renderer).
   Loaded by store.js ONLY when the store's active theme is 'bailamos'. Draws the Bailamos pages (home, menu, product,
   gatherings, our story, bag) inside a shadow root, same isolation as outpace.js / kaarigari.js. Checkout, account,
   orders and policies stay with the shared store code (frame()/unframe() below), exactly like Outpace.
   Visual source: the supplied Bailamos Shopify theme (warm cream / espresso / bronze, serif + script hero, glass chips,
   rounded panels). The theme's words are the Bailamos copy; every dish, price, stock figure and bag action is real,
   read through window.StoreHost. Photos under /store/bailamos/ are the café's own artwork (hero room, founder, table). */
(function () {
  'use strict';
  const H = window.StoreHost;
  if (!H) return;
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const money = (n) => '₹' + Math.round(+n || 0).toLocaleString('en-IN');
  const safeUrl = (u) => (/^(https?:)?\/\/|^\//.test(String(u || '')) ? String(u) : '');
  const A = (name) => '/store/bailamos/' + name;
  const INSTA = 'https://www.instagram.com/bailamosjodhpur/';
  const svg = (d, s) => `<svg class="ic" width="${s || 16}" height="${s || 16}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    plus: svg('<path d="M12 5v14M5 12h14"/>'), arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'), up: svg('<path d="M7 17 17 7M9 7h8v8"/>'),
    left: svg('<path d="m15 6-6 6 6 6"/>'), right: svg('<path d="m9 6 6 6-6 6"/>'), search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', 18),
    bag: svg('<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>', 18), insta: svg('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r=".6"/>'),
    cup: svg('<path d="M5 8h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z"/><path d="M17 10h2a2 2 0 0 1 0 4h-2M8 3v2M12 3v2"/>', 22), x: svg('<path d="M6 6l12 12M18 6 6 18"/>', 20),
    menu: svg('<path d="M4 8h16M4 16h16"/>', 20), check: svg('<path d="m5 12 5 5 9-10"/>', 14),
  };

  // ---------- data from the store, in the shape the Bailamos pages use ----------
  function products() {
    const cols = H.D.collections || [];
    return H.STY().map((s) => {
      const mine = cols.filter((c) => (c.styleIds || []).includes(s.id));
      const files = H.photos(s).map(safeUrl).filter(Boolean);
      const left = H.isGone(s) ? 0 : H.leftOf(s);
      const opts = [...new Set((s.variants || []).map((v) => v.size).filter(Boolean))];
      return { id: s.id, name: s.name, price: +s.price || 0, mrp: +s.mrp || 0, category: mine[0] ? mine[0].name : (s.category || 'Menu'), files, stock: left, opts, description: s.description || '', created: s.createdAt || '', tags: s.tags || [], style: s };
    });
  }
  const categoriesOf = (all) => [...new Set(all.map((p) => p.category).filter(Boolean))];
  const byId = (all, id) => all.find((p) => String(p.id) === String(id));
  const img = (p, w) => (p.files[0] ? `<img loading="lazy" src="${esc(H.thumb(p.files[0], w || 480))}" alt="${esc(p.name)}">` : '');

  // ---------- shadow root ----------
  const FONTS = "@font-face{font-family:'Bailamos Script';src:url('/store/bailamos/font-hero-script.woff2') format('woff2');font-weight:400;font-display:swap}@font-face{font-family:'Bailamos Label';src:url('/store/bailamos/font-hero-serif-700.woff2') format('woff2');font-weight:700;font-display:swap}@font-face{font-family:'Bailamos Display';src:url('/store/bailamos/font-hero-sans-700.woff2') format('woff2');font-weight:700;font-display:swap}";
  let host = null, root = null, drawer = null, menuDrawer = null, main = null, cssText = null, ready = null, lastPath = [];
  const $ = (s) => root.querySelector(s);
  const $$ = (s) => [...root.querySelectorAll(s)];
  async function load() {
    if (ready) return ready;
    ready = (async () => {
      if (!document.getElementById('bailamos-global')) {
        const g = document.createElement('style'); g.id = 'bailamos-global';
        g.textContent = 'body.bailamos-on #app{display:none!important}#bailamos-host{display:block}#bailamos-host[hidden]{display:none!important}';
        document.head.append(g);
      }
      // Bump this whenever bailamos.css changes -- see store.js's loadBespokeChrome for why.
      cssText = await (await fetch('/store/bailamos.css?v=4')).text();
    })();
    return ready;
  }

  const connect = () => {
    const so = H.cfg().social || {}; const phone = String(H.D.shop.phone || '').replace(/\D/g, ''); const email = H.cfg().email || '';
    const ig = so.instagram ? (/^https?:/.test(so.instagram) ? so.instagram : 'https://' + so.instagram) : INSTA;
    return [`<a href="${esc(ig)}" target="_blank" rel="noopener">@bailamosjodhpur</a>`,
      phone ? `<a href="https://wa.me/${phone.length === 10 ? '91' + phone : phone}" target="_blank" rel="noopener">WhatsApp</a>` : '',
      email ? `<a href="mailto:${esc(email)}">Email</a>` : ''].filter(Boolean).join('');
  };
  const SHELL = () => `
    <a class="skip" href="#main">Skip to content</a>
    <header class="header" id="hdr">
      <nav class="nav" aria-label="Main navigation"><a href="#/">Home</a><a href="#/shop">Menu</a><a href="#/gatherings">Gatherings</a><a href="#/our-story">Our Story</a></nav>
      <a class="brand" href="#/" aria-label="Bailamos home"><img src="${A('logo-mark.webp')}" alt=""><span>BAILAMOS</span></a>
      <div class="tools">
        <a class="tool-ic" href="#/shop" aria-label="Search the menu">${I.search}</a>
        <button class="bag" type="button" data-dialog="bag" aria-label="Bag">${I.bag}<span id="bag-count">0</span></button>
        <a class="cta" href="#/shop">See Menu <b>${I.arrow}</b></a>
        <button class="menu-toggle" type="button" data-dialog="menu" aria-label="Open menu">${I.menu}</button>
      </div>
    </header>
    <main id="main" tabindex="-1"></main>
    <footer class="footer">
      <div class="foot-panel">
        <h2>Good Food. Your People. <em>One More Cup.</em></h2>
        <a class="pill light" href="#/shop"><span>See the Menu</span><b>${I.arrow}</b></a>
      </div>
      <div class="foot-cols">
        <div><img class="foot-logo" src="${A('logo-mark.webp')}" alt="Bailamos"><p>Bailamos Café &amp; Bistro, Jodhpur, Rajasthan</p></div>
        <nav aria-label="Menu"><h3>Menu</h3><a href="#/shop">The Menu</a><a href="#/gatherings">Gatherings</a><a href="#/our-story">Our Story</a></nav>
        <nav aria-label="Help"><h3>Help</h3><a href="#/policy/shipping">Shipping &amp; returns</a><a href="#/policy/privacy">Privacy Policy</a><a href="#/policy/terms">Terms &amp; Conditions</a></nav>
        <nav aria-label="Find us"><h3>Find Us</h3>${connect()}</nav>
      </div>
      <p class="foot-bottom">© ${new Date().getFullYear()} Bailamos Café &amp; Bistro, Jodhpur. All Rights Reserved.</p>
    </footer>
    <dialog id="drawer" aria-label="Bag"><div class="drawer-head"><h2>Your bag</h2><button class="close" id="drawer-close" type="button" aria-label="Close">${I.x}</button></div><div id="drawer-body"></div></dialog>
    <dialog id="menu-drawer" aria-label="Store menu"></dialog>`;

  function mount() {
    if (host) return;
    host = document.createElement('div'); host.id = 'bailamos-host'; document.body.append(host);
    root = host.attachShadow({ mode: 'open' });
    const wrap = document.createElement('div'); wrap.className = 'bailamos-root';
    if (!document.getElementById('bailamos-fonts')) { const f = document.createElement('style'); f.id = 'bailamos-fonts'; f.textContent = FONTS; document.head.append(f); }
    const st = document.createElement('style'); st.textContent = cssText;
    root.append(st, wrap);
    wrap.innerHTML = SHELL();
    drawer = wrap.querySelector('#drawer'); menuDrawer = wrap.querySelector('#menu-drawer'); main = wrap.querySelector('#main');
    root.addEventListener('click', onClick);
    // img 'error' events are not composed, so a shadow-DOM theme using H.thumb() needs its own fallback on its root
    root.addEventListener('error', (e) => { const im = e.target; if (im && im.tagName === 'IMG' && im.dataset.orig && im.src !== im.dataset.orig) im.src = im.dataset.orig; }, true);
    root.addEventListener('input', (e) => { if (e.target.id === 'bq') menuFilter(); });
    root.addEventListener('submit', (e) => { if (e.target.id === 'b-add') { e.preventDefault(); addToBag(e.target); } if (e.target.id === 'b-search') e.preventDefault(); });
    wrap.querySelector('.skip').addEventListener('click', (e) => { e.preventDefault(); main.focus(); });
    window.addEventListener('scroll', () => { const h = $('#hdr'); if (h) h.classList.toggle('scrolled', window.scrollY > 24); }, { passive: true });
    paintBagCount();
  }

  // ---------- views ----------
  const dishCard = (p, dark) => `<a class="dish ${dark ? 'dark' : ''}" href="#/p/${esc(p.id)}" aria-label="View ${esc(p.name)}"><h3>${esc(p.name)}</h3><div class="dish-img">${img(p, 600)}</div><div class="dish-foot"><span>${money(p.price)}</span><b>${I.plus}</b></div></a>`;
  function menuRow(p) {
    const gone = !p.stock;
    return `<li class="row" data-name="${esc((p.name + ' ' + p.category).toLowerCase())}"><a class="row-img" href="#/p/${esc(p.id)}" tabindex="-1" aria-hidden="true">${img(p, 240)}</a>
      <div class="row-main"><div class="row-top"><h3><a href="#/p/${esc(p.id)}">${esc(p.name)}</a></h3><span class="leader" aria-hidden="true"></span><span class="price">${money(p.price)}</span></div>
      <p>${esc(String(p.description).replace(/\s+/g, ' ').slice(0, 110))}</p>
      <div class="row-act">${gone ? '<span class="sold">Sold out</span>' : (p.opts.length > 1 ? `<a class="add" href="#/p/${esc(p.id)}">Choose ${I.right}</a>` : `<button class="add" type="button" data-quick="${esc(p.id)}">Add ${I.plus}</button>`)}</div></div></li>`;
  }

  function home(all) {
    const hero = safeUrl((H.cfg().heroImages || [])[0]) || A('dining-room.webp');
    const chips = all.slice(0, 5).map((p) => `<a class="chip" href="#/p/${esc(p.id)}">${esc(p.name)}</a>`).join('');
    const feat = all.find((p) => p.files[0]) || all[0];
    const cards = all.filter((p) => p.files[0]).slice(0, 4);
    return `
    <section class="hero-stage">
      <div class="hero-intro">
        <h1 class="hero-title"><span class="hero-label">Bailamos Café &amp; Bistro</span><span class="hero-script">Good food.</span><span class="hero-display">Your people.</span></h1>
        <div class="hero-side">
          <nav class="small-links"><a href="#/our-story">Our Story</a><a href="#/gatherings">Gatherings</a></nav>
          <div class="proof"><div class="avatars" aria-hidden="true"><img src="${A('owner.webp')}" alt=""><img src="${A('arch-table.webp')}" alt=""><img src="${A('table-spread.webp')}" alt=""></div><p><b>Jodhpur</b><span>Café &amp; Bistro</span></p></div>
          <p class="lede">Glowing arches, soft sofas and a kitchen that cooks Jodhpur’s monsoon cravings and café classics with the same care. Not just a café.</p>
        </div>
      </div>
      <div class="hero-card"><img class="hero-img" src="${esc(hero)}" alt="The Bailamos dining room with glowing arched niches" fetchpriority="high">
        <div class="hero-shade"></div>
        ${chips ? `<div class="chips">${chips}<a class="chip round" href="#/shop" aria-label="See the full menu">${I.up}</a></div>` : ''}
        <a class="insta" href="${INSTA}" target="_blank" rel="noopener" aria-label="Instagram">${I.insta}</a>
        ${feat ? `<a class="feature" href="#/p/${esc(feat.id)}"><span class="f-img">${img(feat, 240)}</span><span class="f-txt"><b>${esc(feat.name)}</b><small>${esc(String(feat.description).slice(0, 95))}</small><span class="f-foot"><i>${money(feat.price)}</i><em>${I.plus}</em></span></span></a>` : ''}
        <div class="hero-links"><a href="#/shop">Food ${I.arrow}</a><a href="#/shop">Drinks ${I.arrow}</a><a href="#/gatherings">Gatherings ${I.arrow}</a></div>
      </div>
    </section>

    <section class="wrap discover">
      <div class="two"><h2><span>Discover Bailamos</span><span class="indent"><em>For Every Craving</em></span></h2>
        <div class="tiles"><span><img src="${A('masala-chai.webp')}" alt="A glass of masala chai"></span><span><img src="${A('soya-chaap.webp')}" alt="Chargrilled soya chaap"></span></div></div>
      <div class="two mid"><div class="tiles cap"><figure><img src="${A('table-spread.webp')}" alt="Cutting Chai"><figcaption>Cutting Chai</figcaption></figure><figure><img src="${A('dining-room.webp')}" alt="Monsoon Snacks"><figcaption>Monsoon Snacks</figcaption></figure></div>
        <div class="side-copy"><h3>Made For Long <em>Conversations</em></h3><p>Warm lit arches, walnut chairs and white tables, designed for staying a little longer.</p></div></div>
      <div class="three"><p class="num">(01)</p><h3>Not Just <em>A Café</em></h3><div><p class="big">From street-side favourites to café classics, every plate and glass is made with the same care, for friends, family and everyone in between.</p>
        <div class="arrows"><a class="round2" href="#/shop" aria-label="All collections">${I.left}</a><a class="round2 dark" href="#/shop" aria-label="View all">${I.right}</a></div></div></div>
    </section>

    <section class="wrap panel-wrap"><div class="experience">
      <div class="exp-photo"><img src="${A('vada-pav.webp')}" alt="Bailamos Moments">
        <span class="call c1">Soft Buttered Pav</span><span class="call c2">Spiced Potato Vada</span><span class="call c3">Green Chutney</span><span class="call c4">Dry Garlic Chutney</span><span class="call c5">Fried Green Chillies</span>
        <div class="note"><b>${I.cup}</b><p>Our vada pav is built layer by layer, made hot to order, the way Jodhpur likes it.</p></div></div>
      <div class="exp-copy"><h2>The OG Monsoon Snack, <em>Refined</em></h2>
        <div class="exp-bottom"><div><h3>Made For Long Evenings</h3><p>Chai that turns into dinner, and dinner that turns into one more cup of coffee.</p>
          <div class="explore"><a class="round3" href="#/shop" aria-label="Explore The Menu">${I.up}</a><span>Explore The Menu</span></div></div>
          <figure><div class="fig"><img src="${A('arch-table.webp')}" alt="Bailamos Moments"><span class="glass">Bailamos Moments</span></div><figcaption>Jodhpur</figcaption></figure></div></div>
    </div></section>

    <section class="wrap menu-sec"><h2 class="stack"><span>Discover Our</span><span class="indent2">Menu <em>For Every Craving</em></span></h2>
      <div class="cards">
        ${cards[0] ? dishCard(cards[0]) : ''}${cards[1] ? dishCard(cards[1], true) : ''}
        <div class="menu-note"><h3>Made For The Whole Table</h3><ul><li><p>Monsoon snacks and street-side favourites, made hot to order.</p><span>Jodhpur</span></li><li><p>Chargrilled plates and café classics for sharing.</p><span>Jodhpur</span></li><li><p>Slow coffee, cutting chai and bright mocktails.</p><span>Jodhpur</span></li></ul></div>
      </div>
      <div class="cards2"><div class="ritual"><h3>Every Visit, A Little Celebration</h3><div><p>Bailamos means “we dance” in Spanish. Come for a chai, stay for the conversation.</p><a class="pill dark" href="#/shop"><span>See the Menu</span><b>${I.arrow}</b></a></div></div>
        <div class="cards-inner">${cards[2] ? dishCard(cards[2]) : ''}${cards[3] ? dishCard(cards[3]) : ''}</div></div>
    </section>

    <section class="wrap panel-wrap"><div class="tradition"><img class="trad-img" src="${A('table-spread.webp')}" alt="A Bailamos table spread from above"><div class="trad-shade"></div>
      <div class="trad-head"><h2><span>Cooked With Care.</span><span>Shared With <em>Love.</em></span></h2><a class="pill light" href="#/gatherings"><span>Plan a Gathering</span><b>${I.arrow}</b></a></div>
      <span class="co k1">Kitty Parties</span><span class="co k2">Friends’ Get-togethers</span><span class="co k3">Special Gatherings</span><span class="co k4">Long Conversations</span>
      <div class="trad-foot"><h3>Made For Every <em>Get-together</em></h3><ul>${['Group Tables', 'Monsoon Snacks', 'Coffee & Chai Bar', 'Mocktails', 'Lit Arched Niches', 'Sofa Corners', 'Warm Light'].map((t) => `<li>${I.check}${esc(t)}</li>`).join('')}</ul></div></div></section>
    ${story()}`;
  }

  const CHAPTERS = [
    ['The idea', 'Bailamos is not just a café. I wanted a place in Jodhpur where an evening could stretch, where chai turns into dinner and dinner turns into one more cup of coffee.'],
    ['The room', 'Every corner was planned around that feeling: warm arches instead of harsh lights, sofas you can sink into, walnut chairs and white tables made for staying longer.'],
    ['The table', 'Our kitchen cooks street-side favourites and café classics with the same care, from the OG vada pav to a hot biscoff on a winter evening.'],
    ['The name', 'Bailamos means ‘we dance’ in Spanish. That’s the mood I wanted at every table: good food, your favourite people and a table full of memories.'],
  ];
  function story() {
    return `<section class="wrap story" id="story"><div class="story-head"><h2>The Founder’s <em>Story</em></h2><hr></div>
      <div class="story-grid"><div class="story-left"><div class="arch"><img src="${A('owner.webp')}" alt="The founder"></div></div>
      <div class="story-track" id="story-track">${CHAPTERS.map((c, i) => `<figure><span class="q">“</span><p class="eyebrow">0${i + 1} · ${esc(c[0])}</p><blockquote>“${esc(c[1])}”</blockquote><figcaption><b>The founder</b><small>Bailamos Café &amp; Bistro, Jodhpur</small></figcaption></figure>`).join('')}</div></div></section>`;
  }

  function shopPage(all, q) {
    const params = new URLSearchParams(q || '');
    const cats = categoriesOf(all); const sel = params.get('cat') || '';
    const list = all.filter((p) => !sel || p.category === sel);
    const groups = (sel ? [sel] : cats).map((c) => [c, list.filter((p) => p.category === c)]).filter((g) => g[1].length);
    return `<section class="wrap menu-hero"><div class="menu-top"><p class="eyebrow">(Digital menu)</p><h1>The Bailamos <em>Menu</em></h1>
      <p class="intro">Good food, your people, one more cup. Browse every dish and drink from our kitchen and bar, from street-side favourites to slow coffee.</p>
      <ul class="facts"><li>${all.length} ${all.length === 1 ? 'dish and drink' : 'dishes and drinks'}</li><li>${cats.length || 0} categories</li><li>Prices in ₹</li></ul></div></section>
      <div class="rail-wrap"><form class="rail" id="b-search"><label class="search"><span class="sr-only">Search the menu</span>${I.search}<input id="bq" type="search" placeholder="Search dishes and drinks" autocomplete="off"></label>
        <nav class="cats" aria-label="Menu categories"><a href="#/shop"${!sel ? ' aria-current="true"' : ''}>All</a>${cats.map((c) => `<a href="#/shop?cat=${encodeURIComponent(c)}"${sel === c ? ' aria-current="true"' : ''}>${esc(c)}</a>`).join('')}</nav></form></div>
      <section class="wrap menu-list">${groups.length ? groups.map(([c, ps], i) => `<section class="msec"><div class="msec-head"><span>0${i + 1}</span><h2>${esc(c)}</h2><small>${ps.length} ${ps.length === 1 ? 'item' : 'items'}</small></div><ul class="rows">${ps.map(menuRow).join('')}</ul></section>`).join('') : '<p class="muted">The menu is being set up. Please check back soon.</p>'}
      <p class="no-hit" id="b-none" hidden>No dishes match that search. Try another word.</p>
      <div class="allergy"><h3>Allergies or a <em>spice preference?</em></h3><p>Tell our team before you order and the kitchen will guide you. Menu items and prices may change.</p></div></section>`;
  }
  function menuFilter() {
    const q = String(($('#bq') || {}).value || '').trim().toLowerCase(); let shown = 0;
    $$('.row').forEach((r) => { const hit = !q || r.dataset.name.includes(q); r.hidden = !hit; if (hit) shown++; });
    $$('.msec').forEach((s) => { s.hidden = ![...s.querySelectorAll('.row')].some((r) => !r.hidden); });
    const none = $('#b-none'); if (none) none.hidden = shown > 0;
  }

  function gatherings() {
    return `<section class="wrap page"><p class="eyebrow">(Plan)</p><h1>Made For Every <em>Get-together</em></h1>
      <p class="intro">Kitty parties, friends’ get-togethers, special gatherings and long conversations. Group tables, a coffee and chai bar, lit arched niches and sofa corners, all under warm light.</p>
      <div class="gal"><img src="${A('table-spread.webp')}" alt="A Bailamos table spread from above"><img src="${A('dining-room.webp')}" alt="The Bailamos dining room"></div>
      <ul class="tags">${['Kitty Parties', 'Friends’ Get-togethers', 'Special Gatherings', 'Long Conversations', 'Group Tables', 'Sofa Corners'].map((t) => `<li>${I.check}${t}</li>`).join('')}</ul>
      <p><a class="pill dark" href="${H.D.shop.phone ? 'https://wa.me/' + String(H.D.shop.phone).replace(/\D/g, '').replace(/^(\d{10})$/, '91$1') : '#/shop'}"${H.D.shop.phone ? ' target="_blank" rel="noopener"' : ''}><span>Plan a Gathering</span><b>${I.arrow}</b></a></p></section>`;
  }
  const storyPage = () => `<section class="wrap page"><p class="eyebrow">(Our Story)</p><h1>Not Just <em>A Café</em></h1><p class="intro">From street-side favourites to café classics, every plate and glass is made with the same care, for friends, family and everyone in between.</p></section>${story()}`;

  function detail(p) {
    const opts = (p.style.variants || []).filter((v) => v.size || v.colour);
    return `<section class="wrap pdp"><a class="crumb" href="#/shop">${I.left} The Menu</a><div class="pdp-grid"><div class="pdp-photo">${p.files[0] ? `<img src="${esc(H.thumb(p.files[0], 900))}" alt="${esc(p.name)}">` : ''}</div>
      <div class="pdp-info"><p class="eyebrow">${esc(p.category)}</p><h1>${esc(p.name)}</h1><p class="pdp-price">${money(p.price)}${p.mrp > p.price ? ' <del>' + money(p.mrp) + '</del>' : ''}</p><p class="pdp-desc">${esc(p.description)}</p>
      <form id="b-add" data-add="${esc(p.id)}">${opts.length > 1 ? `<fieldset><legend>Choose</legend><div class="opts">${opts.map((v, i) => `<label><input name="v" type="radio" value="${esc(v.id)}"${i === 0 ? ' checked' : ''}><span>${esc([v.size, v.colour].filter(Boolean).join(' · '))}</span></label>`).join('')}</div></fieldset>` : ''}
      <div class="qty"><button type="button" data-q="-1" aria-label="Decrease quantity">−</button><input id="b-qty" name="qty" type="number" value="1" min="1" max="20" aria-label="Quantity"><button type="button" data-q="1" aria-label="Increase quantity">+</button></div>
      <button class="pill dark wide" type="submit"${p.stock ? '' : ' disabled'}><span>${p.stock ? 'Add to bag' : 'Sold out'}</span><b>${I.plus}</b></button></form></div></div></section>
      <section class="wrap more"><h2>More from the <em>menu</em></h2><div class="more-grid">${products().filter((x) => x.id !== p.id && x.files[0]).slice(0, 4).map((x) => dishCard(x)).join('')}</div></section>`;
  }

  // ---------- bag (its own page; checkout itself is the shared flow) ----------
  function bagMarkup() {
    const ls = H.bagLines();
    if (!ls.length) return `<p class="muted">Your bag is empty.</p><p><a class="pill dark" href="#/shop"><span>See the Menu</span><b>${I.arrow}</b></a></p>`;
    const rows = ls.map((l, i) => `<div class="cart-row">${H.photos(l.s)[0] ? `<img src="${esc(H.thumb(H.photos(l.s)[0], 160))}" alt="">` : '<span class="ph"></span>'}<div><strong>${esc(l.s.name)}</strong>${l.vr.size ? `<p>${esc(l.vr.size)}</p>` : ''}
      <div class="quantity"><button type="button" data-step="-1" data-i="${i}" aria-label="Remove one">−</button><span>${l.q}</span><button type="button" data-step="1" data-i="${i}" aria-label="Add one">+</button><button class="remove" type="button" data-step="0" data-i="${i}">Remove</button></div></div><b>${money(l.q * l.vr.price)}</b></div>`).join('');
    return `<div class="cart-layout"><div>${rows}</div><aside class="summary"><h2>Order summary</h2><dl><div><dt>Subtotal</dt><dd>${money(H.bagTotal())}</dd></div></dl><a class="pill dark wide" href="#/checkout"><span>Checkout</span><b>${I.arrow}</b></a><p class="muted"><a href="#/shop">Keep browsing the menu</a></p></aside></div>`;
  }
  const cartPage = () => `<section class="wrap page"><h1>Your <em>bag</em></h1>${bagMarkup()}</section>`;
  function paintBagCount() { const n = H.bagCount(); const el = $('#bag-count'); if (el) { el.textContent = n; el.hidden = !n; } }

  function openMenuDrawer() {
    const all = products(); const cats = categoriesOf(all);
    menuDrawer.innerHTML = `<button class="dr-close" type="button" aria-label="Close menu">${I.x}</button><p class="eyebrow">(Digital menu)</p>
      <nav class="dr-nav" aria-label="Store menu"><a href="#/">Home</a><a href="#/shop">The Menu</a><a href="#/gatherings">Gatherings</a><a href="#/our-story">Our Story</a></nav>
      ${cats.length ? `<p class="eyebrow">(Browse by craving)</p><nav class="dr-cats">${cats.map((c) => `<a href="#/shop?cat=${encodeURIComponent(c)}">${esc(c)}</a>`).join('')}</nav>` : ''}
      <a class="dr-insta" href="${INSTA}" target="_blank" rel="noopener">${I.insta} Bailamos on Instagram</a>`;
    if (!menuDrawer.open) menuDrawer.showModal();
  }
  function addToBag(form) {
    const p = byId(products(), form.dataset.add); if (!p) return;
    const pick = form.querySelector('input[name="v"]:checked');
    const v = pick ? (p.style.variants || []).find((x) => String(x.id) === pick.value) : (p.style.variants || [])[0];
    if (!v) return;
    const qty = Math.max(1, Math.min(20, +((form.elements.qty || {}).value) || 1));
    H.addBag(v.id, qty); paintBagCount(); location.hash = '/cart';
  }
  function onClick(event) {
    const t = event.target;
    const dlg = t.closest && t.closest('[data-dialog]');
    if (dlg) { event.preventDefault(); if (dlg.dataset.dialog === 'menu') openMenuDrawer(); else location.hash = '/cart'; return; }
    if (t.closest && (t.closest('.dr-close') || t.closest('.dr-nav a') || t.closest('.dr-cats a') || t.closest('.dr-insta'))) { menuDrawer.close(); return; }
    if (t === menuDrawer) { menuDrawer.close(); return; }
    const qb = t.closest && t.closest('[data-q]');
    if (qb) { const i = $('#b-qty'); if (i) i.value = Math.max(1, Math.min(20, (+i.value || 1) + Number(qb.dataset.q))); return; }
    const quick = t.closest && t.closest('[data-quick]');
    if (quick) { const p = byId(products(), quick.dataset.quick); const v = p && (p.style.variants || [])[0]; if (v) { H.addBag(v.id, 1); paintBagCount(); quick.classList.add('done'); quick.innerHTML = I.check + ' Added'; setTimeout(() => { quick.classList.remove('done'); quick.innerHTML = 'Add ' + I.plus; }, 1400); } return; }
    const step = t.closest && t.closest('[data-step]');
    if (step) {
      const i = Number(step.dataset.i); const l = H.bagLines()[i]; if (!l) return;
      const row = H.bag.find((b) => b.v === l.v); if (!row) return;
      const d = Number(step.dataset.step);
      if (d === 0 || (d < 0 && row.q <= 1)) H.bag.splice(H.bag.indexOf(row), 1); else row.q += d;
      H.saveBag(); render(['cart']);
    }
  }
  function render(parts) {
    const all = products(); const [id, arg] = parts; const key = id || 'home';
    if (key === 'home') main.innerHTML = home(all);
    else if (key === 'shop') main.innerHTML = shopPage(all, (location.hash.split('?')[1] || ''));
    else if (key === 'gatherings') main.innerHTML = gatherings();
    else if (key === 'our-story') main.innerHTML = storyPage();
    else if (key === 'p' && byId(all, arg)) main.innerHTML = detail(byId(all, arg));
    else if (key === 'cart' || key === 'bag') main.innerHTML = cartPage();
    else main.innerHTML = `<section class="wrap page"><a class="crumb" href="#/shop">${I.left} The Menu</a></section>`;
    window.scrollTo(0, 0); paintBagCount();
    const h = $('#hdr'); if (h) h.classList.toggle('home', key === 'home');
    motion(key === 'home');
  }

  // ---------- scroll motion: the hero stays put while the page slides over it, and blocks fade in as they arrive ----------
  let io = null;
  const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function pinHero() {
    const st = main && main.querySelector('.hero-stage'); if (!st) return;
    main.style.setProperty('--hero-top', Math.min(0, window.innerHeight - st.offsetHeight) + 'px');
  }
  function motion(isHome) {
    if (io) { io.disconnect(); io = null; }
    if (still() || !main) return;
    if (isHome) {
      const st = main.querySelector('.hero-stage');
      if (st && !main.querySelector('.over')) {
        const over = document.createElement('div'); over.className = 'over';
        while (st.nextSibling) over.append(st.nextSibling);
        main.append(over);
      }
      main.classList.add('pinned'); pinHero();
      main.querySelectorAll('.hero-card img').forEach((im) => { if (!im.complete) im.addEventListener('load', pinHero, { once: true }); });
    } else main.classList.remove('pinned');
    const items = [...main.querySelectorAll('section.wrap > *, .panel-wrap > *')].filter((e) => !e.closest('.hero-stage'));
    io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    items.forEach((e, i) => { e.classList.add('rv'); e.style.setProperty('--d', Math.min((i % 4) * 80, 240) + 'ms'); io.observe(e); });
  }
  window.addEventListener('resize', () => { if (main && main.classList.contains('pinned')) pinHero(); });

  // ---------- routing: checkout, account, orders and policies stay with the shared flow, framed in this header and footer ----------
  const OWN = new Set(['home', 'shop', 'gatherings', 'our-story', 'p', 'cart', 'bag']);
  const owns = (id) => OWN.has(id);
  let framed = false, viewHome = null;
  function unframe() {
    if (!framed) return; framed = false;
    const v = document.getElementById('view');
    if (v && viewHome && v.parentNode === host) viewHome.parent.insertBefore(v, viewHome.next);
    viewHome = null;
  }
  async function frame() {
    await load(); mount(); host.hidden = false; document.body.classList.add('bailamos-on');
    if (drawer.open) drawer.close(); if (menuDrawer.open) menuDrawer.close();
    const v = document.getElementById('view');
    if (v && v.parentNode !== host) { viewHome = { parent: v.parentNode, next: v.nextSibling }; host.append(v); }
    framed = true; main.innerHTML = '<slot></slot>'; paintBagCount(); lastPath = ['__frame'];
  }
  window.BailamosTheme = {
    owns,
    async show(parts) { await load(); mount(); unframe(); host.hidden = false; document.body.classList.add('bailamos-on'); lastPath = parts; render(parts); },
    hide() { unframe(); if (host) host.hidden = true; document.body.classList.remove('bailamos-on'); },
    frame,
    refresh() { if (host && !host.hidden && lastPath) { const parts = lastPath, wasFramed = framed; unframe(); host.remove(); host = null; mount(); host.hidden = false; if (wasFramed) frame(); else render(parts); } },
    ready: load,
  };
})();
