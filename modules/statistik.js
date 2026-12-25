'use strict';
/** Statistik: mean, median, modus, stdev, varians, jumlah, min, max, jangkauan. */
const { ZError } = require('../utils/guard');
const fmt = require('../utils/format');
const StatisticsEngine = require('../core/engines/statistics');
const quantities = require('./lib/quantities');
const { Fraction } = require('../core/engines/fraction');
const { Decimal } = require('../core/engines/numeric');

const STATS = {
  mean: { kw: /\b(mean|rata-?\s?rata|rerata|average|avg)\b/, label: 'Rata-rata' },
  median: { kw: /\bmedian\b/, label: 'Median' },
  modus: { kw: /\b(modus|mode)\b/, label: 'Modus' },
  varians: { kw: /\b(varians|variance|ragam)\b/, label: 'Varians' },
  stdev: { kw: /\b(stdev|std|simpangan baku|standar deviasi|standard deviation)\b/, label: 'Simpangan baku' },
  sum: { kw: /\b(jumlah|total|sum)\b/, label: 'Jumlah' },
  min: { kw: /\b(minimum|terkecil|min)\b/, label: 'Minimum' },
  max: { kw: /\b(maksimum|maximum|terbesar|max)\b/, label: 'Maksimum' },
  range: { kw: /\b(jangkauan|range|rentang)\b/, label: 'Jangkauan' },
};
const ALL = ['mean', 'median', 'modus', 'stdev', 'varians', 'min', 'max', 'range', 'sum'];
const n = (v) => fmt.num(v);
const abbr = (a, sep) => (a.length > 8 ? [...a.slice(0, 4).map(n), '…', n(a[a.length - 1])] : a.map(n)).join(sep);

function accurateSum(values) {
  if (values.every(Number.isInteger)) {
    const exact = values.reduce((total, value) => total + BigInt(value), 0n);
    const converted = Number(exact);
    if (Number.isFinite(converted)) return converted;
  }
  let sum = 0, correction = 0;
  for (const value of values) {
    const next = sum + value;
    correction += Math.abs(sum) >= Math.abs(value) ? (sum - next) + value : (value - next) + sum;
    sum = next;
  }
  const result = sum + correction;
  if (!Number.isFinite(result)) throw new ZError('Jumlah data berada di luar rentang numerik yang didukung');
  return result;
}
function compute(key, d, sample) {
  const N = d.length, s = [...d].sort((a, b) => a - b);
  const den = sample ? N - 1 : N;
  switch (key) {
    case 'sum': {
      const sum = accurateSum(d);
      return { f: 'Σx = x₁ + x₂ + … + xₙ', steps: [`${abbr(d, ' + ')} = ${n(sum)}`], v: sum };
    }
    case 'mean': {
      const mu = StatisticsEngine.mean(d);
      let totalLabel;
      try { totalLabel = n(accurateSum(d)); }
      catch { totalLabel = 'di luar rentang Number; rata-rata dihitung dengan akumulasi berskala'; }
      return { f: 'x̄ = Σx / n', steps: [`Σx = ${totalLabel},  n = ${N}`, `x̄ = ${n(mu)}`], v: mu };
    }
    case 'median': {
      const mid = Math.floor(N / 2);
      const v = N % 2 ? s[mid] : s[mid - 1] / 2 + s[mid] / 2;
      return { f: 'Median = nilai tengah data terurut', steps: [`Terurut: ${abbr(s, ', ')}`, N % 2 ? `n = ${N} (ganjil) → data ke-${mid + 1} = ${n(v)}` : `n = ${N} (genap) → (${n(s[mid - 1])} + ${n(s[mid])}) ÷ 2 = ${n(v)}`], v };
    }
    case 'modus': {
      const c = new Map(); d.forEach((x) => c.set(x, (c.get(x) || 0) + 1));
      let mx = 0; for (const frequency of c.values()) if (frequency > mx) mx = frequency;
      if (mx === 1) return { f: 'Modus = nilai yang paling sering muncul', steps: ['Semua nilai muncul 1 kali'], v: 'tidak ada modus', verifyValue: [] };
      const m = [...c].filter(([, k]) => k === mx).map(([x]) => x);
      return { f: 'Modus = nilai yang paling sering muncul', steps: [`Frekuensi tertinggi = ${mx} kali`], v: m.length === 1 ? m[0] : m.map(n).join(', '), verifyValue: m };
    }
    case 'varians': case 'stdev': {
      if (N < 2 && sample) throw new ZError('Varians sampel butuh minimal 2 data');
      const mu = StatisticsEngine.mean(d);
      const v = StatisticsEngine.variance(d, sample), sd = Math.sqrt(v);
      const ss = v * den;
      const sq = d.map((x) => (x - mu) ** 2);
      if (!Number.isFinite(v) || !Number.isFinite(sd) || !Number.isFinite(ss) || sq.some((x) => !Number.isFinite(x))) throw new ZError('Varians berada di luar rentang numerik yang didukung');
      const st = [`x̄ = ${n(mu)}`, `(x − x̄)²: ${abbr(sq, ', ')}`, `Σ(x − x̄)² = ${n(ss)}`, `σ² = ${n(ss)} ÷ ${den} = ${n(v)}`];
      if (key === 'stdev') st.push(`σ = √${n(v)} = ${n(sd)}`);
      return { f: key === 'stdev' ? (sample ? 's = √(Σ(x−x̄)² / (n−1))' : 'σ = √(Σ(x−x̄)² / n)') : (sample ? 's² = Σ(x−x̄)² / (n−1)' : 'σ² = Σ(x−x̄)² / n'), steps: st, v: key === 'stdev' ? sd : v };
    }
    case 'min': return { f: 'Min = data terkecil', steps: [`Terurut: ${abbr(s, ', ')}`], v: s[0] };
    case 'max': return { f: 'Max = data terbesar', steps: [`Terurut: ${abbr(s, ', ')}`], v: s[N - 1] };
    default: {
      const range = s[N - 1] - s[0];
      if (!Number.isFinite(range)) throw new ZError('Jangkauan berada di luar rentang numerik yang didukung');
      return { f: 'Jangkauan = max − min', steps: [`${n(s[N - 1])} − ${n(s[0])} = ${n(range)}`], v: range };
    }
  }
}

/* ------------------------------------------------------------------ jalur eksak untuk data yang tidak muat di Number */
/** Token angka yang akan berubah bila dibaca sebagai Number (bulat > 2^53 atau > 15 digit signifikan). */
function lossyToken(token) {
  const mantissa = token.replace(/^[-+]/, '').split(/e/i)[0];
  if (/^\d+$/.test(mantissa) && !Number.isSafeInteger(Number(mantissa))) return true;
  return mantissa.replace('.', '').replace(/^0+/, '').length > 15;
}
function fractionOf(token) {
  const d = Decimal.from(token.replace(/^\+/, ''));
  return new Fraction(d.c, 10n ** BigInt(d.s));
}
const fCmp = (a, b) => { const l = a.n * b.d, r = b.n * a.d; return l < r ? -1 : l > r ? 1 : 0; };
const fSum = (list) => list.reduce((acc, x) => acc.add(x), Fraction.of(0));
/** Pecahan → nilai hasil: Number bila bulat-aman, selain itu Decimal eksak (30 desimal bila tidak habis dibagi). */
function fractionValue(f) {
  if (f.isInteger() && f.n >= -BigInt(Number.MAX_SAFE_INTEGER) && f.n <= BigInt(Number.MAX_SAFE_INTEGER)) return Number(f.n);
  return f.isInteger() ? Decimal.from(f.n) : Decimal.from(f.n).div(Decimal.from(f.d));
}
const fText = (f) => String(fractionValue(f) instanceof Decimal ? fractionValue(f).toString() : fractionValue(f));
function computeExact(key, tokens, sample) {
  const x = tokens.map(fractionOf), N = x.length, sorted = [...x].sort(fCmp);
  const den = sample ? N - 1 : N;
  const S = fSum(x);
  const mu = S.div(Fraction.of(N));
  const txt = (f) => fText(f);
  switch (key) {
    case 'sum': return { f: 'Σx = x₁ + x₂ + … + xₙ', steps: [`Σx (eksak) = ${txt(S)}`], v: fractionValue(S), text: txt(S) };
    case 'mean': return { f: 'x̄ = Σx / n', steps: [`Σx = ${txt(S)},  n = ${N}`, `x̄ = ${txt(mu)}`], v: fractionValue(mu), text: txt(mu) };
    case 'median': {
      const mid = N >> 1;
      const v = N % 2 ? sorted[mid] : sorted[mid - 1].add(sorted[mid]).div(Fraction.of(2));
      return { f: 'Median = nilai tengah data terurut', steps: [N % 2 ? `n = ${N} (ganjil) → data ke-${mid + 1} = ${txt(v)}` : `n = ${N} (genap) → (${txt(sorted[mid - 1])} + ${txt(sorted[mid])}) ÷ 2 = ${txt(v)}`], v: fractionValue(v), text: txt(v) };
    }
    case 'min': return { f: 'Min = data terkecil', steps: [`Min = ${txt(sorted[0])}`], v: fractionValue(sorted[0]), text: txt(sorted[0]) };
    case 'max': return { f: 'Max = data terbesar', steps: [`Max = ${txt(sorted[N - 1])}`], v: fractionValue(sorted[N - 1]), text: txt(sorted[N - 1]) };
    case 'range': { const r = sorted[N - 1].sub(sorted[0]); return { f: 'Jangkauan = max − min', steps: [`${txt(sorted[N - 1])} − ${txt(sorted[0])} = ${txt(r)}`], v: fractionValue(r), text: txt(r) }; }
    case 'modus': {
      const c = new Map(); x.forEach((f) => c.set(f.toString(), (c.get(f.toString()) || 0) + 1));
      let mx = 0; for (const k of c.values()) if (k > mx) mx = k;
      if (mx === 1) return { f: 'Modus = nilai yang paling sering muncul', steps: ['Semua nilai muncul 1 kali'], v: 'tidak ada modus', text: 'tidak ada modus' };
      const m = [...c].filter(([, k]) => k === mx).map(([f]) => f);
      return { f: 'Modus = nilai yang paling sering muncul', steps: [`Frekuensi tertinggi = ${mx} kali`], v: m.length === 1 ? m[0] : m.join(', '), text: m.join(', ') };
    }
    default: { // varians / stdev
      if (N < 2 && sample) throw new ZError('Varians sampel butuh minimal 2 data');
      const ss = fSum(x.map((v) => v.sub(mu).mul(v.sub(mu))));
      const variance = ss.div(Fraction.of(den));
      const out = { f: key === 'stdev' ? (sample ? 's = √(Σ(x−x̄)² / (n−1))' : 'σ = √(Σ(x−x̄)² / n)') : (sample ? 's² = Σ(x−x̄)² / (n−1)' : 'σ² = Σ(x−x̄)² / n'), steps: [`x̄ = ${txt(mu)}`, `Σ(x − x̄)² = ${txt(ss)}`, `σ² = ${txt(ss)} ÷ ${den} = ${txt(variance)}`] };
      if (key === 'varians') return { ...out, v: fractionValue(variance), text: txt(variance) };
      const sd = Math.sqrt(Number(variance.n) / Number(variance.d));
      if (!Number.isFinite(sd)) throw new ZError('Simpangan baku berada di luar rentang numerik yang didukung');
      out.steps.push(`σ = √${txt(variance)} ≈ ${fmt.num(sd, { digits: 15 })} (akar kuadrat bersifat aproksimasi)`);
      return { ...out, v: sd, text: fmt.num(sd, { digits: 15 }) };
    }
  }
}

module.exports = {
  name: 'statistik',
  description: 'Statistik deskriptif dan bivariat, kuartil, persentil, IQR, mean, median, modus, varians, simpangan baku, korelasi, dan regresi',
  keywords: ['mean', 'median', 'modus', 'mode', 'rata-rata', 'rata rata', 'rerata', 'stdev', 'simpangan baku', 'standar deviasi', 'varians', 'statistik', 'jangkauan', 'range', 'rentang', 'minimum', 'maximum', 'terkecil', 'terbesar', 'min', 'max', 'sum', 'jumlah', 'total', 'kovarians', 'covariance', 'korelasi', 'correlation', 'regresi', 'regression', 'uji t', 'uji z', 'kuartil', 'quartile', 'persentil', 'percentile', 'iqr', 'jangkauan antarkuartil'],
  patterns: [{ re: /\b(?:mean|median|modus|stdev|varians|rata-?\s?rata|statistik|korelasi|kovarians|regresi|uji\s+[tz]|kuartil|quartile|persentil|percentile|iqr|jangkauan\s+antarkuartil|minimum|maximum|terkecil|terbesar|\bmin\b|\bmax\b|\bsum\b|jumlah|total|jangkauan|range)\b/i, w: 7 }],
  formulas: { mean: 'x̄ = Σx / n', median: 'nilai tengah data terurut', modus: 'nilai paling sering muncul', varians: 'σ² = Σ(x−x̄)² / n', stdev: 'σ = √σ²' },
  note: 'Statistik deskriptif',
  solve(input, ctx) {
    const low = input.toLowerCase();
    const physicalQuantities = quantities.scan(input);
    const explicitDataList = /\b(?:data|dataset|deret(?:\s+data)?|daftar\s+(?:data|angka))\b/i.test(input);
    if (/\b(?:deret|barisan)\s+(?:aritmetika|geometri)\b/i.test(input) && !/\b(?:data|dataset)\b/i.test(input)) {
      throw new ZError(
        'Soal barisan/deret aritmetika atau geometri tidak dikenali, sehingga tidak dihitung sebagai data statistik',
        'Contoh: "deret aritmetika suku pertama 2 dan beda 3 jumlah 10 suku", "barisan geometri suku pertama 2 dan rasio 3 suku ke 5", atau "deret aritmetika a=2 b=3 n=10".',
      );
    }
    const requestedQuartile = low.match(/\b(?:kuartil|quartile)\s*(\d+)\b/i);
    if (requestedQuartile && !['1', '2', '3'].includes(requestedQuartile[1])) throw new ZError('Kuartil hanya menerima nomor 1, 2, atau 3');
    const requestedPercentile = low.match(/\b(?:persentil|percentile)\s*(\d+(?:\.\d+)?)\b/i);
    if (requestedPercentile && (!(Number(requestedPercentile[1]) >= 0) || Number(requestedPercentile[1]) > 100)) throw new ZError('Persentil harus berada pada rentang 0 sampai 100');
    const quartileMatch = low.match(/\b(?:kuartil|quartile)\s*([123])\b/i);
    const percentileMatch = low.match(/\b(?:persentil|percentile)\s*(100|[1-9]?\d(?:\.\d+)?)\b/i);
    const iqrMatch = /\b(?:iqr|jangkauan antarkuartil|interquartile range)\b/i.test(low);
    if (quartileMatch || percentileMatch || iqrMatch) {
      const command = quartileMatch ? quartileMatch[0] : percentileMatch ? percentileMatch[0] : (low.match(/\b(?:iqr|jangkauan antarkuartil|interquartile range)\b/i) || [''])[0];
      const rest = input.replace(new RegExp(command.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), ' ');
      const values = (rest.match(/[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?/gi) || []).map(Number);
      if (!values.length || values.some((v) => !Number.isFinite(v))) throw new ZError('Data kuartil/persentil tidak ditemukan atau tidak finite');
      let q1, q3, p, result, label, formula;
      if (iqrMatch) {
        q1 = StatisticsEngine.quantile(values, 0.25); q3 = StatisticsEngine.quantile(values, 0.75);
        result = q3 - q1; label = 'Jangkauan antarkuartil'; formula = 'IQR = Q₃ − Q₁';
      } else {
        p = quartileMatch ? Number(quartileMatch[1]) / 4 : Number(percentileMatch[1]) / 100;
        result = StatisticsEngine.quantile(values, p);
        label = quartileMatch ? `Kuartil ${quartileMatch[1]}` : `Persentil ${Number(percentileMatch[1])}`;
        formula = 'Kuantil linear: posisi = (n − 1) × p';
      }
      const sorted = [...values].sort((a, b) => a - b);
      const steps = iqrMatch
        ? [`Q₁ = ${fmt.num(q1, { digits: 12 })}`, `Q₃ = ${fmt.num(q3, { digits: 12 })}`, `IQR = Q₃ − Q₁ = ${fmt.num(result, { digits: 12 })}`]
        : [`Data terurut: ${abbr(sorted, ', ')}`, `p = ${p}`, `${label} = ${fmt.num(result, { digits: 12 })}`];
      return { formula: [formula], subst: `Data (n = ${values.length}): ${abbr(values, ', ')}`, steps, result, label, verificationSpec: { kind: 'statistics-quantile', context: { values, p: iqrMatch ? null : p, operation: iqrMatch ? 'iqr' : 'quantile', actual: result } } };
    }
    if (physicalQuantities.length && !explicitDataList) {
      const summary = physicalQuantities.map((item) => `${item.raw} ${item.unit}`).join(', ');
      const hasSpeed = physicalQuantities.some((item) => item.dimension === 'speed');
      const hasAngle = physicalQuantities.some((item) => item.dimension === 'angle');
      if (hasSpeed && hasAngle) {
        throw new ZError(
          `Kombinasi kecepatan dan sudut (${summary}) bukan daftar data statistik. Apakah yang dimaksud gerak proyektil? Mohon klarifikasi.`,
          'Tegaskan bahwa yang dicari adalah jangkauan proyektil, atau tulis daftar data statistik secara eksplisit.',
        );
      }
      throw new ZError(
        `Angka bersatuan (${summary}) tidak dapat dianggap sebagai data statistik secara otomatis`,
        'Tulis daftar data secara eksplisit, misalnya "jangkauan data 3 7 9 15", atau jelaskan besaran fisika yang ingin dihitung.',
      );
    }
    if (/\b(?:covariance|kovarians|correlation|korelasi|regression|regresi)\b/.test(low)) {
      const pair=input.match(/(.+?)(?:\s*(?:\||;|\bvs\b|\bversus\b|\bterhadap\b)\s*)(.+)/i);
      if(!pair)throw new ZError('Pisahkan dua deret data dengan vs, |, atau terhadap');
      const a=(pair[1].match(/-?\d+(?:\.\d+)?/g)||[]).map(Number),b=(pair[2].match(/-?\d+(?:\.\d+)?/g)||[]).map(Number);
      const key=/covariance|kovarians/.test(low)?'covariance':/regression|regresi/.test(low)?'regression':'correlation';
      const r=key==='covariance'?{covariance:StatisticsEngine.covariance(a,b)}:key==='regression'?StatisticsEngine.regression(a,b):{correlation:StatisticsEngine.correlation(a,b)};
      const lines=Object.entries(r).map(([k,v])=>`${k} = ${fmt.num(v,{digits:12})}`);return{formula:[key==='covariance'?'Cov(X,Y)=Σ(x−x̄)(y−ȳ)/n':key==='regression'?'ŷ = a + bx':'r = Cov(X,Y)/(σxσy)'],subst:`X=[${a.join(', ')}], Y=[${b.join(', ')}]`,steps:lines,result:lines.join('\n'),resultLines:lines,verificationSpec:{kind:'statistics-bivariate',context:{x:a,y:b,actuals:r,keys:Object.keys(r)}}};
    }
    if (/\buji\s+[tz]\b/.test(low)) {
      const dm=input.match(/data\s*[:=]?\s*([\d.,\s-]+)/i),mm=input.match(/(?:mu|μ)\s*=\s*(-?\d+(?:\.\d+)?)/i),sm=input.match(/sigma\s*=\s*(\d+(?:\.\d+)?)/i);
      if(!dm||!mm)throw new ZError('Format: uji t data 1,2,3 mu=2 atau uji z ... sigma=1');
      const d=(dm[1].match(/-?\d+(?:\.\d+)?/g)||[]).map(Number),r=/\buji\s+z\b/.test(low)?StatisticsEngine.oneSampleZTest(d,Number(mm[1]),sm?Number(sm[1]):NaN):StatisticsEngine.oneSampleTTest(d,Number(mm[1]));
      const lines=Object.entries(r).map(([k,v])=>`${k} = ${typeof v==='number'?fmt.num(v,{digits:12}):v}`);return{formula:['Uji hipotesis satu sampel'],subst:`Data n=${d.length}, μ₀=${mm[1]}`,steps:lines,result:lines.join('\n'),resultLines:lines};
    }
    let keys = Object.keys(STATS).filter((k) => STATS[k].kw.test(low));
    if (/\b(statistik|ringkasan|semua|lengkap)\b/.test(low) || !keys.length) keys = ALL;
    // "1,5 2,5 3,5" / "1,5; 2,5" = desimal koma. "1,2,3" dan "1, 2, 3" tetap daftar.
    const groups = low.split(/[\s;]+/).filter((g) => /\d/.test(g));
    const decimalComma = groups.length > 1 && groups.some((g) => /^-?\d+,\d+$/.test(g)) && groups.every((g) => /^-?\d+(?:,\d+)?$/.test(g));
    const source = decimalComma ? low.replace(/(\d),(?=\d)/g, '$1.') : low;
    const tokens = source.replace(/\bd\d+\b/g, ' ').match(/[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?/gi) || [];
    const data = tokens.map(Number);
    if (!data.length) throw new ZError('Data angka tidak ditemukan', 'Contoh: mean 1,2,3,4  atau  rata-rata dari 5 10 15');
    // "jumlah"/"terbesar" di dalam soal cerita bukan perintah statistik: lebih baik mengaku tidak paham.
    if (!explicitDataList && /\bberapa(?:kah)?\b/.test(low) && keys.every((k) => ['jumlah', 'sum', 'total', 'max', 'min', 'maks'].includes(k))) {
      const allowed = /^(?:berapa(?:kah)?|jumlah(?:kan)?|total|dari|dan|angka|bilangan|berikut|ini|nilai|terbesar|terkecil|maksimum|minimum|max|min|sum|hitung(?:lah)?|tentukan|cari|adalah|semua|yang|paling|besar|kecil|of|the)$/;
      if ((low.match(/\p{L}+/gu) || []).some((w) => !allowed.test(w))) {
        throw new ZError('Saya belum paham soal cerita ini, jadi tidak saya tebak', 'Tulis hitungannya langsung, atau untuk data tulis: jumlah data 3 5 7');
      }
    }
    // Kalimat belanja/operasi yang memuat "total"/"jumlah" bukan perintah menjumlahkan semua angka.
    if (!explicitDataList && keys.every((k) => k === 'sum')
      && /%|\b(?:harga|seharga|each|per|persen|percent|naik|turun|diskon|kali|dikali|times|dikurangi|dibagi|at)\b|\d\s+(?!(?:dan|serta|and)\b)\p{L}+\s+(?:rp\.?\s*)?\d/u.test(low)) {
      throw new ZError('Saya belum paham soal cerita ini, jadi tidak saya tebak', 'Tulis hitungannya langsung (contoh: 3*5000 + 2*2000), atau untuk data tulis: jumlah data 3 5 7');
    }
    const sample = /\b(sampel|sample)\b/.test(low);
    if (tokens.some(lossyToken)) {
      // Ada data yang berubah bila dibaca sebagai Number (mis. 9007199254740993): hitung dengan pecahan BigInt eksak.
      const cleaned = tokens.map((token) => token.replace(/\.$/, ''));
      const shown = (list) => (list.length > 8 ? [...list.slice(0, 4), '…', list[list.length - 1]] : list).join(', ');
      const rs = keys.map((k) => ({ k, label: STATS[k].label, ...computeExact(k, cleaned, sample) }));
      const multi = rs.length > 1;
      return {
        formula: rs.map((r) => ctx.t(r.f)),
        subst: `Data (n = ${tokens.length}): ${shown(cleaned)}`, substLabel: 'Data',
        steps: rs.flatMap((r) => (multi ? [`[${r.label}]`, ...r.steps.map((st) => '  ' + ctx.t(st))] : r.steps.map(ctx.t))),
        notes: ['Data memuat bilangan di luar presisi Number (> 2^53 atau > 15 digit): dihitung dengan pecahan BigInt eksak.'].concat(sample ? ['Memakai rumus sampel (n−1)'] : []),
        result: rs[0].v, label: multi ? '' : rs[0].label,
        resultLines: multi ? rs.map((r) => `${r.label} = ${r.text}`) : undefined,
        verificationSpec: { kind: 'statistics-exact', context: { values: cleaned, sample, checks: rs.map((r) => ({ key: r.k, actual: typeof r.v === 'object' && r.v !== null ? r.v.toString() : String(r.v) })) } },
      };
    }
    const rs = keys.map((k) => ({ k, label: STATS[k].label, ...compute(k, data, sample) }));
    const multi = rs.length > 1;
    const first = rs.find((r) => typeof r.v === 'number');
    const checks = rs.map((r) => ({ key: r.k, actual: r.verifyValue !== undefined ? r.verifyValue : r.v }));
    return {
      formula: rs.map((r) => ctx.t(r.f)),
      subst: `Data (n = ${data.length}): ${abbr(data, ', ')}`, substLabel: 'Data',
      steps: rs.flatMap((r) => (multi ? [`[${r.label}]`, ...r.steps.map((s) => '  ' + ctx.t(s))] : r.steps.map(ctx.t))),
      notes: sample ? ['Memakai rumus sampel (n−1)'] : (keys.some((k) => k === 'varians' || k === 'stdev') ? ['Memakai rumus populasi (n); tulis \"sampel\" untuk n−1'] : []),
      result: first ? first.v : rs[0].v, label: multi ? '' : rs[0].label,
      resultLines: multi ? rs.map((r) => `${r.label} = ${typeof r.v === 'number' ? fmt.num(r.v, { digits: 12 }) : r.v}`) : undefined,
      verificationSpec: { kind: 'statistics-summary', context: { values: data, sample, checks } },
    };
  },
};
