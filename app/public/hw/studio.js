/* Template Studio: drag-and-drop editor for the Hardware Hub template JSON (hw/core.js). All units are millimetres.
   Preview = the real renderer, so it matches printing. Storage here is this browser (key hw.tpl.*); cloud sync comes with the templates API. */
'use strict';
(function () {
const core = auzHw; const $ = (s) => document.querySelector(s);
const PRESETS = {
  'Receipt 80 mm': { kind: 'receipt', page: { w: 80, h: null, margin: { t: 4, b: 4 } }, elements: [
    T('shop', 4, 3, 72, '{{shop.name}}', { size: 13, bold: 1, align: 'center' }), T('inv', 4, 11, 72, 'Bill {{no}}  {{date}}', { size: 8, align: 'center' }),
    { id: 'tbl', type: 'table', x: 4, y: 18, w: 72, rows: 'lines', size: 8, cols: [{ label: 'Item', field: 'name', w: 40 }, { label: 'Qty', field: 'qty', w: 10, align: 'right' }, { label: 'Amt', field: 'amt', w: 22, align: 'right' }] },
    T('tot', 4, 30, 72, 'TOTAL {{total}}', { size: 11, bold: 1, align: 'right' })] },
  'Receipt 58 mm': { kind: 'receipt', page: { w: 58, h: null, margin: { t: 3, b: 3 } }, elements: [
    T('shop', 2, 2, 54, '{{shop.name}}', { size: 11, bold: 1, align: 'center' }),
    { id: 'tbl', type: 'table', x: 2, y: 10, w: 54, rows: 'lines', size: 7, cols: [{ label: 'Item', field: 'name', w: 30 }, { label: 'Qty', field: 'qty', w: 8, align: 'right' }, { label: 'Amt', field: 'amt', w: 16, align: 'right' }] },
    T('tot', 2, 24, 54, 'TOTAL {{total}}', { size: 10, bold: 1, align: 'right' })] },
  'Invoice A4': { kind: 'invoice', page: { w: 210, h: 297, margin: { t: 10, b: 12 } }, elements: [
    T('shop', 12, 12, 120, '{{shop.name}}', { size: 20, bold: 1 }), T('title', 140, 12, 58, 'TAX INVOICE', { size: 14, bold: 1, align: 'right' }),
    { id: 'ln', type: 'line', x: 12, y: 30, w: 186, h: 0 }, T('cust', 12, 34, 100, 'Billed to: {{customer.name}}', { size: 10 }), T('inv', 130, 34, 68, 'No {{no}}\n{{date}}', { size: 10, align: 'right' }),
    { id: 'tbl', type: 'table', x: 12, y: 52, w: 186, rows: 'lines', size: 9, cols: [{ label: 'Item', field: 'name', w: 90 }, { label: 'Qty', field: 'qty', w: 20, align: 'right' }, { label: 'Rate', field: 'rate', w: 36, align: 'right' }, { label: 'Amount', field: 'amt', w: 40, align: 'right' }] },
    T('tot', 118, 120, 80, 'Total {{total}}', { size: 14, bold: 1, align: 'right' }), { id: 'qr', type: 'qr', x: 12, y: 245, w: 28, h: 28, value: '{{no}}' }] },
  'Invoice A5': { kind: 'invoice', page: { w: 148, h: 210, margin: { t: 8, b: 8 } }, elements: [
    T('shop', 8, 8, 90, '{{shop.name}}', { size: 15, bold: 1 }), T('inv', 90, 8, 50, 'No {{no}}\n{{date}}', { size: 9, align: 'right' }),
    { id: 'tbl', type: 'table', x: 8, y: 30, w: 132, rows: 'lines', size: 8, cols: [{ label: 'Item', field: 'name', w: 70 }, { label: 'Qty', field: 'qty', w: 14, align: 'right' }, { label: 'Amount', field: 'amt', w: 36, align: 'right' }] },
    T('tot', 70, 100, 70, 'Total {{total}}', { size: 12, bold: 1, align: 'right' })] },
  'Roll label 50x25': { kind: 'label', page: { w: 50, h: 25 }, elements: [
    T('n', 2, 1.5, 46, '{{item.name}}', { size: 7, bold: 1, maxLines: 1 }), { id: 'bc', type: 'barcode', x: 2, y: 6, w: 46, h: 12, value: '{{item.barcode}}' }, T('p', 2, 19.5, 46, 'Rs {{item.price}}', { size: 9, bold: 1, align: 'right' })] },
  'Sheet A4 3x8 (63.5x33.9)': { kind: 'sheet', page: { w: 210, h: 297 }, sheet: { cols: 3, rows: 8, lw: 63.5, lh: 33.9, gx: 2.5, gy: 0, mt: 13, ml: 6, start: 0 }, elements: [
    T('n', 3, 2, 57, '{{item.name}}', { size: 8, bold: 1, maxLines: 1 }), { id: 'bc', type: 'barcode', x: 3, y: 8, w: 57, h: 16, value: '{{item.barcode}}' }, T('p', 3, 25.5, 57, 'Rs {{item.price}}', { size: 10, bold: 1, align: 'right' })] },
  'Shipping label 100x150': { kind: 'shipping', page: { w: 100, h: 150, margin: {} }, elements: [
    T('to', 5, 5, 90, 'To: {{customer.name}}\n{{customer.address}}', { size: 12, bold: 1 }), { id: 'bc', type: 'barcode', x: 5, y: 110, w: 90, h: 28, value: '{{no}}' }] },
};
function T(id, x, y, w, text, o) { return Object.assign({ id, type: 'text', x, y, w, text }, o); }
const SAMPLE = { shop: { name: 'Sample Store', address: '12 MG Road, Jodhpur', phone: '98765 43210', gstin: '08ABCDE1234F1Z5', footer: 'Thank you, visit again' }, subtotal: '1,299.00', discount: '', tax: '61.86', balance: '', payments: 'CASH 1,299.00', no: 'INV-0001', date: '04 Dec 2026', customer: { name: 'Asha Verma', address: '12 MG Road, Jodhpur' }, total: '1,299.00',
  lines: [{ name: 'Cotton shirt', qty: 2, rate: '499.00', amt: '998.00' }, { name: 'Belt', qty: 1, rate: '301.00', amt: '301.00' }],
  items: [{ name: 'Cotton shirt', barcode: '8901234567890', price: '499', qty: 12 }], item: { name: 'Cotton shirt', barcode: '8901234567890', price: '499' } };
const FIELDS = ['{{shop.name}}', '{{shop.address}}', '{{shop.phone}}', '{{shop.gstin}}', '{{shop.footer}}', '{{no}}', '{{date}}', '{{customer.name}}', '{{customer.phone}}', '{{customer.address}}', '{{customer.gstin}}', '{{subtotal}}', '{{discount}}', '{{tax}}', '{{total}}', '{{balance}}', '{{payments}}', '{{item.name}}', '{{item.barcode}}', '{{item.price}}'];
const ADD = { Text: () => T('', 5, 5, 40, 'Text', { size: 10 }), Barcode: () => ({ type: 'barcode', x: 5, y: 5, w: 40, h: 12, value: '{{item.barcode}}' }), 'QR code': () => ({ type: 'qr', x: 5, y: 5, w: 20, h: 20, value: '{{no}}' }),
  Line: () => ({ type: 'line', x: 5, y: 5, w: 40, h: 0 }), Rectangle: () => ({ type: 'rect', x: 5, y: 5, w: 30, h: 15, stroke: 0.3 }), Circle: () => ({ type: 'circle', x: 5, y: 5, w: 15, h: 15, stroke: 0.3 }),
  Table: () => ({ type: 'table', x: 5, y: 20, w: 70, rows: 'lines', size: 8, cols: [{ label: 'Item', field: 'name', w: 45 }, { label: 'Amt', field: 'amt', w: 25, align: 'right' }] }),
  Image: () => ({ type: 'image', x: 5, y: 5, w: 20, h: 20, src: '' }) };

let tpl, sel = null, hist = [], fut = [], scale = 3, tplId = null;
const fresh = (name) => { const p = JSON.parse(JSON.stringify(PRESETS[name])); return Object.assign({ v: 1, name }, p); };
const msg = (m) => { $('#msg').textContent = m; clearTimeout(msg.t); msg.t = setTimeout(() => ($('#msg').textContent = ''), 4000); };
const keys = () => Object.keys(localStorage).filter((k) => k.startsWith('hw.tpl.'));
function push() { hist.push(JSON.stringify(tpl)); if (hist.length > 80) hist.shift(); fut = []; }
function setTpl(t) { tpl = t; sel = null; hist = []; fut = []; draw(); }
function nid() { let i = 1; while (tpl.elements.some((e) => e.id === 'e' + i)) i++; return 'e' + i; }
const el = () => tpl.elements.find((e) => e.id === sel);
const boxH = (e) => (e.type === 'text' ? e.h || (e.size || 10) * 0.3528 * 1.3 : e.type === 'table' ? e.h || 20 : e.type === 'line' ? Math.max(e.h || 0, 1) : e.h);

function draw() {
  const pg = tpl.page; let h = pg.h; const errs = core.validate(tpl); let svg = '';
  try { svg = core.render(tpl, SAMPLE, { qr: (t) => { const q = qrcode(0, 'M'); q.addData(t); q.make(); const n = q.getModuleCount(); return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => (q.isDark(y, x) ? 1 : 0))); } })[0]; } catch (e) { svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + pg.w + ' 20"><text x="2" y="8" font-size="4" fill="red">' + String(e.message).replace(/</g, '&lt;') + '</text></svg>'; }
  if (h == null) h = +(/viewBox="0 0 [\d.]+ ([\d.]+)"/.exec(svg) || [0, 40])[1];
  const st = $('#stage'); st.style.width = pg.w * scale + 'px'; st.style.height = h * scale + 'px'; st.style.setProperty('--s', scale);
  const grid = $('#grid').checked ? 'background-image:linear-gradient(#0001 1px,transparent 1px),linear-gradient(90deg,#0001 1px,transparent 1px);background-size:' + 10 * scale + 'px ' + 10 * scale + 'px;' : '';
  let ov = '<svg class="ov" viewBox="0 0 ' + pg.w + ' ' + h + '" preserveAspectRatio="none">';
  if (tpl.kind === 'sheet') { const s = tpl.sheet; for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) ov += '<rect x="' + ((s.ml || 0) + c * (s.lw + (s.gx || 0))) + '" y="' + ((s.mt || 0) + r * (s.lh + (s.gy || 0))) + '" width="' + s.lw + '" height="' + s.lh + '" fill="none" stroke="#08f4" stroke-width=".2" stroke-dasharray="1 1" pointer-events="none"/>'; }
  const ox = tpl.kind === 'sheet' ? tpl.sheet.ml || 0 : 0, oy = tpl.kind === 'sheet' ? tpl.sheet.mt || 0 : 0;
  for (const e of tpl.elements) { const on = e.id === sel; ov += '<rect data-id="' + e.id + '" x="' + (e.x + ox) + '" y="' + (e.y + oy) + '" width="' + e.w + '" height="' + boxH(e) + '" fill="' + (on ? '#08f1' : 'transparent') + '" stroke="' + (on ? '#08f' : 'transparent') + '" stroke-width=".3" style="cursor:move"/>'; if (on) ov += '<rect data-id="' + e.id + '" data-rz="1" x="' + (e.x + ox + e.w - 1.5) + '" y="' + (e.y + oy + boxH(e) - 1.5) + '" width="3" height="3" fill="#08f" style="cursor:nwse-resize"/>'; }
  st.innerHTML = '<div style="position:absolute;inset:0;' + grid + '"></div><div style="position:absolute;inset:0">' + svg.replace(/width="[\d.]+mm" height="[\d.]+mm"/, 'style="width:100%;height:100%"') + '</div>' + ov + '</svg>';
  st.firstChild.style.zIndex = 0; $('#msg').textContent = errs.length ? errs[0] : '';
  props();
}
function props() {
  const t = $('#tplprops'); const pg = tpl.page; const f = (l, v, k, ty) => '<div class="prow"><label>' + l + '</label><input data-t="' + k + '" type="' + (ty || 'number') + '" step="0.1" value="' + (v == null ? '' : String(v).replace(/"/g, '&quot;')) + '"></div>';
  t.innerHTML = f('Name', tpl.name, 'name', 'text') + '<div class="prow"><label>Kind</label><select data-t="kind">' + core.KINDS.map((k) => '<option' + (k === tpl.kind ? ' selected' : '') + '>' + k + '</option>').join('') + '</select></div>' + f('Width mm', pg.w, 'w') + f('Height mm', pg.h, 'h') + (pg.h == null ? '<p class="mut">Empty height = roll that grows with the content.</p>' : '')
    + (tpl.kind === 'sheet' ? ['cols', 'rows', 'lw', 'lh', 'gx', 'gy', 'mt', 'ml', 'start'].map((k) => f({ cols: 'Columns', rows: 'Rows', lw: 'Label W', lh: 'Label H', gx: 'Gap X', gy: 'Gap Y', mt: 'Top margin', ml: 'Left margin', start: 'Start slot' }[k], tpl.sheet[k], 's.' + k)).join('') : '');
  const e = el(); const p = $('#props'); if (!e) { p.innerHTML = '<p class="mut">Select something on the page.</p>'; return; }
  const row = (l, k, ty, opts) => '<div class="prow"><label>' + l + '</label>' + (opts ? '<select data-e="' + k + '">' + opts.map((o) => '<option' + (String(e[k] || '') === o ? ' selected' : '') + '>' + o + '</option>').join('') + '</select>' : ty === 'area' ? '<textarea data-e="' + k + '" rows="3">' + String(e[k] || '').replace(/</g, '&lt;') + '</textarea>' : '<input data-e="' + k + '" type="' + (ty || 'number') + '" step="0.1" value="' + String(e[k] == null ? '' : e[k]).replace(/"/g, '&quot;') + '">') + '</div>';
  let h = '<b>' + e.type + '</b> ' + row('X mm', 'x') + row('Y mm', 'y') + (e.type === 'line' ? row('To X mm', 'w') + row('To Y mm', 'h') : row('Width', 'w') + (e.type === 'text' || e.type === 'table' ? '' : row('Height', 'h'))) + row('Rotate °', 'rot');
  if (e.type === 'text') h += row('Text', 'text', 'area') + row('Size pt', 'size') + row('Font', 'font', 0, ['sans', 'serif', 'mono']) + row('Align', 'align', 0, ['left', 'center', 'right']) + row('Bold', 'bold', 0, ['', '1']) + row('Colour', 'color', 'text') + row('Max lines', 'maxLines');
  if (e.type === 'barcode' || e.type === 'qr') h += row('Value', 'value', 'text');
  if (e.type === 'image') h += row('Picture', 'src', 'text') + '<div class="prow"><label>Upload</label><input type="file" accept="image/png,image/jpeg,image/webp" data-img="1"></div>';
  if (e.type === 'rect' || e.type === 'circle') h += row('Fill', 'fill', 'text') + row('Border mm', 'stroke') + row('Radius', 'radius');
  if (e.type === 'line') h += row('Thickness', 'stroke');
  if (e.type === 'table') h += row('Rows path', 'rows', 'text') + row('Font pt', 'size') + '<p class="mut">Columns: edit JSON below</p><textarea data-e="cols" rows="6">' + JSON.stringify(e.cols, null, 1).replace(/</g, '&lt;') + '</textarea>';
  h += '<div class="prow"><label>Show if</label><input data-c="path" placeholder="data path" value="' + (e.if ? e.if.path : '') + '"></div><button data-a="del">Delete element</button> <button data-a="dupel">Duplicate element</button>';
  p.innerHTML = h;
}
function setProp(scope, k, v) {
  push(); const target = scope === 'e' ? el() : scope === 's' ? tpl.sheet : tpl.page; const NUM = new Set(['x', 'y', 'w', 'h', 'rot', 'size', 'stroke', 'radius', 'maxLines', 'cols', 'rows', 'lw', 'lh', 'gx', 'gy', 'mt', 'ml', 'start']);
  if (scope === 'e' && k === 'cols') { try { target.cols = JSON.parse(v); } catch { msg('Columns JSON is not valid'); return; } }
  else if (scope === 'e' && k === 'bold') target.bold = v ? 1 : 0;
  else if (NUM.has(k) && !(scope === 'e' && k === 'rows')) { if (v === '') delete target[k]; else target[k] = +v; if (scope === 't' && k === 'h' && v === '') target.h = null; }
  else target[k] = v;
  draw();
}
document.addEventListener('change', async (ev) => {
  const t = ev.target;
  if (t.dataset.e) setProp('e', t.dataset.e, t.value);
  else if (t.dataset.t) { const k = t.dataset.t; if (k === 'name') { push(); tpl.name = t.value; draw(); } else if (k === 'kind') { push(); tpl.kind = t.value; if (t.value === 'sheet' && !tpl.sheet) tpl.sheet = { cols: 3, rows: 8, lw: 63.5, lh: 33.9, gx: 2.5, gy: 0, mt: 13, ml: 6, start: 0 }; draw(); } else if (k.startsWith('s.')) setProp('s', k.slice(2), t.value); else if (k === 'w' || k === 'h') { push(); tpl.page[k] = t.value === '' ? null : +t.value; draw(); } }
  else if (t.dataset.c) { push(); const e = el(); if (t.value) e.if = { path: t.value, op: 'truthy' }; else delete e.if; draw(); }
  else if (t.dataset.img && t.files[0]) { const f = t.files[0]; if (f.size > 400000) return msg('Picture is over 400 KB, use a smaller one'); const r = new FileReader(); r.onload = () => setProp('e', 'src', r.result); r.readAsDataURL(f); }
  else if (t.id === 'zoom') { scale = +t.value; draw(); } else if (t.id === 'grid') draw(); else if (t.id === 'pick') load(t.value);
});
// drag and resize (pointer events work with mouse, pen and touch)
let drag = null;
function stageDown(ev) {
  const id = ev.target.dataset && ev.target.dataset.id; if (!id) { sel = null; draw(); return; }
  sel = id; const e = el(); drag = { id, rz: !!ev.target.dataset.rz, sx: ev.clientX, sy: ev.clientY, x: e.x, y: e.y, w: e.w, h: e.h, moved: false }; ev.target.setPointerCapture && ev.target.setPointerCapture(ev.pointerId); draw();
}
window.addEventListener('pointermove', (ev) => {
  if (!drag) return; const e = tpl.elements.find((x) => x.id === drag.id); if (!e) return; const px = $('#stage').getBoundingClientRect().width / tpl.page.w; const snap = $('#snap').checked ? (v) => Math.round(v) : (v) => Math.round(v * 10) / 10;
  if (!drag.moved) { push(); drag.moved = true; } const dx = (ev.clientX - drag.sx) / px, dy = (ev.clientY - drag.sy) / px;
  if (drag.rz) { e.w = Math.max(1, snap(drag.w + dx)); if (e.type !== 'text' && e.type !== 'table') e.h = Math.max(e.type === 'line' ? 0 : 1, snap((drag.h || 0) + dy)); } else { e.x = snap(drag.x + dx); e.y = snap(drag.y + dy); }
  draw();
});
window.addEventListener('pointerup', () => { drag = null; });
document.addEventListener('keydown', (ev) => { if (ev.target.closest('input,textarea,select')) return; if ((ev.ctrlKey || ev.metaKey) && ev.key === 'z') { ev.preventDefault(); undo(); } else if (ev.key === 'Delete' && sel) del(); else if (sel && ev.key.startsWith('Arrow')) { ev.preventDefault(); push(); const e = el(); const d = ev.shiftKey ? 5 : 1; if (ev.key === 'ArrowLeft') e.x -= d; if (ev.key === 'ArrowRight') e.x += d; if (ev.key === 'ArrowUp') e.y -= d; if (ev.key === 'ArrowDown') e.y += d; draw(); } });
const undo = () => { if (!hist.length) return; fut.push(JSON.stringify(tpl)); tpl = JSON.parse(hist.pop()); draw(); };
const redo = () => { if (!fut.length) return; hist.push(JSON.stringify(tpl)); tpl = JSON.parse(fut.pop()); draw(); };
function del() { push(); tpl.elements = tpl.elements.filter((e) => e.id !== sel); sel = null; draw(); }
function dlg(html) { const d = document.createElement('div'); d.className = 'dlg'; d.innerHTML = '<div>' + html + '<p><button data-x>Close</button></p></div>'; d.addEventListener('click', (e) => { if (e.target === d || e.target.dataset.x != null) d.remove(); }); document.body.appendChild(d); return d; }
let cloudId = null, cloudList = [], cloudOk = false;
async function rpc(fn, args) { if (!sb) throw new Error('Not signed in'); const { data, error } = await sb.rpc(fn, args || {}); if (error) throw new Error(error.message); return data; }
async function save(as) {
  const errs = core.validate(tpl); if (errs.length) return msg('Not saved: ' + errs[0]);
  if (as) { tpl.name = tpl.name.replace(/( copy)*$/, '') + ' copy'; tplId = null; cloudId = null; }
  try { const r = await rpc('hw_template_publish', { p_id: cloudId, p: { name: tpl.name, kind: tpl.kind, doc: tpl } }); cloudId = r.id; tplId = null; await refreshPick(); draw(); msg('Saved to your account as version ' + r.version); return; }
  catch (e) { if (!/sign|authentication|Not signed|reach|connection|offline/i.test(e.message)) return msg('Not saved: ' + e.message); }
  tplId = tplId || 't' + Date.now().toString(36); tpl.rev = (tpl.rev || 0) + 1; localStorage.setItem('hw.tpl.' + tplId, JSON.stringify(tpl)); await refreshPick(); draw(); msg('Saved on this device only (sign in to save to your account)');
}
async function load(v) {
  if (v.startsWith('c:')) { try { const r = await rpc('hw_template_get', { p_id: v.slice(2), p_version: null }); cloudId = r.id; tplId = null; setTpl(r.doc); } catch (e) { msg(e.message); } return; }
  const raw = localStorage.getItem('hw.tpl.' + v.slice(2)); if (!raw) return; tplId = v.slice(2); cloudId = null; setTpl(JSON.parse(raw));
}
async function refreshPick() {
  try { cloudList = await rpc('hw_templates_list'); cloudOk = true; } catch { cloudList = []; cloudOk = false; }
  const esc = (x) => String(x).replace(/</g, '&lt;');
  $('#pick').innerHTML = '<option value="">Unsaved</option>' + (cloudList.length ? '<optgroup label="Your account">' + cloudList.map((t) => '<option value="c:' + t.id + '"' + (t.id === cloudId ? ' selected' : '') + '>' + esc(t.name) + ' (' + t.kind + ', v' + t.latest + ')</option>').join('') + '</optgroup>' : '')
    + (keys().length ? '<optgroup label="This device only">' + keys().map((k) => { const id = k.slice(7); let n = id; try { n = JSON.parse(localStorage[k]).name; } catch {} return '<option value="l:' + id + '"' + (id === tplId ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</optgroup>' : '');
  $('#msg').title = cloudOk ? '' : 'Not signed in: templates are kept on this device';
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b) return; const a = b.dataset.a;
  if (b.dataset.add) { push(); const e = ADD[b.dataset.add](); e.id = nid(); tpl.elements.push(e); sel = e.id; draw(); }
  else if (b.dataset.field) { const e = el(); if (e && (e.type === 'text' || e.type === 'barcode' || e.type === 'qr')) { push(); const k = e.type === 'text' ? 'text' : 'value'; e[k] = (e[k] || '') + b.dataset.field; draw(); } else msg('Select a text, barcode or QR element first'); }
  else if (a === 'new') { const d = dlg('<h3>New template</h3>' + Object.keys(PRESETS).map((n) => '<p><button data-p="' + n + '">' + n + '</button></p>').join('')); d.addEventListener('click', (e) => { const n = e.target.dataset.p; if (n) { tplId = null; cloudId = null; setTpl(fresh(n)); refreshPick(); d.remove(); } }); }
  else if (a === 'save') save(false); else if (a === 'saveas') save(true); else if (a === 'undo') undo(); else if (a === 'redo') redo();
  else if (a === 'del') del(); else if (a === 'dup' || a === 'dupel') { if (!sel) return msg('Select an element'); push(); const c = JSON.parse(JSON.stringify(el())); c.id = nid(); c.x += 3; c.y += 3; tpl.elements.push(c); sel = c.id; draw(); }
  else if (a === 'preview') { try { dlg('<div style="background:#ddd;padding:10px">' + core.render(tpl, SAMPLE, { qr: (t) => { const q = qrcode(0, 'M'); q.addData(t); q.make(); const n = q.getModuleCount(); return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => (q.isDark(y, x) ? 1 : 0))); } }).map((s) => '<div style="margin-bottom:8px;box-shadow:0 1px 6px #0004">' + s.replace(/width="([\d.]+)mm" height="[\d.]+mm"/, (m, w) => 'style="display:block;height:auto;width:' + Math.min(w * 3.78, 700) + 'px"') + '</div>').join('') + '</div>'); } catch (e) { msg(e.message); } }
  else if (a === 'print') { const errs = core.validate(tpl); if (errs.length) return msg(errs[0]); hardware.print.submit({ template: tpl, data: SAMPLE }).then((j) => msg('Test print: ' + j.state.replace(/_/g, ' '))); }
  else if (a === 'export') { const blob = new Blob([JSON.stringify(tpl, null, 1)], { type: 'application/json' }); const u = URL.createObjectURL(blob); const l = document.createElement('a'); l.href = u; l.download = tpl.name.replace(/[^\w-]+/g, '_') + '.auztpl.json'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 3000); }
  else if (a === 'import') $('#file').click();
});
async function fileChosen(ev) { const f = ev.target.files[0]; if (!f) return; try { const t = JSON.parse(await f.text()); const errs = core.validate(t); if (errs.length) return msg('Import refused: ' + errs[0]); tplId = null; cloudId = null; setTpl(t); refreshPick(); msg('Imported'); } catch { msg('That file is not a template'); } ev.target.value = ''; }
function boot() {
$('#stage').addEventListener('pointerdown', stageDown); $('#file').addEventListener('change', fileChosen);
$('#palette').innerHTML = Object.keys(ADD).map((k) => '<button data-add="' + k + '">' + k + '</button>').join('');
$('#fields').innerHTML = FIELDS.map((f) => '<button data-field="' + f + '">' + f.slice(2, -2) + '</button>').join('');
refreshPick(); setTpl(fresh('Receipt 80 mm'));
}
window.hwStudio = { boot, ready: false };
window.__studio = { get tpl() { return tpl; }, save, load, get cloudId() { return cloudId; } };
})();
