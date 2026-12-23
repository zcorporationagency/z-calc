'use strict';
/** 7.5.0: umur perbandingan, jumlah & selisih, harga satuan, bunga ringkas, diskon bertingkat. */
const { ZError } = require('../../utils/guard');
const { NUM, n, show, rp, out, MONEY, simple } = require('./shared');

const FAMILIES = [];
// ---- 7.5.0: umur perbandingan, jumlah & selisih, harga satuan dari total, diskon bertingkat ----
const askedName = (text, names) => {
  const m = text.match(/\bberapa(?:kah)?\s+(?:sekarang\s+)?umur\s+([a-z]+)/i) || text.match(/\bumur\s+([a-z]+)(?:\s+sekarang)?\s+(?:adalah\s+)?berapa/i);
  return m ? names.find((x) => x.toLowerCase() === m[1].toLowerCase()) : null;
};
FAMILIES.push(
  { // "umur ayah 3 kali umur anak. jumlah umur mereka 48"
    id: 'umur-perbandingan', re: /^\s*umur\s+([a-z]+)\s+(?:adalah\s+)?(\d+)\s*(?:kali|x)\s+(?:lipat\s+)?(?:dari\s+)?umur\s+([a-z]+)\s*[.,;]?\s*(?:dan\s+|jika\s+)?(jumlah|selisih)\s+umur\s+(?:mereka|keduanya|[a-z]+\s+dan\s+[a-z]+)\s+(?:adalah\s+)?(\d+)(?:\s+tahun)?[\s.,;]+(?:maka\s+)?(?:berapa(?:kah)?\s+(?:sekarang\s+)?umur\s+[a-z]+(?:\s+sekarang)?|umur\s+[a-z]+\s+(?:adalah\s+)?berapa)[\s?.]*$/i,
    run(m, text) {
      const [, A, ks, B, mode, ts] = m, k = Number(ks), total = Number(ts), sum = mode.toLowerCase() === 'jumlah';
      const div = sum ? k + 1 : k - 1;
      if (div <= 0) throw new ZError('Perbandingan umur tidak bisa menghasilkan selisih tersebut');
      const who = askedName(text, [A, B]);
      if (!who) throw new ZError('Nama pada pertanyaan tidak ada di soal');
      const b = total / div, v = who.toLowerCase() === B.toLowerCase() ? b : k * b;
      return simple(`umur ${B} = ${sum ? 'jumlah' : 'selisih'} ÷ (${k} ${sum ? '+' : '−'} 1)`, who.toLowerCase() === B.toLowerCase() ? `${total} ÷ ${div}` : `${k} × ${total} ÷ ${div}`, +v.toPrecision(12), { unit: 'tahun', label: `umur ${who}` });
    },
  },
  { // "jumlah dua bilangan 20 dan selisihnya 4"
    id: 'jumlah-selisih', re: new RegExp(`^\\s*jumlah\\s+(?:dua|2)\\s+(?:buah\\s+)?(?:bilangan|angka)\\s+(?:adalah\\s+)?${NUM}\\s*(?:,|dan)?\\s*(?:sedangkan\\s+)?selisih(?:nya|\\s+keduanya)?\\s+(?:adalah\\s+)?${NUM}[\\s.,;]+(?:maka\\s+)?(?:berapa(?:kah)?|tentukan|cari)\\b([a-z\\s]*)[?.\\s]*$`, 'i'),
    run(m) {
      const s = n(m[1]), d = Math.abs(n(m[2])), big = (s + d) / 2, small = (s - d) / 2, q = m[3].toLowerCase();
      const wantBig = /besar/.test(q), wantSmall = /kecil/.test(q);
      const base = { formula: ['besar = (jumlah + selisih) ÷ 2 ; kecil = (jumlah − selisih) ÷ 2'], subst: `(${show(s)} ${wantSmall ? '−' : '+'} ${show(d)}) ÷ 2`, steps: [`Terbesar = (${show(s)} + ${show(d)}) ÷ 2 = ${show(big)}`, `Terkecil = (${show(s)} − ${show(d)}) ÷ 2 = ${show(small)}`], result: wantSmall ? small : big };
      if (!wantBig && !wantSmall) base.resultLines = [`bilangan: ${show(big)} dan ${show(small)}`];
      return out(base);
    },
  },
  { // "jumlah 3 buku 15000. berapa harga 1 buku?"
    id: 'harga-dari-jumlah', re: new RegExp(`^\\s*(?:jumlah|total|harga)\\s+(?:harga\\s+)?${NUM}\\s+([a-z]+)\\s+(?:adalah\\s+)?${NUM}${MONEY}[\\s.,;]+(?:maka\\s+)?(?:berapa(?:kah)?\\s+)?harga\\s+(?:${NUM}\\s+|satu\\s+|se)\\2(?:\\s+berapa)?[\\s?.]*$`, 'i'),
    run(m) {
      const q = n(m[1]), total = n(m[3]), q2 = m[4] ? n(m[4]) : 1;
      if (!q) throw new ZError('Jumlah tidak boleh 0');
      return simple('harga satuan × jumlah baru', `${show(total)} / ${show(q)} × ${show(q2)}`, total / q * q2, { unit: 'rupiah' });
    },
  },
  { // "bunga tunggal 1000000 5% 3 bulan"
    id: 'bunga-tunggal-ringkas', re: new RegExp(`^\\s*bunga\\s+tunggal\\s+(?:rp\\s*)?${NUM}${MONEY}\\s+${NUM}\\s*(?:%|persen)(\\s*(?:per\\s+|/\\s*)(?:tahun|bulan))?\\s+(?:selama\\s+)?${NUM}\\s+(bulan|tahun)\\s*[?.]*$`, 'i'),
    run(m) {
      const P = n(m[1]), r = n(m[2]), perMonth = /bulan/i.test(m[3] || ''), span = n(m[4]), unit = m[5].toLowerCase();
      const periods = perMonth ? (unit === 'bulan' ? span : span * 12) : (unit === 'tahun' ? span : span / 12);
      const interest = +(P * r / 100 * periods).toPrecision(12);
      return out({ formula: ['I = P × r × t ; M = P + I'], subst: `${show(P)} × ${r}% × ${show(periods)}`, steps: [`Bunga = ${show(interest)}`, `Total = ${show(P + interest)}`], result: interest, resultLines: [`Bunga = ${rp(interest)}`, `Total = ${rp(P + interest)}`], notes: m[3] ? undefined : ['Asumsi: suku bunga per tahun (tulis \"per bulan\" bila bulanan)'], verification: { kind: 'numeric-substitution', input: `${P}*${r}/100*${perMonth ? periods : unit === 'tahun' ? span : `${span}/12`}` } });
    },
  },
  { // diskon bertingkat: "harga 100000 diskon 20% 10%"
    id: 'diskon-bertingkat', re: new RegExp(`\\b(?:harga|berharga)\\s+(?:rp\\s*)?${NUM}(?:\\s*(?:rupiah|rp))?[\\s,]+(?:dapat\\s+|mendapat\\s+)?diskon\\s+((?:\\d+(?:[.,]\\d+)?\\s*(?:%|persen)\\s*(?:(?:\\+|,|lalu|kemudian|dan|terus)\\s*)?(?:diskon\\s+)?){2,})[\\s?.a-z]*$`, 'i'),
    run(m) {
      const start = n(m[1]), list = m[2].match(/\d+(?:[.,]\d+)?/g).map(n);
      if (list.some((d) => d > 100)) throw new ZError('Diskon tidak boleh lebih dari 100%');
      let v = start; const steps = list.map((d, i) => { const before = v; v = before * (1 - d / 100); return `Diskon ke-${i + 1} (${show(d)}%): ${show(before)} → ${show(v)}`; });
      return out({ formula: ['Diskon bertingkat: harga × (1 − d₁) × (1 − d₂) …'], subst: `${show(start)} ${list.map((d) => `× (1 − ${show(d)}/100)`).join(' ')}`, steps, result: +v.toPrecision(12), unit: 'rupiah', verification: { kind: 'numeric-substitution', input: `${start}${list.map((d) => `*(1-${d}/100)`).join('')}` } });
    },
  },
);

module.exports = FAMILIES;
