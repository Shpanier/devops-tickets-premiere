'use strict';
// The concert this box office sells, the promo code of the concert, and the size of its ticket-template cache.
// All three come from the office's ID, so every student has a different concert.
const BANDS = [
  ['Kernel Panic', 'PANIC20'],
  ['The Containers', 'CONTAIN20'],
  ['Null Pointers', 'NULL20'],
  ['Merge Conflict', 'MERGE20'],
  ['Race Condition', 'RACE20'],
  ['The Rollbacks', 'ROLLBACK20'],
  ['Cache Miss', 'MISS20'],
  ['Dead Letter Queue', 'QUEUE20'],
];
const CACHE_MIB = [64, 96, 128];

function eventFor(officeId) {
  const n = Number(String(officeId).replace(/\D/g, '')) || 0;
  const [band, promo] = BANDS[n % BANDS.length];
  return { name: `${band} live`, promo, cacheMiB: CACHE_MIB[n % CACHE_MIB.length] };
}

module.exports = { eventFor, BANDS };
