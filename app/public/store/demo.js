/* Theme preview data for the storefront themes. Opened as /store.html?demo=minimal on auzslab.in: the page is a
   template filled with the AUZsStyle demo catalogue (GenX), not any business's live store. Ordering is switched off.
   `template` here is the DISPATCH value the caller (store.js) already resolved the requested ?demo= id to, by
   looking it up in the single theme registry (db/467, public_sfx_theme_registry()) -- this file never hardcodes
   which theme ids are real, so it can never fall silently out of date the way the pre-registry version of this
   file did (see fix/kaarigari-demo-theme-fallback, PR #1305). */
(function () {
  const slug = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  window.StoreDemo = {
    // The real AUZsStyle demo account's public store, shown with the chosen template and ordering switched off.
    live(d, template) {
      const fix = (v) => { if (typeof v === 'string') return v.startsWith('/uploads/') ? 'https://api.auzslab.in' + v : v; if (Array.isArray(v)) return v.map(fix); if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = fix(v[k]); return o; } return v; };
      const out = fix(d);
      out.config = { ...(out.config || {}), template: template || '1', announce: 'Template preview: ordering is switched off' };
      return out;
    },
    // Bailamos is its own preview: its own dishes and photos, never the AUZsStyle demo account's catalogue.
    bailamos(template) {
      const D = [
        ['Masala Chai', 'Hot drinks', 90, 'masala-chai', 'Cutting chai brewed strong with ginger and cardamom.'],
        ['Hazelnut Cappuccino', 'Hot drinks', 180, 'hazelnut-cappuccino', 'Slow espresso, steamed milk and a hazelnut finish.'],
        ['Cold Coffee', 'Cold drinks', 170, 'cold-coffee', 'Thick, chilled and just sweet enough.'],
        ['Hot Biscoff', 'Hot drinks', 210, 'hot-biscoff', 'Biscoff-spiced hot chocolate, made to order.'],
        ['Mocktails', 'Cold drinks', 160, 'mocktails', 'Fresh, fizzy and fruity, made to share.'],
        ['Vada Pav', 'Monsoon snacks', 70, 'vada-pav', 'Our OG monsoon snack, made hot with green chutney.'],
        ['Peri Peri Fries', 'Monsoon snacks', 150, 'peri-peri-fries', 'Crisp fries tossed in house peri peri.'],
        ['Cheese Maggi', 'Monsoon snacks', 130, 'cheese-maggi', 'Comfort in a bowl, loaded with cheese.'],
        ['Paneer Tikka Sandwich', 'Cafe plates', 220, 'paneer-tikka-sandwich', 'Chargrilled paneer tikka, grilled to a crunch.'],
        ['Penne Arrabbiata', 'Cafe plates', 280, 'penne-arrabbiata', 'Penne in a spicy tomato and garlic sauce.'],
        ['Soya Chaap', 'Cafe plates', 260, 'soya-chaap', 'Smoky soya chaap with mint chutney.'],
        ['Sizzling Brownie', 'Desserts', 240, 'sizzling-brownie', 'A warm brownie on a hot plate with ice cream.'],
      ];
      const img = (f) => '/store/bailamos/' + f + '.webp';
      const styles = D.map(([name, category, price, f, description]) => ({
        id: slug(name), name, category, brand: 'Bailamos', gender: '', fabric: '', season: '', collection: category, code: slug(name), description, details: '', washcare: '',
        price, mrp: price, badge: '', photoUrl: img(f), photos: [img(f)], colourPhotos: {},
        variants: [{ id: slug(name) + '-r', colour: '', size: 'Regular', price, left: 20 }],
      }));
      const cats = [...new Set(D.map((d) => d[1]))];
      const collections = cats.map((n) => ({ id: slug(n), name: n, image: '', imageUrl: '', styleIds: styles.filter((x) => x.category === n).map((x) => x.id) }));
      return {
        name: 'Bailamos Café & Bistro', shop: { name: 'Bailamos Café & Bistro', logoUrl: '/store/bailamos/logo.webp', address: 'Jodhpur, Rajasthan', phone: '' },
        styles, collections,
        config: { template: template || 'bailamos', brandName: 'Bailamos Café & Bistro', tagline: 'Good food. Your people. One more cup.', announce: 'Template preview: ordering is switched off', heroImages: [], stores: [], shipping: { fee: 0, freeOver: 0 }, pay: { cod: true }, policies: {}, faqs: [], founders: [] },
      };
    },
    async build(template) {
      const rows = await (await fetch('/studs-preview/catalog.json')).json();
      const img = (f) => '/store/genx-studio/' + f;
      const banner = { 'Denim in Motion': 'denim-wide', 'Field Notes': 'field-wide', 'Offbeat Streetwear': 'street-wide', 'Small Essentials': 'essentials-wide', 'Urban Carry': 'urban-wide' };
      const bannerUrl = (n) => '/store/demo-banners/' + (banner[n] || 'denim-wide') + '.jpg';
      const styles = rows.map((p) => {
        const per = Math.max(1, Math.round((p.stock || 0) / Math.max(1, p.sizes.length)));
        return {
          id: p.slug, name: p.name, category: p.category, brand: 'GenX', gender: 'Unisex', fabric: p.fabric, season: '', collection: p.collection, code: p.sku,
          description: p.description, details: [p.fabric, p.washcare].filter(Boolean).join('\n'), washcare: p.washcare, price: p.price, mrp: p.price, badge: '',
          photoUrl: img(p.files[0]), photos: p.files.map(img), colourPhotos: {},
          variants: p.sizes.map((sz) => ({ id: p.slug + '-' + slug(sz), colour: p.colour, size: sz, price: p.price, left: p.stock ? per : 0 })),
        };
      });
      const names = [...new Set(rows.map((p) => p.collection).filter(Boolean))];
      const collections = names.map((n) => ({ id: slug(n), name: n, image: bannerUrl(n), imageUrl: bannerUrl(n), styleIds: rows.filter((p) => p.collection === n).map((p) => p.slug) }));
      return {
        name: 'GenX Clothing', shop: { name: 'GenX Clothing', logoUrl: '', address: 'Jodhpur, Rajasthan', phone: '' },
        styles, collections,
        config: { template: template || '1', brandName: 'GenX Clothing', tagline: 'Streetwear, made loud', announce: 'Template preview: ordering is switched off', heroImages: ['denim-wide', 'street-wide', 'field-wide', 'essentials-wide'].map((n) => '/store/demo-banners/' + n + '.jpg'), heroTitle: 'GenX Clothing', heroCta: 'Shop now',
          stores: [
            ['GenX Studio, Jodhpur', 'Sardarpura, Jodhpur, Rajasthan 342003', 'Daily 11:00 to 21:00'],
            ['GenX Pop-up, Jaipur', 'C-Scheme, Jaipur, Rajasthan 302001', 'Daily 11:00 to 21:30'],
            ['GenX Store, Udaipur', 'Hiran Magri Sector 4, Udaipur, Rajasthan 313002', 'Daily 11:00 to 21:00'],
            ['GenX Store, Delhi', 'Hauz Khas Village, New Delhi 110016', 'Daily 12:00 to 22:00'],
            ['GenX Store, Mumbai', 'Linking Road, Bandra West, Mumbai 400050', 'Daily 12:00 to 22:00'],
            ['GenX Store, Bengaluru', 'Indiranagar 100 Feet Road, Bengaluru 560038', 'Daily 11:00 to 21:30'],
          ].map(([name, address, hours]) => ({ name, address, hours, phone: '', photo: '/store/store-architecture.jpg' })),
          shipping: { fee: 0, freeOver: 0 }, pay: { cod: true }, policies: {}, faqs: [], founders: [] },
      };
    },
  };
})();
