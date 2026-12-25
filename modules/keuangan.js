'use strict';
/**
 * Keuangan harian: cicilan (anuitas), bunga tunggal/majemuk, diskon, PPN/pajak.
 * Tarif selalu disebut eksplisit oleh pengguna.
 *
 * Semua aritmetika uang memakai Decimal/BigInt eksak (bukan Number): hasil antara dibulatkan ke sen
 * (setengah ke atas) persis seperti nota, sehingga tidak ada galat floating point dan tidak ada
 * pemotongan ke 12 digit pada nilai besar. Pembanding independen ada di verifier (kind 'finance-exact').
 */
const { ZError } = require('../utils/guard');
const N = require('../core/engines/numeric');

const { Decimal } = N;
const MAX_EXACT_COMPOUND_YEARS = 100000;
const MAX_EXACT_ANNUITY_MONTHS = 1200; // di atas ini pangkat rasional eksak terlalu besar → jalur floating point (diberi catatan)
const NUMBER_RANGE_DIGITS = 308; // batas lama (rentang Number); nilai uang di luar ini dianggap tidak masuk akal

const NUM = '((?:\\d{1,3}(?:\\.\\d{3})+|\\d+)(?:,\\d+|\\.\\d+)?)';
const RP = '(?:rp\\.?\\s*|rupiah\\s+)?';
const RATE = `${NUM}\\s*(?:%|persen)`;
const AMOUNT = `${NUM}(?:\\s*(?:juta|jt|ribu|rb))?`;
function decAmount(text, label) {
  const suffix = String(text).trim().match(/^(.+?)\\s*(juta|jt|ribu|rb)$/i);
  const multiplier = suffix && /^(?:juta|jt)$/i.test(suffix[2]) ? 1000000 : suffix ? 1000 : 1;
  return dec(suffix ? suffix[1] : String(text).trim(), label).mul(multiplier);
}
const RE = {
  efektif: new RegExp(`^(?:bunga efektif|effective annual rate)\\s+${RATE}\\s+(?:majemuk|dikompaun|dikapitalisasi|compounded)\\s+per\\s+(?:bulan|month|kuartal|quarter|semester|half[- ]year|tahun|year)$`, 'i'),
  cicilan: new RegExp(`^(?:cicilan|angsuran)\\s+(?:kpr\\s+|kredit\\s+|pinjaman\\s+)*${RP}${NUM}\\s*(?:rupiah\\s+)?(?:dengan\\s+)?(?:bunga\\s+)?${RATE}\\s*(?:per\\s+tahun|/\\s*tahun|setahun)?\\s*(?:selama\\s+|tenor\\s+)?(\\d+)\\s*(tahun|bulan)$`, 'i'),
  bunga: new RegExp(`^bunga\\s+(majemuk|tunggal|sederhana)\\s+${RP}${NUM}\\s*(?:rupiah\\s+)?(?:dengan\\s+)?${RATE}\\s*(?:per\\s+tahun|/\\s*tahun|setahun)?\\s*(?:selama\\s+)?(\\d+(?:[.,]\\d+)?)\\s*tahun$`, 'i'),
  diskon: new RegExp(`^diskon\\s+(?:${RATE}\\s+${RP}${NUM}|${RP}${NUM}\\s+${RATE})$`, 'i'),
  diskonHarga: new RegExp(`^harga(?:\\s+[\\p{L}-]+)?\\s+${RP}${NUM}\\s+(?:dengan\\s+)?diskon\\s+${RATE}(?:\\s*,?\\s*(?:berapa(?:kah)?\\s+)?(?:harga\\s+akhir|harga\\s+setelah\\s+diskon))?[?!., ]*$`, 'iu'),
  hargaSetelahDiskon: new RegExp(`^(?:berapa(?:kah)?\\s+)?harga\\s+setelah\\s+diskon\\s+${RATE}\\s+(?:dari|atas)\\s+${RP}${NUM}[?!., ]*$`, 'iu'),
  // "ppn 11% 100000" / "pajak 150000 10%": TOTAL = harga + pajak (konvensi lama modul ini, dijaga oleh dataset bench).
  ppn: new RegExp(`^(?:ppn|pajak)\\s+(?:${RATE}\\s+${RP}${NUM}|${RP}${NUM}\\s+${RATE})$`, 'i'),
  // "pajak 10% dari 500000": yang ditanya adalah BESAR PAJAKNYA saja (10% dari 500000 = 50000), bukan total.
  pajakDari: new RegExp(`^(?:ppn|pajak)\\s+${RATE}\\s+(?:dari|atas)\\s+${RP}${NUM}[?!., ]*$`, 'i'),
  // "harga barang 500000 dikenai ppn 11%, berapa total yang dibayar" / "... berapa pajaknya"
  hargaPajak: new RegExp(`^(?:(?:sebuah|suatu)\\s+)?(?:harga(?:\\s+[\\p{L}-]+){0,3}|barang\\s+seharga)\\s+${RP}${NUM}\\s+(?:yang\\s+)?(?:dikenai|dikenakan|kena|terkena|ditambah|plus|dengan)\\s+(?:ppn|pajak)\\s+${RATE}\\s*[,.]?\\s*(?:berapa(?:kah)?\\s+(.+?))?[?!. ]*$`, 'iu'),
  diskonPpn: new RegExp(`^(?:harga|price)\\s+${RP}${NUM}\\s+(?:diskon|discount)\\s+${RATE}\\s+(?:lalu|kemudian|dan|then|followed by|and)\\s+(?:dikenakan\\s+)?(?:ppn|pajak|vat|tax)\\s+${RATE}$`, 'i'),
  diskonBertingkat: new RegExp(`^diskon\\s+${RATE}\\s*(?:\\+|dan)\\s*${RATE}\\s+dari\\s+${RP}${AMOUNT}[?!., ]*$`, 'i'),
  perubahanBeruntun: new RegExp(`^${RP}${AMOUNT}\\s+(naik|turun)\\s+${RATE}\\s+(?:lalu|kemudian)\\s+(naik|turun)\\s+${RATE}[?!., ]*$`, 'i'),
  ppnTermasuk: new RegExp(`^harga\\s+sudah\\s+termasuk\\s+(?:ppn|pajak)\\s+${RATE}\\s+${RP}${AMOUNT}\\s*,?\\s*berapa\\s+harga\\s+sebelum\\s+pajak[?!., ]*$`, 'i'),
  dp: new RegExp(`^dp\\s+${RATE}\\s+dari\\s+${RP}${AMOUNT}\\s*,?\\s*(?:sisa(?:\\s+berapa)?|berapa\\s+sisa)[?!., ]*$`, 'i'),
};

/* ------------------------------------------------------------------ angka eksak */
/** "1.000.000,50" → 1000000.5 ; "10,5" → 10.5 ; "33.33" → 33.33 — tanpa melewati Number. */
function dec(text, label) {
  let s = String(text);
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(',', '.');
  try { return Decimal.from(s); }
  catch (error) {
    if (error && error.isZ) throw new ZError(`${label} melewati batas digit yang didukung`);
    throw new ZError(`${label} bukan bilangan yang valid`);
  }
}
function nonNegative(d, label) {
  if (d.c < 0n) throw new ZError(`${label} tidak boleh negatif`);
  return d;
}
const pow10 = (n) => 10n ** BigInt(n);
const HUNDREDTH = new Decimal(1, 2);
/** persen → pecahan desimal eksak: 11 → 0.11 */
const pct = (rate) => rate.mul(HUNDREDTH);

const digitsOf = (d) => (d.c < 0n ? -d.c : d.c).toString().length - d.s;
function inRange(d, label) {
  if (digitsOf(d) > NUMBER_RANGE_DIGITS) throw new ZError(`${label} berada di luar rentang numerik yang didukung`);
  return d;
}

/** Bulatkan ke sen (2 desimal), setengah ke atas — sama dengan pembulatan nota. */
function toCents(d) {
  if (d.s <= 2) return new Decimal(d.c * pow10(2 - d.s), 2);
  const div = pow10(d.s - 2);
  const abs = d.c < 0n ? -d.c : d.c;
  let q = abs / div;
  if ((abs % div) * 2n >= div) q += 1n;
  return new Decimal(d.c < 0n ? -q : q, 2);
}
const money = (d, label = 'Nilai uang') => inRange(toCents(d), label);
/** Pecahan BigInt n/d (non-negatif) → Decimal sen, satu kali pembulatan setengah ke atas. */
const centsFromFraction = (n, d, label) => inRange(new Decimal((2n * n * 100n + d) / (2n * d), 2), label);

/** Pemisah ribuan ',' hanya bila bagian bulat ≥ 5 digit (format lama modul ini). */
const groupInt = (intPart) => (intPart.replace('-', '').length >= 5 ? intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : intPart);
function show(d, { padCents = false } = {}) {
  const neg = d.c < 0n;
  const [intPart, rawFrac = ''] = (neg ? new Decimal(-d.c, d.s) : d).toString().split('.');
  const frac = padCents && rawFrac.length === 1 ? `${rawFrac}0` : rawFrac;
  return `${neg ? '-' : ''}${groupInt(intPart)}${frac ? `.${frac}` : ''}`;
}
const rp = (d) => `Rp ${show(toCents(d), { padCents: true })}`;
const plain = (d) => d.toString();

/**
 * Hasil bernilai uang: Number bila bulat-aman atau tampil lossless (≤ 12 digit signifikan), selain itu
 * Decimal eksak. Format pipeline (toPrecision(12)) akan memotong Number berdigit banyak, jadi nilai
 * besar TIDAK boleh dikembalikan sebagai Number.
 */
function asResult(d) {
  const abs = d.c < 0n ? -d.c : d.c;
  if (d.s === 0 && abs <= BigInt(Number.MAX_SAFE_INTEGER)) return Number(d.toString());
  if (abs.toString().length <= 12) return Number(d.toString());
  return d;
}

/* ------------------------------------------------------------------ anuitas eksak (rasional BigInt) */
/** PMT = P·i / (1 − (1+i)^−n), i = bunga/12. Mengembalikan pecahan {n, d} eksak. */
function annuityFraction(principal, annualRate, months) {
  const R = annualRate.c, D = 1200n * pow10(annualRate.s); // i = R/D
  const pc = principal.c, pd = pow10(principal.s);          // P = pc/pd
  const n = BigInt(months);
  if (R === 0n) return { n: pc, d: pd * n };
  const A = (D + R) ** n, B = D ** n;
  return { n: pc * R * A, d: pd * D * (A - B) };
}

function discountResult(price, rate) {
  if (rate.compare(100) > 0) throw new ZError('Diskon harus berada antara 0% dan 100%');
  const cut = money(price.mul(pct(rate)), 'Potongan diskon');
  const finalPrice = money(price.sub(cut), 'Harga setelah diskon');
  return {
    formula: ['Harga akhir = harga − harga × diskon%'],
    subst: `${show(price)} − ${plain(rate)}% × ${show(price)}`,
    steps: [`Potongan = ${rp(cut)}`, `Harga akhir = ${rp(finalPrice)}`],
    result: asResult(finalPrice), unit: 'rupiah',
    verificationSpec: { kind: 'finance-exact', context: { operation: 'discount', price: plain(price), discountRate: plain(rate) } },
  };
}

module.exports = {
  name: 'keuangan',
  isSequentialInput(input) { return RE.perubahanBeruntun.test(String(input || '').trim()); },
  description: 'Keuangan: cicilan, bunga, diskon bertingkat, perubahan harga berurutan, PPN termasuk, DP, dan pajak (aritmetika desimal eksak)',
  keywords: [],
  patterns: [{ re: { test: (t) => Object.values(RE).some((r) => r.test(t.trim())) }, w: 45 }],
  formulas: { efektif: 'i_eff = (1 + j/m)^m − 1', cicilan: 'PMT = P × i / (1 − (1 + i)^−n),  i = bunga tahunan / 12', majemuk: 'M = P × (1 + r)^t', tunggal: 'M = P × (1 + r × t)' },
  note: 'Keuangan',
  solve(input) {
    const t = input.trim(); let m;
    if ((m = RE.diskonBertingkat.exec(t))) {
      const rates = [nonNegative(dec(m[1], 'Diskon pertama'), 'Diskon pertama'), nonNegative(dec(m[2], 'Diskon kedua'), 'Diskon kedua')];
      const price = nonNegative(decAmount(m[3], 'Harga'), 'Harga');
      if (rates.some((rate) => rate.compare(100) > 0)) throw new ZError('Setiap diskon harus berada antara 0% dan 100%');
      let remaining = money(price, 'Harga awal');
      const steps = [`Harga awal = ${rp(remaining)}`];
      const discounts = [];
      for (const [index, rate] of rates.entries()) {
        const cut = money(remaining.mul(pct(rate)), `Potongan diskon ${index + 1}`);
        remaining = money(remaining.sub(cut), `Harga setelah diskon ${index + 1}`);
        discounts.push(plain(rate));
        steps.push(`Diskon ${plain(rate)}% = ${rp(cut)}`, `Harga setelah diskon ${index + 1} = ${rp(remaining)}`);
      }
      return { formula: ['Harga akhir = harga awal × (1 − d₁/100) × (1 − d₂/100)'], subst: `${show(price)} × (1 − ${discounts[0]}/100) × (1 − ${discounts[1]}/100)`, steps, result: asResult(remaining), unit: 'rupiah', notes: ['Diskon diterapkan berurutan; diskon kedua dihitung dari harga setelah diskon pertama, bukan dijumlahkan.'], verificationSpec: { kind: 'finance-exact', context: { operation: 'discount-tiered', price: plain(price), discountRates: discounts } } };
    }
    if ((m = RE.perubahanBeruntun.exec(t))) {
      const price = nonNegative(decAmount(m[1], 'Harga awal'), 'Harga awal');
      const actions = [{ direction: m[2].toLowerCase(), rate: nonNegative(dec(m[3], 'Persentase perubahan pertama'), 'Persentase perubahan pertama') }, { direction: m[4].toLowerCase(), rate: nonNegative(dec(m[5], 'Persentase perubahan kedua'), 'Persentase perubahan kedua') }];
      if (actions.some((item) => item.rate.compare(100) > 0 && item.direction === 'turun')) throw new ZError('Penurunan harga tidak boleh melebihi 100%');
      let current = money(price, 'Harga awal');
      const steps = [`Harga awal = ${rp(current)}`];
      for (const [index, action] of actions.entries()) {
        const delta = money(current.mul(pct(action.rate)), `Perubahan harga ${index + 1}`);
        current = money(action.direction === 'naik' ? current.add(delta) : current.sub(delta), `Harga setelah perubahan ${index + 1}`);
        steps.push(`${action.direction === 'naik' ? 'Kenaikan' : 'Penurunan'} ${plain(action.rate)}% = ${rp(delta)}`, `Harga tahap ${index + 1} = ${rp(current)}`);
      }
      return { formula: ['Harga akhir = harga awal × faktor perubahan berurutan'], subst: `${show(price)} × (1 ${actions[0].direction === 'naik' ? '+' : '−'} ${plain(actions[0].rate)}/100) × (1 ${actions[1].direction === 'naik' ? '+' : '−'} ${plain(actions[1].rate)}/100)`, steps, result: asResult(current), unit: 'rupiah', notes: ['Setiap persentase diterapkan pada harga yang berlaku pada tahap tersebut.'], verificationSpec: { kind: 'finance-exact', context: { operation: 'price-change-sequence', price: plain(price), changes: actions.map((item) => ({ direction: item.direction, rate: plain(item.rate) })) } } };
    }
    if ((m = RE.ppnTermasuk.exec(t))) {
      const rate = nonNegative(dec(m[1], 'Tarif PPN'), 'Tarif PPN');
      const gross = nonNegative(decAmount(m[2], 'Harga termasuk PPN'), 'Harga termasuk PPN');
      const divisor = Decimal.from(1).add(pct(rate));
      if (divisor.compare(0) <= 0) throw new ZError('Tarif pajak menghasilkan pembagi tidak valid');
      const net = money(gross.div(divisor, 12), 'Harga sebelum pajak');
      const tax = money(gross.sub(net), 'PPN');
      return { formula: ['Harga sebelum PPN = harga termasuk PPN ÷ (1 + tarif/100)'], subst: `${show(gross)} ÷ (1 + ${plain(rate)}/100)`, steps: [`Harga termasuk PPN = ${rp(gross)}`, `Harga sebelum PPN = ${rp(net)}`, `PPN yang terkandung = ${rp(tax)}`], result: asResult(net), unit: 'rupiah', verificationSpec: { kind: 'finance-exact', context: { operation: 'tax-inclusive', gross: plain(gross), taxRate: plain(rate) } } };
    }
    if ((m = RE.dp.exec(t))) {
      const rate = nonNegative(dec(m[1], 'Persentase DP'), 'Persentase DP');
      const total = money(nonNegative(decAmount(m[2], 'Total harga'), 'Total harga'), 'Total harga');
      if (rate.compare(100) > 0) throw new ZError('DP harus berada antara 0% dan 100%');
      const downPayment = money(total.mul(pct(rate)), 'Uang muka');
      const remaining = money(total.sub(downPayment), 'Sisa pembayaran');
      return { formula: ['DP = total × persentase DP', 'Sisa = total − DP'], subst: `${show(total)} × ${plain(rate)}%`, steps: [`Uang muka (${plain(rate)}%) = ${rp(downPayment)}`, `Sisa pembayaran = ${rp(total)} − ${rp(downPayment)} = ${rp(remaining)}`], result: asResult(remaining), unit: 'rupiah', notes: [`Besaran DP = ${rp(downPayment)}.`], verificationSpec: { kind: 'finance-exact', context: { operation: 'down-payment', total: plain(total), downPaymentRate: plain(rate) } } };
    }
    if ((m = RE.efektif.exec(t))) {
      const nominalRate = nonNegative(dec(m[1], 'Bunga nominal'), 'Bunga nominal');
      const frequency = /\bper\s+(?:bulan|month)\b/i.test(t) ? 12 : /\bper\s+(?:kuartal|quarter)\b/i.test(t) ? 4 : /\bper\s+(?:semester|half[- ]year)\b/i.test(t) ? 2 : 1;
      const nominal = Number(nominalRate.toString());
      const effectiveRate = Math.expm1(frequency * Math.log1p(nominal / (100 * frequency))) * 100;
      if (!Number.isFinite(effectiveRate)) throw new ZError('Bunga efektif berada di luar rentang numerik yang didukung');
      return { formula: ['i_eff = (1 + j/m)^m − 1'], subst: `j=${plain(nominalRate)}%, m=${frequency}`, steps: [`Suku per periode = ${plain(nominalRate)}% ÷ ${frequency}`, `Bunga efektif tahunan = ${effectiveRate.toPrecision(12)}%`], result: Number(effectiveRate.toPrecision(12)), unit: '% per tahun', notes: ['j adalah suku nominal tahunan; bunga dikompaun pada frekuensi yang disebutkan. Hasil ini tidak memasukkan biaya atau pajak.'], verificationSpec: { kind: 'finance-effective-rate', context: { nominalRate: plain(nominalRate), periods: frequency } } };
    }
    if ((m = RE.diskonPpn.exec(t))) {
      const price = nonNegative(dec(m[1], 'Harga'), 'Harga');
      const discountRate = nonNegative(dec(m[2], 'Diskon'), 'Diskon');
      const taxRate = nonNegative(dec(m[3], 'Tarif pajak'), 'Tarif pajak');
      if (discountRate.compare(100) > 0) throw new ZError('Diskon harus berada antara 0% dan 100%');
      const discount = money(price.mul(pct(discountRate)), 'Potongan diskon');
      const discountedPrice = money(price.sub(discount), 'Harga setelah diskon');
      const tax = money(discountedPrice.mul(pct(taxRate)), 'Pajak setelah diskon');
      const total = money(discountedPrice.add(tax), 'Total setelah diskon dan pajak');
      return {
        formula: ['Harga setelah diskon = harga × (1 − diskon/100)', 'Pajak = harga setelah diskon × tarif pajak/100', 'Total = harga setelah diskon + pajak'],
        subst: `${show(price)} × (1 − ${plain(discountRate)}/100) × (1 + ${plain(taxRate)}/100)`,
        steps: [`Potongan diskon = ${rp(discount)}`, `Dasar pajak setelah diskon = ${rp(discountedPrice)}`, `Pajak ${plain(taxRate)}% = ${rp(tax)}`, `Total = ${rp(total)}`],
        result: asResult(total), unit: 'rupiah',
        notes: ['Urutan yang digunakan: diskon lebih dahulu, lalu pajak atas harga setelah diskon. Tarif dan asumsi berasal dari input; ini bukan penentuan tarif pajak yang berlaku.'],
        verificationSpec: { kind: 'finance-exact', context: { operation: 'discount-then-tax', price: plain(price), discountRate: plain(discountRate), taxRate: plain(taxRate) } },
      };
    }
    if ((m = RE.cicilan.exec(t))) {
      const P = dec(m[1], 'Pokok pinjaman');
      const annualRate = nonNegative(dec(m[2], 'Bunga tahunan'), 'Bunga tahunan');
      const term = Number(m[3]);
      const years = /tahun/i.test(m[4]);
      if (!(P.c > 0n)) throw new ZError('Pokok pinjaman harus lebih besar dari 0');
      if (!Number.isSafeInteger(term) || term < 1) throw new ZError('Tenor harus berupa integer positif yang aman');
      const n = term * (years ? 12 : 1);
      if (!Number.isSafeInteger(n) || n > 120000) throw new ZError('Tenor melewati batas perhitungan (maksimal 10.000 tahun)');
      let monthly, totalRounded, interestRounded, exact = true;
      if (n <= MAX_EXACT_ANNUITY_MONTHS) {
        const pmt = annuityFraction(P, annualRate, n);
        monthly = centsFromFraction(pmt.n, pmt.d, 'Cicilan per bulan');
        const totalN = pmt.n * BigInt(n);
        totalRounded = centsFromFraction(totalN, pmt.d, 'Total pembayaran');
        // bunga = total − pokok, dari pecahan eksak (bukan dari nilai yang sudah dibulatkan)
        interestRounded = centsFromFraction(totalN - P.c * (pmt.d / pow10(P.s)), pmt.d, 'Total bunga');
      } else {
        // Tenor sangat panjang: pangkat rasional eksak tidak praktis → rumus stabil (log1p/expm1) dalam Number.
        exact = false;
        const Pn = Number(P.toString()), rate = Number(annualRate.toString());
        const i = rate / 100 / 12;
        const pmt = i === 0 ? Pn / n : Pn * i / -Math.expm1(-n * Math.log1p(i));
        if (!Number.isFinite(pmt) || !Number.isFinite(pmt * n)) throw new ZError('Faktor anuitas berada di luar rentang numerik yang didukung');
        monthly = money(Decimal.from(pmt), 'Cicilan per bulan');
        totalRounded = money(Decimal.from(pmt * n), 'Total pembayaran');
        interestRounded = money(Decimal.from(pmt * n - Pn), 'Total bunga');
      }
      const monthlyRate = annualRate.div(1200, 12);
      return {
        formula: ['PMT = P × i / (1 − (1 + i)^−n)'],
        subst: `P=${show(P)}, i=${plain(annualRate)}%/12 = ${plain(monthlyRate)}, n=${n} bulan`,
        steps: [`Cicilan per bulan = ${rp(monthly)}`, `Total dibayar = ${rp(totalRounded)}`, `Total bunga = ${rp(interestRounded)}`],
        result: asResult(monthly), unit: 'rupiah/bulan',
        notes: ['Metode anuitas (cicilan tetap); bank bisa memakai metode lain (flat/efektif).'].concat(exact ? [] : ['Tenor di atas 100 tahun dihitung dengan rumus stabil floating point (bukan pecahan eksak).']),
        verificationSpec: { kind: 'finance-exact', context: { operation: 'annuity', principal: plain(P), annualRate: plain(annualRate), payments: n } },
      };
    }
    if ((m = RE.bunga.exec(t))) {
      const P = dec(m[2], 'Modal awal');
      const annualRate = nonNegative(dec(m[3], 'Bunga'), 'Bunga');
      const years = nonNegative(dec(m[4], 'Lama investasi'), 'Lama investasi');
      if (!(P.c > 0n)) throw new ZError('Modal awal harus lebih besar dari 0');
      const r = pct(annualRate);
      const compound = /majemuk/i.test(m[1]);
      let value, factorText, approximate = false;
      if (!compound) {
        const factor = Decimal.from(1).add(r.mul(years));
        value = P.mul(factor);
        factorText = plain(factor);
      } else {
        const base = Decimal.from(1).add(r);
        const wholeYears = years.s === 0 ? years.c : null;
        // Perkiraan jumlah digit hasil sebelum menghitung: menolak ledakan seperti 1001^1000 tanpa membangun bilangannya.
        const estimate = Number(years.toString()) * Math.log10(Number(base.toString())) + digitsOf(P);
        if (!Number.isFinite(estimate) || estimate > NUMBER_RANGE_DIGITS) throw new ZError('Faktor bunga berada di luar rentang numerik yang didukung');
        let exactValue = null;
        if (wholeYears !== null && wholeYears <= BigInt(MAX_EXACT_COMPOUND_YEARS)) {
          try {
            let e = Number(wholeYears), f = base, acc = Decimal.from(1);
            while (e > 0) { if (e % 2) acc = acc.mul(f); e = Math.floor(e / 2); if (e) f = f.mul(f); }
            exactValue = { factor: acc, value: P.mul(acc) };
          } catch (error) { if (!(error && error.isZ)) throw error; /* melewati batas digit konfigurasi → pendekatan */ }
        }
        if (exactValue) {
          value = exactValue.value;
          factorText = exactValue.factor.s > 12 ? String(parseFloat(exactValue.factor.toNumber().toPrecision(12))) : plain(exactValue.factor);
        } else {
          approximate = true;
          const approxFactor = Math.pow(Number(base.toString()), Number(years.toString()));
          if (!Number.isFinite(approxFactor)) throw new ZError('Faktor bunga berada di luar rentang numerik yang didukung');
          value = P.mul(Decimal.from(approxFactor));
          factorText = String(parseFloat(approxFactor.toPrecision(12)));
        }
      }
      inRange(value, 'Nilai akhir');
      const roundedValue = money(value, 'Nilai akhir');
      const roundedInterest = money(value.sub(P), 'Bunga yang diperoleh');
      return {
        formula: [compound ? 'M = P × (1 + r)^t' : 'M = P × (1 + r × t)'],
        subst: `${show(P)} × ${compound ? `(1 + ${plain(r)})^${plain(years)}` : `(1 + ${plain(r)} × ${plain(years)})`}`,
        steps: [`Faktor bunga = ${factorText}`, `Nilai akhir = ${rp(roundedValue)}`, `Bunga = ${rp(roundedInterest)}`],
        result: asResult(roundedValue), unit: 'rupiah',
        notes: [`Hasil utama adalah nilai akhir (modal + bunga). Bunga yang diperoleh saja = ${rp(roundedInterest)}.`].concat(approximate ? ['Lama investasi berupa pecahan/terlalu panjang untuk pangkat eksak: faktor bunga dihitung dengan floating point (≈ 15 digit).'] : []),
        verificationSpec: { kind: 'finance-exact', context: { operation: compound ? 'compound-interest' : 'simple-interest', principal: plain(P), annualRate: plain(annualRate), years: plain(years) } },
      };
    }
    if ((m = RE.diskon.exec(t))) return discountResult(nonNegative(dec(m[2] ?? m[3], 'Harga'), 'Harga'), nonNegative(dec(m[1] ?? m[4], 'Diskon'), 'Diskon'));
    if ((m = RE.diskonHarga.exec(t))) return discountResult(nonNegative(dec(m[1], 'Harga'), 'Harga'), nonNegative(dec(m[2], 'Diskon'), 'Diskon'));
    if ((m = RE.hargaSetelahDiskon.exec(t))) return discountResult(nonNegative(dec(m[2], 'Harga'), 'Harga'), nonNegative(dec(m[1], 'Diskon'), 'Diskon'));
    if ((m = RE.hargaPajak.exec(t))) {
      const question = m[3] || '';
      const price = nonNegative(dec(m[1], 'Harga'), 'Harga');
      const rate = nonNegative(dec(m[2], 'Tarif pajak'), 'Tarif pajak');
      const taxOnly = /\bpajak(?:nya)?\b|\bppn(?:nya)?\b/i.test(question) && !/\b(?:total|bayar|dibayar|akhir|jadi)\b/i.test(question);
      return module.exports.solve(taxOnly ? `pajak ${plain(rate)}% dari ${plain(price)}` : `ppn ${plain(rate)}% ${plain(price)}`);
    }
    if ((m = RE.pajakDari.exec(t))) {
      const rate = nonNegative(dec(m[1], 'Tarif pajak'), 'Tarif pajak');
      const price = nonNegative(dec(m[2], 'Harga'), 'Harga');
      const tax = money(price.mul(pct(rate)), 'Pajak');
      return {
        formula: ['Pajak = harga × tarif/100'],
        subst: `${plain(rate)}% × ${show(price)}`,
        steps: [`Pajak ${plain(rate)}% dari ${rp(price)} = ${rp(tax)}`],
        result: asResult(tax), unit: 'rupiah',
        notes: [`Ini hanya besar pajaknya. Untuk total harga + pajak tulis "ppn ${plain(rate)}% ${plain(price)}".`],
        verificationSpec: { kind: 'finance-exact', context: { operation: 'tax-only', price: plain(price), taxRate: plain(rate) } },
      };
    }
    if ((m = RE.ppn.exec(t))) {
      const rate = nonNegative(dec(m[1] ?? m[4], 'Tarif PPN'), 'Tarif PPN');
      const price = nonNegative(dec(m[2] ?? m[3], 'Harga'), 'Harga');
      const tax = money(price.mul(pct(rate)), 'Pajak');
      const total = money(price.add(tax), 'Total setelah pajak');
      return {
        formula: ['Total = harga + harga × tarif%'],
        subst: `${show(price)} + ${plain(rate)}% × ${show(price)}`,
        steps: [`Pajak = ${rp(tax)}`, `Total = ${rp(total)}`],
        result: asResult(total), unit: 'rupiah',
        verificationSpec: { kind: 'finance-exact', context: { operation: 'tax-total', price: plain(price), taxRate: plain(rate) } },
      };
    }
    throw new ZError('Perintah keuangan belum dikenali');
  },
};
