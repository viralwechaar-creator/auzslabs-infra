/* Live demo: editorial cards -- one big featured app (fading line-art image + credentials) and a grid of
   smaller cards below (fading image, category pill, title, one line). Click a small card to feature it.
   "Explore more" reveals the four apps not shown by default. Mirrors the owner's blog-card reference. */
(function () {
  var root = document.getElementById('dm2'); if (!root) return;
  var feat = document.getElementById('dm2Feat'), grid = document.getElementById('dm2Grid'), more = document.getElementById('dm2More');
  var D = JSON.parse(document.getElementById('dm-data').textContent);
  var ORDER = Object.keys(D);
  var compact = window.matchMedia('(max-width: 700px)');
  var expanded = false;

  // single-stroke line icons, 24x24 viewBox, scaled up by the caller -- matches the site's no-emoji icon convention
  var ICONS = {
    calendar: 'M4 5h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z M3 10h18 M8 2.5v5 M16 2.5v5 M8.5 14.5l1.8 1.8 3.2-3.6',
    scissors: 'M6.3 8.2a2.3 2.3 0 1 0 0-3.2 2.3 2.3 0 0 0 0 3.2Z M6.3 19a2.3 2.3 0 1 0 0-3.2 2.3 2.3 0 0 0 0 3.2Z M8 6.8 19 17.5 M8 17.2 19 6.5 M11.3 12 9.6 10.3',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 7v5l3.2 2.4',
    book: 'M3 5.2C6 3.7 9 3.7 12 5.2v14.6c-3-1.5-6-1.5-9 0Z M21 5.2c-3-1.5-6-1.5-9 0v14.6c3-1.5 6-1.5 9 0Z',
    shirt: 'M9 3 5 6.2l2.2 3 1.8-.9V21h6V8.3l1.8.9 2.2-3L15 3l-2 2h-2Z',
    receipt: 'M6 2.2h12v19.6l-2-1.1-2 1.1-2-1.1-2 1.1-2-1.1-2 1.1Z M8.5 7.5h7 M8.5 11.5h7 M8.5 15.5h4.5',
    phone: 'M7.2 2.2h9.6a1 1 0 0 1 1 1v17.6a1 1 0 0 1-1 1H7.2a1 1 0 0 1-1-1V3.2a1 1 0 0 1 1-1Z M11 19h2',
    barcode: 'M4 4v16 M7.5 4v16 M9.5 4v16 M13 4v16 M15.5 4v16 M17 4v16 M20 4v16',
    wallet: 'M3.5 7.2a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1.6H14a3.2 3.2 0 0 0 0 6.4h5.5v1.6a2 2 0 0 1-2 2h-12a2 2 0 0 1-2-2Z M16 12a1 1 0 1 0 0 .01',
    link: 'M10 13.5l4-4 M7.3 11.6l-2.4 2.4a3.5 3.5 0 0 0 5 5l2.4-2.4 M11.7 7.4l2.4-2.4a3.5 3.5 0 1 1 5 5l-2.4 2.4',
    email: 'M3 5h18v14H3z M3 7l9 6 9-6',
    star: 'M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17l-5.4 2.8 1.1-6.1L3.2 9.4l6.1-.8z',
    key: 'M14 3a5 5 0 0 0-4.4 7.4L3 17v4h4l2-2v-2h2l2.6-2.6A5 5 0 1 0 14 3Z M16 7h.01',
    user: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M4 21v-3a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v3',
    monitor: 'M3 4h18v12H3z M12 16v4 M8 20h8',
    terminal: 'M3 4h18v16H3z M7 9l3 3-3 3 M13 15h4',
    globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M3 12h18 M12 3c5 5 5 13 0 18-5-5-5-13 0-18Z',
    launch: 'M8 4l12 8-12 8z',
    bag: 'M4 8h16l1 13H3z M8 9V6a4 4 0 0 1 8 0v3',
    chat: 'M3 4h18v13H8l-5 4z M7 9h10 M7 13h6',
    apps: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    check: 'm5 12 4 4 10-10',
    chevron: 'm6 9 6 6 6-6'
  };
  function icon(name, size) {
    var d = ICONS[name] || ICONS.receipt;
    return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
  }
  function img(d, size) {
    if (d.photo) return '<div class="dm2-img has-photo"><img class="dm2-photo" src="' + d.photo + '" alt="" loading="lazy"></div>';
    return '<div class="dm2-img" style="--ac:' + d.color + '"><div class="dm2-img-fade">' + icon(d.icon, size) + '</div></div>';
  }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function action(name, label) {
    return '<span class="dm-action-icon">' + icon(name, 19) + '</span><span class="dm-action-label">' + label + '</span>';
  }
  function copyIcon(label) {
    if (/password|pin/i.test(label)) return 'key';
    if (/email/i.test(label)) return 'email';
    if (/\bid\b|user/i.test(label)) return 'user';
    if (/console/i.test(label)) return 'terminal';
    return 'link';
  }
  function setCredentialLayout() {
    var details = feat.querySelector('.dm-access');
    if (details) details.open = !compact.matches;
  }
  compact.addEventListener('change', setCredentialLayout);
  function trunc(s, n) {
    if (s.length <= n) return s;
    var cut = s.slice(0, n);
    var sp = cut.lastIndexOf(' ');
    if (sp > 0) cut = cut.slice(0, sp);
    return cut.replace(/[,.;:]+$/, '') + '…';
  }

  function paintFeat(id) {
    var d = D[id];
    feat.classList.add('sw');
    setTimeout(function () {
      // "Get this app": only on a product AUZslab sells and that has d.sell (its tenant feature key). Takes the business-details request forward
      // through cart.html's EXISTING request-first flow (db/155), preselecting this product
      // (cart.html?add=<key>, already supported) and tagging it as a "Get this app" request
      // (&lane=basic, db/375) so the resulting tenant lands straight in its own app, never account.html's
      // dashboard, once AUZslab quotes it and it's paid.
      var getBtn = d.sell ? '<a class="mk-btn solid dm-action" aria-label="Get this app" href="cart.html?add=' + encodeURIComponent(d.sell) + '&lane=basic">' + action('bag', 'Get this app &rarr;') + '</a>' : '';
      feat.innerHTML = img(d, 116) +
        '<div class="dm2-feat-body"><span class="mk-eye">' + d.tag + '</span><h2>' + d.name + '</h2><p>' + d.text + '</p>' +
        '<details class="dm-access"><summary>Demo login details' + icon('chevron', 19) + '</summary>' +
        '<div class="dm-cred">' + d.rows.map(function (r) {
          var label = 'Copy ' + r[0].toLowerCase();
          return '<div><span class="dm-field-label">' + r[0] + '</span><b>' + r[1] + '</b><button type="button" class="dm-action" aria-label="' + label + '" title="' + label + '" data-copy="' + encodeURIComponent(r[2] || r[1]) + '">' + action(copyIcon(r[0]), 'Copy') + '</button></div>';
        }).join('') + '</div><div class="dm-copy-status" role="status"></div></details>' +
        '<div class="mk-row">' + getBtn + d.links.map(function (l, i) {
          var actionIcon = /site|store/i.test(l[0]) ? 'globe' : /console/i.test(l[0]) ? 'monitor' : 'launch';
          return '<a class="mk-btn dm-action' + (getBtn || i ? '' : ' solid') + '" aria-label="' + l[0] + '" title="' + l[0] + '" href="' + l[1] + '" target="_blank" rel="noopener">' + action(actionIcon, l[0]) + '</a>';
        }).join('') + '</div>' +
        (d.note ? '<div class="dm-note">' + d.note + '</div>' : '') + '</div>';
      setCredentialLayout();
      var status = feat.querySelector('.dm-copy-status');
      feat.querySelectorAll('button[data-copy]').forEach(function (c) {
        var feedbackTimer;
        var symbol = c.querySelector('.dm-action-icon');
        var originalIcon = symbol.innerHTML;
        var label = c.querySelector('.dm-action-label');
        c.addEventListener('click', function () {
          var v = decodeURIComponent(c.getAttribute('data-copy'));
          (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(function () {
            clearTimeout(feedbackTimer);
            label.textContent = 'Copied';
            symbol.innerHTML = icon('check', 19);
            c.classList.add('ok');
            status.textContent = 'Copied to clipboard.';
            feedbackTimer = setTimeout(function () {
              label.textContent = 'Copy';
              symbol.innerHTML = originalIcon;
              c.classList.remove('ok');
              status.textContent = '';
            }, 1400);
          }, function () { status.textContent = 'Copy unavailable. Select the text to copy it.'; });
        });
      });
      feat.classList.remove('sw');
    }, 160);
    try { history.replaceState(null, '', '#' + id); } catch (e) { }
  }

  function paintGrid(featId) {
    grid.innerHTML = '';
    var shown = expanded ? ORDER : ORDER.filter(function (id) { return D[id].primary; });
    shown.filter(function (id) { return id !== featId; }).forEach(function (id) {
      var d = D[id];
      var b = el('button', 'dm2-card', img(d, 56) + '<span class="dm2-pill">' + d.tag + '</span><b>' + d.name + '</b><p>' + trunc(d.text, 105) + '</p>');
      b.type = 'button'; b.setAttribute('data-id', id);
      b.addEventListener('click', function () { select(id); });
      grid.appendChild(b);
    });
    if (more) more.hidden = expanded || ORDER.every(function (id) { return D[id].primary; });
  }

  function select(id) { paintFeat(id); paintGrid(id); }
  var moreHelp = document.querySelector('.ad-end button');
  var products = document.querySelector('.ad-end a');
  if (moreHelp) {
    moreHelp.setAttribute('aria-label', moreHelp.textContent);
    moreHelp.classList.add('dm-action');
    moreHelp.innerHTML = action('chat', moreHelp.textContent);
  }
  if (products) {
    products.setAttribute('aria-label', products.textContent);
    products.classList.add('dm-action');
    products.innerHTML = action('apps', products.textContent);
  }

  if (more) more.addEventListener('click', function () { expanded = true; paintGrid((location.hash || '#salon').slice(1)); });

  var start = location.hash.slice(1);
  if (!Object.prototype.hasOwnProperty.call(D, start)) start = ORDER[0];
  if (!D[start].primary) expanded = true;
  select(start);
  window.addEventListener('hashchange', function () {
    var id = location.hash.slice(1);
    if (!Object.prototype.hasOwnProperty.call(D, id)) return;
    if (!D[id].primary) expanded = true;
    select(id);
  });
})();
