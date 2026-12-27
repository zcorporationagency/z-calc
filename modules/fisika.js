'use strict';
/** Modul fisika dasar berbasis rumus SI. Nilai berlabel dinormalisasi ke satuan SI. */
const { ZError } = require('../utils/guard');
const X = require('../core/precision/exact_ops');
const Q = require('./lib/quantities');

const UNITS = {
  mass: { kg: 1, g: 1e-3, mg: 1e-6, ug: 1e-9, 'µg': 1e-9, ton: 1000, tonne: 1000, lb: 0.45359237, lbs: 0.45359237, oz: 0.028349523125 },
  distance: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, mile: 1609.344, ft: 0.3048, in: 0.0254 },
  speed: { 'm/s': 1, 'km/h': 1 / 3.6, 'km/jam': 1 / 3.6, 'cm/s': 0.01, 'mm/s': 0.001, mph: 0.44704, 'mi/h': 0.44704, 'ft/s': 0.3048 },
  time: { s: 1, sec: 1, detik: 1, ms: 1e-3, us: 1e-6, 'µs': 1e-6, ns: 1e-9, min: 60, menit: 60, h: 3600, jam: 3600 },
  acceleration: { 'm/s2': 1, 'm/s^2': 1, 'm/s²': 1, 'cm/s2': 0.01, 'cm/s^2': 0.01, 'cm/s²': 0.01 },
  height: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, mile: 1609.344, ft: 0.3048, in: 0.0254 },
  force: { N: 1, kN: 1000, mN: 0.001, lbf: 4.4482216152605, dyn: 1e-5 },
  radius: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, mile: 1609.344, ft: 0.3048, in: 0.0254 },
  volume: { m3: 1, 'm^3': 1, 'm³': 1, cm3: 1e-6, 'cm^3': 1e-6, 'cm³': 1e-6, L: 0.001, l: 0.001, liter: 0.001, mL: 1e-6, ft3: 0.028316846592, 'ft^3': 0.028316846592, gal: 0.003785411784 },
  area: { m2: 1, 'm^2': 1, 'm²': 1, cm2: 1e-4, 'cm^2': 1e-4, 'cm²': 1e-4, ft2: 0.09290304, 'ft^2': 0.09290304, in2: 0.00064516, 'in^2': 0.00064516 },
  temperatureChange: { K: 1, '°C': 1, degC: 1, C: 1, '°F': 5 / 9, degF: 5 / 9, F: 5 / 9 },
  specificHeat: { 'J/kgK': 1, 'J/(kgK)': 1, 'J/(kg·K)': 1, 'J/(kg*K)': 1, 'J/(kg*°C)': 1, 'J/(kg·°C)': 1, 'J/kg/°C': 1, 'kJ/(kg*K)': 1000, 'kJ/(kg·K)': 1000, 'kJ/kgK': 1000 },
  springConstant: { 'N/m': 1, 'kN/m': 1000 },
  displacement: { m: 1, cm: 0.01, mm: 0.001, ft: 0.3048, in: 0.0254 },
  frequency: { Hz: 1, kHz: 1000, MHz: 1e6, mHz: 1e-3 },
  period: { s: 1, sec: 1, detik: 1, ms: 1e-3, us: 1e-6, 'µs': 1e-6, ns: 1e-9, min: 60, menit: 60, h: 3600, jam: 3600 },
  density: { 'kg/m3': 1, 'kg/m^3': 1, 'kg/m³': 1, 'g/cm3': 1000, 'g/cm^3': 1000, 'g/cm³': 1000, 'kg/L': 1000 },
  fluidDensity: { 'kg/m3': 1, 'kg/m^3': 1, 'kg/m³': 1, 'g/cm3': 1000, 'g/cm^3': 1000, 'g/cm³': 1000, 'kg/L': 1000 },
  energy: { J: 1, kJ: 1000, MJ: 1e6, cal: 4.184, kcal: 4184, Wh: 3600, kWh: 3.6e6 },
  gravity: { 'm/s2': 1, 'm/s^2': 1, 'm/s²': 1, 'cm/s²': 0.01 },
  angle: { deg: 1, degree: 1, degrees: 1, '°': 1, rad: 180 / Math.PI },
};
const aliases = {
  mass: [['massa', 'mass'], ['m']],
  distance: [['jarak', 'perpindahan', 'distance'], ['s']],
  speed: [['kecepatan', 'kelajuan', 'speed', 'velocity'], ['v']],
  time: [['waktu', 'time', 'durasi'], ['t']],
  acceleration: [['percepatan', 'acceleration'], ['a']],
  height: [['tinggi', 'ketinggian', 'height'], ['h']],
  force: [['gaya', 'force'], ['f']],
  radius: [['jari-jari', 'radius'], ['r']],
  volume: [['volume'], ['vol']],
  area: [['luas', 'area'], ['area']],
  temperatureChange: [['perubahan suhu', 'delta suhu', 'kenaikan suhu'], ['dt']],
  specificHeat: [['kalor jenis', 'specific heat'], ['c']],
  springConstant: [['konstanta pegas', 'spring constant'], ['k']],
  displacement: [['pertambahan panjang', 'regangan', 'simpangan'], ['x']],
  frequency: [['frekuensi', 'frequency'], ['f']],
  period: [['periode', 'period'], ['t']],
  initialSpeed: [['kecepatan awal', 'kelajuan awal', 'initial velocity', 'initial speed'], ['u', 'v0']],
  finalSpeed: [['kecepatan akhir', 'kelajuan akhir', 'final velocity', 'final speed'], ['vf']],
  wavelength: [['panjang gelombang', 'wavelength'], ['lambda', 'λ']],
  density: [['massa jenis', 'densitas', 'density'], ['rho', 'ρ']],
  fluidDensity: [['massa jenis fluida', 'densitas fluida', 'fluid density'], ['rho fluid', 'ρfluid']],
  depth: [['kedalaman', 'depth'], ['h']],
  angle: [['sudut', 'angle', 'sudut elevasi', 'launch angle'], ['theta', 'θ']],
};
function val(input, key) {
  const [labels, symbols] = aliases[key];
  return Q.get(input, labels, symbols, UNITS[key], key);
}
function nonNegative(value, label) {
  if (value < 0) throw new ZError(`${label} tidak boleh negatif`);
  return value;
}
const fmt = n => Number(n.toPrecision(12)).toString();
function cosDegrees(degrees) {
  const normalized = ((degrees % 360) + 360) % 360;
  const quadrant = Math.round(normalized / 90) % 4;
  const exactAngle = quadrant * 90;
  const distance = Math.abs(normalized - exactAngle);
  if (distance <= 1e-12 || Math.abs(distance - 360) <= 1e-12) return [1, 0, -1, 0][quadrant];
  return Math.cos(degrees * Math.PI / 180);
}

function sinDegrees(degrees) {
  const normalized = ((degrees % 360) + 360) % 360;
  const quadrant = Math.round(normalized / 90) % 4;
  const exactAngle = quadrant * 90;
  const distance = Math.min(Math.abs(normalized - exactAngle), 360 - Math.abs(normalized - exactAngle));
  if (distance <= 1e-12) return [0, 1, 0, -1][quadrant];
  return Math.sin(degrees * Math.PI / 180);
}

function solve(input) {
  const s = input.toLowerCase();
  let m, value, formula, subst, steps, unit, verification;
  const targetMatch = s.match(/^\s*(?:fisika\s+)?(?:hitung\s+|cari\s+)?(gerak proyektil|gerak parabola|projectile motion|projectile|jatuh bebas|free fall|tekanan hidrostatis|gaya apung|kecepatan gelombang|kecepatan akhir|impuls|panjang gelombang|energi kinetik|energi potensial|gaya sentripetal|gaya|berat|kecepatan|kelajuan|jarak|perpindahan|waktu|percepatan|momentum|usaha|daya mekanik|daya|massa jenis|densitas|tekanan|kalor|frekuensi|hukum hooke|pegas)\b/i);
  const target = targetMatch ? targetMatch[1].toLowerCase() : null;
  const mass = () => nonNegative(val(input, 'mass'), 'Massa');
  const speed = () => val(input, 'speed');
  const distance = () => val(input, 'distance');
  const time = () => val(input, 'time');

  if (['gerak proyektil', 'gerak parabola', 'projectile motion', 'projectile'].includes(target) || (!target && /\b(?:gerak proyektil|gerak parabola|projectile motion|projectile)\b/.test(s))) {
    const initial = Q.read(input, { labels: aliases.initialSpeed[0], symbols: [...aliases.initialSpeed[1], 'v0'], units: UNITS.speed, name: 'kecepatan awal' });
    const angle = val(input, 'angle');
    const gravityInput = Q.read(input, { labels: ['gravitasi', 'percepatan gravitasi', 'gravity'], symbols: ['g'], units: UNITS.gravity, name: 'gravitasi' });
    const v0 = initial.value, g = gravityInput ? gravityInput.value : 9.80665;
    if (v0 < 0) throw new ZError('Kecepatan awal tidak boleh negatif');
    if (angle < 0 || angle > 90) throw new ZError('Sudut elevasi harus berada di antara 0 dan 90 derajat');
    if (g <= 0) throw new ZError('Percepatan gravitasi harus lebih besar dari nol');
    const flightTime = 2 * v0 * sinDegrees(angle) / g;
    const range = v0 * v0 * sinDegrees(2 * angle) / g;
    const maxHeight = v0 * v0 * sinDegrees(angle) ** 2 / (2 * g);
    value = range; formula = 'T = 2v₀sin(θ)/g; R = v₀²sin(2θ)/g; Hₘₐₓ = v₀²sin²(θ)/(2g)';
    subst = `v₀=${fmt(v0)} m/s, θ=${fmt(angle)}°, g=${fmt(g)} m/s²`;
    steps = [
      `Waktu terbang: T = 2 × ${fmt(v0)} × sin(${fmt(angle)}°) ÷ ${fmt(g)} = ${fmt(flightTime)} s`,
      `Jangkauan horizontal: R = ${fmt(v0)}² × sin(2 × ${fmt(angle)}°) ÷ ${fmt(g)} = ${fmt(range)} m`,
      `Tinggi maksimum: H = ${fmt(v0)}² × sin²(${fmt(angle)}°) ÷ (2 × ${fmt(g)}) = ${fmt(maxHeight)} m`,
    ];
    unit = 'm'; verification = `${fmt(v0)}^2*sin(${fmt(2 * angle)}*pi/180)/${fmt(g)}`;
    return {
      ...Q.result({ formula, subst, steps, value, unit, verification, notes: [
        'Model gerak peluru ideal: hambatan udara diabaikan dan titik jatuh berada pada ketinggian yang sama dengan titik peluncuran.',
        'Jika gravitasi tidak diberikan, digunakan nilai default 9,80665 m/s².',
        'Sudut tanpa satuan ditafsirkan sebagai derajat.',
      ] }),
      resultLines: [`Jangkauan horizontal: ${fmt(range)} m`, `Waktu terbang: ${fmt(flightTime)} s`, `Tinggi maksimum: ${fmt(maxHeight)} m`],
      asked: 'jangkauan horizontal, waktu terbang, dan tinggi maksimum',
      assumptions: ['Tanpa hambatan udara', 'Ketinggian awal sama dengan ketinggian akhir'],
    };
  } else if (target === 'jatuh bebas' || target === 'free fall') {
    const h = val(input, 'height');
    const gravityInput = Q.read(input, { labels: ['gravitasi', 'percepatan gravitasi', 'gravity'], symbols: ['g'], units: UNITS.gravity, name: 'gravitasi' });
    const g = gravityInput ? gravityInput.value : 9.80665;
    if (h < 0) throw new ZError('Ketinggian jatuh tidak boleh negatif');
    if (g <= 0) throw new ZError('Percepatan gravitasi harus lebih besar dari nol');
    const flightTime = Math.sqrt(2 * h / g), finalSpeed = Math.sqrt(2 * g * h);
    value = finalSpeed; formula = 't = √(2h/g); v = √(2gh)';
    subst = `h=${fmt(h)} m, g=${fmt(g)} m/s²`;
    steps = [`Waktu jatuh dari keadaan diam = √(2 × ${fmt(h)} ÷ ${fmt(g)}) = ${fmt(flightTime)} s`, `Kelajuan akhir = √(2 × ${fmt(g)} × ${fmt(h)}) = ${fmt(finalSpeed)} m/s`];
    unit = 'm/s'; verification = `sqrt(2*${fmt(g)}*${fmt(h)})`;
    return { ...Q.result({ formula, subst, steps, value, unit, verification, notes: ['Model jatuh bebas ideal dari keadaan diam; hambatan udara diabaikan.', 'Jika gravitasi tidak diberikan, digunakan 9,80665 m/s².'] }), resultLines: [`Waktu jatuh: ${fmt(flightTime)} s`, `Kelajuan akhir: ${fmt(finalSpeed)} m/s`] };
  } else if (target === 'kecepatan akhir') {
    const u = val(input, 'initialSpeed'), a = val(input, 'acceleration'), t = time();
    if (t < 0) throw new ZError('Waktu tidak boleh negatif');
    value = X.add(u, X.mul(a, t)); formula = 'v = u + a × t'; subst = `${fmt(u)} + (${fmt(a)} × ${fmt(t)})`;
    steps = [`Kecepatan akhir = kecepatan awal + percepatan × waktu`, `v = ${fmt(value)} m/s`]; unit = 'm/s'; verification = `${fmt(u)}+(${fmt(a)}*${fmt(t)})`;
  } else if (target === 'kecepatan gelombang') {
    const f = val(input, 'frequency'), wavelength = val(input, 'wavelength');
    if (f <= 0 || wavelength <= 0) throw new ZError('Frekuensi dan panjang gelombang harus lebih besar dari nol');
    value = X.mul(f, wavelength); formula = 'v = f × λ'; subst = `${fmt(f)} × ${fmt(wavelength)}`;
    steps = [`Kecepatan gelombang = frekuensi × panjang gelombang`, `v = ${fmt(value)} m/s`]; unit = 'm/s'; verification = `${fmt(f)}*${fmt(wavelength)}`;
  } else if (['kecepatan', 'kelajuan'].includes(target) || (!target && /\b(?:kecepatan|kelajuan|speed|velocity)\b/.test(s))) {
    const a = distance(), b = time(); if (b <= 0) throw new ZError('Waktu harus lebih besar dari nol');
    value = X.div(a, b); formula = 'v = s / t'; subst = `${fmt(a)} / ${fmt(b)}`; steps = [`Kecepatan = ${fmt(a)} m ÷ ${fmt(b)} s`, `v = ${fmt(value)} m/s`]; unit = 'm/s'; verification = `${fmt(a)}/${fmt(b)}`;
  } else if (['jarak', 'perpindahan'].includes(target) || (!target && /\b(?:jarak|perpindahan|distance)\b/.test(s))) {
    const initial = Q.read(input, { labels: aliases.initialSpeed[0], symbols: aliases.initialSpeed[1], units: UNITS.speed, name: 'kecepatan awal' });
    const acceleration = Q.read(input, { labels: aliases.acceleration[0], symbols: aliases.acceleration[1], units: UNITS.acceleration, name: 'percepatan' });
    const t = time();
    if (initial && acceleration) {
      if (t < 0) throw new ZError('Waktu tidak boleh negatif');
      value = X.add(X.mul(initial.value, t), X.mul(0.5, acceleration.value, t, t));
      formula = 's = u × t + ½ × a × t²'; subst = `${fmt(initial.value)} × ${fmt(t)} + 0.5 × ${fmt(acceleration.value)} × ${fmt(t)}²`;
      steps = [`Perpindahan = kecepatan awal × waktu + ½ × percepatan × waktu²`, `s = ${fmt(value)} m`];
      verification = `${fmt(initial.value)}*${fmt(t)}+0.5*${fmt(acceleration.value)}*${fmt(t)}^2`;
    } else {
      const a = speed(); value = X.mul(a, t); formula = 's = v × t'; subst = `${fmt(a)} × ${fmt(t)}`; steps = [`Jarak = ${fmt(a)} m/s × ${fmt(t)} s`, `s = ${fmt(value)} m`]; verification = `${fmt(a)}*${fmt(t)}`;
    }
    unit = 'm';
  } else if (['waktu', 'durasi'].includes(target) || (!target && /\b(?:waktu|durasi|time)\b/.test(s) && /\b(?:jarak|kecepatan|perpindahan)\b/.test(s))) {
    const a = distance(), b = speed(); if (b === 0) throw new ZError('Kecepatan tidak boleh nol untuk menghitung waktu');
    value = X.div(a, b); formula = 't = s / v'; subst = `${fmt(a)} / ${fmt(b)}`; steps = [`Waktu = ${fmt(a)} m ÷ ${fmt(b)} m/s`, `t = ${fmt(value)} s`]; unit = 's'; verification = `${fmt(a)}/${fmt(b)}`;
  } else if (target === 'gaya') {
    const m0 = mass(), a = val(input, 'acceleration'); value = X.mul(m0, a); formula = 'F = m × a'; subst = `${fmt(m0)} × ${fmt(a)}`; steps = [`Gaya = massa × percepatan`, `F = ${fmt(value)} N`]; unit = 'N'; verification = `${fmt(m0)}*${fmt(a)}`;
  } else if (['percepatan'].includes(target) || (!target && /\b(?:percepatan|acceleration)\b/.test(s))) {
    const initial = Q.read(input, { labels: aliases.initialSpeed[0], symbols: aliases.initialSpeed[1], units: UNITS.speed, name: 'kecepatan awal' });
    const final = Q.read(input, { labels: aliases.finalSpeed[0], symbols: aliases.finalSpeed[1], units: UNITS.speed, name: 'kecepatan akhir' });
    const dv = Q.read(input, { labels: ['perubahan kecepatan', 'delta kecepatan', 'change in velocity', 'velocity change'], symbols: ['dv'], units: UNITS.speed, name: 'perubahan kecepatan' });
    const t = time(); if (t <= 0) throw new ZError('Waktu harus lebih besar dari nol');
    const delta = initial && final ? X.sub(final.value, initial.value) : (dv ? dv.value : null);
    if (delta === null) throw new ZError('Berikan perubahan kecepatan (Δv) atau kecepatan awal dan akhir');
    value = X.div(delta, t); formula = 'a = (v − u) / t'; subst = `${fmt(delta)} / ${fmt(t)}`; steps = [`Percepatan = perubahan kecepatan ÷ waktu`, `a = ${fmt(value)} m/s²`]; unit = 'm/s²'; verification = `${fmt(delta)}/${fmt(t)}`;
  } else if (target === 'gaya sentripetal' || (!target && /\b(?:gaya sentripetal|sentripetal|centripetal)\b/.test(s))) {
    const m0 = mass(), v = speed(), r = val(input, 'radius'); if (r <= 0) throw new ZError('Jari-jari harus lebih besar dari nol');
    value = X.div(X.mul(m0, v, v), r); formula = 'F₍c₎ = m × v² / r'; subst = `${fmt(m0)} × ${fmt(v)}² / ${fmt(r)}`; steps = [`Gaya sentripetal = massa × kecepatan² ÷ jari-jari`, `F₍c₎ = ${fmt(value)} N`]; unit = 'N'; verification = `${fmt(m0)}*${fmt(v)}^2/${fmt(r)}`;
  } else if (target === 'energi kinetik' || (!target && /\b(?:energi kinetik|kinetic energy)\b/.test(s))) {
    const m0 = mass(), v = speed(); value = X.mul(0.5, m0, v, v); formula = 'Eₖ = ½ × m × v²'; subst = `0.5 × ${fmt(m0)} × ${fmt(v)}²`; steps = [`Energi kinetik = ½ × massa × kecepatan²`, `Eₖ = ${fmt(value)} J`]; unit = 'J'; verification = `0.5*${fmt(m0)}*${fmt(v)}^2`;
  } else if (target === 'energi potensial' || (!target && /\b(?:energi potensial|potential energy)\b/.test(s))) {
    const m0 = mass(), h = val(input, 'height'), gravity = Q.read(input, { labels: ['gravitasi', 'percepatan gravitasi'], symbols: ['g'], units: UNITS.gravity, name: 'gravitasi' }), g = gravity ? gravity.value : 9.80665;
    value = X.mul(m0, g, h); formula = 'Eₚ = m × g × h'; subst = `${fmt(m0)} × ${fmt(g)} × ${fmt(h)}`; steps = [`Energi potensial = massa × gravitasi × tinggi`, `Eₚ = ${fmt(value)} J`]; unit = 'J'; verification = `${fmt(m0)}*${fmt(g)}*${fmt(h)}`;
  } else if (target === 'berat' || (!target && /\b(?:berat|weight)\b/.test(s))) {
    const m0 = mass(), g = Q.read(input, { labels: ['gravitasi', 'percepatan gravitasi'], symbols: ['g'], units: UNITS.gravity, name: 'gravitasi' }); const grav = g ? g.value : 9.80665;
    value = X.mul(m0, grav); formula = 'W = m × g'; subst = `${fmt(m0)} × ${fmt(grav)}`; steps = [`Berat = massa × percepatan gravitasi`, `W = ${fmt(value)} N`]; unit = 'N'; verification = `${fmt(m0)}*${fmt(grav)}`;
  } else if (target === 'momentum' || (!target && /\b(?:momentum|momentum linear)\b/.test(s))) {
    const m0 = mass(), v = speed(); value = X.mul(m0, v); formula = 'p = m × v'; subst = `${fmt(m0)} × ${fmt(v)}`; steps = [`Momentum = massa × kecepatan`, `p = ${fmt(value)} kg·m/s`]; unit = 'kg·m/s'; verification = `${fmt(m0)}*${fmt(v)}`;
  } else if (target === 'usaha' || (!target && /\b(?:usaha|work)\b/.test(s))) {
    const f = val(input, 'force'), d = Q.get(input, ['jarak', 'perpindahan', 'distance'], ['s'], UNITS.distance, 'perpindahan');
    const theta = Q.read(input, { labels: ['sudut', 'angle'], symbols: ['theta'], units: UNITS.angle, name: 'sudut' }); const cos = theta ? cosDegrees(theta.value) : 1;
    value = X.mul(f, d, cos); formula = 'W = F × s × cos(θ)'; subst = `${fmt(f)} × ${fmt(d)} × ${fmt(cos)}`; steps = [`Usaha = gaya × perpindahan × cos(sudut)`, `W = ${fmt(value)} J`]; unit = 'J'; verification = `${fmt(f)}*${fmt(d)}*${fmt(cos)}`;
  } else if (['daya mekanik', 'daya'].includes(target) || (!target && /\b(?:daya mekanik|daya|power)\b/.test(s))) {
    const work = Q.get(input, ['usaha', 'energi', 'work'], ['w'], UNITS.energy, 'usaha'), t = time(); if (t <= 0) throw new ZError('Waktu harus lebih besar dari nol');
    value = X.div(work, t); formula = 'P = W / t'; subst = `${fmt(work)} / ${fmt(t)}`; steps = [`Daya = usaha ÷ waktu`, `P = ${fmt(value)} W`]; unit = 'W'; verification = `${fmt(work)}/${fmt(t)}`;
  } else if (target === 'tekanan hidrostatis' || (!target && /\b(?:tekanan hidrostatis|hydrostatic pressure)\b/.test(s))) {
    const rho = val(input, 'density'), h = val(input, 'depth');
    const gravity = Q.read(input, { labels: ['gravitasi', 'percepatan gravitasi', 'gravity'], symbols: ['g'], units: UNITS.gravity, name: 'gravitasi' });
    const g = gravity ? gravity.value : 9.80665;
    if (rho <= 0 || h < 0 || g <= 0) throw new ZError('Massa jenis dan gravitasi harus positif, sedangkan kedalaman tidak boleh negatif');
    value = X.mul(rho, g, h); formula = 'p = ρ × g × h'; subst = `${fmt(rho)} × ${fmt(g)} × ${fmt(h)}`;
    steps = [`Tekanan hidrostatis = massa jenis fluida × gravitasi × kedalaman`, `p = ${fmt(value)} Pa`]; unit = 'Pa'; verification = `${fmt(rho)}*${fmt(g)}*${fmt(h)}`;
  } else if (target === 'gaya apung' || (!target && /\b(?:gaya apung|buoyant force|buoyancy)\b/.test(s))) {
    const rho = val(input, 'fluidDensity'), volume = Q.get(input, ['volume'], ['vol'], UNITS.volume, 'volume');
    const gravity = Q.read(input, { labels: ['gravitasi', 'percepatan gravitasi', 'gravity'], symbols: ['g'], units: UNITS.gravity, name: 'gravitasi' });
    const g = gravity ? gravity.value : 9.80665;
    if (rho <= 0 || volume < 0 || g <= 0) throw new ZError('Massa jenis fluida dan gravitasi harus positif; volume tidak boleh negatif');
    value = X.mul(rho, g, volume); formula = 'Fᵦ = ρ × g × V'; subst = `${fmt(rho)} × ${fmt(g)} × ${fmt(volume)}`;
    steps = [`Gaya apung = massa jenis fluida × gravitasi × volume fluida yang dipindahkan`, `Fᵦ = ${fmt(value)} N`]; unit = 'N'; verification = `${fmt(rho)}*${fmt(g)}*${fmt(volume)}`;
  } else if (target === 'impuls' || (!target && /\b(?:impuls|impulse)\b/.test(s))) {
    const force = val(input, 'force');
    const deltaTime = Q.read(input, { labels: ['perubahan waktu', 'durasi gaya', 'time interval', 'duration'], symbols: ['dt', 'delta t'], units: UNITS.time, name: 'interval waktu' });
    const initial = Q.read(input, { labels: aliases.initialSpeed[0], symbols: aliases.initialSpeed[1], units: UNITS.speed, name: 'kecepatan awal' });
    const final = Q.read(input, { labels: aliases.finalSpeed[0], symbols: aliases.finalSpeed[1], units: UNITS.speed, name: 'kecepatan akhir' });
    if (!deltaTime || deltaTime.value < 0) throw new ZError('Interval waktu harus diberikan dan tidak boleh negatif');
    value = X.mul(force, deltaTime.value); formula = 'J = F × Δt'; subst = `${fmt(force)} × ${fmt(deltaTime.value)}`;
    steps = [`Impuls = gaya × interval waktu`, `J = ${fmt(value)} N·s`]; unit = 'N·s'; verification = `${fmt(force)}*${fmt(deltaTime.value)}`;
    if (initial && final) steps.push(`Perubahan kecepatan yang menyertainya: ${fmt(final.value - initial.value)} m/s`);
  } else if (['massa jenis', 'densitas'].includes(target) || (!target && /\b(?:massa jenis|densitas|density)\b/.test(s))) {
    const m0 = mass(), volume = Q.get(input, ['volume'], ['vol'], UNITS.volume, 'volume'); if (volume <= 0) throw new ZError('Volume harus lebih besar dari nol');
    value = X.div(m0, volume); formula = 'ρ = m / V'; subst = `${fmt(m0)} / ${fmt(volume)}`; steps = [`Massa jenis = massa ÷ volume`, `ρ = ${fmt(value)} kg/m³`]; unit = 'kg/m³'; verification = `${fmt(m0)}/${fmt(volume)}`;
  } else if (target === 'tekanan' || (!target && /\b(?:tekanan|pressure)\b/.test(s))) {
    const f = val(input, 'force'), area = Q.get(input, ['luas', 'area'], ['a'], UNITS.area, 'luas'); if (area <= 0) throw new ZError('Luas harus lebih besar dari nol');
    value = X.div(f, area); formula = 'p = F / A'; subst = `${fmt(f)} / ${fmt(area)}`; steps = [`Tekanan = gaya ÷ luas`, `p = ${fmt(value)} Pa`]; unit = 'Pa'; verification = `${fmt(f)}/${fmt(area)}`;
  } else if (target === 'kalor' || (!target && /\b(?:kalor|heat)\b/.test(s))) {
    const m0 = mass(), c = val(input, 'specificHeat'), dt = val(input, 'temperatureChange'); if (c <= 0) throw new ZError('Kalor jenis harus lebih besar dari nol');
    value = X.mul(m0, c, dt); formula = 'Q = m × c × ΔT'; subst = `${fmt(m0)} × ${fmt(c)} × ${fmt(dt)}`; steps = [`Kalor = massa × kalor jenis × perubahan suhu`, `Q = ${fmt(value)} J`]; unit = 'J'; verification = `${fmt(m0)}*${fmt(c)}*${fmt(dt)}`;
  } else if (target === 'frekuensi' || (!target && /\b(?:frekuensi|frequency)\b/.test(s))) {
    const t = val(input, 'period'); if (t <= 0) throw new ZError('Periode harus lebih besar dari nol');
    value = X.div(1, t); formula = 'f = 1 / T'; subst = `1 / ${fmt(t)}`; steps = [`Frekuensi = 1 ÷ periode`, `f = ${fmt(value)} Hz`]; unit = 'Hz'; verification = `1/${fmt(t)}`;
  } else if (['hukum hooke', 'pegas'].includes(target) || (!target && /\b(?:hukum hooke|pegas|spring force)\b/.test(s))) {
    const k = val(input, 'springConstant'), x = val(input, 'displacement'); if (k <= 0) throw new ZError('Konstanta pegas harus lebih besar dari nol'); value = X.mul(k, x); formula = 'F = k × x'; subst = `${fmt(k)} × ${fmt(x)}`; steps = [`Gaya pegas = konstanta pegas × pertambahan panjang`, `F = ${fmt(value)} N`]; unit = 'N'; verification = `${fmt(k)}*${fmt(x)}`;
    formula = '|F| = k × |x|'; value = Math.abs(value); subst = `${fmt(k)} × |${fmt(x)}|`; verification = `${fmt(k)}*abs(${fmt(x)})`;
    steps = [`Besar gaya pemulih pegas = konstanta pegas × besar simpangan`, `|F| = ${fmt(value)} N`, 'Arah gaya pegas berlawanan dengan arah simpangan.'];
  } else if (target === 'panjang gelombang' || (!target && /\b(?:panjang gelombang|wavelength)\b/.test(s))) {
    const waveSpeed = speed(), f = val(input, 'frequency'); if (f <= 0) throw new ZError('Frekuensi harus lebih besar dari nol');
    value = X.div(waveSpeed, f); formula = 'λ = v / f'; subst = `${fmt(waveSpeed)} / ${fmt(f)}`;
    steps = [`Panjang gelombang = kecepatan gelombang ÷ frekuensi`, `λ = ${fmt(value)} m`]; unit = 'm'; verification = `${fmt(waveSpeed)}/${fmt(f)}`;
  } else {
    throw new ZError('Jenis perhitungan fisika belum dikenali', 'Contoh: fisika kecepatan jarak=100 m waktu=5 s');
  }
  return Q.result({ formula, subst, steps, value, unit, verification, notes: ['Nilai input diinterpretasikan dalam satuan SI; konversi satuan yang dikenali diterapkan otomatis. Gravitasi default = 9,80665 m/s² bila tidak diberikan.'] });
}

module.exports = {
  name: 'fisika', priority: 10,
  description: 'Fisika SI: kinematika, jatuh bebas ideal, gerak proyektil ideal, gaya, energi, momentum, usaha, daya, tekanan, kalor, pegas, dan gelombang',
  keywords: ['fisika', 'jatuh bebas', 'free fall', 'gerak proyektil', 'gerak parabola', 'projectile motion', 'energi kinetik', 'energi potensial', 'gaya sentripetal', 'massa jenis', 'hukum hooke', 'tekanan hidrostatis', 'gaya apung', 'impuls', 'kecepatan gelombang', 'panjang gelombang'],
  patterns: [{ re: /^\s*fisika\b/i, w: 50 }, { re: /^\s*(?:hitung|cari)\s+(?:kecepatan|jarak|waktu|gaya|berat|energi kinetik|energi potensial|momentum|usaha|daya|massa jenis|tekanan|kalor|frekuensi|percepatan|impuls|gaya apung|tekanan hidrostatis)\b(?=.*\w+\s*=)/i, w: 38 }, { re: /^\s*gaya\b(?=.*\bmassa\s*(?:=\s*)?\d)(?=.*\bpercepatan\s*(?:=\s*)?\d)/i, w: 46 }, { re: /^\s*energi kinetik\b(?=.*\bmassa\s*(?:=\s*)?\d)(?=.*\b(?:kecepatan|kelajuan)\s*(?:=\s*)?\d)/i, w: 46 }],
  formulas: { jatuh_bebas: 't = √(2h/g); v = √(2gh)', gerak_proyektil: 'R = v₀²·sin(2θ)/g; T = 2v₀·sin(θ)/g; Hmax = v₀²·sin²(θ)/(2g)', kecepatan: 'v = s/t', percepatan: 'a = Δv/t', gaya: 'F = m·a', energi_kinetik: 'Eₖ = ½mv²', energi_potensial: 'Eₚ = mgh', momentum: 'p = mv', tekanan: 'p = F/A', tekanan_hidrostatis: 'p = ρgh', gaya_apung: 'Fᵦ = ρgV', impuls: 'J = FΔt', kecepatan_gelombang: 'v = fλ', panjang_gelombang: 'λ = v/f', kalor: 'Q = mcΔT' },
  note: 'Modul fisika; hasil menggunakan satuan SI.',
  solve(input) { try { return solve(input); } catch (error) { if (error && error.isZ) throw error; throw new ZError(error.message); } },
};
