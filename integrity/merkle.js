'use strict';

const crypto = require('node:crypto');

function sha256(value) { return crypto.createHash('sha256').update(value).digest('hex'); }

/** Deterministic Merkle root: leaves bind path + byte size + file SHA-256. */
function merkleRoot(entries) {
  if (!Array.isArray(entries)) throw new TypeError('Merkle entries harus berupa array.');
  if (entries.length === 0) return sha256('Z-CALC-MERKLE-EMPTY-v1');
  let level = [...entries]
    .sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
    .map((entry) => {
      if (!entry || typeof entry.path !== 'string' || !Number.isSafeInteger(entry.size) || entry.size < 0 || !/^[a-f0-9]{64}$/.test(entry.sha256 || '')) throw new TypeError('Merkle entry tidak valid.');
      return sha256(`Z-CALC-MERKLE-LEAF-v1\0${entry.path}\0${entry.size}\0${entry.sha256}`);
    });
  while (level.length > 1) {
    const next = [];
    for (let i = 0; i < level.length; i += 2) {
      const right = level[i + 1] || level[i];
      next.push(sha256(`Z-CALC-MERKLE-NODE-v1\0${level[i]}\0${right}`));
    }
    level = next;
  }
  return level[0];
}

module.exports = { merkleRoot };
