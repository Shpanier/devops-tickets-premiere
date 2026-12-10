'use strict';
// The ledger in Postgres (DATABASE_URL): one ledger that every copy of the box office shares.
const { Pool } = require('pg');

function postgresStore(url) {
  const pool = new Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 2000 });
  const one = async (sql, args = []) => (await pool.query(sql, args)).rows[0];
  return {
    name: 'postgres',
    async init() {
      // several copies may start together: one of them creates the tables at a time
      const c = await pool.connect();
      try {
        await c.query('SELECT pg_advisory_lock(4821)');
        await c.query(`CREATE TABLE IF NOT EXISTS tickets (n BIGSERIAL PRIMARY KEY, buyer TEXT NOT NULL,
                         run TEXT NOT NULL DEFAULT '', at TIMESTAMPTZ NOT NULL DEFAULT now());
                       ALTER TABLE tickets ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'regular';
                       ALTER TABLE tickets ADD COLUMN IF NOT EXISTS price INTEGER NOT NULL DEFAULT 90;
                       CREATE TABLE IF NOT EXISTS office (id INTEGER PRIMARY KEY CHECK (id = 1), open BOOLEAN NOT NULL);
                       INSERT INTO office (id, open) VALUES (1, true) ON CONFLICT DO NOTHING;
                       CREATE TABLE IF NOT EXISTS boots (n BIGSERIAL PRIMARY KEY, host TEXT NOT NULL, version TEXT NOT NULL,
                         at TIMESTAMPTZ NOT NULL DEFAULT now());`);
      } finally {
        await c.query('SELECT pg_advisory_unlock(4821)').catch(() => {});
        c.release();
      }
    },
    async ping() { await pool.query('SELECT 1'); },
    async sell({ buyer, run, kind, price }) {
      return Number((await one('INSERT INTO tickets (buyer, run, kind, price) VALUES ($1, $2, $3, $4) RETURNING n',
        [buyer, run, kind, price])).n);
    },
    async stats() {
      const r = await one('SELECT COUNT(*) AS sold, COALESCE(MAX(n), 0) AS last, COALESCE(SUM(price), 0) AS revenue FROM tickets');
      return { sold: Number(r.sold), last: Number(r.last), revenue: Number(r.revenue) };
    },
    async ticket(n) {
      const t = await one('SELECT n, buyer, kind, price FROM tickets WHERE n = $1', [n]);
      return t ? { ticket: Number(t.n), buyer: t.buyer, kind: t.kind, price: Number(t.price) } : null;
    },
    async byRun(run) {
      return (await pool.query('SELECT n, buyer FROM tickets WHERE run = $1', [run])).rows.map((t) => [Number(t.n), t.buyer]);
    },
    async isOpen() { return (await one('SELECT open FROM office WHERE id = 1')).open; },
    async setOpen(v) { await pool.query('UPDATE office SET open = $1 WHERE id = 1', [v]); },
    async boot(host, version) {
      return Number((await one('INSERT INTO boots (host, version) VALUES ($1, $2) RETURNING n', [host, version])).n);
    },
    async hostsSeen() { return Number((await one('SELECT COUNT(DISTINCT host) AS n FROM boots')).n); },
  };
}

module.exports = { postgresStore };
