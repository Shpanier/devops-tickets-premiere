'use strict';
// The ledger in the process's memory. It is gone when the process ends.

function memoryStore() {
  const tickets = [];
  const boots = [];
  let open = true;
  return {
    name: 'memory',
    async init() {},
    async ping() {},
    async sell({ buyer, run }) {
      tickets.push({ n: tickets.length + 1, buyer, run, at: new Date().toISOString() });
      return tickets.length;
    },
    async stats() {
      return { sold: tickets.length, last: tickets.length };
    },
    async ticket(n) {
      const t = tickets[n - 1];
      return t ? { ticket: t.n, buyer: t.buyer } : null;
    },
    async byRun(run) { return tickets.filter((t) => t.run === run).map((t) => [t.n, t.buyer]); },
    async isOpen() { return open; },
    async setOpen(v) { open = v; },
    async boot(host) { boots.push(host); return boots.length; },
    async hostsSeen() { return new Set(boots).size; },
  };
}

module.exports = { memoryStore };
