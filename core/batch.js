'use strict';
/** Mode batch: baca banyak soal (satu per baris) dari file atau stdin, cetak "soal => hasil". */
const fs = require('fs');
const fmt = require('../utils/format');
const guard = require('../utils/guard');
const calculationExperience = require('../reasoning/calculation_experience');

function display(run) {
  const f = run.final;
  const base = f.resultLines ? f.resultLines.join(' | ') : typeof f.result === 'number' ? fmt.num(f.result, { digits: 12, thousands: true }) : String(f.result);
  return (f.label && !f.resultLines ? `${f.label} = ` : '') + base + (f.unit && !f.resultLines ? ` ${f.unit}` : '');
}
/**
 * Pecah teks jadi daftar soal.
 * - Format bernomor ("1. soal" / "2) soal"): baris yang tidak diawali nomor disambung ke soal sebelumnya
 *   (kalimat panjang yang dipotong ke beberapa baris), nomor dibuang dari soal tetapi dijaga untuk label.
 * - Format biasa: satu baris = satu soal; baris kosong dan baris berawalan # diabaikan.
 */
function parseItems(text) {
  const rows = text.split(/\r?\n/);
  const NUMBERED = /^\s*(\d+)\s*[.)]\s+(\S.*)$/;
  const numberedCount = rows.filter((r) => NUMBERED.test(r)).length;
  const items = [];
  if (numberedCount >= 2) {
    for (const raw of rows) {
      const m = raw.match(NUMBERED);
      if (m) items.push({ no: m[1], text: m[2].trim() });
      else if (raw.trim() && !raw.trim().startsWith('#') && items.length) items[items.length - 1].text += ' ' + raw.trim();
    }
    return items;
  }
  for (const raw of rows) { const l = raw.trim(); if (l && !l.startsWith('#')) items.push({ no: null, text: l }); }
  return items;
}
function parseLines(text) { return parseItems(text).map((i) => i.text); }

const { localize } = require('../utils/locale');

/** Baris penjelasan (rumus, substitusi, langkah, verifikasi) dari satu hasil. */
function explainLines(run) {
  const f = run.final, out = [];
  const list = (label, v) => { const arr = [].concat(v || []).filter(Boolean); arr.forEach((x, i) => out.push(`${i ? ' '.repeat(label.length + 2) : label + ': '}${x}`)); };
  // Keep the established batch text contract first; the structured experience
  // is appended so scripts written for 7.0 keep finding Rumus/Substitusi/Langkah.
  list('Rumus', f.formula); list('Substitusi', f.subst); list('Langkah', f.steps); list('Catatan', f.notes);
  if (f.verification) out.push(`Verifikasi: ${f.verification.status} — ${f.verification.reason}`);
  if (run && run.experience) out.push(...calculationExperience.renderLines(run.experience));
  return out;
}

/**
 * Jalankan banyak soal. opts.steps: sertakan rumus & langkah; opts.localize: angka gaya Indonesia (24.000 / 2,5).
 * @returns {{lines: string[], failed: number, total: number, entries: object[]}}
 */
function runBatch(text, pipeline, opts = {}) {
  const loc = (s) => (opts.localize ? localize(s) : s);
  let failed = 0; const lines = [], entries = [];
  const items = parseItems(text);
  for (const { no, text: input } of items) {
    const label = no ? `${no}. ${input.length > 60 ? input.slice(0, 57) + '…' : input}` : input;
    try {
      const run = pipeline.execute(input), result = loc(display(run)), steps = opts.steps ? explainLines(run).map(loc) : [];
      lines.push(`${label} => ${result}`, ...steps.map((s) => `      ${s}`));
      entries.push({ no, input, result, steps });
    } catch (e) {
      failed++; const msg = guard.humanize(e).title;
      lines.push(`${label} => GALAT: ${msg}`); entries.push({ no, input, error: msg });
    }
  }
  return { lines, failed, total: items.length, entries };
}

/** Isi file hasil: soal lengkap (tidak dipotong), jawaban, dan (opsional) langkah. */
function formatReport(entries, { source = '' } = {}) {
  const out = [`# Hasil Z-CALC${source ? ` — ${source}` : ''}`, ''];
  for (const e of entries) {
    out.push(`${e.no ? `${e.no}. ` : ''}${e.input}`);
    out.push(e.error ? `   GALAT: ${e.error}` : `   Jawaban: ${e.result}`);
    for (const s of e.steps || []) out.push(`   ${s}`);
    out.push('');
  }
  const bad = entries.filter((e) => e.error).length;
  out.push(`${entries.length - bad}/${entries.length} soal terjawab${bad ? `, ${bad} gagal` : ''}.`);
  return out.join('\n') + '\n';
}
const readFile = (file) => fs.readFileSync(file, 'utf8');
module.exports = { runBatch, formatReport, explainLines, parseLines, parseItems, display, readFile };
