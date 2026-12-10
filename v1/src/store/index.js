'use strict';
// The ledger: where sold tickets are written. STORE chooses it: memory, sqlite or postgres.
// The Postgres driver is loaded in every mode, so an image without its node_modules fails at once.
require('pg');

function openStore(config) {
  if (config.store === 'memory') return require('./memory').memoryStore();
  if (config.store === 'sqlite') return require('./sqlite').sqliteStore(config.dbFile);
  return require('./postgres').postgresStore(config.databaseUrl);
}

module.exports = { openStore };
