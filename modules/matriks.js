'use strict';
/** Matriks: +, −, ×, skalar, determinan, transpose, invers (Gauss-Jordan). */
const { ZError } = require('../utils/guard');
const fmt = require('../utils/format');
const MatrixEngine = require('../core/engines/matrix');

const n = (v) => fmt.num(Math.abs(v) < 1e-12 ? 0 : v);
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
  if (N === 1) return m[0][0];
  if (N === 2) {
    const [[a, b], [c, d]] = m, v = a * d - b * c;
    st.push(`det = a·d − b·c = ${n(a)}×${n(d)} − ${n(b)}×${n(c)} = ${n(a * d)} − ${n(b * c)} = ${n(v)}`);
    return v;
  }
  if (N === 3) {
    const p = (i, j, k) => m[0][i] * m[1][j] * m[2][k];
    const pos = p(0, 1, 2) + p(1, 2, 0) + p(2, 0, 1), neg = p(2, 1, 0) + p(0, 2, 1) + p(1, 0, 2);
    st.push(`Sarrus: (+) ${n(pos)}   (−) ${n(neg)}`, `det = ${n(pos)} − ${n(neg)} = ${n(pos - neg)}`);
    return pos - neg;
  }
  const a = m.map((r) => r.slice());
  let d = 1;
  for (let i = 0; i < N; i++) {
    let p = i;
    for (let r = i + 1; r < N; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r;
    if (Math.abs(a[p][i]) < 1e-12) { st.push('Eliminasi Gauss: ada kolom nol → det = 0'); return 0; }
    if (p !== i) { [a[p], a[i]] = [a[i], a[p]]; d = -d; }
    d *= a[i][i];
    for (let r = i + 1; r < N; r++) { const f = a[r][i] / a[i][i]; for (let c = i; c < N; c++) a[r][c] -= f * a[i][c]; }
  }
  st.push(`Eliminasi Gauss → hasil kali diagonal = ${n(d)}`);
  return d;
}

function inverse(m, st) {
  const N = m.length, dt = det(m, []);
  if (N !== m[0].length) throw new ZError('Invers hanya untuk matriks persegi');
  if (Math.abs(dt) < 1e-12) throw new ZError('Matriks singular (det = 0), tidak punya invers');
  st.push(`det = ${n(dt)} ≠ 0 → invers ada`);
  if (N === 2) {
    const [[a, b], [c, d]] = m;
    st.push(`A⁻¹ = (1/det) × [[d, −b], [−c, a]] = (1/${n(dt)}) × [[${n(d)}, ${n(-b)}], [${n(-c)}, ${n(a)}]]`);
    return [[d / dt, -b / dt], [-c / dt, a / dt]];
  }
  const a = m.map((r, i) => [...r, ...r.map((_, j) => (i === j ? 1 : 0))]);
  for (let i = 0; i < N; i++) {
    let p = i;
    for (let r = i + 1; r < N; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r;
    [a[p], a[i]] = [a[i], a[p]];
    const pv = a[i][i]; a[i] = a[i].map((x) => x / pv);
    for (let r = 0; r < N; r++) if (r !== i) { const f = a[r][i]; a[r] = a[r].map((x, c) => x - f * a[i][c]); }
  }
  st.push('Eliminasi Gauss-Jordan pada [A | I] → [I | A⁻¹]');
  return a.map((r) => r.slice(N));
}

function mul(A, B, st) {
  if (A[0].length !== B.length) throw new ZError(`Perkalian tidak valid: ${dims(A)} × ${dims(B)}`, 'Kolom matriks kiri harus sama dengan baris matriks kanan');
  const R = A.map((r, i) => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));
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
      else if (isM(a) || isM(b)) { const [M, s] = isM(a) ? [a, b] : [b, a]; a = M.map((r) => r.map((x) => x * s)); st.push(`Setiap elemen × ${n(s)}`); }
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
    a = a.map((r, ri) => r.map((x, j) => x + s * b[ri][j]));
  }
  if (i < toks.length) throw new ZError('Ekspresi matriks tidak valid', 'Contoh: [[1,2],[3,4]] * [[5,6],[7,8]]');
  return a;
}

module.exports = {
  name: 'matriks',
  description: 'Matriks: +, −, ×, skalar, determinan (det), transpose, invers',
  keywords: ['matriks', 'determinan', 'det', 'transpose', 'invers', 'inverse', 'matrix', 'rank', 'eigenvalue', 'eigenvector', 'gauss', 'gauss-jordan', 'lu decomposition'],
  patterns: [{ re: /\[\s*\[/, w: 8 }, { re: /\b(?:rank|eigenvalues?|eigenvectors?|rref|gaussian elimination|lu decomposition)\b/i, w: 7 }],
  formulas: { det2: 'det = ad − bc', invers2: 'A⁻¹ = (1/det) [[d, −b], [−c, a]]', kali: 'cᵢⱼ = Σ aᵢₖ·bₖⱼ', transpose: '(Aᵀ)ᵢⱼ = Aⱼᵢ' },
  note: 'Aljabar matriks',
  solve(input, ctx) {
    const advanced = input.match(/\b(rank|eigenvalues?|eigenvectors?|rref|gauss(?:ian)?(?:\s+elimination)?|lu(?:\s+decomposition)?|solve)\b/i);
    const matrixLiteral = input.match(/\[\s*\[[\s\S]*?\]\s*\]/);
    if (advanced && matrixLiteral) {
      let A; try { A = JSON.parse(matrixLiteral[0]); } catch { throw new ZError('Format matriks salah'); }
      const op = advanced[1].toLowerCase().replace(/\s+.*/, ''); let value, steps = [];
      if (op === 'rank') { value = MatrixEngine.rank(A); steps.push(`Rank(A) = ${value}`); }
      else if (op.startsWith('eigenvalue')) { value = MatrixEngine.eigenvalues(A).sort((a,b)=>b-a); steps.push('Metode Jacobi untuk matriks simetris real'); }
      else if (op.startsWith('eigenvector')) { value = MatrixEngine.eigenvectors(A); steps.push('Kolom matriks berisi eigenvector ortonormal'); }
      else if (op === 'rref') { value = MatrixEngine.rref(A).matrix; steps.push('Eliminasi Gauss-Jordan hingga bentuk eselon baris tereduksi'); }
      else if (op.startsWith('gauss')) { value = MatrixEngine.gaussianElimination(A).matrix; steps.push('Eliminasi Gauss menghasilkan bentuk eselon baris'); }
      else if (op === 'lu') { const d=MatrixEngine.lu(A); value=d; steps.push('Dekomposisi pivot: P·A = L·U'); }
      else if (op === 'solve') { const tail=input.slice(input.indexOf(matrixLiteral[0])+matrixLiteral[0].length); const bmatch=tail.match(/(?:b\s*=\s*)?\[\s*(-?\d+(?:\.\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?)+)\s*\]/); if(!bmatch)throw new ZError('Format sistem: solve [[a,b],[c,d]] b=[e,f]'); const b=bmatch[1].split(',').map(Number); value=MatrixEngine.solve(A,b); steps.push('Sistem diselesaikan dengan eliminasi Gauss-Jordan'); }
      const lines = Array.isArray(value) ? (value.every(Array.isArray) ? value.map(r=>`[ ${r.join(', ')} ]`) : value.map((v,i)=>`λ${i+1} = ${v}`)) : value && value.L ? [`P = ${JSON.stringify(value.P)}`,`L = ${JSON.stringify(value.L)}`,`U = ${JSON.stringify(value.U)}`] : [String(value)];
      return {formula:['Operasi aljabar matriks'],subst:`A = ${matrixLiteral[0]}`,steps,result:Array.isArray(value)?'matriks':value,resultLines:lines};
    }
    const mats = [];
    let s = input.replace(/\[\s*(?:\[[^\[\]]*\]\s*,?\s*)+\]/g, (m) => {
      let v; try { v = JSON.parse(m); } catch { throw new ZError('Format matriks salah', 'Contoh: [[1,2],[3,4]]'); }
      if (!v.every((r) => Array.isArray(r) && r.length === v[0].length)) throw new ZError('Semua baris matriks harus sama panjang');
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
    if (Array.isArray(r)) return { formula: ctx.t('Operasi elemen / baris × kolom'), subst: `Matriks ${sizes}`, substLabel: 'Input', steps: st.map(ctx.t), result: 'matriks', resultLines: fmtM(r, ctx.unicode) };
    return { formula: ctx.t('det = ad − bc (2×2) · Sarrus (3×3) · Gauss (n×n)'), subst: `Matriks ${sizes}`, substLabel: 'Input', steps: st.map(ctx.t), result: r, label: 'det' };
  },
};
