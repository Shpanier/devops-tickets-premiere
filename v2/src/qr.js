'use strict';
// Drawing a ticket's QR code: CPU work. It runs in 8 slices, so the server keeps answering other requests between them.
const crypto = require('node:crypto');

function burnSlice(ms) {
  const start = process.cpuUsage();
  let x = 0;
  for (;;) {
    for (let i = 0; i < 2e4; i++) x += Math.sqrt(i);
    const u = process.cpuUsage(start);
    if ((u.user + u.system) / 1000 >= ms) return x;
  }
}

function makeQr(ms, cache) {
  return async function qr() {
    for (let i = 0; i < 8 && ms > 0; i++) {
      burnSlice(ms / 8);
      await new Promise((r) => setImmediate(r));
    }
    // with the cache on, every ticket reads its template from it
    if (cache) global.lastTemplateByte = cache[crypto.randomInt(cache.length)];
  };
}

// CACHE=on: the ticket templates are loaded into memory once, at start. Then a ticket needs half the CPU.
function loadCache(mib) {
  console.log(`loading the ticket templates into memory: ${mib} MiB`);
  const buf = Buffer.allocUnsafe(mib * 1024 * 1024);
  for (let o = 0; o < buf.length; o += 1024 * 1024) crypto.randomFillSync(buf, o, Math.min(1024 * 1024, buf.length - o));
  console.log('templates loaded');
  return buf;
}

module.exports = { makeQr, loadCache };
