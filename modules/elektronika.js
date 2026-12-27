'use strict';
/** Modul elektronika dasar: hukum Ohm, daya, jaringan resistor, kapasitor, RC, muatan, pembagi tegangan. */
const { ZError } = require('../utils/guard');
const X = require('../core/precision/exact_ops');
const Q = require('./lib/quantities');
const { isBareSeriesExpression, parseResistorList } = require('./lib/resistor-input');
const fmt = n => Number(n.toPrecision(12)).toString();
const VU = { V: 1, v: 1, mV: 1e-3, kV: 1e3, MV: 1e6 };
const IU = { A: 1, a: 1, mA: 1e-3, 'µA': 1e-6, uA: 1e-6, kA: 1e3, MA: 1e6 };
const RU = { ohm: 1, Ohm: 1, 'Ω': 1, k: 1e3, kΩ: 1e3, kOhm: 1e3, kohm: 1e3, mΩ: 1e-3, mOhm: 1e-3, MΩ: 1e6, MOhm: 1e6 };
const CU = { F: 1, f: 1, mF: 1e-3, uF: 1e-6, 'µF': 1e-6, nF: 1e-9, pF: 1e-12 };
const LU = { H: 1, mH: 1e-3, uH: 1e-6, 'µH': 1e-6, nH: 1e-9 };
const TU = { s: 1, ms: 1e-3, us: 1e-6, 'µs': 1e-6, min: 60 };
function get(input, kind, required = true) {
  const def = {
    voltage: [['tegangan', 'voltage', 'volt'], ['v'], VU],
    current: [['arus', 'current'], ['i'], IU],
    resistance: [['hambatan', 'resistansi', 'resistance', 'resistor'], ['r'], RU],
    power: [['daya', 'power'], ['p'], { W: 1, w: 1, mW: 1e-3, kW: 1000 }],
    capacitance: [['kapasitansi', 'kapasitor', 'capacitance'], ['c'], CU],
    inductance: [['induktansi', 'inductor', 'inductance'], ['l'], LU],
    frequency: [['frekuensi', 'frequency'], ['f'], { Hz: 1, kHz: 1e3, MHz: 1e6, GHz: 1e9 }],
    period: [['periode', 'period', 'waktu', 'time', 'durasi'], ['t'], TU],
    time: [['waktu', 'time', 'durasi', 'periode', 'period'], ['t'], TU],
    charge: [['muatan', 'charge'], ['q'], { C: 1, c: 1, mC: 1e-3, uC: 1e-6, 'µC': 1e-6 }],
    c1: [['kapasitansi 1', 'kapasitor 1', 'capacitance 1', 'capacitor 1'], ['c1'], CU],
    c2: [['kapasitansi 2', 'kapasitor 2', 'capacitance 2', 'capacitor 2'], ['c2'], CU],
    ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => { const n = i + 3; return [`c${n}`, [[`kapasitansi ${n}`, `kapasitor ${n}`, `capacitance ${n}`, `capacitor ${n}`], [`c${n}`], CU]]; })),
    incomingCurrent: [['arus masuk total', 'total arus masuk', 'arus masuk', 'arus yang masuk', 'incoming current', 'total incoming current', 'current entering', 'current entering node'], ['iin'], IU],
    outgoingCurrent: [['arus keluar total', 'total arus keluar', 'arus keluar', 'arus yang keluar', 'outgoing current', 'total outgoing current', 'current leaving', 'current leaving node'], ['iout'], IU],
    sourceVoltage: [['tegangan sumber', 'sumber tegangan', 'source voltage', 'supply voltage'], ['vs', 'vsource'], VU],
    voltageDrops: [['total jatuh tegangan', 'jumlah jatuh tegangan', 'jatuh tegangan total', 'voltage drops total', 'total voltage drops', 'sum of voltage drops'], ['vdrops', 'vdrop'], VU],
  }[kind];
  return Q.read(input, { labels: def[0], symbols: def[1], units: def[2], required, name: kind });
}
function make(formula, subst, value, unit, verification, steps, notes = [], resultLines = null) {
  const solved = Q.result({ formula, subst, value, unit, verification, steps, notes });
  if (resultLines) solved.resultLines = resultLines;
  return solved;
}
function solve(input) {
  const s = input.toLowerCase();
  let value, formula, subst, unit, verification, steps, ohmInconsistent = false;
  let scopedNotes = [], resultLines = null;

  if (isBareSeriesExpression(input) || /\b(?:resistor|hambatan)\b.*\b(?:seri|series)\b/.test(s)) {
    const vals = parseResistorList(input);
    if (vals.length < 2 || vals.length > 100 || vals.some(x => !(x > 0))) throw new ZError('Rangkaian seri membutuhkan 2–100 nilai resistor positif');
    value = X.add(...vals); formula = 'Rₜ = R₁ + R₂ + … + Rₙ'; subst = vals.map(fmt).join(' + '); unit = 'Ω'; verification = vals.map(fmt).join('+'); steps = [`Hambatan total seri = jumlah seluruh resistor`, `Rₜ = ${fmt(value)} Ω`];
  } else if (/\b(?:resistor|hambatan)\b.*\b(?:paralel|parallel)\b/.test(s)) {
    const vals = parseResistorList(input);
    if (vals.length < 2 || vals.length > 100 || vals.some(x => !(x > 0))) throw new ZError('Rangkaian paralel membutuhkan 2–100 resistor positif');
    const minR = Math.min(...vals);
    value = minR / vals.reduce((sum, r) => sum + minR / r, 0); formula = '1/Rₜ = 1/R₁ + 1/R₂ + … + 1/Rₙ'; subst = `1 / (${vals.map(x => `1/${fmt(x)}`).join(' + ')})`; unit = 'Ω'; verification = `1/(${vals.map(x => `1/${fmt(x)}`).join('+')})`; steps = [`Kebalikan hambatan total = jumlah kebalikan tiap resistor`, `Rₜ = ${fmt(value)} Ω`];
  } else if (/\b(?:kcl|hukum kirchhoff arus|kirchhoff(?:'s)? current law)\b/.test(s)) {
    const entering = get(input, 'incomingCurrent').value, leaving = get(input, 'outgoingCurrent').value;
    if (entering < 0 || leaving < 0) throw new ZError('Besaran arus masuk dan keluar harus berupa magnitudo non-negatif');
    const rawResidual = Math.abs(X.sub(entering, leaving));
    const tolerance = 1e-9 * Math.max(Number.MIN_VALUE, Math.abs(entering), Math.abs(leaving));
    const residual = rawResidual <= tolerance ? 0 : rawResidual;
    value = residual; formula = 'ΣIₘₐₛᵤₖ = ΣIₖₑₗᵤₐᵣ';
    subst = `${fmt(entering)} A dibandingkan dengan ${fmt(leaving)} A`;
    unit = 'A residual'; verification = residual === 0 ? '0' : `abs(${fmt(entering)}-${fmt(leaving)})`;
    steps = [`KCL: jumlah arus yang masuk harus sama dengan jumlah arus yang keluar`, `Residual = |${fmt(entering)} − ${fmt(leaving)}| = ${fmt(residual)} A`, `Status: ${residual === 0 ? 'BALANCED' : 'NOT BALANCED'}`];
    if (residual !== 0) steps.push('Periksa kembali arus cabang atau arah referensi yang digunakan.');
    resultLines = [`Arus masuk total: ${fmt(entering)} A`, `Arus keluar total: ${fmt(leaving)} A`, `KCL: ${residual === 0 ? 'BALANCED' : 'NOT BALANCED'}`];
    scopedNotes.push('Mode KCL ini memeriksa kesetaraan dua nilai total arus pada satu node; bukan solver jaringan multi-cabang otomatis.');
  } else if (/\b(?:kvl|hukum kirchhoff tegangan|kirchhoff(?:'s)? voltage law)\b/.test(s)) {
    const source = get(input, 'sourceVoltage').value, drops = get(input, 'voltageDrops').value;
    if (source < 0 || drops < 0) throw new ZError('Tegangan sumber dan total jatuh tegangan harus berupa magnitudo non-negatif');
    const rawResidual = Math.abs(X.sub(source, drops));
    const tolerance = 1e-9 * Math.max(Number.MIN_VALUE, Math.abs(source), Math.abs(drops));
    const residual = rawResidual <= tolerance ? 0 : rawResidual;
    value = residual; formula = 'ΣVₗₒₒₚ = 0; Vₛᵤₘᵦₑᵣ = ΣVⱼₐₜᵤₕ';
    subst = `${fmt(source)} V dibandingkan dengan ${fmt(drops)} V`;
    unit = 'V residual'; verification = residual === 0 ? '0' : `abs(${fmt(source)}-${fmt(drops)})`;
    steps = [`KVL: jumlah aljabar tegangan dalam satu loop tertutup harus nol`, `Residual = |${fmt(source)} − ${fmt(drops)}| = ${fmt(residual)} V`, `Status: ${residual === 0 ? 'BALANCED' : 'NOT BALANCED'}`];
    if (residual !== 0) steps.push('Periksa polaritas sumber dan seluruh jatuh tegangan pada loop.');
    resultLines = [`Tegangan sumber: ${fmt(source)} V`, `Total jatuh tegangan: ${fmt(drops)} V`, `KVL: ${residual === 0 ? 'BALANCED' : 'NOT BALANCED'}`];
    scopedNotes.push('Mode KVL ini memeriksa tegangan sumber terhadap jumlah jatuh tegangan dalam satu loop; bukan solver jaringan umum.');
  } else if (/^\s*(?:elektronika\s+)?(?:hitung\s+)?(?:hukum ohm|ohm|tegangan|arus|hambatan|resistansi)\b/.test(s) && !/\b(?:daya|power|pembagi)\b/.test(s)) {
    const v = get(input, 'voltage', false), i = get(input, 'current', false), r = get(input, 'resistance', false);
    const known = [v, i, r].filter(Boolean).length;
    if (known < 2) throw new ZError('Hukum Ohm membutuhkan dua dari tiga nilai: tegangan, arus, hambatan', 'Contoh: elektronika hukum ohm tegangan=12 V hambatan=4 ohm');
    if (!v) { if (r.value < 0) throw new ZError('Hambatan tidak boleh negatif'); if (i.value === 0) throw new ZError('Arus tidak boleh nol untuk menghitung hambatan/tegangan'); value = X.mul(i.value, r.value); formula = 'V = I × R'; subst = `${fmt(i.value)} × ${fmt(r.value)}`; unit = 'V'; verification = `${fmt(i.value)}*${fmt(r.value)}`; steps = [`Tegangan = arus × hambatan`, `V = ${fmt(value)} V`]; }
    else if (!i) { if (r.value < 0) throw new ZError('Hambatan tidak boleh negatif'); if (r.value === 0) throw new ZError('Hambatan tidak boleh nol untuk menghitung arus'); value = X.div(v.value, r.value); formula = 'I = V / R'; subst = `${fmt(v.value)} / ${fmt(r.value)}`; unit = 'A'; verification = `${fmt(v.value)}/${fmt(r.value)}`; steps = [`Arus = tegangan ÷ hambatan`, `I = ${fmt(value)} A`]; }
    else if (!r) { if (i.value === 0) throw new ZError('Arus tidak boleh nol untuk menghitung hambatan'); value = X.div(v.value, i.value); formula = 'R = V / I'; subst = `${fmt(v.value)} / ${fmt(i.value)}`; unit = 'Ω'; verification = `${fmt(v.value)}/${fmt(i.value)}`; steps = [`Hambatan = tegangan ÷ arus`, `R = ${fmt(value)} Ω`]; }
    else { if (r.value < 0) throw new ZError('Hambatan tidak boleh negatif'); const calculatedVoltage = X.mul(i.value, r.value); if (!Number.isFinite(calculatedVoltage)) throw new ZError('Hasil I×R berada di luar rentang numerik yang didukung'); const rawResidual = Math.abs(X.sub(v.value, calculatedVoltage)); if (!Number.isFinite(rawResidual)) throw new ZError('Residual hukum Ohm berada di luar rentang numerik yang didukung'); const scale = Math.max(Number.MIN_VALUE, Math.abs(v.value), Math.abs(calculatedVoltage)); const residual = rawResidual <= 1e-12 * scale ? 0 : rawResidual; ohmInconsistent = residual > 0; value = residual; formula = 'V = I × R'; subst = `${fmt(v.value)} dibandingkan dengan ${fmt(i.value)} × ${fmt(r.value)}`; unit = 'V residual'; verification = residual === 0 ? '0' : `abs(${fmt(v.value)}-(${fmt(i.value)}*${fmt(r.value)}))`; steps = [`Residual hukum Ohm = |V − I×R|`, `Residual = ${fmt(value)} V`]; }
  } else if (/\b(?:kapasitor|kapasitansi|capacitor|capacitance)\s+(?:seri|series)\b|\b(?:capacitors?\s+in\s+series)\b/.test(s)) {
    const caps = [];
    let missing = false;
    for (let n = 1; n <= 10; n++) { const item = get(input, `c${n}`, false); if (!item) { missing = true; continue; } if (missing) throw new ZError('Nomor kapasitor harus berurutan mulai dari C1'); caps.push(item.value); }
    if (caps.length < 2 || caps.some(c => !(c > 0))) throw new ZError('Kombinasi seri membutuhkan 2–10 kapasitor positif berurutan: C1=100 uF C2=220 uF');
    const minC = Math.min(...caps); value = minC / caps.reduce((sum, c) => sum + minC / c, 0); formula = '1/Cₜ = Σ(1/Cᵢ)';
    subst = `1 / (${caps.map(c => `1/${fmt(c)}`).join(' + ')})`; unit = 'F'; verification = `1/(${caps.map(c => `1/${fmt(c)}`).join('+')})`;
    steps = [`Kapasitansi total seri = kebalikan jumlah kebalikan tiap kapasitor`, `Jumlah kapasitor = ${caps.length}`, `Cₜ = ${fmt(value)} F`];
  } else if (/\b(?:kapasitor|kapasitansi|capacitor|capacitance)\s+(?:paralel|parallel)\b|\b(?:capacitors?\s+in\s+parallel)\b/.test(s)) {
    const caps = [];
    let missing = false;
    for (let n = 1; n <= 10; n++) { const item = get(input, `c${n}`, false); if (!item) { missing = true; continue; } if (missing) throw new ZError('Nomor kapasitor harus berurutan mulai dari C1'); caps.push(item.value); }
    if (caps.length < 2 || caps.some(c => !(c > 0))) throw new ZError('Kombinasi paralel membutuhkan 2–10 kapasitor positif berurutan: C1=100 uF C2=220 uF');
    value = X.add(...caps); formula = 'Cₜ = ΣCᵢ'; subst = caps.map(fmt).join(' + '); unit = 'F'; verification = caps.map(fmt).join('+');
    if (!Number.isFinite(value)) throw new ZError('Kapasitansi total berada di luar rentang numerik yang didukung');
    steps = [`Kapasitansi total paralel = jumlah seluruh kapasitansi`, `Jumlah kapasitor = ${caps.length}`, `Cₜ = ${fmt(value)} F`];
  } else if (/\b(?:reaktansi induktif|inductive reactance)\b/.test(s)) {
    const l = get(input, 'inductance').value, f = get(input, 'frequency').value;
    if (l <= 0 || f <= 0) throw new ZError('Induktansi dan frekuensi harus lebih besar dari nol');
    value = 2 * Math.PI * f * l; formula = 'Xₗ = 2πfL'; subst = `2 × π × ${fmt(f)} × ${fmt(l)}`; unit = 'Ω'; verification = `2*pi*${fmt(f)}*${fmt(l)}`;
    steps = [`Reaktansi induktif = 2π × frekuensi × induktansi`, `Xₗ = ${fmt(value)} Ω`];
  } else if (/\b(?:reaktansi kapasitif|capacitive reactance)\b/.test(s)) {
    const c = get(input, 'capacitance').value, f = get(input, 'frequency').value;
    if (c <= 0 || f <= 0) throw new ZError('Kapasitansi dan frekuensi harus lebih besar dari nol');
    value = 1 / (2 * Math.PI * f * c); formula = 'X꜀ = 1 / (2πfC)'; subst = `1 / (2 × π × ${fmt(f)} × ${fmt(c)})`; unit = 'Ω'; verification = `1/(2*pi*${fmt(f)}*${fmt(c)})`;
    steps = [`Reaktansi kapasitif = 1 ÷ (2π × frekuensi × kapasitansi)`, `X꜀ = ${fmt(value)} Ω`];
  } else if (/\b(?:impedansi rlc|rlc impedance|series rlc impedance)\b/.test(s)) {
    const r = get(input, 'resistance').value, l = get(input, 'inductance').value, c = get(input, 'capacitance').value, f = get(input, 'frequency').value;
    if (r < 0 || l <= 0 || c <= 0 || f <= 0) throw new ZError('R tidak boleh negatif; L, C, dan frekuensi harus positif');
    const xl = 2 * Math.PI * f * l, xc = 1 / (2 * Math.PI * f * c);
    const rawNetReactance = xl - xc;
    // Suppress floating-point residue at ideal resonance while preserving
    // meaningful reactance at both very small and very large component scales.
    const resonanceTolerance = 1e-12 * Math.max(Number.MIN_VALUE, Math.abs(xl), Math.abs(xc));
    const netReactance = Math.abs(rawNetReactance) <= resonanceTolerance ? 0 : rawNetReactance;
    value = Math.hypot(r, netReactance); formula = 'Z = R + j(Xₗ − X꜀); |Z| = √(R² + (Xₗ − X꜀)²)';
    // The phase of a zero complex impedance is mathematically undefined;
    // Math.atan2(0, 0) returns 0 by convention, which would be misleading here.
    const phase = value === 0 ? null : Math.atan2(netReactance, r) * 180 / Math.PI;
    const phaseText = phase === null ? 'undefined (impedansi nol)' : `${fmt(phase)}°`;
    subst = `R=${fmt(r)} Ω, Xₗ=${fmt(xl)} Ω, X꜀=${fmt(xc)} Ω`;
    unit = 'Ω'; verification = `sqrt(${fmt(r)}^2+(${fmt(xl)}-${fmt(xc)})^2)`;
    steps = [`Hitung Xₗ = 2πfL = ${fmt(xl)} Ω`, `Hitung X꜀ = 1/(2πfC) = ${fmt(xc)} Ω`, `Impedansi kompleks: Z = ${fmt(r)} + j(${fmt(netReactance)}) Ω`, `Magnitudo: |Z| = ${fmt(value)} Ω`, `Sudut fase: φ = ${phaseText}`];
    resultLines = [`Impedansi kompleks: ${fmt(r)} + j(${fmt(netReactance)}) Ω`, `Magnitudo: ${fmt(value)} Ω`, `Sudut fase: ${phaseText}`];
    if (phase === null) scopedNotes.push('Sudut fase tidak terdefinisi karena impedansi kompleks bernilai nol.');
  } else if (/\b(?:frekuensi resonansi|resonant frequency)\b/.test(s)) {
    const l = get(input, 'inductance').value, c = get(input, 'capacitance').value;
    if (l <= 0 || c <= 0) throw new ZError('Induktansi dan kapasitansi harus lebih besar dari nol');
    value = 1 / (2 * Math.PI * Math.sqrt(l * c)); formula = 'f₀ = 1 / (2π√(LC))';
    subst = `1 / (2 × π × √(${fmt(l)} × ${fmt(c)}))`; unit = 'Hz'; verification = `1/(2*pi*sqrt(${fmt(l)}*${fmt(c)}))`;
    steps = [`Frekuensi resonansi ideal = 1 ÷ (2π√(L×C))`, `f₀ = ${fmt(value)} Hz`];
  } else if (/\b(?:daya listrik|daya|power)\b/.test(s)) {
    let v = get(input, 'voltage', false), i = get(input, 'current', false); const r = get(input, 'resistance', false);
    if ((!v || !i) && /^\s*daya\b/i.test(s)) {
      const pair = input.match(/(\d+(?:[.,]\d+)?)\s*(kV|mV|V)\b[\s\S]*?(\d+(?:[.,]\d+)?)\s*(mA|uA|µA|A)\b/i);
      if (pair) {
        const voltage = Q.parseNumber(pair[1]) * VU[pair[2]];
        const current = Q.parseNumber(pair[3]) * IU[pair[4]];
        if (!v) v = { value: voltage };
        if (!i) i = { value: current };
      }
    }
    if (v && i) { value = X.mul(v.value, i.value); formula = 'P = V × I'; subst = `${fmt(v.value)} × ${fmt(i.value)}`; verification = `${fmt(v.value)}*${fmt(i.value)}`; }
    else if (i && r && r.value > 0) { value = X.mul(i.value, i.value, r.value); formula = 'P = I² × R'; subst = `${fmt(i.value)}² × ${fmt(r.value)}`; verification = `${fmt(i.value)}^2*${fmt(r.value)}`; }
    else if (v && r && r.value > 0) { value = X.div(X.mul(v.value, v.value), r.value); formula = 'P = V² / R'; subst = `${fmt(v.value)}² / ${fmt(r.value)}`; verification = `${fmt(v.value)}^2/${fmt(r.value)}`; }
    else throw new ZError('Daya listrik membutuhkan V dan I, I dan R, atau V dan R');
    unit = 'W'; steps = [`Daya listrik dihitung dari besaran yang tersedia`, `P = ${fmt(value)} W`];
  } else if (/\b(?:pembagi\s+tegangan|voltage\s+divider)\b|\btegangan\b(?=[\s\S]*\bpembagi\b)|\bvin\s*=/.test(s)) {
    const vin = Q.get(input, ['tegangan masuk', 'input voltage'], ['vin'], VU, 'tegangan masuk');
    const r1 = Q.get(input, ['resistor atas', 'hambatan atas', 'r1'], [], RU, 'resistor atas');
    const r2 = Q.get(input, ['resistor bawah', 'hambatan bawah', 'r2'], [], RU, 'resistor bawah');
    if (r1 <= 0 || r2 <= 0) throw new ZError('Kedua hambatan pembagi tegangan harus positif');
    value = X.div(X.mul(vin, r2), X.add(r1, r2)); formula = 'Vout = Vin × R₂ / (R₁ + R₂)'; subst = `${fmt(vin)} × ${fmt(r2)} / (${fmt(r1)} + ${fmt(r2)})`; unit = 'V'; verification = `${fmt(vin)}*${fmt(r2)}/(${fmt(r1)}+${fmt(r2)})`; steps = [`Tegangan keluaran = tegangan masuk × R₂ ÷ (R₁ + R₂)`, `Vout = ${fmt(value)} V`];
  } else if (/\b(?:muatan|charge)\b/.test(s)) {
    const i = get(input, 'current').value, t = get(input, 'time').value;
    value = X.mul(i, t); formula = 'Q = I × t'; subst = `${fmt(i)} × ${fmt(t)}`; unit = 'C'; verification = `${fmt(i)}*${fmt(t)}`; steps = [`Muatan = arus × waktu`, `Q = ${fmt(value)} C`];
  } else if (/\b(?:energi kapasitor|energi pada kapasitor|capacitor energy)\b/.test(s)) {
    const c = get(input, 'capacitance').value, v = get(input, 'voltage').value; if (c <= 0) throw new ZError('Kapasitansi harus lebih besar dari nol');
    value = X.mul(0.5, c, v, v); formula = 'E = ½ × C × V²'; subst = `0.5 × ${fmt(c)} × ${fmt(v)}²`; unit = 'J'; verification = `0.5*${fmt(c)}*${fmt(v)}^2`; steps = [`Energi kapasitor = ½ × kapasitansi × tegangan²`, `E = ${fmt(value)} J`];
  } else if (/\b(?:konstanta waktu|waktu rc|rc time constant)\b/.test(s)) {
    const r = get(input, 'resistance').value, c = get(input, 'capacitance').value; if (r <= 0 || c <= 0) throw new ZError('Hambatan dan kapasitansi harus lebih besar dari nol');
    value = X.mul(r, c); formula = 'τ = R × C'; subst = `${fmt(r)} × ${fmt(c)}`; unit = 's'; verification = `${fmt(r)}*${fmt(c)}`; steps = [`Konstanta waktu RC = hambatan × kapasitansi`, `τ = ${fmt(value)} s`];
  } else if (/\b(?:frekuensi|frequency)\b/.test(s)) {
    const t = get(input, 'period').value; if (t <= 0) throw new ZError('Periode harus lebih besar dari nol');
    value = X.div(1, t); formula = 'f = 1 / T'; subst = `1 / ${fmt(t)}`; unit = 'Hz'; verification = `1/${fmt(t)}`; steps = [`Frekuensi = kebalikan periode`, `f = ${fmt(value)} Hz`];
  } else if (/\b(?:resistor led|hambatan led|led resistor)\b/.test(s)) {
    const vin = get(input, 'voltage').value;
    const vf = Q.get(input, ['tegangan led', 'forward voltage'], ['vf'], VU, 'tegangan LED');
    const i = get(input, 'current').value; if (i <= 0 || vin <= vf) throw new ZError('Arus harus positif dan tegangan sumber harus lebih besar dari tegangan maju LED');
    value = X.div(X.sub(vin, vf), i); formula = 'R = (Vin − Vf) / I'; subst = `(${fmt(vin)} − ${fmt(vf)}) / ${fmt(i)}`; unit = 'Ω'; verification = `(${fmt(vin)}-${fmt(vf)})/${fmt(i)}`; steps = [`Hambatan seri = (tegangan sumber − tegangan maju LED) ÷ arus`, `R = ${fmt(value)} Ω`];
  } else {
    throw new ZError('Jenis perhitungan elektronika belum dikenali', 'Contoh: elektronika hukum ohm tegangan=12 V hambatan=4 ohm');
  }
  const notes = ['Model rangkaian ideal dan komponen ideal; toleransi, suhu, ESR, dan efek parasitik tidak dihitung kecuali disebutkan.'];
  if (ohmInconsistent) notes.push('Nilai tegangan, arus, dan hambatan yang diberikan tidak memenuhi hukum Ohm secara konsisten; hasil yang ditampilkan adalah besar residualnya.');
  notes.push(...scopedNotes);
  return make(formula, subst, value, unit, verification, steps, notes, resultLines);
}

module.exports = {
  name: 'elektronika', priority: 11,
  description: 'Elektronika ideal: hukum Ohm, KCL/KVL, daya, resistor dan 2–10 kapasitor seri/paralel, pembagi tegangan, RC, reaktansi, dan impedansi RLC',
  keywords: ['elektronika', 'kcl', 'kvl', 'hukum kirchhoff arus', 'hukum kirchhoff tegangan', 'hukum ohm', 'resistor seri', 'resistor paralel', 'kapasitor seri', 'kapasitor paralel', 'pembagi tegangan', 'daya listrik', 'energi kapasitor', 'konstanta waktu rc', 'resistor led', 'reaktansi induktif', 'reaktansi kapasitif', 'impedansi rlc'],
  patterns: [{ re: /^\s*elektronika\b/i, w: 50 }, { re: /^\s*(?:hitung|cari)\s+(?:arus|tegangan|hambatan|daya listrik|muatan|energi kapasitor|konstanta waktu rc)\b(?=.*\w+\s*=)/i, w: 38 }, { re: /^(?=.*\b(?:tegangan|vin)\b)(?=.*\b(?:pembagi|divider)\b)(?=.*\br1\s*=)(?=.*\br2\s*=)/i, w: 42 }, { re: /^(?=.*\bvin\s*=)(?=.*\br1\s*=)(?=.*\br2\s*=)/i, w: 38 }, { re: /^\s*arus\b(?=.*\btegangan\s*(?:=\s*)?\d)(?=.*\bhambatan\s*(?:=\s*)?\d)/i, w: 46 }, { re: /^\s*resistor\b.*\bparalel\b/i, w: 46 }, { re: /^\s*daya\b.*\d\s*(?:kV|mV|V)\b.*\d\s*(?:mA|uA|µA|A)\b/i, w: 46 }],
  formulas: { kcl: 'ΣI_masuk = ΣI_keluar', kvl: 'ΣV_loop = 0', ohm: 'V = I·R', daya: 'P = V·I = I²R = V²/R', seri: 'Rₜ = R₁ + R₂ + …', paralel: '1/Rₜ = 1/R₁ + 1/R₂ + …', kapasitor_seri: '1/Cₜ = 1/C₁ + 1/C₂', kapasitor_paralel: 'Cₜ = C₁ + C₂', pembagi_tegangan: 'Vout = Vin·R₂/(R₁+R₂)', muatan: 'Q = I·t', energi_kapasitor: 'E = ½CV²', konstanta_rc: 'τ = R·C', reaktansi_induktif: 'Xₗ = 2πfL', reaktansi_kapasitif: 'X꜀ = 1/(2πfC)', impedansi_rlc: 'Z = √(R² + (Xₗ − X꜀)²)' },
  note: 'Modul elektronika; model ideal dengan satuan SI.',
  solve(input) { try { return solve(input); } catch (error) { if (error && error.isZ) throw error; throw new ZError(error.message); } },
};
