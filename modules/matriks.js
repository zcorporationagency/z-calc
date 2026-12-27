'use strict';
/** Matriks: +, −, ×, skalar, determinan, transpose, invers (Gauss-Jordan). */
const { ZError } = require('../utils/guard');
const fmt = require('../utils/format');
const MatrixEngine = require('../core/engines/matrix');
const Diagnostics = require('../core/engines/matrix_diagnostics');

const n = (v) => fmt.num(Object.is(v, -0) ? 0 : v);
const dims = (m) => `${m.length}×${m[0].length}`;
const same = (a, b) => a.length === b.length && a[0].length === b[0].length;
const row = (r) => '[' + r.map(n).join(', ') + ']';

function fmtM(m, uni) {
  const cells = m.map((r) => r.map(n)), w = cells[0].map((_, j) => Math.max(...cells.map((r) => r[j].length)));
  return cells.map((r, i) => {
    const body = r.map((c, j) => c.padStart(w[j])).join('  ');
    if (!uni) return `[ ${body} ]`;
    const [l, rr] = m.length === 1 ? ['[', ']'] : i === 0 ? ['┌', '┐'] : i === m.length - 1 ? ['└', '┘'] : ['│', '│'];
    return `${l} ${body} ${rr}`;
  });
}

function det(m, st) {
  const N = m.length;
  if (N !== m[0].length) throw new ZError('Determinan hanya untuk matriks persegi', `Matriks ini ${dims(m)}`);
  // Gunakan engine numerik bersama agar pivot tolerance berskala relatif dan
  // overflow/underflow tidak diam-diam berubah menjadi hasil yang tampak sah.
  const value = MatrixEngine.determinant(m);
  if (N === 1) {
    st.push(`det = ${n(value)}`);
  } else if (N === 2) {
    const [[a, b], [c, d]] = m;
    st.push(`det = a·d − b·c = ${n(a)}×${n(d)} − ${n(b)}×${n(c)} = ${n(value)}`);
  } else if (N === 3) {
    st.push(`Aturan Sarrus / eliminasi numerik ter-pivot → det = ${n(value)}`);
  } else {
    st.push(`Eliminasi Gauss ter-pivot → det = ${n(value)}`);
  }
  return value;
}

function inverse(m, st) {
  const N = m.length;
  if (N !== m[0].length) throw new ZError('Invers hanya untuk matriks persegi');
  const dt = MatrixEngine.determinant(m);
  // Jangan gunakan epsilon absolut pada determinan: matriks kecil berskala
  // seragam dapat tetap invertibel. Engine menerapkan ambang pivot relatif.
  const result = MatrixEngine.inverse(m);
  st.push(`det = ${n(dt)}; invers dihitung dengan eliminasi Gauss-Jordan berpivot dan toleransi relatif`);
  if (N === 2) {
    const [[a, b], [c, d]] = m;
    st.push(`A⁻¹ = (1/det) × [[d, −b], [−c, a]] = (1/${n(dt)}) × [[${n(d)}, ${n(-b)}], [${n(-c)}, ${n(a)}]]`);
  }
  return result;
}

function validateMatrix(m) {
  // transpose() menjalankan validator terpusat: shape, nilai finite, dan limit
  // ukuran. Ia tidak memodifikasi matriks masukan.
  MatrixEngine.transpose(m);
  return m;
}

function finiteMatrixResult(m, operation) {
  if (!m.every((r) => r.every(Number.isFinite))) {
    throw new ZError(`${operation} menghasilkan overflow numerik`);
  }
  return m;
}

function mul(A, B, st) {
  if (A[0].length !== B.length) throw new ZError(`Perkalian tidak valid: ${dims(A)} × ${dims(B)}`, 'Kolom matriks kiri harus sama dengan baris matriks kanan');
  const R = finiteMatrixResult(A.map((r, i) => B[0].map((_, j) => r.reduce((sum, x, k) => sum + x * B[k][j], 0))), 'Perkalian matriks');
  if (A.length * B[0].length <= 9) R.forEach((r, i) => r.forEach((v, j) => st.push(`c${i + 1}${j + 1} = ${A[i].map((x, k) => `${n(x)}×${n(B[k][j])}`).join(' + ')} = ${n(v)}`)));
  else st.push(`Hasil ${A.length}×${B[0].length} (baris × kolom)`);
  return R;
}

// Parser kecil: token {mat|num|op|fn}
function evalTokens(toks, st) {
  let i = 0;
  const isM = (x) => Array.isArray(x);
  const unary = () => {
    const t = toks[i];
    if (!t) throw new ZError('Ekspresi matriks belum lengkap');
    if (t.k === 'op' && t.v === '-') { i++; const x = unary(); return isM(x) ? x.map((r) => r.map((v) => -v)) : -x; }
    if (t.k === 'fn') {
      i++; const x = unary();
      if (!isM(x)) throw new ZError(`${t.v} butuh matriks`);
      if (t.v === 'det') return det(x, st);
      if (t.v === 'T') { st.push(`Transpose: baris ↔ kolom → ${dims(x[0].map((_, j) => x.map((r) => r[j])))}`); return x[0].map((_, j) => x.map((r) => r[j])); }
      return inverse(x, st);
    }
    i++;
    let v = t.v;
    while (toks[i] && toks[i].k === 'post') { // ^T / ^-1
      const p = toks[i++].v;
      if (p === 'T') { st.push('Transpose: baris ↔ kolom'); v = v[0].map((_, j) => v.map((r) => r[j])); } else v = inverse(v, st);
    }
    return v;
  };
  const term = () => {
    let a = unary();
    while (toks[i] && toks[i].k === 'op' && toks[i].v === '*') {
      i++; const b = unary();
      if (isM(a) && isM(b)) a = mul(a, b, st);
      else if (isM(a) || isM(b)) { const [M, s] = isM(a) ? [a, b] : [b, a]; if (!Number.isFinite(s)) throw new ZError('Skalar matriks harus finite'); a = finiteMatrixResult(M.map((r) => r.map((x) => x * s)), 'Perkalian skalar matriks'); st.push(`Setiap elemen × ${n(s)}`); }
      else a *= b;
    }
    return a;
  };
  let a = term();
  while (toks[i] && toks[i].k === 'op' && (toks[i].v === '+' || toks[i].v === '-')) {
    const op = toks[i++].v, b = term();
    if (!isM(a) || !isM(b)) throw new ZError('Penjumlahan/pengurangan hanya antar matriks');
    if (!same(a, b)) throw new ZError(`Ukuran berbeda: ${dims(a)} ${op} ${dims(b)}`, 'Kedua matriks harus berukuran sama');
    const s = op === '+' ? 1 : -1;
    st.push(...a.map((r, ri) => `${row(r)} ${op} ${row(b[ri])} = ${row(r.map((x, j) => x + s * b[ri][j]))}`));
    a = finiteMatrixResult(a.map((r, ri) => r.map((x, j) => x + s * b[ri][j])), 'Penjumlahan/pengurangan matriks');
  }
  if (i < toks.length) throw new ZError('Ekspresi matriks tidak valid', 'Contoh: [[1,2],[3,4]] * [[5,6],[7,8]]');
  return a;
}

module.exports = {
  name: 'matriks',
  description: 'Matriks: operasi aljabar, determinan, invers, rank, RREF, Gauss, LU, eigenvalue/eigenvector simetris dan eigen decomposition umum kompleks',
  keywords: ['matriks', 'determinan', 'det', 'transpose', 'invers', 'inverse', 'matrix', 'rank', 'eigenvalue', 'eigenvector', 'gauss', 'gauss-jordan', 'lu decomposition'],
  patterns: [{ re: /\[\s*\[/, w: 8 }, { re: /\b(?:svd|rank|eigen|eigenvalues?|eigenvectors?|eigendecomposition|rref|gaussian elimination|lu decomposition)\b/i, w: 12 }],
  formulas: { det2: 'det = ad − bc', invers2: 'A⁻¹ = (1/det) [[d, −b], [−c, a]]', kali: 'cᵢⱼ = Σ aᵢₖ·bₖⱼ', transpose: '(Aᵀ)ᵢⱼ = Aⱼᵢ' },
  note: 'Aljabar matriks',
  solve(input, ctx) {
    const advanced = input.match(/\b(svd|rank|eigenvalues?|eigenvectors?|eigendecomposition|eigen|rref|gauss(?:ian)?(?:\s+elimination)?|lu(?:\s+decomposition)?|solve)\b/i);
    const matrixLiteral = input.match(/\[\s*\[[\s\S]*?\]\s*\]/);
    if (advanced && matrixLiteral) {
      let A; try { A = JSON.parse(matrixLiteral[0]); } catch { throw new ZError('Format matriks salah'); }
      validateMatrix(A);
      let op = advanced[1].toLowerCase().replace(/\s+.*/, ''); if (op === 'eigen') op = 'eigenvalues'; let value, steps = [], warnings = [];
      const asymmetric = op.startsWith('eigen') && A.some((r, i) => r.some((v, j) => A[j] && v !== A[j][i]));
      const generalEigen = asymmetric || /\b(?:general|umum|complex|kompleks)\b/i.test(input);
      const complexText = item => { const re = Number(item.real.toPrecision(10)), im = Number(item.imaginary.toPrecision(10)); return im === 0 ? String(re) : `${re}${im < 0 ? ' − ' : ' + '}${Math.abs(im)}i`; };
      if (op === 'svd') { const d = MatrixEngine.svd(A); value = { ...d, conditionNumber: Number.isFinite(d.conditionNumber) ? d.conditionNumber : null }; steps.push('SVD Jacobi satu sisi: A = U·diag(S)·Vᵀ'); }
      else if (op === 'rank') { value = MatrixEngine.rank(A); steps.push(`Rank(A) = ${value}`); }
      else if (op === 'eigendecomposition') {
        if (!generalEigen) throw new ZError('Gunakan kata general untuk eigen decomposition umum; tanpa itu dipakai jalur simetris real');
        value = MatrixEngine.eigendecompositionGeneral(A); steps.push(`Metode: ${value.method}`);
      }
      else if (op.startsWith('eigenvalue')) {
        if (generalEigen) { const decomposition = MatrixEngine.eigendecompositionGeneral(A); value = decomposition.values; steps.push(`Eigenvalue umum dihitung dengan ${decomposition.method}`); }
        else { value = MatrixEngine.eigenvalues(A).sort((a,b)=>b-a); steps.push('Metode Jacobi untuk matriks simetris real'); }
      }
      else if (op.startsWith('eigenvector')) {
        if (generalEigen) { const decomposition = MatrixEngine.eigendecompositionGeneral(A); value = decomposition.vectors; steps.push(`Eigenvector kompleks/numerik; residual maksimum ${Math.max(...decomposition.residuals)}`); }
        else { value = MatrixEngine.eigenvectors(A); steps.push('Kolom matriks berisi eigenvector ortonormal'); }
      }
      else if (op === 'rref') { value = MatrixEngine.rref(A).matrix; steps.push('Eliminasi Gauss-Jordan hingga bentuk eselon baris tereduksi'); }
      else if (op.startsWith('gauss')) { value = MatrixEngine.gaussianElimination(A).matrix; steps.push('Eliminasi Gauss menghasilkan bentuk eselon baris'); }
      else if (op === 'lu') { const d=MatrixEngine.lu(A); value=d; steps.push('Dekomposisi pivot: P·A = L·U'); }
      else if (op === 'solve') {
        const tail = input.slice(input.indexOf(matrixLiteral[0]) + matrixLiteral[0].length);
        // A right-hand-side vector may contain a single value (1×1 system),
        // signed/decimal values, or scientific notation such as 4e-3.
        const number = '[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?';
        const vector = new RegExp(`(?:\\bb\\s*=\\s*)?\\[\\s*(${number}(?:\\s*,\\s*${number})*)\\s*\\]`, 'i');
        const bmatch = tail.match(vector);
        if (!bmatch) throw new ZError('Format sistem: solve [[a,b],[c,d]] b=[e,...]');
        const b = bmatch[1].split(',').map(Number);
        value = MatrixEngine.solve(A, b);
        steps.push('Sistem diselesaikan dengan eliminasi Gauss-Jordan');
        if (A.length === A[0].length) { const { warning, pivot } = Diagnostics.diagnose(A); if (warning) warnings.push(warning); steps.push(`Pivot: rasio min/maks ${pivot.ratio.toExponential(2)}, pertumbuhan ${pivot.growth.toPrecision(3)}`); }
      }
      const lines = Array.isArray(value)
        ? (op === 'solve' ? value.map((v, i) => `x${i + 1} = ${v}`) : value.every(Array.isArray) ? value.map(r=>`[ ${r.map(item=>item && typeof item==='object' && 'real' in item ? complexText(item) : item).join(', ')} ]`) : value.map((v,i)=>`λ${i+1} = ${v && typeof v==='object' && 'real' in v ? complexText(v) : v}`))
        : value && value.S ? [`Nilai singular: ${value.S.join(', ')}`, `Rank = ${value.rank}`, `Condition number (2) = ${value.conditionNumber ?? '∞ (rank-deficient)'}`, `U = ${JSON.stringify(value.U)}`, `V = ${JSON.stringify(value.V)}`]
        : value && value.L ? [`P = ${JSON.stringify(value.P)}`,`L = ${JSON.stringify(value.L)}`,`U = ${JSON.stringify(value.U)}`]
          : value && value.values && value.vectors ? [
            `Eigenvalues: ${value.values.map(complexText).join(', ')}`,
            ...value.residuals.map((residual,index)=>`Residual eigenpair ${index+1}: ${Number(residual.toPrecision(6))}`),
          ] : [String(value)];
      return {formula:['Operasi aljabar matriks'],subst:`A = ${matrixLiteral[0]}`,steps,result:Array.isArray(value)?'matriks':value,resultLines:lines,notes:warnings,warnings};
    }
    const mats = [];
    let s = input.replace(/\[\s*(?:\[[^\[\]]*\]\s*,?\s*)+\]/g, (m) => {
      let v; try { v = JSON.parse(m); } catch { throw new ZError('Format matriks salah', 'Contoh: [[1,2],[3,4]]'); }
      validateMatrix(v);
      mats.push(v); return ` M${mats.length - 1} `;
    });
    s = s.toLowerCase().replace(/\b(?:hitung|tentukan|cari)\b/g, ' ').replace(/\b(?:determinan|det)\b/g, ' DET ').replace(/\b(?:transpose|transposisi)\b/g, ' TR ').replace(/\b(?:invers|inverse|inv)\b/g, ' INV ')
      .replace(/\^\s*t\b/g, ' ^T ').replace(/\^\s*\(?-1\)?/g, ' ^I ').replace(/[×x·]/g, '*').replace(/\bdari\b|\bmatriks\b/g, ' ');
    const toks = [];
    for (const w of s.match(/M\d+|DET|TR|INV|\^T|\^I|\d+(?:\.\d+)?|[-+*]/gi) || []) {
      if (/^m\d+$/i.test(w)) toks.push({ k: 'mat', v: mats[+w.slice(1)] });
      else if (w === 'DET') toks.push({ k: 'fn', v: 'det' });
      else if (w === 'TR') toks.push({ k: 'fn', v: 'T' });
      else if (w === 'INV') toks.push({ k: 'fn', v: 'inv' });
      else if (w === '^T') toks.push({ k: 'post', v: 'T' });
      else if (w === '^I') toks.push({ k: 'post', v: 'I' });
      else if (/^\d/.test(w)) toks.push({ k: 'num', v: parseFloat(w) });
      else toks.push({ k: 'op', v: w });
    }
    if (!mats.length) throw new ZError('Matriks tidak ditemukan', 'Tulis dengan format [[1,2],[3,4]]');
    const st = [];
    const r = evalTokens(toks, st);
    const sizes = mats.map(dims).join(' & ');
    const warnings = toks.some(t => t.v === 'inv' || t.v === 'I')
      ? mats.filter(A => A.length === A[0].length).map(A => Diagnostics.diagnose(A).warning).filter(Boolean) : [];
    if (Array.isArray(r)) return { formula: ctx.t('Operasi elemen / baris × kolom'), subst: `Matriks ${sizes}`, substLabel: 'Input', steps: st.map(ctx.t), result: 'matriks', resultLines: fmtM(r, ctx.unicode), notes: warnings, warnings };
    return { formula: ctx.t('det = ad − bc (2×2) · Sarrus (3×3) · Gauss (n×n)'), subst: `Matriks ${sizes}`, substLabel: 'Input', steps: st.map(ctx.t), result: r, label: 'det' };
  },
};
