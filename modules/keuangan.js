'use strict';
/** Keuangan harian: cicilan (anuitas), bunga tunggal/majemuk, diskon, PPN. Tarif selalu disebut eksplisit oleh pengguna. */
const { ZError } = require('../utils/guard');
const fmt = require('../utils/format');

const NUM = '((?:\\d{1,3}(?:\\.\\d{3})+|\\d+)(?:,\\d+|\\.\\d+)?)';
const show = (v) => fmt.num(v, { digits: 12, thousands: true });
function finite(value, label) {
  if (!Number.isFinite(value)) throw new ZError(`${label} berada di luar rentang numerik yang didukung`);
  return value;
}
function money(value, label = 'Nilai uang') {
  finite(value, label);
  finite(value * 100, `${label} (pembulatan sen)`);
  return Math.round(value * 100) / 100;
}
const rp = (v) => `Rp ${show(money(v))}`;
function num(s) {
  s = String(s);
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) return Number(s.replace(/\./g, '').replace(',', '.'));
  return Number(s.replace(',', '.'));
}
function nonNegative(value, label) {
  finite(value, label);
  if (value < 0) throw new ZError(`${label} tidak boleh negatif`);
  return value;
}
const RP = '(?:rp\\.?\\s*|rupiah\\s+)?';
const RATE = `${NUM}\\s*(?:%|persen)`;
const RE = {
  cicilan: new RegExp(`^(?:cicilan|angsuran)\\s+(?:kpr\\s+|kredit\\s+|pinjaman\\s+)*${RP}${NUM}\\s*(?:rupiah\\s+)?(?:dengan\\s+)?(?:bunga\\s+)?${RATE}\\s*(?:per\\s+tahun|/\\s*tahun|setahun)?\\s*(?:selama\\s+|tenor\\s+)?(\\d+)\\s*(tahun|bulan)$`, 'i'),
  bunga: new RegExp(`^bunga\\s+(majemuk|tunggal)\\s+${RP}${NUM}\\s*(?:rupiah\\s+)?(?:dengan\\s+)?${RATE}\\s*(?:per\\s+tahun|/\\s*tahun|setahun)?\\s*(?:selama\\s+)?(\\d+(?:[.,]\\d+)?)\\s*tahun$`, 'i'),
  diskon: new RegExp(`^diskon\\s+(?:${RATE}\\s+${RP}${NUM}|${RP}${NUM}\\s+${RATE})$`, 'i'),
  diskonHarga: new RegExp(`^harga(?:\\s+[\\p{L}-]+)?\\s+${RP}${NUM}\\s+(?:dengan\\s+)?diskon\\s+${RATE}(?:\\s*,?\\s*(?:berapa(?:kah)?\\s+)?(?:harga\\s+akhir|harga\\s+setelah\\s+diskon))?[?!., ]*$`, 'iu'),
  hargaSetelahDiskon: new RegExp(`^(?:berapa(?:kah)?\\s+)?harga\\s+setelah\\s+diskon\\s+${RATE}\\s+(?:dari|atas)\\s+${RP}${NUM}[?!., ]*$`, 'iu'),
  ppn: new RegExp(`^(?:ppn|pajak)\\s+(?:${RATE}\\s+${RP}${NUM}|${RP}${NUM}\\s+${RATE})$`, 'i'),
  diskonPpn: new RegExp(`^(?:harga|price)\\s+${RP}${NUM}\\s+(?:diskon|discount)\\s+${RATE}\\s+(?:lalu|kemudian|dan|then|followed by|and)\\s+(?:dikenakan\\s+)?(?:ppn|pajak|vat|tax)\\s+${RATE}$`, 'i'),
};

module.exports = {
  name: 'keuangan',
  description: 'Keuangan: cicilan (anuitas), bunga tunggal/majemuk, diskon, PPN',
  keywords: [],
  patterns: [{ re: { test: (t) => Object.values(RE).some((r) => r.test(t.trim())) }, w: 45 }],
  formulas: { cicilan: 'PMT = P × i / (1 − (1 + i)^−n),  i = bunga tahunan / 12', majemuk: 'M = P × (1 + r)^t', tunggal: 'M = P × (1 + r × t)' },
  note: 'Keuangan',
  solve(input) {
    const t = input.trim(); let m;
    if ((m = RE.diskonPpn.exec(t))) {
      const price = nonNegative(num(m[1]), 'Harga');
      const discountRate = nonNegative(num(m[2]), 'Diskon');
      const taxRate = nonNegative(num(m[3]), 'Tarif pajak');
      if (discountRate > 100) throw new ZError('Diskon harus berada antara 0% dan 100%');
      const discount = money(price * discountRate / 100, 'Potongan diskon');
      const discountedPrice = money(price - discount, 'Harga setelah diskon');
      const tax = money(discountedPrice * taxRate / 100, 'Pajak setelah diskon');
      const total = money(discountedPrice + tax, 'Total setelah diskon dan pajak');
      return {
        formula: ['Harga setelah diskon = harga × (1 − diskon/100)', 'Pajak = harga setelah diskon × tarif pajak/100', 'Total = harga setelah diskon + pajak'],
        subst: `${show(price)} × (1 − ${discountRate}/100) × (1 + ${taxRate}/100)`,
        steps: [`Potongan diskon = ${rp(discount)}`, `Dasar pajak setelah diskon = ${rp(discountedPrice)}`, `Pajak ${taxRate}% = ${rp(tax)}`, `Total = ${rp(total)}`],
        result: total, unit: 'rupiah',
        notes: ['Urutan yang digunakan: diskon lebih dahulu, lalu pajak atas harga setelah diskon. Tarif dan asumsi berasal dari input; ini bukan penentuan tarif pajak yang berlaku.'],
        verificationSpec: { kind: 'finance-discount-tax', context: { price, discountRate, taxRate, order: 'discount-then-tax' } },
      };
    }
    if ((m = RE.cicilan.exec(t))) {
      const P = finite(num(m[1]), 'Pokok pinjaman');
      const annualRate = nonNegative(num(m[2]), 'Bunga tahunan');
      const term = Number(m[3]);
      const years = /tahun/i.test(m[4]);
      if (!(P > 0)) throw new ZError('Pokok pinjaman harus lebih besar dari 0');
      if (!Number.isSafeInteger(term) || term < 1) throw new ZError('Tenor harus berupa integer positif yang aman');
      const n = term * (years ? 12 : 1);
      if (!Number.isSafeInteger(n) || n > 120000) throw new ZError('Tenor melewati batas perhitungan (maksimal 10.000 tahun)');
      const i = annualRate / 100 / 12;
      const discountFactor = i === 0 ? 1 : Math.pow(1 + i, -n);
      finite(discountFactor, 'Faktor anuitas');
      const denominator = 1 - discountFactor;
      const pmt = i === 0 ? P / n : P * i / denominator;
      const total = pmt * n;
      const interest = total - P;
      const monthly = money(pmt, 'Cicilan per bulan');
      const totalRounded = money(total, 'Total pembayaran');
      const interestRounded = money(interest, 'Total bunga');
      return {
        formula: ['PMT = P × i / (1 − (1 + i)^−n)'],
        subst: `P=${show(P)}, i=${annualRate}%/12 = ${show(i)}, n=${n} bulan`,
        steps: [`Cicilan per bulan = ${rp(monthly)}`, `Total dibayar = ${rp(totalRounded)}`, `Total bunga = ${rp(interestRounded)}`],
        result: monthly, unit: 'rupiah/bulan',
        notes: ['Metode anuitas (cicilan tetap); bank bisa memakai metode lain (flat/efektif).'],
        verificationSpec: { kind: 'finance-annuity', context: { principal: P, annualRate, payments: n } },
      };
    }
    if ((m = RE.bunga.exec(t))) {
      const P = finite(num(m[2]), 'Modal awal');
      const annualRate = nonNegative(num(m[3]), 'Bunga');
      const years = nonNegative(num(m[4]), 'Lama investasi');
      if (!(P > 0)) throw new ZError('Modal awal harus lebih besar dari 0');
      const r = annualRate / 100;
      const compound = /majemuk/i.test(m[1]);
      const factor = compound ? Math.pow(1 + r, years) : 1 + r * years;
      finite(factor, 'Faktor bunga');
      const value = finite(P * factor, 'Nilai akhir');
      const interest = finite(value - P, 'Bunga yang diperoleh');
      const roundedValue = money(value, 'Nilai akhir');
      const roundedInterest = money(interest, 'Bunga yang diperoleh');
      return {
        formula: [compound ? 'M = P × (1 + r)^t' : 'M = P × (1 + r × t)'],
        subst: `${show(P)} × ${compound ? `(1 + ${r})^${years}` : `(1 + ${r} × ${years})`}`,
        steps: [`Faktor bunga = ${show(factor)}`, `Nilai akhir = ${rp(roundedValue)}`, `Bunga = ${rp(roundedInterest)}`],
        result: roundedValue, unit: 'rupiah',
      };
    }
    if ((m = RE.diskon.exec(t))) {
      const rate = finite(num(m[1] ?? m[4]), 'Diskon');
      const price = nonNegative(num(m[2] ?? m[3]), 'Harga');
      if (rate < 0 || rate > 100) throw new ZError('Diskon harus berada antara 0% dan 100%');
      const cut = money(price * rate / 100, 'Potongan diskon');
      const finalPrice = money(price - cut, 'Harga setelah diskon');
      return {
        formula: ['Harga akhir = harga − harga × diskon%'],
        subst: `${show(price)} − ${rate}% × ${show(price)}`,
        steps: [`Potongan = ${rp(cut)}`, `Harga akhir = ${rp(finalPrice)}`],
        result: finalPrice, unit: 'rupiah',
      };
    }
    if ((m = RE.diskonHarga.exec(t))) {
      const price = nonNegative(num(m[1]), 'Harga');
      const rate = nonNegative(num(m[2]), 'Diskon');
      if (rate > 100) throw new ZError('Diskon harus berada antara 0% dan 100%');
      const cut = money(price * rate / 100, 'Potongan diskon');
      const finalPrice = money(price - cut, 'Harga setelah diskon');
      return { formula: ['Harga akhir = harga − harga × diskon%'], subst: `${show(price)} − ${rate}% × ${show(price)}`, steps: [`Potongan = ${rp(cut)}`, `Harga akhir = ${rp(finalPrice)}`], result: finalPrice, unit: 'rupiah' };
    }
    if ((m = RE.hargaSetelahDiskon.exec(t))) {
      const rate = nonNegative(num(m[1]), 'Diskon');
      const price = nonNegative(num(m[2]), 'Harga');
      if (rate > 100) throw new ZError('Diskon harus berada antara 0% dan 100%');
      const cut = money(price * rate / 100, 'Potongan diskon');
      const finalPrice = money(price - cut, 'Harga setelah diskon');
      return { formula: ['Harga akhir = harga − harga × diskon%'], subst: `${show(price)} − ${rate}% × ${show(price)}`, steps: [`Potongan = ${rp(cut)}`, `Harga akhir = ${rp(finalPrice)}`], result: finalPrice, unit: 'rupiah' };
    }
    if ((m = RE.ppn.exec(t))) {
      const rate = nonNegative(num(m[1] ?? m[4]), 'Tarif PPN');
      const price = nonNegative(num(m[2] ?? m[3]), 'Harga');
      const tax = money(price * rate / 100, 'Pajak');
      const total = money(price + tax, 'Total setelah pajak');
      return {
        formula: ['Total = harga + harga × tarif%'],
        subst: `${show(price)} + ${rate}% × ${show(price)}`,
        steps: [`Pajak = ${rp(tax)}`, `Total = ${rp(total)}`],
        result: total, unit: 'rupiah',
      };
    }
    throw new ZError('Perintah keuangan belum dikenali');
  },
};
