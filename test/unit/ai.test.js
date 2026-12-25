'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createStorage } = require('../../storage');
const { AIConfig } = require('../../ai/config');
const { ToolRegistry, ToolController } = require('../../ai/tool-registry');
const { AIBrain } = require('../../ai/brain');

function brainLoggerExists(dir) { return fs.existsSync(path.join(dir, 'ai', 'logs.jsonl')); }

module.exports = function run() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-ai-'));
  try {
    const storage = createStorage({ file: path.join(dir, 'db.json') });
    storage.settings.set('ai', { provider: 'openrouter', endpoint: 'https://openrouter.ai/api/v1/chat/completions', temperature: 0.2, maxTokens: 1200, maxSteps: 6, maxToolCalls: 10, logEnabled: true });
    const config = new AIConfig(storage, dir);
    assert.strictEqual(config.get('temperature'), 0);
    assert.strictEqual(config.get('maxTokens'), 256);
    assert.strictEqual(config.get('maxSteps'), 3);
    assert.strictEqual(config.get('maxToolCalls'), 3);
    assert.strictEqual(config.get('logEnabled'), false);
    assert.strictEqual(config.get('provider'), 'openrouter');
    assert.strictEqual(config.get('enabled'), false);
    const disabledBrain = new AIBrain({ config, pipeline: { registry: [], execute: () => ({ input: '2+2', final: { result: 4, verification: { status: 'VERIFIED' } }, path: 'canonical' }) }, storage, dataDir: dir });
    assert.equal(config.get('enabled'), false, 'AI must be opt-in by default');
    config.set('provider', 'nvidia');
    assert.strictEqual(config.get('endpoint'), 'https://integrate.api.nvidia.com/v1/chat/completions');
    config.set('timeoutMs', 60000);
    assert.strictEqual(config.get('timeoutMs'), 60000);
    assert.throws(() => config.set('timeoutMs', 10), /Timeout/);
    assert.strictEqual(config.get('logEnabled'), false);
    assert.throws(() => config.set('endpoint', 'http://example.com/v1/chat/completions'), /HTTPS/);
    assert.throws(() => config.set('endpoint', 'https://user:secret@example.com/v1/chat/completions'), /user\/password/i);
    config.set('endpoint', 'http://127.0.0.1:8080/v1/chat/completions');
    config.set('endpoint', 'https://openrouter.ai/api/v1/chat/completions');
    config.setKey('test-api-key-12345');
    assert.strictEqual(fs.statSync(config.secretPath).mode & 0o777, 0o600, 'API key file harus privat');
    const protectedTarget = path.join(dir, 'must-not-be-overwritten.txt');
    fs.writeFileSync(protectedTarget, 'keep this file');
    const predictableTemp = `${config.secretPath}.${process.pid}.tmp`;
    try { fs.symlinkSync(protectedTarget, predictableTemp); } catch (error) {
      if (error.code !== 'EPERM' && error.code !== 'EACCES') throw error;
    }
    config.setKey('replacement-api-key-67890');
    assert.strictEqual(fs.readFileSync(protectedTarget, 'utf8'), 'keep this file', 'API key temp write must not follow a predictable symlink');
    config.setKey('test-api-key-12345');
    config.set('logEnabled', true);
    assert.strictEqual(config.getKey(), 'test-api-key-12345');
    assert.strictEqual(config.status().apiKeyConfigured, true);
    assert.strictEqual(JSON.stringify(storage.settings.all()).includes('test-api-key-12345'), false);
    // Log dari versi lama menyimpan isi soal; startup baru wajib membersihkannya.
    const legacyLog = path.join(dir, 'ai', 'logs.jsonl');
    fs.mkdirSync(path.dirname(legacyLog), { recursive: true });
    fs.writeFileSync(legacyLog, JSON.stringify({ timestamp: '2026-01-01T00:00:00.000Z', input: 'pertanyaan pribadi lama', prompt: 'system prompt lama', error: 'error berisi input' }) + '\n');

    const registry = new ToolRegistry();
    registry.register({ name: 'safe.echo', description: 'echo', parameters: { type: 'object' }, execute: ({ value }) => value });
    const controller = new ToolController(registry, { maxCalls: 1 });
    const metricEvents = [];
    let trackedBrain = null;
    return assert.rejects(() => disabledBrain.ask('2+2'), /dinonaktifkan/i).then(() => {
      config.set('enabled', true); // Explicit opt-in for the provider behavior tests below.
      return controller.execute('safe.echo', '{"value":"ok"}');
    }).then(value => {
      assert.strictEqual(value, 'ok');
      return assert.rejects(() => controller.execute('unsafe.shell', '{}'), /tidak diizinkan|Batas/);
    }).then(() => {
      const brain = new AIBrain({ config, pipeline: { registry: [{ name: 'aritmatika', file: 'aritmatika.js', description: 'Aritmatika' }], execute: () => ({ input: '2+2', final: { result: 4, origin: 'hitungan engine', verification: { status: 'VERIFIED' } }, path: 'canonical' }) }, storage, dataDir: dir, metrics: { recordLanguageEvent: event => metricEvents.push(event) } });
      assert.deepStrictEqual(brain.registry.list().map(x => x.name), ['calculator.solve']);
      return brain.registry.get('calculator.solve').execute({ input: '2+2' });
    }).then(result => {
      assert.strictEqual(result.ok, true);
      assert.strictEqual(result.result, 4);
      assert.ok(result.run && result.run.final.result === 4, 'AI tool should return the local run for one-pass rendering');
      const unverifiedBrain = new AIBrain({ config, pipeline: { registry: [], execute: () => ({ input: '2+2', final: { result: 4 }, path: 'canonical' }) }, storage, dataDir: dir });
      assert.throws(() => unverifiedBrain.registry.get('calculator.solve').execute({ input: '2+2' }), /tidak lolos verifikasi/);
      trackedBrain = new AIBrain({ config, pipeline: { registry: [], execute: () => ({ input: '2+2', final: { result: 4, verification: { status: 'VERIFIED' } }, path: 'canonical' }) }, storage, dataDir: dir, metrics: { recordLanguageEvent: event => metricEvents.push(event) } });
      let turn = 0;
      trackedBrain.provider.chat = async () => {
        turn++;
        if (turn === 1) return { role: 'assistant', tool_calls: [{ id: 'call-1', type: 'function', function: { name: 'calculator.solve', arguments: '{\"input\":\"2+2\"}' } }] };
        return { role: 'assistant', content: 'Hasil dari engine Z-CALC adalah 4.' };
      };
      return trackedBrain.ask('berapa dua tambah dua?');
    }).then(response => {
      // AI hanya menerjemahkan: teksnya dibuang, yang tersisa input untuk engine lokal.
      assert.strictEqual(response.answer, '');
      assert.deepStrictEqual(response.solved.map(item => item.input), ['2+2']);
      assert.ok(response.solved[0].run && response.solved[0].run.final.result === 4);
      assert.deepStrictEqual(response.tools, ['calculator.solve']);
      assert.strictEqual(brainLoggerExists(dir), true);
      const logRows = fs.readFileSync(path.join(dir, 'ai', 'logs.jsonl'), 'utf8').trim().split(/\r?\n/).map(JSON.parse);
      assert.strictEqual(logRows.length, 2);
      assert.strictEqual(logRows[0].inputLength, 'pertanyaan pribadi lama'.length);
      assert.strictEqual(Object.prototype.hasOwnProperty.call(logRows[0], 'prompt'), false);
      assert.strictEqual(Object.prototype.hasOwnProperty.call(logRows[0], 'error'), false);
      const log = logRows[1];
      assert.strictEqual(Object.prototype.hasOwnProperty.call(log, 'input'), false);
      assert.strictEqual(log.inputLength, 'berapa dua tambah dua?'.length);
      assert.strictEqual(log.fallbackReason, 'unknown_intent');
      assert.strictEqual(Object.prototype.hasOwnProperty.call(log, 'error'), false);
      assert.ok(metricEvents.some(event => event.outcome === 'ai_fallback' && event.reason === 'unknown_intent'));
      trackedBrain.provider.chat = async () => { const error = new Error('provider offline'); error.name = 'ProviderError'; throw error; };
      return assert.rejects(() => trackedBrain.ask('permintaan lain', { fallbackReason: 'unsupported_domain' }), /provider offline/).then(() => {
        assert.ok(metricEvents.some(event => event.outcome === 'ai_fallback' && event.reason === 'unsupported_domain'));
        assert.ok(metricEvents.some(event => event.outcome === 'provider_unavailable'));
      });
    }).then(() => {
      const brain = new AIBrain({ config, pipeline: { registry: [], execute: () => ({ input: '2+2', final: { result: 4, verification: { status: 'VERIFIED' } }, path: 'canonical' }) }, storage, dataDir: dir });
      brain.provider.chat = async () => ({ role: 'assistant', content: 'Hasilnya 4.' });
      return assert.rejects(() => brain.ask('berapa dua tambah dua?'), /tidak memanggil engine/).then(() => {
        brain.provider.chat = async () => ({ role: 'assistant', content: 'Maksudmu bunga per tahun atau per bulan?' });
        return brain.ask('modal 5 juta untung berapa?');
      }).then(r => {
        assert.strictEqual(r.clarification, 'Maksudmu bunga per tahun atau per bulan?');
        assert.deepStrictEqual(r.solved, []);

        const englishPipeline = {
          registry: [],
          getLanguage: () => 'en',
          execute: input => ({ input, final: { result: 4, unit: '', verification: { status: 'VERIFIED' } }, path: 'canonical' }),
        };
        const englishBrain = new AIBrain({ config, pipeline: englishPipeline, storage, dataDir: dir });
        let systemPrompt = '';
        englishBrain.provider.chat = async messages => {
          systemPrompt = messages[0].content;
          return { role: 'assistant', tool_calls: [{ id: 'en-call-1', type: 'function', function: { name: 'calculator.solve', arguments: '{\"input\":\"2+2\"}' } }] };
        };
        return englishBrain.ask('What is two plus two?').then(englishResponse => {
          assert.match(systemPrompt, /You are the natural-language interpreter for Z-CALC/);
          assert.doesNotMatch(systemPrompt, /Kamu penerjemah soal/);
          assert.strictEqual(englishResponse.solved[0].run.final.result, 4);
          englishBrain.provider.chat = async () => ({ role: 'assistant', content: 'NOT_SUPPORTED: This request asks for a proof, not a direct calculation.' });
          return englishBrain.ask('Prove that the formula is correct.');
        }).then(unsupported => {
          assert.match(unsupported.unsupported, /proof/);
          englishBrain.provider.chat = async () => ({ role: 'assistant', content: 'NOT_SUPPORTED: I need the mass to calculate the force.' });
          return englishBrain.ask('Calculate the force.');
        }).then(clarification => {
          assert.match(clarification.clarification, /need the mass/i);
          assert.deepStrictEqual(clarification.solved, []);
          englishBrain.provider.chat = async () => ({ role: 'assistant', content: 'The answer is 4.' });
          return assert.rejects(() => englishBrain.ask('What is two plus two?'), /did not call the local calculation engine/i);
        });
      });
    });
  } finally {
    // Filesystem cleanup is deferred for async assertions below by the process exit hook.
    process.once('exit', () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} });
  }
};
