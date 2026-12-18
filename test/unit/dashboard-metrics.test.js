'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DashboardMetrics } = require('../../dashboard/metrics');
const { createPipeline } = require('../../core/pipeline');

module.exports = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-language-metrics-'));
  try {
    const directory = path.join(root, 'dashboard');
    const metrics = new DashboardMetrics(directory);
    metrics.recordTokens({ promptTokens: 12, completionTokens: 8, totalTokens: 20 }, { provider: 'test-provider', model: 'test-model' });
    metrics.recordTraffic({ requestBytes: 100, responseBytes: 200, latencyMs: 25, ok: true });
    metrics.recordLanguageEvent({ outcome: 'local_resolved' });
    metrics.recordLanguageEvent({ outcome: 'local_clarification', reason: 'ambiguous_input' });
    metrics.recordLanguageEvent({ outcome: 'local_unresolved', reason: 'unknown_intent', input: 'teks privat tidak boleh disimpan' });
    metrics.recordLanguageEvent({ outcome: 'ai_fallback', reason: 'unknown_intent', prompt: 'jangan simpan prompt ini' });
    metrics.recordLanguageEvent({ outcome: 'provider_unavailable' });
    metrics.recordLanguageEvent({ outcome: 'local_unresolved', reason: 'secret-value-not-allowed' });

    const snapshot = metrics.snapshot();
    assert.equal(snapshot.ai.totalTokens, 20);
    assert.equal(snapshot.traffic.requests, 1);
    assert.equal(snapshot.traffic.averageLatencyMs, 25);
    assert.equal(snapshot.language.inputs, 4);
    assert.equal(snapshot.language.localResolved, 1);
    assert.equal(snapshot.language.localClarifications, 1);
    assert.equal(snapshot.language.localUnresolved, 2);
    assert.equal(snapshot.language.aiFallbacks, 1);
    assert.equal(snapshot.language.providerUnavailable, 1);
    assert.equal(snapshot.language.reasons.ambiguous_input, 1);
    assert.equal(snapshot.language.reasons.unknown_intent, 1);
    assert.equal(snapshot.language.fallbackReasons.unknown_intent, 1);
    const persisted = fs.readFileSync(metrics.file, 'utf8');
    assert.doesNotMatch(persisted, /teks privat tidak boleh disimpan|jangan simpan prompt ini|secret-value-not-allowed/);

    const disabled = new DashboardMetrics(path.join(root, 'disabled'), { enabled: false });
    disabled.recordLanguageEvent({ outcome: 'local_resolved' });
    assert.equal(disabled.snapshot().language.inputs, 0);

    // Schema-1 metrics made by earlier versions have no language section; preserve
    // existing AI / traffic counters and initialize only the additive section.
    const legacyDirectory = path.join(root, 'legacy');
    fs.mkdirSync(legacyDirectory, { recursive: true });
    fs.writeFileSync(path.join(legacyDirectory, 'metrics.json'), JSON.stringify({
      schema: 1,
      ai: { requests: 4, promptTokens: 30, completionTokens: 10, totalTokens: 40, lastAt: null },
      traffic: { requests: 2, failedRequests: 1, requestBytes: 50, responseBytes: 60, latencyMsTotal: 100, lastAt: null },
    }));
    const migrated = new DashboardMetrics(legacyDirectory).snapshot();
    assert.equal(migrated.ai.totalTokens, 40);
    assert.equal(migrated.traffic.requests, 2);
    assert.equal(migrated.language.inputs, 0);

    const events = [];
    const pipeline = createPipeline({ metrics: { recordLanguageEvent: (event) => events.push(event) } });
    assert.equal(pipeline.execute('2+2').final.result, 4);
    assert.deepEqual(events.at(-1), { outcome: 'local_resolved' });

    assert.throws(() => pipeline.execute('gerak proyektil dan energi kinetik'), /lebih dari satu maksud/i);
    assert.deepEqual(events.at(-1), { outcome: 'local_clarification', reason: 'ambiguous_input' });

    assert.throws(() => pipeline.execute('Gerak proyektil kecepatan awal=20 kg sudut=30 derajat'), /tidak sesuai/i);
    assert.deepEqual(events.at(-1), { outcome: 'local_clarification', reason: 'unit_mismatch' });

    const beforeInternal = events.length;
    pipeline._forceSolve = true;
    pipeline.execute('2+2');
    pipeline._forceSolve = false;
    assert.equal(events.length, beforeInternal, 'AI-internal local tool execution must not double-count an external input');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
};
