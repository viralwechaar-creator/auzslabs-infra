/* Hardware Hub, no-download printers: USB (WebUSB), serial / Bluetooth-serial (Web Serial) and Bluetooth LE (Web Bluetooth),
   straight from the browser. Works in Chrome and Edge (computer and Android). Not in Safari or Firefox, and a USB printer that
   Windows already drives with its own printer driver cannot be opened this way (use normal printing for it, or the agent).
   Several devices are remembered per computer; the browser keeps the permission, so no pairing is needed again. */
(function (root) {
  'use strict';
  const KEY = 'hw.webdevs'; const nav = () => (root.navigator || {});
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
  const save = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) { /* ignore */ } };
  const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(16); };
  const supported = () => ({ usb: !!nav().usb, serial: !!nav().serial, bluetooth: !!nav().bluetooth });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const BLE_SERVICES = ['000018f0-0000-1000-8000-00805f9b34fb', '0000ffe0-0000-1000-8000-00805f9b34fb', '0000fff0-0000-1000-8000-00805f9b34fb', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', '49535343-fe7d-4ae5-8fa9-9fafd205e455'];
  const cache = new Map(); // id -> { write(bytes), close() }

  async function openUsb(dev) {
    try { await dev.open(); if (dev.configuration == null) await dev.selectConfiguration(1); } catch (e) { throw friendly(e, 'usb'); }
    let out = null, iface = null;
    for (const i of dev.configuration.interfaces) for (const a of i.alternates) { const ep = a.endpoints.find((x) => x.direction === 'out' && x.type === 'bulk'); if (ep && (a.interfaceClass === 7 || !out)) { out = ep; iface = i; } }
    if (!out) throw new Error('This USB device has no printer output.');
    try { await dev.claimInterface(iface.interfaceNumber); } catch (e) { throw friendly(e, 'usb'); }
    return { async write(b) { for (let i = 0; i < b.length; i += 4096) await dev.transferOut(out.endpointNumber, b.slice(i, i + 4096)); }, async close() { try { await dev.close(); } catch (e) { /* gone */ } } };
  }
  async function openSerial(port, baud) { await port.open({ baudRate: baud || 9600 }); const w = port.writable.getWriter(); return { async write(b) { for (let i = 0; i < b.length; i += 512) await w.write(b.slice(i, i + 512)); }, async close() { try { w.releaseLock(); await port.close(); } catch (e) { /* gone */ } } }; }
  async function openBle(dev) {
    const server = await dev.gatt.connect(); let ch = null;
    for (const s of await server.getPrimaryServices()) { for (const c of await s.getCharacteristics()) if (c.properties.write || c.properties.writeWithoutResponse) { ch = c; break; } if (ch) break; }
    if (!ch) { try { dev.gatt.disconnect(); } catch (e) { /* ignore */ } throw new Error('That Bluetooth device is not a printer.'); }
    return { async write(b) { for (let i = 0; i < b.length; i += 20) { const part = b.slice(i, i + 20); if (ch.properties.writeWithoutResponse) await ch.writeValueWithoutResponse(part); else await ch.writeValue(part); await sleep(15); } }, async close() { try { dev.gatt.disconnect(); } catch (e) { /* ignore */ } } };
  }
  function friendly(e, kind) {
    const m = String((e && e.message) || e); const x = new Error(/access denied|claim|networkerror|busy|in use/i.test(m) ? (kind === 'usb' ? 'This printer is in use by its Windows driver, so the browser cannot open it directly. Use normal printing for it, or install the AUZslab Agent.' : 'The printer is in use by another program.') : m); x.code = 'DEVICE_BUSY'; return x;
  }
  const same = (a, b) => a.vendorId === b.vendorId && a.productId === b.productId && (!a.serial || !b.serial || a.serial === b.serial);

  const api = {
    supported,
    list: () => read().map((d) => ({ id: d.id, kind: 'printer', source: 'web', name: d.name, connection: d.kind === 'serial' ? 'serial' : d.kind === 'bluetooth' ? 'bluetooth' : 'usb' })),
    // opens the browser's own device picker; must be called from a button click
    async pair(kind, opts) {
      const s = supported(); if (!s[kind]) throw new Error('This browser cannot use ' + kind + ' printers. Use Chrome or Edge.');
      let rec;
      if (kind === 'usb') { const d = await nav().usb.requestDevice({ filters: [{ classCode: 7 }, { vendorId: 0x04b8 }, { vendorId: 0x0519 }, { vendorId: 0x0dd4 }, { vendorId: 0x0483 }, { vendorId: 0x1fc9 }, { vendorId: 0x0a5f }, { vendorId: 0x0fe6 }, { vendorId: 0x28e9 }, { vendorId: 0x4348 }, { vendorId: 0x1a86 }] }); rec = { kind, name: d.productName || 'USB printer', key: { vendorId: d.vendorId, productId: d.productId, serial: d.serialNumber || '' } }; }
      else if (kind === 'serial') { const p = await nav().serial.requestPort(); const i = p.getInfo ? p.getInfo() : {}; rec = { kind, name: 'Serial printer' + (i.usbVendorId ? ' (' + i.usbVendorId.toString(16) + ':' + (i.usbProductId || 0).toString(16) + ')' : ''), baud: (opts && opts.baud) || 9600, key: { vendorId: i.usbVendorId || 0, productId: i.usbProductId || 0 } }; }
      else { const d = await nav().bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: BLE_SERVICES }); rec = { kind, name: d.name || 'Bluetooth printer', key: { name: d.name || '', id: d.id } }; apiBle.set(hash(JSON.stringify(rec.key)), d); }
      rec.id = 'web:' + kind + ':' + hash(JSON.stringify(rec.key)); const l = read().filter((x) => x.id !== rec.id); l.push(rec); save(l); return { id: rec.id, kind: 'printer', source: 'web', name: rec.name, connection: kind === 'bluetooth' ? 'bluetooth' : kind === 'serial' ? 'serial' : 'usb' };
    },
    remove(id) { const t = cache.get(id); if (t) { t.close(); cache.delete(id); } save(read().filter((x) => x.id !== id)); },
    async open(id) {
      if (cache.has(id)) return cache.get(id); const rec = read().find((x) => x.id === id); if (!rec) throw new Error('That printer is no longer set up on this computer.'); let t;
      if (rec.kind === 'usb') { const d = (await nav().usb.getDevices()).find((x) => same(rec.key, { vendorId: x.vendorId, productId: x.productId, serial: x.serialNumber || '' })); if (!d) throw new Error('The USB printer is not connected. Plug it in, or set it up again.'); t = await openUsb(d); }
      else if (rec.kind === 'serial') { const p = (await nav().serial.getPorts()).find((x) => { const i = x.getInfo ? x.getInfo() : {}; return (i.usbVendorId || 0) === rec.key.vendorId && (i.usbProductId || 0) === rec.key.productId; }); if (!p) throw new Error('The serial printer is not connected. Plug it in, or set it up again.'); t = await openSerial(p, rec.baud); }
      else { const d = apiBle.get(hash(JSON.stringify(rec.key))) || (nav().bluetooth.getDevices ? (await nav().bluetooth.getDevices()).find((x) => x.id === rec.key.id) : null); if (!d) throw new Error('Bluetooth printers must be set up again after the page is reloaded.'); t = await openBle(d); }
      cache.set(id, t); return t;
    },
    // sends bytes; one reconnect attempt if the connection went stale
    async write(id, bytes) {
      let t = await api.open(id);
      try { await t.write(bytes); } catch (e) { try { await t.close(); } catch (x) { /* ignore */ } cache.delete(id); t = await api.open(id); await t.write(bytes); }
    },
  };
  const apiBle = new Map();
  root.auzHw = Object.assign(root.auzHw || {}, { webdev: api });
})(typeof self !== 'undefined' ? self : this);
