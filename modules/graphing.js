'use strict';

const GraphingEngine = require('../core/engines/graphing');
const { ZError } = require('../utils/guard');

function parsePair(text, name) {
  const pattern = new RegExp(`\\b${name}\\s*(?:=|:)?\\s*(-?\\d+(?:\\.\\d+)?)\\s*(?:\\.\\.|to|sampai|hingga|,)\\s*(-?\\d+(?:\\.\\d+)?)`, 'i');
  const match = text.match(pattern);
  return match ? { min: Number(match[1]), max: Number(match[2]) } : null;
}

function splitFunctions(text) {
  const parts = text.split(/\s+(?:and|dan)\s+|\s*[;|]\s*/i).map(value => value.trim()).filter(Boolean);
  return parts.length ? parts : [text.trim()];
}

function removeOptions(text) {
  return text
    .replace(/\bdomain\s*(?:=|:)?\s*-?\d+(?:\.\d+)?\s*(?:\.\.|to|sampai|hingga|,)\s*-?\d+(?:\.\d+)?/i, '')
    .replace(/\brange\s*(?:=|:)?\s*-?\d+(?:\.\d+)?\s*(?:\.\.|to|sampai|hingga|,)\s*-?\d+(?:\.\d+)?/i, '')
    .trim();
}

function formatNumber(value) {
  if (Object.is(value, -0)) return '0';
  return Number(value.toPrecision(10)).toString();
}

module.exports = {
  name: 'graphing',
  description: 'Plot dan analisis fungsi Cartesian: polynomial exact-root isolation, turunan, titik kritis, kecekungan, domain teramati, dan perpotongan',
  keywords: ['plot', 'grafik', 'graph', 'plotkan', 'analisis fungsi', 'akar grafik', 'akar fungsi', 'titik potong grafik', 'interseksi grafik', 'ekstrem fungsi', 'maksimum fungsi', 'minimum fungsi', 'titik belok', 'inflection point', 'monoton', 'kecekungan'],
  patterns: [
    { re: /\b(?:plot|grafik|graph)\b/i, w: 8 },
    { re: /\b(?:analisis\s+fungsi|akar\s+(?:grafik|fungsi)|titik\s+potong\s+(?:grafik|fungsi)|interseksi\s+grafik|ekstrem\s+fungsi|maksimum\s+fungsi|minimum\s+fungsi)\b/i, w: 18 },
  ],
  formulas: { cartesian: 'y = f(x)', root: 'f(x) = 0', intersection: 'f(x) = g(x)' },
  solve(input) {
    const text = String(input).trim();
    const domain = parsePair(text, 'domain') || { min: -10, max: 10 };
    const range = parsePair(text, 'range');
    const analysisMatch = text.match(/^(?:analisis\s+fungsi|analisis|analyze\s+function)\s+(.+)$/i);
    const rootMatch = text.match(/^(?:akar\s+(?:grafik|fungsi)|roots?\s+of\s+function)\s+(.+)$/i);
    const extremeMatch = text.match(/^(?:ekstrem\s+fungsi|maksimum\s+fungsi|minimum\s+fungsi|extrema\s+of\s+function)\s+(.+)$/i);
    const intersectionMatch = text.match(/^(?:titik\s+potong\s+(?:grafik|fungsi)|interseksi\s+grafik|intersection\s+of\s+functions)\s+(.+)$/i);

    if (intersectionMatch) {
      const functions = splitFunctions(removeOptions(intersectionMatch[1]));
      if (functions.length !== 2) throw new ZError('Titik potong membutuhkan tepat dua fungsi, pisahkan dengan "dan"');
      const result = GraphingEngine.intersections(functions[0], functions[1], { domain });
      const lines = result.intersections.length
        ? result.intersections.map((point, index) => `${index + 1}. (${formatNumber(point.x)}, ${formatNumber(point.y)})`)
        : ['Tidak ditemukan titik potong pada sampel domain ini'];
      return {
        formula: ['Titik potong diperoleh dari penyelesaian f(x) − g(x) = 0'],
        subst: `${functions[0]} = ${functions[1]}`,
        steps: [`Kedua fungsi dibandingkan pada domain ${domain.min} ≤ x ≤ ${domain.max}`, 'Akar perbedaan dicari dengan sampling dan bisection'],
        notes: ['Titik potong adalah estimasi numerik; akar singgung tanpa perubahan tanda dapat terlewat.'],
        result: result.intersections,
        resultLines: lines,
      };
    }

    const selected = analysisMatch || rootMatch || extremeMatch;
    if (selected) {
      const expression = removeOptions(selected[1]);
      if (!expression) throw new ZError('Ekspresi fungsi kosong');
      const result = GraphingEngine.analyze(expression, { domain });
      const roots = result.roots.map(root => root.x);
      const extrema = result.extrema.filter(item => {
        if (/^maksimum/i.test(text)) return item.type === 'maximum';
        if (/^minimum/i.test(text)) return item.type === 'minimum';
        return true;
      });
      const lines = [];
      if (analysisMatch || rootMatch) {
        lines.push(`Akar real: ${roots.length ? roots.map(formatNumber).join(', ') : 'tidak ada'}`);
      }
      if (analysisMatch || extremeMatch) {
        lines.push(...(extrema.length
          ? extrema.map((item, index) => `${index + 1}. ${item.type === 'maximum' ? 'Maksimum lokal' : 'Minimum lokal'}${item.method?.startsWith('sturm') ? '' : ' ≈'} (${formatNumber(item.x)}, ${formatNumber(item.y)})`)
          : ['Titik ekstrem lokal tidak terdeteksi']));
      }
      if (analysisMatch) {
        lines.push(`Titik belok: ${result.inflectionPoints.length ? result.inflectionPoints.map(item => `(${formatNumber(item.x)}, ${formatNumber(item.y)})`).join(', ') : 'tidak terdeteksi'}`);
      }
      const intervals = result.validIntervals.map(item => `[${formatNumber(item.min)}, ${formatNumber(item.max)}]`);
      const monotonic = result.monotonicIntervals.map(item => `${item.direction}: (${Number.isFinite(item.min) ? formatNumber(item.min) : '−∞'}, ${Number.isFinite(item.max) ? formatNumber(item.max) : '∞'})`);
      const analytic = result.analytic?.kind === 'polynomial';
      const exactness = analytic
        ? `Polinomial derajat ${result.analytic.degree}; kelengkapan akar dibuktikan dengan hitungan Sturm dan isolasi interval rasional.`
        : 'Fungsi umum dianalisis dengan turunan simbolik dan pencarian akar numerik; hasil tetap bergantung pada sampling dan toleransi.';
      return {
        formula: [analytic ? 'Analisis polinomial dan isolasi akar Sturm' : 'Analisis fungsi dengan turunan simbolik dan metode numerik'],
        subst: `f(x) = ${expression}`,
        steps: [`${result.points.length} titik sampel pada ${domain.min} ≤ x ≤ ${domain.max}`, `Rentang nilai teramati: ${formatNumber(result.observedRange.min)} sampai ${formatNumber(result.observedRange.max)}`, `Metode: ${result.method}`],
        notes: [
          exactness,
          `Interval x dengan sampel valid: ${intervals.join(', ') || 'tidak ada'}`,
          monotonic.length ? `Interval monoton: ${monotonic.join('; ')}` : 'Interval monoton belum dapat ditentukan.',
          result.globalRange ? `Range global: ${result.globalRange.boundedBelow ? `min ≥ ${formatNumber(result.globalRange.min)}` : 'tidak terbatas ke bawah'}; ${result.globalRange.boundedAbove ? `max ≤ ${formatNumber(result.globalRange.max)}` : 'tidak terbatas ke atas'}.` : 'Range global tidak diklaim untuk fungsi nonpolinomial.',
        ],
        result: {
          roots: result.roots, extrema, criticalPoints: result.criticalPoints,
          inflectionPoints: result.inflectionPoints, monotonicIntervals: result.monotonicIntervals,
          concavityIntervals: result.concavityIntervals, globalRange: result.globalRange,
          analytic: result.analytic, exactness: result.exactness,
        },
        resultLines: lines,
      };
    }

    const match = text.match(/(?:plotkan|plot|grafik|graph)\s+(.+)/i);
    if (!match) throw new ZError('Tuliskan perintah, contoh: plot x^2 atau analisis fungsi x^2 domain -5..5');
    const functions = splitFunctions(removeOptions(match[1]));
    if (!functions.length) throw new ZError('Fungsi grafik kosong');
    // Sesuaikan lebar grafik dengan layar terminal (HP), maksimal 61 kolom.
    const width = process.stdout.isTTY ? Math.min(61, (process.stdout.columns || 80) - 10) : 61;
    const result = GraphingEngine.plot(functions, { domain, range, width });
    return {
      formula: ['Plot Kartesius y = f(x)'],
      subst: `f(x) = ${functions.join(' ; ')}`,
      steps: [`${functions.length} fungsi disampel pada ${result.domain.min} ≤ x ≤ ${result.domain.max}`],
      notes: [`Domain x: ${result.domain.min} sampai ${result.domain.max}`, `Range y: ${result.range.min} sampai ${result.range.max}`],
      result: result.ascii,
      resultLines: result.ascii.split('\n'),
      preformatted: true,
      caption: `x: ${formatNumber(result.domain.min)}..${formatNumber(result.domain.max)}  y: ${formatNumber(result.range.min)}..${formatNumber(result.range.max)}`,
    };
  },
};
