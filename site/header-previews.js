(() => {
  const nav = document.querySelector('.u-top .u-nav');
  if (!nav) return;
  const previews = {
    'themes.html': {
      items: [
        ['Bailamos', 'https://auzslab.in/store.html?demo=bailamos', 'theme-previews/bailamos.jpg'],
        ['Kaarigari', 'kaarigari-preview/index.html', 'theme-previews/kaarigari.jpg?v=2'],
        ['Vishwakarma', 'vishwakarma-preview/index.html', 'theme-previews/vishwakarma.jpg'],
        ['Outpace', 'outpace-preview/index.html', 'theme-previews/outpace.jpg'],
        ['Studs', 'studs-preview/index.html', 'theme-previews/studs.jpg'],
        ['Salon', 'https://auzslab.in/salon/index.html?preview=1', 'theme-previews/salon.jpg'],
      ],
      all: 'See all themes',
    },
    'live-demo.html': {
      items: [
        ['AUZsStyle', 'live-demo.html#style', 'assets/demo-cards/style.png'],
        ['AUZsPOS', 'live-demo.html#pos', 'assets/demo-cards/pos.png'],
        ['AUZsLedger', 'live-demo.html#ledger', 'assets/demo-cards/ledger.png'],
        ['Salon Console', 'live-demo.html#salon', 'assets/demo-cards/salon.png'],
        ['AUZsReviews', 'live-demo.html#reviews', 'assets/demo-cards/reviews.png'],
      ],
      all: 'See all live demos',
    },
    'contact.html': {
      items: [
        ['Business enquiries', 'contact.html?as=business'],
        ['Developer partnerships', 'contact.html?as=developer'],
        ['Join the team', 'contact.html?as=career'],
      ],
    },
  };
  let active = null;

  function close() {
    if (!active) return;
    active.link.setAttribute('aria-expanded', 'false');
    active.panel.hidden = true;
    active = null;
  }

  function open(menu) {
    if (active === menu) return;
    close();
    active = menu;
    menu.link.setAttribute('aria-expanded', 'true');
    menu.panel.hidden = false;
  }

  for (const link of [...nav.querySelectorAll(':scope > a')]) {
    const href = link.getAttribute('href');
    const preview = previews[href];
    if (!preview) continue;
    const group = document.createElement('div');
    group.className = 'u-nav-preview';
    const panel = document.createElement('div');
    panel.className = 'u-nav-preview-panel';
    panel.id = 'nav-preview-' + href.replace('.html', '');
    panel.hidden = true;
    const list = document.createElement('div');
    list.className = 'u-nav-preview-list';
    for (const [label, url, thumbnail] of preview.items) {
      const item = document.createElement('a');
      item.className = 'u-nav-preview-item';
      item.href = url;
      if (thumbnail) {
        const image = document.createElement('img');
        image.src = thumbnail;
        image.alt = '';
        image.loading = 'lazy';
        item.append(image);
      }
      const text = document.createElement('span');
      const title = document.createElement('strong');
      title.textContent = label;
      const arrow = document.createElement('span');
      arrow.className = 'u-nav-preview-arrow';
      arrow.textContent = '↗';
      arrow.setAttribute('aria-hidden', 'true');
      text.append(title);
      item.append(text, arrow);
      list.append(item);
    }
    panel.append(list);
    if (preview.all) {
      const all = document.createElement('a');
      all.className = 'u-nav-preview-all';
      all.href = href;
      all.textContent = preview.all + ' →';
      panel.append(all);
    }
    link.setAttribute('aria-controls', panel.id);
    link.setAttribute('aria-expanded', 'false');
    link.before(group);
    group.append(link, panel);
    const menu = {group, link, panel};
    group.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') open(menu);
    });
    group.addEventListener('pointerleave', () => {
      if (active === menu && !group.contains(document.activeElement)) close();
    });
    group.addEventListener('focusin', () => open(menu));
    group.addEventListener('focusout', event => {
      if (active === menu && !group.contains(event.relatedTarget)) close();
    });
  }

  nav.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !active) return;
    event.preventDefault();
    const {link} = active;
    link.focus();
    close();
  });
  document.addEventListener('pointerdown', event => {
    if (active && !active.group.contains(event.target)) close();
  });
  window.addEventListener('resize', close);
})();
