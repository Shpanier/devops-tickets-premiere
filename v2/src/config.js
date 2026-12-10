'use strict';
// Every setting comes from an environment variable.
const env = process.env;

const STORES = ['memory', 'sqlite', 'postgres'];
if (!STORES.includes(env.STORE)) {
  console.error(`STORE is ${env.STORE ? `"${env.STORE}"` : 'not set'}: choose one of ${STORES.join(', ')}`);
  process.exit(1);
}
if (env.STORE === 'postgres' && !env.DATABASE_URL) {
  console.error('STORE is postgres but DATABASE_URL is not set');
  process.exit(1);
}

const num = (name, dflt) => (env[name] === undefined || env[name] === '' ? dflt : Number(env[name]));

module.exports = {
  host: env.HOST || '127.0.0.1',
  port: num('PORT', 3000),
  store: env.STORE,
  dbFile: env.DB_FILE || './data/tickets.db',
  databaseUrl: env.DATABASE_URL,
  officeId: env.OFFICE_ID || 'T-0000',
  warmupMs: num('WARMUP_MS', 3000),
  qrMs: num('QR_MS', 40),
  maxInflight: num('MAX_INFLIGHT', 3),
  shutdownDelayMs: num('SHUTDOWN_DELAY_MS', 0),
  cache: (env.CACHE || 'off') === 'on',
};
