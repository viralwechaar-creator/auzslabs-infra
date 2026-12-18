/* AUZsStyle: what to CALL a style's two variant options. The data is unchanged (colour and size columns); only the
   names differ for a shop that does not sell clothing (Storage and Colour, Pack size, ...). Clothing shops see no change. */
'use strict';
const OPT = { names: null, busy: null };
const OPT_TYPES = [['clothing', 'Clothing', 'Colour', 'Size'], ['footwear', 'Footwear', 'Colour', 'Size'], ['grocery', 'Grocery & food', 'Pack size', 'Flavour'],
  ['electronics', 'Electronics', 'Colour', 'Storage'], ['beauty', 'Beauty & pharmacy', 'Shade', 'Size'], ['books', 'Books & stationery', 'Edition', 'Language'],
  ['jewellery', 'Jewellery', 'Metal', 'Size'], ['home', 'Home & furniture', 'Finish', 'Dimension'], ['hardware', 'Hardware & tools', 'Specification', 'Length'],
  ['sports', 'Sports & fitness', 'Colour', 'Size'], ['toys', 'Toys & games', 'Age group', 'Edition'], ['auto', 'Auto parts', 'Vehicle', 'Specification'],
  ['pet', 'Pet supplies', 'Pet', 'Pack size'], ['pharmacy', 'Pharmacy', 'Strength', 'Pack size'], ['service', 'Service', 'Option', 'Duration'],
  ['simple', 'Simple / general item', 'Option', 'Variant']];
function optLoad() {
  if (OPT.busy) return OPT.busy;
  OPT.busy = api('sty_option_names').then((r) => { OPT.names = r; return r; }, () => OPT.names).finally(() => { OPT.busy = null; });
  return OPT.busy;
}
// the names for the whole shop (all styles together) and whether they differ from the usual Colour / Size
function optNm() {
  const n = OPT.names; if (!n) return { a: 'Colour', b: 'Size', custom: false };
  const a = (n.opt1 && n.opt1.length) ? n.opt1.join(' / ') : 'Colour', b = (n.opt2 && n.opt2.length) ? n.opt2.join(' / ') : 'Size';
  return { a, b, custom: a !== 'Colour' || b !== 'Size' };
}
// the names for one style
function optOf(id) { const m = OPT.names && OPT.names.styles && OPT.names.styles[id]; return m || { type: 'clothing', opt1: 'Colour', opt2: 'Size' }; }
// rewrite the words size / colour (and their plurals) in an already translated label, only for a shop with its own names
function optT(s) {
  const n = optNm(); if (!n.custom || typeof s !== 'string') return s;
  return s.replace(/\b(sizes?|colours?)\b/gi, (m) => {
    const isSize = /^size/i.test(m), pl = /s$/i.test(m); let w = isSize ? n.b : n.a; if (!w) return m;
    if (pl && !/s$/i.test(w)) w += 's';
    return m[0] === m[0].toUpperCase() ? w[0].toUpperCase() + w.slice(1) : w[0].toLowerCase() + w.slice(1);
  });
}
// the Sizes and colours report tab is pointless when no style has either
const optNoVariants = () => !!(OPT.names && !OPT.names.hasOpt1 && !OPT.names.hasOpt2);
// load once after sign-in (not on the sign-in screen)
(function () { let tries = 0; const iv = setInterval(() => { tries++; if (typeof S !== 'undefined' && S.ctx) { clearInterval(iv); optLoad(); } else if (tries > 60) clearInterval(iv); }, 500); })();
