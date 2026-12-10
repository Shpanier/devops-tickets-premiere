'use strict';
// The ledger in a SQLite file (DB_FILE). It outlives the process, on this machine only.
const fs = require('node:fs');
const path = require('node:path');

function sqliteStore(file) {
  const { DatabaseSync } = require('node:sqlite');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`CREATE TABLE IF NOT EXISTS tickets (n INTEGER PRIMARY KEY AUTOINCREMENT, buyer TEXT NOT NULL,
             run TEXT NOT NULL DEFAULT '', at TEXT NOT NULL);
           CREATE TABLE IF NOT EXISTS office (id INTEGER PRIMARY KEY CHECK (id = 1), open INTEGER NOT NULL);
           INSERT OR IGNORE INTO office (id, open) VALUES (1, 1);
           CREATE TABLE IF NOT EXISTS boots (n INTEGER PRIMARY KEY AUTOINCREMENT, host TEXT NOT NULL,
             version TEXT NOT NULL, at TEXT NOT NULL);`);
  // version 2 adds two columns; version 1 keeps working on the same table
  const cols = db.prepare('PRAGMA table_info(tickets)').all().map((c) => c.name);
  if (!cols.includes('kind')) db.exec("ALTER TABLE tickets ADD COLUMN kind TEXT NOT NULL DEFAULT 'regular'");
  if (!cols.includes('price')) db.exec('ALTER TABLE tickets ADD COLUMN price INTEGER NOT NULL DEFAULT 90');
  const insert = db.prepare('INSERT INTO tickets (buyer, run, kind, price, at) VALUES (?, ?, ?, ?, ?)');
  return {
    name: `sqlite:${path.resolve(file)}`,
    async init() {},
    async ping() {},
    async sell({ buyer, run, kind, price }) {
      return Number(insert.run(buyer, run, kind, price, new Date().toISOString()).lastInsertRowid);
    },
    async stats() {
      const r = db.prepare(`SELECT COUNT(*) AS sold, COALESCE(MAX(n), 0) AS last,
                              COALESCE(SUM(price), 0) AS revenue FROM tickets`).get();
      return { sold: Number(r.sold), last: Number(r.last), revenue: Number(r.revenue) };
    },
    async ticket(n) {
      const t = db.prepare('SELECT n, buyer, kind, price FROM tickets WHERE n = ?').get(n);
      return t ? { ticket: Number(t.n), buyer: t.buyer, kind: t.kind, price: Number(t.price) } : null;
    },
    async byRun(run) {
      return db.prepare('SELECT n, buyer FROM tickets WHERE run = ?').all(run).map((t) => [Number(t.n), t.buyer]);
    },
    async isOpen() { return db.prepare('SELECT open FROM office WHERE id = 1').get().open === 1; },
    async setOpen(v) { db.prepare('UPDATE office SET open = ? WHERE id = 1').run(v ? 1 : 0); },
    async boot(host, version) {
      return Number(db.prepare('INSERT INTO boots (host, version, at) VALUES (?, ?, ?)')
        .run(host, version, new Date().toISOString()).lastInsertRowid);
    },
    async hostsSeen() { return Number(db.prepare('SELECT COUNT(DISTINCT host) AS n FROM boots').get().n); },
  };
}

module.exports = { sqliteStore };
