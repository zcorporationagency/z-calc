'use strict';
/**
 * Mesin generik bangun datar/ruang. Mendukung 3 format input:
 *  1) eksplisit : "volume balok p=10 l=5 t=3"
 *  2) ekspresi  : "V balok(10,5,3)"
 *  3) natural   : "hitung volume balok panjang 10 lebar 5 tinggi 3"
 * Modul geometri hanya menyuplai DATA bangun + rumus; langkah dihitung evaluator.
 */
const { ZError } = require('./guard');
const quantities = require('../modules/lib/quantities');

const NUM = '(-?\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?)';
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const loose = (s) => esc(s).replace(/[ -]/g, '[ -]?');

function findShape(text, shapes) {
  const cand = [];
  for (const [key, sh] of Object.entries(shapes)) for (const n of sh.names) cand.push({ key, n });
  cand.sort((a, b) => b.n.length - a.n.length); // "persegi panjang" sebelum "persegi"
  for (const { key, n } of cand) {
    const m = new RegExp(`(^|[^a-z])(${loose(n)})(?![a-z])`, 'i').exec(text);
    if (m) {
      const start = m.index + m[1].length;
      return { key, shape: shapes[key], text: text.slice(0, start) + ' ' + text.slice(start + m[2].length) };
    }
  }
  return null;
}

/** Ambil nilai parameter: fungsi(…) → alias+angka → angka sisa (posisional). */
function extract(text, sh) {
  const vals = {};
  let rest = ' ' + text.toLowerCase() + ' ';
  let pos = null;
  const fm = rest.match(/\(\s*((?:-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)(?:\s*[,;]\s*-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)*)\s*\)/);
  if (fm) { pos = fm[1].split(/[,;]/).map(Number); rest = rest.replace(fm[0], ' '); }
  const pairs = [];
  for (const [p, al] of Object.entries(sh.aliases)) for (const a of al) pairs.push([a, p]);
  pairs.sort((x, y) => y[0].length - x[0].length); // "tinggi segitiga" sebelum "tinggi"
  for (const [a, p] of pairs) {
    if (vals[p] !== undefined) continue;
    const sep = a.length === 1 ? '\\s*[=:]\\s*' : '\\s*(?:[=:]|adalah|sebesar|sama dengan)?\\s*';
    const m = rest.match(new RegExp(`(^|[^a-z0-9_])${loose(a)}${sep}${NUM}`, 'i'));
    if (m) { vals[p] = parseFloat(m[2]); rest = rest.replace(m[0], ' '); }
  }
  if (!pos) pos = (rest.match(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g) || []).map(Number);
  return { vals, pos, rest };
}

const paren = (v) => (v < 0 ? `(${v})` : String(v));

/**
 * def = { shapes, goalWords:{goal:RegExp}, prefix:{v:'volume'}, defaultGoal, power:{goal:n}, example }
 * Mengembalikan fungsi solve(input, ctx).
 */
function makeSolver(def) {
  const goalKeys = Object.keys(def.goalWords);
  return function solve(input, ctx) {
    const text = input.toLowerCase();
    const found = findShape(text, def.shapes);
    if (!found) {
      throw new ZError('Bangun belum dikenali', `Bangun yang didukung: ${Object.values(def.shapes).map((s) => s.names[0]).join(', ')}`);
    }
    const sh = found.shape, name = sh.names[0];
    let goals = goalKeys.filter((g) => def.goalWords[g].test(text));
    const pre = text.match(/^\s*([vlk])\s+/);
    if (!goals.length && pre && def.prefix[pre[1]]) goals = [def.prefix[pre[1]]];
    if (!goals.length) goals = [def.defaultGoal];

    const { vals, pos } = extract(found.text, sh);
    const allCands = (g) => sh.variants.filter((v) => v.goals[g]);
    const cands = allCands(goals.find((g) => allCands(g).length) || goals[0]);
    const scannedQuantities = quantities.scan(input);
    const incompatible = scannedQuantities.filter((item) => item.dimension !== 'length');
    if (incompatible.length) {
      const summary = incompatible.map((item) => `${item.raw} ${item.unit}`).join(', ');
      const hasSpeed = incompatible.some((item) => item.dimension === 'speed');
      const hasAngle = incompatible.some((item) => item.dimension === 'angle');
      if (hasSpeed && hasAngle) {
        throw new ZError(
          `Input memuat kecepatan dan sudut (${summary}) yang bukan parameter geometri ${name}. Apakah yang dimaksud gerak proyektil? Mohon klarifikasi.`,
          'Tegaskan apakah yang dicari adalah jangkauan proyektil; jangan menafsirkan kecepatan atau sudut sebagai jari-jari.',
        );
      }
      throw new ZError(
        `Satuan ${summary} bukan parameter panjang untuk geometri ${name}`,
        'Gunakan nilai panjang untuk parameter bangun, atau tulis soal fisika dengan besaran dan satuannya secara jelas.',
      );
    }
    let consumedPositional = 0;
    if (pos.length && cands.length) { // isi posisional ke variant yang paling cocok
      const unk = (v) => v.need.filter((k) => vals[k] === undefined);
      const best = cands.find((v) => unk(v).length === pos.length) || cands.find((v) => unk(v).length <= pos.length) || cands[0];
      const missing = unk(best);
      if (pos.length > missing.length) {
        throw new ZError(
          `Ada ${pos.length - missing.length} angka tambahan yang tidak dipakai oleh rumus ${name}`,
          `Berikan hanya parameter yang diperlukan: ${best.need.join(', ')}.`,
        );
      }
      missing.forEach((k, i) => { if (i < pos.length) { vals[k] = pos[i]; consumedPositional++; } });
    }
    if (scannedQuantities.length > Object.keys(vals).length + consumedPositional) {
      throw new ZError(
        'Ada angka bersatuan yang tidak terhubung ke parameter geometri',
        'Pastikan setiap angka memiliki label parameter yang tepat dan satuannya sesuai.',
      );
    }
    const notes = [];
    for (const [k, d] of Object.entries(sh.derive || {})) {
      if (vals[k] === undefined && vals[d.from] !== undefined) { vals[k] = d.f(vals[d.from]); notes.push(ctx.t(d.text)); }
    }
    if (typeof def.validate === 'function') def.validate({ values: vals, shape: found.key, goals, input, notes });

    // The shape solver currently accepts scalar values in one common length
    // unit. Reject mixed explicit units rather than silently treating cm as m.
    const explicitLengths = scannedQuantities.filter((item) => item.dimension === 'length');
    const lengthUnits = new Set(explicitLengths.map((item) => item.unit.toLowerCase()));
    if (lengthUnits.size > 1) {
      throw new ZError('Satuan panjang campuran tidak didukung dalam satu bangun', 'Gunakan satu satuan yang sama untuk semua sisi (misalnya seluruhnya cm atau seluruhnya m).');
    }

    const unitM = text.match(/\d\s*(mm|cm|dm|km|m|inch|in|ft)\b/);
    const base = unitM ? unitM[1] : 'satuan';
    const results = goals.map((g) => {
      const cs = allCands(g);
      if (!cs.length) throw new ZError(`${name} tidak punya rumus ${g}`, `Coba: ${def.example}`);
      const v = cs.find((c) => c.need.every((k) => vals[k] !== undefined));
      if (!v) {
        const need = cs.map((c) => c.need.join(', ')).join('  ATAU  ');
        throw new ZError(`Parameter kurang untuk ${g} ${name}: butuh ${need}`, `Contoh: ${def.example}`);
      }
      v.need.forEach((k) => {
        const value = vals[k];
        const invalid = !Number.isFinite(value) || (v.allowZero ? value < 0 : value <= 0);
        if (invalid) throw new ZError(`Nilai ${k} harus ${v.allowZero ? 'nonnegatif' : 'positif'} dan finite`, `Kamu memberi ${k} = ${value}`);
      });
      const spec = v.goals[g];
      const sub = spec.e.replace(/\b[a-z][a-z0-9]*\b/g, (w) => (v.need.includes(w) ? paren(vals[w]) : w));
      const { steps, value } = ctx.evalSteps(sub);
      const label = spec.f.split('=')[0].trim(), p = def.power[g] || 1;
      return {
        g, label, value, steps, formula: ctx.t(spec.f), subst: `${label} = ${ctx.show(sub)}`,
        unit: base + (p > 1 ? ctx.t(p === 2 ? '²' : '³') : ''),
      };
    });

    if (results.length === 1) {
      const r = results[0];
      return { formula: r.formula, subst: r.subst, steps: r.steps, notes, result: r.value, label: r.label, unit: r.unit, verificationSpec: { kind: 'geometry', context: { family: def.family || 'unknown', shape: found.key, parameters: { ...vals }, checks: [{ goal: r.g, actual: r.value }] } } };
    }
    return { // beberapa tujuan sekaligus (mis. "luas dan keliling")
      formula: results.map((r) => r.formula), subst: results.map((r) => r.subst),
      steps: results.flatMap((r) => [`[${r.label}]`, ...r.steps.map((s) => '  ' + s)]), notes,
      result: results[0].value, resultLines: results.map((r) => `${r.label} = ${require('./format').num(r.value, { digits: 12, thousands: true })} ${r.unit}`),
      verificationSpec: { kind: 'geometry', context: { family: def.family || 'unknown', shape: found.key, parameters: { ...vals }, checks: results.map(r => ({ goal: r.g, actual: r.value })) } },
    };
  };
}

module.exports = { makeSolver, findShape, extract };
