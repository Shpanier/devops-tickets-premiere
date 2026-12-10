'use strict';
// The box office: sells tickets to one concert. Version 2: two kinds of ticket, prices, a promo code.
const major = Number(process.versions.node.split('.')[0]);
if (major < 24) {
  console.error(`tickets needs Node 24 or newer, this is v${process.versions.node}`);
  process.exit(1);
}

const http = require('node:http');
const os = require('node:os');
const { version } = require('./package.json');
const config = require('./src/config');
const { openStore } = require('./src/store');
const { eventFor } = require('./src/event');
const { checkout, BadRequest } = require('./src/checkout');
const { makeQr, loadCache } = require('./src/qr');
const { readLimits } = require('./src/limits');
const { page } = require('./src/page');

const host = os.hostname();
const event = eventFor(config.officeId);
const store = openStore(config);
const started = Date.now();
const cache = config.cache ? loadCache(event.cacheMiB) : null;
const qr = makeQr(cache ? config.qrMs / 2 : config.qrMs, cache);
const hoard = [];   // the leak button: 16 MiB a press, until the stop button lets it go
// The stop button frees the leaked memory now, not at V8's next collection: a gc() of our own.
let collect = () => {};
try { require('node:v8').setFlagsFromString('--expose-gc'); collect = require('node:vm').runInNewContext('gc'); } catch {}
let bootNo = 0;
let draining = false;
let inFlight = 0;

const opened = () => Date.now() - started >= config.warmupMs;

function send(res, code, body) {
  const html = typeof body === 'string';
  res.writeHead(code, { 'Content-Type': html ? 'text/html; charset=utf-8' : 'application/json', Connection: 'close' });
  res.end(html ? body : JSON.stringify(body) + '\n');
}

async function stats() {
  return {
    event: event.name, ...(await store.stats()), open: await store.isOpen(), version, host, boot: bootNo,
    hosts_seen: await store.hostsSeen(), store: store.name, id: config.officeId,
    ...readLimits(), cache_mib: cache ? event.cacheMiB : 0,
    uptime_s: Math.round((Date.now() - started) / 1000), app_mib: Math.round(process.memoryUsage().rss / 1048576),
    leak_mib: hoard.length * 16,
  };
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  const q = Object.fromEntries(url.searchParams);
  if (p === '/health') return send(res, 200, { status: 'ok' });
  if (p === '/ready') {
    if (draining) return send(res, 503, { status: 'closing' });
    if (!opened()) return send(res, 503, { status: 'opening' });
    try { await store.ping(); } catch { return send(res, 503, { status: 'no database' }); }
    return send(res, 200, { status: 'ready' });
  }
  if (!opened()) return send(res, 503, { error: 'opening' });
  if (p === '/') return send(res, 200, page(event, version));
  if (p === '/stats') return send(res, 200, await stats());
  if (p === '/tickets') return send(res, 200, { tickets: await store.byRun(q.run || '') });
  if (p.startsWith('/ticket/')) {
    const t = await store.ticket(Number(p.slice(8)));
    return t ? send(res, 200, t) : send(res, 404, { error: 'no such ticket' });
  }
  if (p === '/admin/close' || p === '/admin/open') {
    await store.setOpen(p === '/admin/open');
    return send(res, 200, { open: await store.isOpen() });
  }
  if (p === '/buy') {
    if (!(await store.isOpen())) return send(res, 403, { error: 'sale closed' });
    let sale;
    try { sale = checkout(q, event); } catch (e) {
      if (e instanceof BadRequest) return send(res, 400, { error: e.message });
      throw e;
    }
    if (inFlight >= config.maxInflight) return send(res, 503, { error: 'busy' });
    inFlight++;
    try {
      await qr();
      const buyer = q.name || 'anonymous';
      const n = await store.sell({ buyer, run: q.run || '', kind: sale.kind, price: sale.price });
      return send(res, 200, { ticket: n, buyer, kind: sale.kind, price: sale.price, version, host, id: config.officeId });
    } finally { inFlight--; }
  }
  if (p === '/chaos/crash') { send(res, 200, { bye: true, host }); return setTimeout(() => process.exit(1), 20); }
  if (p === '/chaos/leak') {
    hoard.push(require('node:crypto').randomFillSync(Buffer.allocUnsafe(16 * 1024 * 1024)));
    return send(res, 200, { held_mib: hoard.length * 16, host });
  }
  if (p === '/chaos/leak/free') {
    const freed = hoard.length * 16;
    hoard.length = 0;
    collect();
    return send(res, 200, { freed_mib: freed, held_mib: 0, host });
  }
  if (p === '/chaos/freeze') { send(res, 200, { frozen: true, host }); return setTimeout(() => { for (;;) {} }, 20); }
  return send(res, 404, { error: 'not found' });
}

const server = http.createServer((req, res) => {
  handle(req, res).catch((e) => send(res, 500, { error: String(e.message || e) }));
});

function shutdown(signal) {
  console.log(`${signal}: closing in ${config.shutdownDelayMs} ms`);
  draining = true;
  setTimeout(() => server.close(() => process.exit(0)), config.shutdownDelayMs);
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

(async () => {
  await store.init();
  bootNo = await store.boot(host, version);
  server.listen(config.port, config.host, () => {
    console.log(`box office ${version} boot #${bootNo} on host ${host}: listening on http://${config.host}:${config.port} store=${store.name}`);
  });
})().catch((e) => {
  console.error(`cannot start: ${e.message}`);
  process.exit(1);
});
