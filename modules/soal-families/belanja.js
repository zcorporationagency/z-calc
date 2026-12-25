'use strict';
/** Belanja, rasio, skala, kerja bersama, KPK/FPB cerita, dan debit. */
const { ZError } = require('../../utils/guard');
const { Fraction } = require('../../core/engines/fraction');
const { NUM, n, gcd, PER, show, rp, out, fractionOut, word } = require('./shared');

const FAMILIES = [];
FAMILIES.push({
  id: 'total-belanja-satuan-tunggal',
  re: new RegExp(`\\b(?:membeli|membelikan)\\s+${NUM}(?!.*\\b(?:dan|serta)\\s+\\d+\\s+[\\p{L}-]+\\s+(?:seharga|dengan\\s+harga))\\s+[\\p{L}-]+\\s+(?:dengan\\s+)?harga\\s+${NUM}\\s*(?:rupiah|rp)?\\s+(?:per|tiap|masing-masing)\\s+[\\p{L}-]+.*\\b(?:total|jumlah|bayar|dibayar)\\b`, 'iu'),
  run(m) {
    const quantity = n(m[1]), unitPrice = n(m[2]);
    if (!Number.isSafeInteger(quantity) || quantity <= 0) throw new ZError('Jumlah barang harus berupa integer positif');
    if (!Number.isFinite(unitPrice) || unitPrice < 0) throw new ZError('Harga per barang tidak boleh negatif');
    const total = quantity * unitPrice;
    return out({ formula: ['total = jumlah barang × harga per barang'], subst: `${show(quantity)} × ${rp(unitPrice)}`, steps: [`Jumlah barang = ${show(quantity)}`, `Harga per barang = ${rp(unitPrice)}`, `Total bayar = ${show(quantity)} × ${rp(unitPrice)} = ${rp(total)}`], result: total, unit: 'rupiah', verification: { kind: 'word-problem', context: { operation: 'purchase-total', givens: { quantity, unitPrice } } } });
  },
});
// ---- keluarga soal tambahan: belanja, rasio, skala, persen, kerja bersama, bertemu, KPK/FPB cerita, debit ----
FAMILIES.push(
  { // sisa uang setelah membeli (harga per satuan)
    id: 'sisa-uang', re: new RegExp(`\\buang\\b[^.]*?${NUM}\\s*(?:rupiah|rp)?.*?\\bmembeli\\s+${NUM}\\s+[a-z]+(?:\\s+[a-z]+)?\\s+(?:seharga|dengan harga)\\s+${NUM}\\s*(?:rupiah|rp)?\\s*(${PER}\\b|semuanya|seluruhnya|total)?.*?\\b(?:sisa|kembalian|kembali)`, 'i'),
    run(m) {
      const uang = n(m[1]), q = n(m[2]), harga = n(m[3]), flag = (m[4] || '').toLowerCase();
      if (!flag) throw new ZError('Harga itu per satuan atau untuk semuanya?', 'Tulis "per buku" atau "semuanya" setelah harganya');
      const total = /^(semuanya|seluruhnya|total)$/.test(flag) ? harga : q * harga, sisa = uang - total;
      if (sisa < 0) throw new ZError(`Uang kurang ${rp(-sisa)}`);
      return out({ formula: ['sisa = uang − total belanja'], subst: `${show(uang)} − ${/^(semuanya|seluruhnya|total)$/.test(flag) ? show(total) : `${show(q)} × ${show(harga)}`}`, steps: [`Total belanja = ${show(total)}`, `Sisa = ${show(uang)} − ${show(total)} = ${show(sisa)}`], result: sisa, unit: 'rupiah' });
    },
  },
  { // total belanja beberapa barang
    id: 'total-belanja', re: new RegExp(`(?=.*\\b(?:total|seluruh|semua|harus dibayar|membayar)\\b)${NUM}\\s+[a-z]+(?:\\s+[a-z]+)?\\s+(?:seharga|dengan harga)\\s+${NUM}\\s*(?:rupiah|rp)?\\s*${PER}\\s+[a-z]+.*?${NUM}\\s+[a-z]+(?:\\s+[a-z]+)?\\s+(?:seharga|dengan harga)\\s+${NUM}\\s*(?:rupiah|rp)?\\s*${PER}\\s+[a-z]+`, 'i'),
    run(m, text) {
      const items = [...text.matchAll(new RegExp(`${NUM}\\s+[a-z]+(?:\\s+[a-z]+)?\\s+(?:seharga|dengan harga)\\s+${NUM}\\s*(?:rupiah|rp)?\\s*${PER}\\s+[a-z]+`, 'gi'))].map((x) => [n(x[1]), n(x[2])]);
      const total = items.reduce((a, [q, h]) => a + q * h, 0);
      return out({ formula: ['total = Σ (jumlah × harga satuan)'], subst: items.map(([q, h]) => `${show(q)} × ${show(h)}`).join(' + '), steps: [...items.map(([q, h]) => `${show(q)} × ${show(h)} = ${show(q * h)}`), `Total = ${show(total)}`], result: total, unit: 'rupiah' });
    },
  },
  { // perbandingan + jumlah
    id: 'perbandingan', re: new RegExp(`\\bperbandingan\\b.*?\\b(\\d+)\\s*:\\s*(\\d+)\\b.*?\\b(?:jumlah(?:nya)?|total)\\b\\D*?${NUM}`, 'i'),
    run(m, text) {
      const a = Number(m[1]), b = Number(m[2]), total = n(m[3]);
      if (a + b === 0) throw new ZError('Perbandingan tidak boleh 0:0');
      const names = text.match(/\bperbandingan\s+(?:[a-z]+\s+)??([a-z]+)\s+dan\s+([a-z]+)\b/i);
      const last = (text.match(/([a-z]+)\s*$/i) || [])[1];
      const A = total * a / (a + b), B = total * b / (a + b);
      let pick = 0; let nameA = 'bagian 1', nameB = 'bagian 2';
      if (names) { nameA = names[1]; nameB = names[2]; if (last && last.toLowerCase() === nameB.toLowerCase()) pick = 1; }
      return out({ formula: ['bagian = (rasio / jumlah rasio) × total'], subst: `${a}+${b} = ${a + b} bagian; 1 bagian = ${show(total / (a + b))}`, steps: [`${nameA} = ${a}/${a + b} × ${show(total)} = ${show(A)}`, `${nameB} = ${b}/${a + b} × ${show(total)} = ${show(B)}`], result: pick ? B : A, resultLines: [`${nameA} = ${show(A)}`, `${nameB} = ${show(B)}`], verification: { kind: 'word-problem', context: { operation: 'ratio-share', givens: { a, b, total, pick: pick ? 'b' : 'a' } } } });
    },
  },
  { // skala peta: jarak sebenarnya
    id: 'skala-peta', re: new RegExp(`\\bskala\\b.*?1\\s*:\\s*${NUM}.*?\\bjarak\\b.*?\\b(?:peta|gambar)\\b\\s*(?:adalah\\s+)?${NUM}\\s*cm`, 'i'),
    run(m) { const sc = n(m[1]), d = n(m[2]), cm = d * sc, km = cm / 100000; return out({ formula: ['jarak sebenarnya = jarak peta × penyebut skala'], subst: `${show(d)} cm × ${show(sc)} ÷ 100000`, steps: [`${show(d)} × ${show(sc)} = ${show(cm)} cm`, `${show(cm)} cm = ${show(km)} km`], result: km, unit: 'km', verification: { kind: 'word-problem', context: { operation: 'map-real-km', givens: { mapCm: d, scale: sc } } } }); },
  },
  { // skala peta: jarak pada peta
    id: 'skala-peta-balik', re: new RegExp(`\\bskala\\b.*?1\\s*:\\s*${NUM}.*?\\bjarak\\s+sebenarnya\\b\\D*?${NUM}\\s*km`, 'i'),
    run(m) { const sc = n(m[1]), km = n(m[2]), cm = km * 100000 / sc; return out({ formula: ['jarak peta = jarak sebenarnya / penyebut skala'], subst: `${show(km)} km = ${show(km * 100000)} cm; ÷ ${show(sc)}`, steps: [`${show(km * 100000)} / ${show(sc)} = ${show(cm)} cm`], result: cm, unit: 'cm', verification: { kind: 'word-problem', context: { operation: 'map-distance-cm', givens: { realKm: km, scale: sc } } } }); },
  },
  { // persen kenaikan / penurunan
    id: 'persen-perubahan', re: new RegExp(`\\bdari\\s+${NUM}\\s+(?:menjadi|jadi|ke)\\s+${NUM}\\b.*?\\bpersen\\b`, 'i'),
    run(m) {
      const a = n(m[1]), b = n(m[2]); if (a === 0) throw new ZError('Nilai awal tidak boleh 0');
      const p = (b - a) / a * 100;
      return out({ formula: ['persen perubahan = abs((akhir − awal) / awal × 100%)'], subst: `abs((${show(b)} − ${show(a)}) / ${show(a)} × 100)`, steps: [`Selisih = ${show(b - a)}`, `abs(${show(b - a)} / ${show(a)} × 100) = ${show(Math.abs(p))}%`], result: Math.abs(p), unit: p >= 0 ? '% kenaikan' : '% penurunan', verification: { kind: 'word-problem', context: { operation: 'percent-change-absolute', givens: { before: a, after: b } } } });
    },
  },
  { // bagian dari keseluruhan dalam persen
    id: 'persen-bagian', re: new RegExp(`^dari\\s+${NUM}\\s+[a-z]+,?\\s+(?:ada\\s+|sebanyak\\s+)?${NUM}(?:\\s+[a-z]+)?\\b.*?\\bpersen\\b`, 'i'),
    run(m) { const t = n(m[1]), a = n(m[2]); if (t === 0) throw new ZError('Total tidak boleh 0'); const p = a / t * 100; return out({ formula: ['persen = bagian / total × 100%'], subst: `${show(a)} / ${show(t)} × 100`, steps: [`${show(a)} / ${show(t)} = ${show(a / t)}`, `× 100% = ${show(p)}%`], result: p, unit: '%', verification: { kind: 'word-problem', context: { operation: 'percent-part', givens: { part: a, total: t } } } }); },
  },
  { // bekerja bersama
    id: 'kerja-bersama', re: new RegExp(`\\bdalam\\s+${NUM}\\s*(jam|hari|menit|minggu)\\b.*?\\bdalam\\s+${NUM}\\s*\\2\\b.*?\\bbersama`, 'i'),
    run(m) {
      const a = Number(String(m[1]).replace(',', '.')), b = Number(String(m[3]).replace(',', '.'));
      const f = Fraction.parse(String(a)).mul(Fraction.parse(String(b))).div(Fraction.parse(String(a)).add(Fraction.parse(String(b))));
      return fractionOut(f, { formula: ['1/t = 1/a + 1/b  →  t = a×b / (a+b)'], subst: `${a}×${b} / (${a}+${b})`, steps: [`${a}×${b} = ${a * b}`, `${a}+${b} = ${a + b}`, `t = ${f} ${m[2]}`], unit: m[2], verification: { kind: 'word-problem', context: { operation: 'work-together', givens: { a, b } } } });
    },
  },
  { // dua kendaraan saling mendekat
    id: 'bertemu', re: new RegExp(`\\bberjarak\\s+${NUM}\\s*km\\b(?!.*\\b(?:searah|menyusul)\\b).*?${NUM}\\s*km\\s*/\\s*jam.*?${NUM}\\s*km\\s*/\\s*jam.*?\\b(?:bertemu|berpapasan)`, 'i'),
    run(m) { const d = n(m[1]), v1 = n(m[2]), v2 = n(m[3]), t = d / (v1 + v2); return out({ formula: ['t = jarak / (v₁ + v₂)'], subst: `${show(d)} / (${show(v1)} + ${show(v2)})`, steps: [`Kecepatan gabungan = ${show(v1 + v2)} km/jam`, `t = ${show(d)} / ${show(v1 + v2)} = ${show(t)} jam`, `Bertemu ${show(v1 * t)} km dari titik awal kendaraan pertama`], result: t, unit: 'jam', verification: { kind: 'word-problem', context: { operation: 'meeting-time', givens: { distance: d, v1, v2 } } } }); },
  },
  { // KPK dalam cerita
    id: 'kpk-cerita', re: new RegExp(`\\b(?:tiap|setiap)\\s+${NUM}\\s*(detik|menit|jam|hari|minggu)\\b.*?\\b(?:tiap|setiap)\\s+${NUM}\\s*\\2\\b.*?\\b(?:bersamaan|bersama|serentak)`, 'i'),
    run(m, text) {
      const unit = m[2], vals = [...text.matchAll(new RegExp(`\\b(?:tiap|setiap)\\s+${NUM}\\s*${unit}\\b`, 'gi'))].map((x) => n(x[1]));
      if (vals.length < 2 || vals.some(v => !Number.isSafeInteger(v) || v <= 0)) throw new ZError('Selang waktu untuk KPK harus berupa integer positif');
      const l = vals.reduce((a, b) => a / gcd(a, b) * b);
      return out({ formula: ['KPK dari semua selang waktu'], subst: `KPK(${vals.join(', ')})`, steps: [`KPK(${vals.join(', ')}) = ${show(l)}`], result: l, unit, verification: { kind: 'word-problem', context: { operation: 'kpk-story', givens: { values: vals } } } });
    },
  },
  { // FPB dalam cerita
    id: 'fpb-cerita', re: new RegExp(`\\b${NUM}\\s+[a-z]+\\s+dan\\s+${NUM}\\s+[a-z]+\\b.*?\\b(?:dibagi|dibagikan|dikemas|dimasukkan)\\b.*?\\bsama\\b.*?\\b(?:paling banyak|maksimal|terbanyak)\\b`, 'i'),
    run(m) { const a = n(m[1]), b = n(m[2]); if (![a,b].every(Number.isSafeInteger) || a <= 0 || b <= 0) throw new ZError('Jumlah untuk FPB harus berupa integer positif'); const g = gcd(a, b); return out({ formula: ['FPB dari kedua jumlah'], subst: `FPB(${show(a)}, ${show(b)})`, steps: [`FPB(${show(a)}, ${show(b)}) = ${show(g)}`, `Tiap kelompok: ${show(a / g)} dan ${show(b / g)}`], result: g, label: 'kelompok terbanyak', verification: { kind: 'word-problem', context: { operation: 'fpb-story', givens: { a, b } } } }); },
  },
  { // debit: waktu mengisi bak
    id: 'debit', re: new RegExp(`(?=.*\\b(?:penuh|terisi|habis|dikuras|kosong|diisi)\\b)${NUM}\\s*liter\\s*/\\s*(menit|detik|jam).*?${NUM}\\s*liter`, 'i'),
    run(m) { const q = n(m[1]), v = n(m[3]); if (q === 0) throw new ZError('Debit tidak boleh 0'); const t = v / q; return out({ formula: ['waktu = volume / debit'], subst: `${show(v)} liter / ${show(q)} liter/${m[2]}`, steps: [`${show(v)} / ${show(q)} = ${show(t)} ${m[2]}`], result: t, unit: m[2], verification: { kind: 'word-problem', context: { operation: 'flow-time', givens: { volume: v, rate: q } } } }); },
  },
);

module.exports = FAMILIES;
