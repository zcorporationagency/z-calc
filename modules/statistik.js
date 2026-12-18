'use strict';
/** Statistik: mean, median, modus, stdev, varians, jumlah, min, max, jangkauan. */
const { ZError } = require('../utils/guard');
const fmt = require('../utils/format');
const StatisticsEngine = require('../core/engines/statistics');
const quantities = require('./lib/quantities');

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

module.exports = {
  name: 'statistik',
  description: 'mean, median, modus, simpangan baku, varians, jumlah, min, max, jangkauan',
  keywords: ['mean', 'median', 'modus', 'mode', 'rata-rata', 'rata rata', 'rerata', 'stdev', 'simpangan baku', 'standar deviasi', 'varians', 'statistik', 'jangkauan', 'range', 'rentang', 'minimum', 'maximum', 'terkecil', 'terbesar', 'min', 'max', 'sum', 'jumlah', 'total', 'kovarians', 'covariance', 'korelasi', 'correlation', 'regresi', 'regression', 'uji t', 'uji z'],
  patterns: [{ re: /\b(?:mean|median|modus|stdev|varians|rata-?\s?rata|statistik|korelasi|kovarians|regresi|uji\s+[tz]|minimum|maximum|terkecil|terbesar|\bmin\b|\bmax\b|\bsum\b|jumlah|total|jangkauan|range)\b/i, w: 7 }],
  formulas: { mean: 'x̄ = Σx / n', median: 'nilai tengah data terurut', modus: 'nilai paling sering muncul', varians: 'σ² = Σ(x−x̄)² / n', stdev: 'σ = √σ²' },
  note: 'Statistik deskriptif',
  solve(input, ctx) {
    const low = input.toLowerCase();
    const physicalQuantities = quantities.scan(input);
    const explicitDataList = /\b(?:data|dataset|deret(?:\s+data)?|daftar\s+(?:data|angka))\b/i.test(input);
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
    const data = (low.replace(/\bd\d+\b/g, ' ').match(/[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?/gi) || []).map(Number);
    if (!data.length) throw new ZError('Data angka tidak ditemukan', 'Contoh: mean 1,2,3,4  atau  rata-rata dari 5 10 15');
    const sample = /\b(sampel|sample)\b/.test(low);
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
