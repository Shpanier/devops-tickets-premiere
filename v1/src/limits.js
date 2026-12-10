'use strict';
// What the container was given, as the box office sees it from inside: its cgroup files.
const fs = require('node:fs');

const read = (f) => { try { return fs.readFileSync(`/sys/fs/cgroup/${f}`, 'utf8').trim(); } catch { return ''; } };

function readLimits() {
  const [quota, period] = read('cpu.max').split(' ');
  const mem = read('memory.max');
  const used = Number(read('memory.current') || 0);
  return {
    cpu_limit: !quota || quota === 'max' ? null : Math.round((Number(quota) / Number(period)) * 1000) / 1000,
    memory_limit_mib: !mem || mem === 'max' ? null : Math.round(Number(mem) / 1048576),
    memory_used_mib: used ? Math.round(used / 1048576) : null,
  };
}

module.exports = { readLimits };
