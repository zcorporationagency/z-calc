'use strict';
/** Soal sekolah: pecahan, bagi rata, umur, dan geometri dalam kalimat. */
const { ZError } = require('../../utils/guard');
const { Fraction } = require('../../core/engines/fraction');
const { NUM, n, gcd, show, rp, out, fractionOut, UNITS_RE, lastWord, sq, cu } = require('./shared');

const FAMILIES = [];
// ---- soal sekolah dasar/menengah: pecahan, bagi rata, umur, geometri dalam kalimat ----
FAMILIES.push(
  { // sederhanakan pecahan
    id: 'sederhanakan-pecahan', re: /\bsederhanakan\s+pecahan\s+(-?\d+)\s*\/\s*(\d+)\b/i, // tanpa kata "pecahan" ditangani modul symbolic
    run(m) { const f = Fraction.of(Number(m[1]), Number(m[2])), g = gcd(Number(m[1]), Number(m[2])); return fractionOut(f, { formula: ['bagi pembilang dan penyebut dengan FPB'], subst: `${m[1]}/${m[2]}`, steps: [`FPB(${Math.abs(m[1])}, ${m[2]}) = ${g}`, `${m[1]}/${m[2]} = ${f}`] }); },
  },
  { // desimal → pecahan
    id: 'desimal-ke-pecahan', re: new RegExp(`\\bubah(?:lah|kan)?\\s+${NUM}\\s+(?:menjadi|ke|jadi)\\s+(?:bentuk\\s+)?pecahan`, 'i'),
    run(m) { const f = Fraction.parse(String(m[1]).replace(',', '.')); return fractionOut(f, { formula: ['desimal = pecahan per 10, 100, 1000…, lalu disederhanakan'], subst: `${m[1]}`, steps: [`${m[1]} = ${f}`] }); },
  },
  { // pecahan → desimal
    id: 'pecahan-ke-desimal', re: /\bubah(?:lah|kan)?\s+(-?\d+)\s*\/\s*(\d+)\s+(?:menjadi|ke|jadi)\s+(?:bentuk\s+)?desimal/i,
    run(m) { const v = Number(m[1]) / Number(m[2]); if (!Number(m[2])) throw new ZError('Penyebut tidak boleh 0'); return out({ formula: ['desimal = pembilang ÷ penyebut'], subst: `${m[1]} ÷ ${m[2]}`, steps: [`${m[1]} ÷ ${m[2]} = ${show(v)}`], result: v }); },
  },
  { // bagi rata
    id: 'bagi-rata', re: new RegExp(`\\b(?:memiliki|punya|mempunyai|ada)\\s+${NUM}\\s+(?:buah\\s+)?([a-z]+).*?\\b(?:membagi\\w*|dibagi\\w*)\\s+sama\\s+rata\\s+(?:kepada|ke|untuk)\\s+${NUM}`, 'i'),
    run(m) {
      const a = n(m[1]), k = n(m[3]); if (!k) throw new ZError('Pembagi tidak boleh 0');
      const q = Math.floor(a / k), r = a - q * k;
      return out({ formula: ['hasil bagi = jumlah ÷ banyak penerima'], subst: `${show(a)} ÷ ${show(k)}`, steps: [`${show(a)} ÷ ${show(k)} = ${show(q)}${r ? ` sisa ${show(r)}` : ''}`], result: r ? a / k : q, unit: m[2], notes: r ? [`Sisa ${show(r)} ${m[2]} tidak terbagi rata`] : undefined });
    },
  },
  { // persen dari jumlah (cerita)
    id: 'persen-jumlah', re: new RegExp(`\\b(?:terdapat|ada|memiliki|berjumlah)\\s+${NUM}\\s+[a-z]+.*?\\bsebanyak\\s+${NUM}\\s*(?:%|persen)`, 'i'),
    run(m) { const t = n(m[1]), p = n(m[2]), v = t * p / 100; return out({ formula: ['bagian = persen/100 × total'], subst: `${show(p)}/100 × ${show(t)}`, steps: [`${show(p)}/100 × ${show(t)} = ${show(v)}`], result: v }); },
  },
  { // sisa setelah digunakan
    id: 'sisa-pengurangan', re: new RegExp(`\\b(?:berisi|memiliki|punya|ada|terdapat)\\s+${NUM}\\s+([a-z]+).*?\\b(?:sebanyak\\s+)?${NUM}\\s+\\2\\s+(?:digunakan|dipakai|diambil|dijual|terjual|dimakan|dibuang|hilang|dikeluarkan|terpakai).*?\\b(?:tersisa|sisa)`, 'i'),
    run(m) { const a = n(m[1]), b = n(m[3]), v = a - b; if (v < 0) throw new ZError('Yang dipakai lebih banyak dari yang ada'); return out({ formula: ['sisa = awal − terpakai'], subst: `${show(a)} − ${show(b)}`, steps: [`${show(a)} − ${show(b)} = ${show(v)}`], result: v, unit: m[2] }); },
  },
  { // selisih umur
    id: 'umur', re: /\bumur\s+([a-z]+)\s+(\d+)\s+tahun\s+(lebih\s+tua|lebih\s+muda)\s+(?:daripada|dari)\s+umur\s+([a-z]+)\b.*?\bjika\s+umur\s+([a-z]+)\s+(\d+)\s+tahun.*?\bumur\s+([a-z]+)\s*$/i,
    run(m) {
      const A = m[1], d = Number(m[2]), older = /tua/i.test(m[3]), B = m[4], known = m[5], kv = Number(m[6]), ask = m[7];
      const diff = older ? d : -d; // umur A = umur B + diff
      let v;
      if (known.toLowerCase() === B.toLowerCase() && ask.toLowerCase() === A.toLowerCase()) v = kv + diff;
      else if (known.toLowerCase() === A.toLowerCase() && ask.toLowerCase() === B.toLowerCase()) v = kv - diff;
      else throw new ZError('Nama pada pertanyaan tidak cocok dengan soal');
      return out({ formula: ['umur A = umur B ± selisih'], subst: `${kv} ${known.toLowerCase() === B.toLowerCase() ? (diff >= 0 ? '+' : '−') : (diff >= 0 ? '−' : '+')} ${Math.abs(d)}`, steps: [`umur ${ask} = ${v} tahun`], result: v, unit: 'tahun' });
    },
  },
  { // harga proporsional: "5 kg beras seharga 75.000 ... harga 8 kg"
    id: 'harga-seharga', re: new RegExp(`\\b${NUM}\\s+([a-z]+)\\s+(?:[a-z]+\\s+)?seharga\\s+${NUM}\\s*(?:rupiah|rp)?\\b.*?\\bharga\\s+${NUM}\\s+\\2\\b`, 'i'),
    run(m) { const q = n(m[1]), total = n(m[3]), q2 = n(m[4]); if (!q) throw new ZError('Jumlah tidak boleh 0'); const unit = total / q, v = unit * q2; return out({ formula: ['harga satuan = total ÷ jumlah; harga baru = satuan × jumlah baru'], subst: `${show(total)} ÷ ${show(q)} × ${show(q2)}`, steps: [`Harga 1 ${m[2]} = ${show(unit)}`, `${show(q2)} ${m[2]} = ${show(v)}`], result: v, unit: 'rupiah' }); },
  },
  { // pergi-pulang beberapa hari
    id: 'pulang-pergi', re: new RegExp(`(?=.*\\b(?:pergi\\s+dan\\s+pulang|pulang\\s+pergi|pulang-pergi)\\b)\\bjarak\\b.*?${NUM}\\s*(km|m)\\b.*?${NUM}\\s*hari`, 'i'),
    run(m) { const d = n(m[1]), days = n(m[3]), v = 2 * d * days; return out({ formula: ['total = 2 × jarak × banyak hari'], subst: `2 × ${show(d)} × ${show(days)}`, steps: [`Sehari = 2 × ${show(d)} = ${show(2 * d)} ${m[2]}`, `${show(days)} hari = ${show(v)} ${m[2]}`], result: v, unit: m[2] }); },
  },
  { // pecahan dari kapasitas/total
    id: 'pecahan-dari', re: new RegExp(`\\b(\\d+)\\s*/\\s*(\\d+)\\s+bagian\\b.*?\\b(?:kapasitas|dari|total|seluruh\\w*)\\s+${NUM}\\s*([a-z]+)?`, 'i'),
    run(m) { const f = Fraction.of(Number(m[1]), Number(m[2])).mul(Fraction.parse(String(n(m[3])))); return fractionOut(f, { formula: ['bagian = pecahan × total'], subst: `${m[1]}/${m[2]} × ${show(n(m[3]))}`, steps: [`${m[1]}/${m[2]} × ${show(n(m[3]))} = ${f}`], unit: m[4] }); },
  },
  { // bangun datar & ruang dalam kalimat
    id: 'geometri-kalimat', re: /\b(?:persegi\s+panjang|persegi|segitiga|lingkaran|kubus|balok)\b(?=.*\b(?:keliling|luas|volume)\w*)/i,
    run(m, text) {
      const t = text.toLowerCase();
      const shape = (t.match(/\b(persegi\s+panjang|persegi|segitiga|lingkaran|kubus|balok)\b/) || [])[1].replace(/\s+/g, ' ');
      const ask = lastWord(t, ['keliling', 'luas permukaan', 'luas', 'volume']);
      const grab = (re) => { const x = t.match(new RegExp(`${re}(?:nya)?\\s+(?:sebesar\\s+|adalah\\s+)?${NUM}\\s*(${UNITS_RE})?`)); return x ? { v: n(x[1]), u: x[2] || '' } : null; };
      const need = (x, what) => { if (!x) throw new ZError(`Ukuran "${what}" tidak ditemukan di soal`, 'Tulis angka dan satuannya, mis. "panjang sisi 9 cm"'); return x; };
      let v, unit, formula, subst, steps, geometryVerification;
      if (shape === 'persegi') {
        const s_ = need(grab('(?:sisi|rusuk)'), 'sisi'), s = s_.v, u = s_.u;
        if (ask === 'keliling') { v = 4 * s; unit = u; formula = 'K = 4 × s'; subst = `4 × ${show(s)}`; }
        else { v = s * s; unit = sq(u); formula = 'L = s × s'; subst = `${show(s)} × ${show(s)}`; }
      } else if (shape === 'persegi panjang') {
        const p = need(grab('panjang'), 'panjang'), l = need(grab('lebar'), 'lebar');
        if (ask === 'keliling') { v = 2 * (p.v + l.v); unit = p.u; formula = 'K = 2 × (p + l)'; subst = `2 × (${show(p.v)} + ${show(l.v)})`; }
        else { v = p.v * l.v; unit = sq(p.u); formula = 'L = p × l'; subst = `${show(p.v)} × ${show(l.v)}`; }
      } else if (shape === 'segitiga') {
        const a = need(grab('alas'), 'alas'), h = need(grab('tinggi'), 'tinggi');
        if (ask !== 'luas') throw new ZError('Untuk segitiga hanya luas yang bisa dihitung dari alas dan tinggi');
        v = a.v * h.v / 2; unit = sq(a.u); formula = 'L = ½ × a × t'; subst = `½ × ${show(a.v)} × ${show(h.v)}`; geometryVerification = { kind: 'geometry', context: { family: '2d', shape: 'segitiga', parameters: { a: a.v, t: h.v }, checks: [{ goal: 'luas', actual: +v.toPrecision(12) }] } };
      } else if (shape === 'lingkaran') {
        const r_ = grab('(?:jari-?\\s?jari|radius)'), d_ = grab('diameter'), r = r_ ? r_.v : d_ ? d_.v / 2 : need(null, 'jari-jari');
        const u = (r_ || d_).u, pm = t.match(/\bpi\s*=\s*(\d+(?:\.\d+)?(?:\s*\/\s*\d+)?)/);
        const piText = pm ? pm[1].replace(/\s+/g, '') : null, pi = piText ? (piText.includes('/') ? Number(piText.split('/')[0]) / Number(piText.split('/')[1]) : Number(piText)) : Math.PI;
        if (ask === 'keliling') { v = 2 * pi * r; unit = u; formula = 'K = 2 × π × r'; subst = `2 × ${piText || 'π'} × ${show(r)}`; }
        else { v = pi * r * r; unit = sq(u); formula = 'L = π × r²'; subst = `${piText || 'π'} × ${show(r)}²`; }
      } else if (shape === 'kubus') {
        const s_ = need(grab('(?:rusuk|sisi)'), 'rusuk'), s = s_.v;
        if (ask === 'luas permukaan' || ask === 'luas') { v = 6 * s * s; unit = sq(s_.u); formula = 'L = 6 × s²'; subst = `6 × ${show(s)}²`; }
        else { v = s ** 3; unit = cu(s_.u); formula = 'V = s³'; subst = `${show(s)}³`; }
        geometryVerification = { kind: 'geometry', context: { family: '3d', shape: 'kubus', parameters: { s }, checks: [{ goal: ask === 'luas permukaan' || ask === 'luas' ? 'luas permukaan' : 'volume', actual: +v.toPrecision(12) }] } };
      } else { // balok
        const p = need(grab('panjang'), 'panjang'), l = need(grab('lebar'), 'lebar'), h = need(grab('tinggi'), 'tinggi');
        if (ask === 'luas permukaan' || ask === 'luas') { v = 2 * (p.v * l.v + p.v * h.v + l.v * h.v); unit = sq(p.u); formula = 'L = 2(pl + pt + lt)'; subst = `2(${show(p.v)}×${show(l.v)} + ${show(p.v)}×${show(h.v)} + ${show(l.v)}×${show(h.v)})`; }
        else { v = p.v * l.v * h.v; unit = cu(p.u); formula = 'V = p × l × t'; subst = `${show(p.v)} × ${show(l.v)} × ${show(h.v)}`; }
      }
      steps = [`${subst} = ${show(v)}`];
      return out({ formula: [formula], subst, steps, result: +v.toPrecision(12), unit, verification: geometryVerification });
    },
  },
);

module.exports = FAMILIES;
