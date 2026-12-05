// Browser-only printers (WebUSB / Web Serial / Web Bluetooth) with fake browser devices.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const mem = {}; globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
const sent = []; let openFail = null; let staleOnce = false;
const usbDev = { vendorId: 0x0519, productId: 0x2013, productName: 'Receipt Printer', serialNumber: 'S1', configuration: { interfaces: [{ interfaceNumber: 0, alternates: [{ interfaceClass: 7, endpoints: [{ direction: 'in', type: 'bulk', endpointNumber: 1 }, { direction: 'out', type: 'bulk', endpointNumber: 2 }] }] }] },
  async open() { if (openFail) throw new Error(openFail); }, async close() {}, async selectConfiguration() {}, async claimInterface() { if (openFail) throw new Error(openFail); },
  async transferOut(ep, data) { if (staleOnce) { staleOnce = false; throw new Error('device gone'); } sent.push([ep, Array.from(data)]); return { status: 'ok' }; } };
globalThis.self = { navigator: { usb: { async requestDevice(o) { usbDev.filters = o.filters; return usbDev; }, async getDevices() { return [usbDev]; } } } };
require('../../app/public/hw/core.js'); require('../../app/public/hw/raw.js'); require('../../app/public/hw/webdev.js');
const wd = self.auzHw.webdev;
test('a USB printer is paired once, remembered, listed and written in chunks to its bulk-out endpoint', async () => {
  assert.deepEqual(wd.supported(), { usb: true, serial: false, bluetooth: false });
  const d = await wd.pair('usb'); assert.match(d.id, /^web:usb:/); assert.equal(d.connection, 'usb'); assert.ok(usbDev.filters.some((f) => f.classCode === 7));
  assert.equal(wd.list().length, 1); assert.equal((await wd.pair('usb')).id, d.id); assert.equal(wd.list().length, 1, 'same device is not added twice');
  const bytes = new Uint8Array(9000).fill(7); await wd.write(d.id, bytes);
  assert.deepEqual(sent.map((s) => s[1].length), [4096, 4096, 808]); assert.ok(sent.every((s) => s[0] === 2));
});
test('a stale connection is reopened once; a driver-locked printer gives a plain message', async () => {
  const id = wd.list()[0].id; sent.length = 0; staleOnce = true; await wd.write(id, Uint8Array.from([1, 2, 3])); assert.deepEqual(sent[0][1], [1, 2, 3]);
  wd.remove(id); const d = await wd.pair('usb'); openFail = 'Access denied.'; self.auzHw.webdev.remove(d.id); const d2 = await wd.pair('usb');
  await assert.rejects(() => wd.write(d2.id, Uint8Array.from([1])), (e) => e.code === 'DEVICE_BUSY' && /Windows driver/.test(e.message));
  openFail = null;
});
test('removing a printer forgets it; unsupported browsers refuse clearly', async () => {
  for (const x of wd.list()) wd.remove(x.id); assert.equal(wd.list().length, 0);
  await assert.rejects(() => wd.pair('serial'), /cannot use serial/); await assert.rejects(() => wd.write('web:usb:nope', Uint8Array.from([1])), /no longer set up/);
});
