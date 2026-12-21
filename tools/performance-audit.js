#!/usr/bin/env node
'use strict';

/** Reproducible, non-gating runtime observations for representative solver paths. */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { createPipeline } = require('../core/pipeline');

const SCENARIOS = Object.freeze([
  { id: 'canonical-arithmetic', language: 'id', input: '12345*6789+101112' },
  { id: 'physics-kinetic-energy', language: 'id', input: 'Hitung energi kinetik benda bermassa 500 g yang bergerak dengan kecepatan 72 km/h.' },
  { id: 'physics-projectile-narrative', language: 'id', input: 'Sebuah benda diluncurkan dengan kecepatan awal 20 m/s pada sudut 30 derajat. Hitung gerak proyektil.' },
  { id: 'electronics-kcl', language: 'id', input: 'Pada simpul, arus masuk total=3 A dan arus keluar total=3 A. Cek KCL.' },
  { id: 'matrix-determinant', language: 'id', input: 'det([[7,2,1],[3,8,2],[1,4,9]])' },
  // Phase 3C applied-domain coverage. These are observational timings, not hard budgets.
  { id: 'geometry-2d-triangle', language: 'id', input: 'luas segitiga a=3 b=4 c=5' },
  { id: 'geometry-3d-prism', language: 'id', input: 'volume prisma segitiga a=3 b=4 c=5 ta=4 t=10' },
  { id: 'conversion-pressure', language: 'id', input: 'konversi 1 atm ke kPa' },
  { id: 'calendar-leap-day', language: 'id', input: 'selisih 2024-02-29 dan 2025-02-28' },
  { id: 'function-table-fractional', language: 'id', input: 'tabel 2*x dari 1 sampai 5 langkah 0.5' },
  { id: 'statistics-quartile', language: 'id', input: 'kuartil 1 data 1,2,3,4,5' },
  { id: 'probability-poisson-large', language: 'id', input: 'poisson-cdf 1000 1000' },
  { id: 'physics-free-fall', language: 'id', input: 'fisika jatuh bebas tinggi=20 m gravitasi=10 m/s2' },
  { id: 'electronics-capacitor-series', language: 'id', input: 'elektronika kapasitor seri c1=100 uF c2=220 uF c3=330 uF' },
  { id: 'finance-effective-rate', language: 'id', input: 'bunga efektif 12% majemuk per bulan' },
  { id: 'structured-word-problem', language: 'id', input: 'soal: sebuah mobil menempuh 120 km selama 2 jam. Hitung kecepatan rata-rata.' },
]);

function percentile(samples, fraction) {
  if (!Array.isArray(samples) || !samples.length) return null;
  const sorted = samples.slice().sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(fraction * sorted.length) - 1));
  return sorted[index];
}
function summarize(samples) {
  if (!Array.isArray(samples) || !samples.length) throw new TypeError('samples harus berisi setidaknya satu durasi');
  const sorted = samples.slice().sort((a, b) => a - b);
  return {
    samples: sorted.length,
    minMs: sorted[0],
    p50Ms: percentile(sorted, 0.50),
    p95Ms: percentile(sorted, 0.95),
    maxMs: sorted.at(-1),
    meanMs: sorted.reduce((sum, value) => sum + value, 0) / sorted.length,
  };
}
function runAudit({ iterations = 50, warmup = 10 } = {}) {
  const count = Math.max(5, Math.min(1000, Math.floor(Number(iterations) || 50)));
  const warm = Math.max(0, Math.min(200, Math.floor(Number(warmup) || 0)));
  const before = process.memoryUsage();
  const results = [];
  for (const scenario of SCENARIOS) {
    const pipeline = createPipeline({ language: scenario.language });
    for (let index = 0; index < warm; index++) pipeline.execute(scenario.input);
    const durations = [];
    let verificationStatus = 'UNAVAILABLE';
    for (let index = 0; index < count; index++) {
      const started = process.hrtime.bigint();
      const run = pipeline.execute(scenario.input);
      const elapsed = Number(process.hrtime.bigint() - started) / 1e6;
      if (!run || !run.final || !Object.prototype.hasOwnProperty.call(run.final, 'result')) {
        throw new Error(`Skenario ${scenario.id} tidak menghasilkan result`);
      }
      durations.push(elapsed);
      verificationStatus = run.final.verification && run.final.verification.status || verificationStatus;
      if (verificationStatus === 'FAILED') throw new Error(`Verifikasi skenario ${scenario.id} gagal`);
    }
    results.push({ id: scenario.id, verificationStatus, latency: summarize(durations) });
  }
  const after = process.memoryUsage();
  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    runtime: { node: process.version, platform: process.platform, arch: process.arch, cpus: os.cpus().length },
    parameters: { warmup: warm, iterations: count },
    memory: {
      rssBeforeBytes: before.rss, rssAfterBytes: after.rss, rssDeltaBytes: after.rss - before.rss,
      heapUsedBeforeBytes: before.heapUsed, heapUsedAfterBytes: after.heapUsed, heapUsedDeltaBytes: after.heapUsed - before.heapUsed,
    },
    note: 'Observational only: latency and memory vary by hardware, runtime, and process state; no machine-independent threshold is enforced.',
    scenarios: results,
  };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const readArg = (name, fallback) => {
    const index = args.indexOf(name);
    return index >= 0 ? args[index + 1] : fallback;
  };
  try {
    const report = runAudit({ iterations: readArg('--iterations', 50), warmup: readArg('--warmup', 10) });
    const lines = [
      `Z-CALC performance audit · ${report.runtime.node} · ${report.runtime.platform}/${report.runtime.arch}`,
      `Warmup ${report.parameters.warmup} · measured ${report.parameters.iterations} iterations per scenario`,
      '',
      ...report.scenarios.map((item) => `${item.id.padEnd(30)} p50 ${item.latency.p50Ms.toFixed(3)} ms · p95 ${item.latency.p95Ms.toFixed(3)} ms · max ${item.latency.maxMs.toFixed(3)} ms · ${item.verificationStatus}`),
      '',
      `RSS delta: ${report.memory.rssDeltaBytes} bytes · heapUsed delta: ${report.memory.heapUsedDeltaBytes} bytes`,
      report.note,
    ];
    console.log(lines.join('\n'));
    const output = readArg('--json', null);
    if (output) {
      const target = path.resolve(output);
      fs.writeFileSync(target, `${JSON.stringify(report, null, 2)}\n`, { mode: 0o600 });
      console.log(`JSON report saved: ${target}`);
    }
  } catch (error) {
    console.error(`Performance audit failed: ${error.message}`);
    process.exitCode = 1;
  }
}

module.exports = { SCENARIOS, percentile, summarize, runAudit };
