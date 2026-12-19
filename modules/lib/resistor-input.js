'use strict';

const Q = require('./quantities');
const { ZError } = require('../../utils/guard');

// Symbols are case-sensitive where SI prefixes matter: mΩ is not MΩ.
const UNIT_FACTORS = Object.freeze({
  ohm: 1, Ohm: 1, OHM: 1, ohms: 1, Ohms: 1, OHMS: 1,
  'Ω': 1, 'Ω': 1, 'ω': 1,
  kΩ: 1e3, kΩ: 1e3, kOhm: 1e3, kohm: 1e3, kOhms: 1e3, kohms: 1e3,
  mΩ: 1e-3, mΩ: 1e-3, mOhm: 1e-3, mohm: 1e-3,
  MΩ: 1e6, MΩ: 1e6, MOhm: 1e6, MOhms: 1e6,
});

const escapeRegExp = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const UNIT_PATTERN = Object.keys(UNIT_FACTORS)
  .sort((a, b) => b.length - a.length)
  .map(escapeRegExp)
  .join('|');

function resistorRegex(global = true) {
  return new RegExp(`(${Q.NUMBER})\\s*(${UNIT_PATTERN})(?![\\p{L}\\p{N}_])`, global ? 'gu' : 'u');
}

/** True only for a complete expression consisting of 2+ explicitly-unitized resistors joined by +. */
function isBareSeriesExpression(input) {
  const term = `(?:${Q.NUMBER})\\s*(?:${UNIT_PATTERN})(?![\\p{L}\\p{N}_])`;
  return new RegExp(`^\\s*${term}(?:\\s*\\+\\s*${term})+\\s*$`, 'u').test(String(input ?? ''));
}

function parseResistorList(input) {
  const source = String(input ?? '');
  const matches = [...source.matchAll(resistorRegex())];
  if (!matches.length) {
    throw new ZError('Masukkan minimal dua nilai resistor dengan satuan Ω, mΩ, kΩ, atau MΩ');
  }

  // A leading component count (e.g. "two resistors") is a quantity
  // descriptor, not a bare resistance value. Validate it separately.
  const countWords = { one: 1, two: 2, three: 3, four: 4, five: 5, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5 };
  const declared = source.match(/\b(\d+|one|two|three|four|five|satu|dua|tiga|empat|lima)\s+resistors?\b/iu);
  if (declared) {
    const token = declared[1].toLowerCase();
    const count = /^\d+$/.test(token) ? Number(token) : countWords[token];
    if (count !== matches.length) throw new ZError(`Jumlah resistor yang disebut (${count}) tidak cocok dengan ${matches.length} nilai resistor yang ditemukan`);
  }

  // Remove recognized quantities and a declared component count, then reject
  // any remaining bare numeric value (which could be mistaken for ohms).
  const residue = source.split('');
  for (const match of matches) {
    for (let i = match.index; i < match.index + match[0].length; i++) residue[i] = ' ';
  }
  if (declared) {
    for (let i = declared.index; i < declared.index + declared[0].length; i++) residue[i] = ' ';
  }
  const remaining = residue.join('').replace(/\b(?:resistors?|hambatan|seri|series|paralel|parallel|dan|and|elektronika|in)\b/giu, ' ');
  if (new RegExp(`(?:^|[^\\p{L}\\p{N}_])${Q.NUMBER}(?=$|[^\\p{L}\\p{N}_])`, 'u').test(remaining)) {
    throw new ZError('Setiap nilai resistor harus diikuti satuan yang dikenal (Ω, mΩ, kΩ, atau MΩ)');
  }

  const values = matches.map(match => {
    const factor = UNIT_FACTORS[match[2]];
    const value = Q.parseNumber(match[1]) * factor;
    if (!Number.isFinite(value) || value <= 0) {
      throw new ZError('Setiap nilai resistor harus finite dan lebih besar dari nol');
    }
    return value;
  });
  if (values.length > 100) throw new ZError('Rangkaian resistor dibatasi maksimal 100 komponen');
  return values;
}

module.exports = { isBareSeriesExpression, parseResistorList, UNIT_FACTORS };
