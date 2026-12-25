'use strict';
const assert = require('assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { createStorage } = require('../../storage');
const { AIConfig } = require('../../ai/config');
const { ToolRegistry, wireName } = require('../../ai/tool-registry');
const { AIBrain, extractTextToolCall } = require('../../ai/brain');
const { OpenAICompatibleProvider, describeError, MAX_RESPONSE_BYTES } = require('../../ai/provider');
const { DEFAULTS } = require('../../ai/config');
const { runDoctor } = require('../../ai/doctor');

const pipeline = { registry: [], execute: () => ({ input: 'x', final: { result: 5000000 * 1.12 ** 3, origin: 'engine', verification: { status: 'VERIFIED' } }, path: 'canonical', marker: 'single-run' }) };

/** Server palsu: mode 'strict-names' menolak nama tool bertitik, 'no-tools' menolak parameter tools sama sekali. */
function fakeProvider(mode) {
  const seen = [];
  const server = http.createServer((req, res) => {
    let raw = '';
    req.on('data', d => { raw += d; });
    req.on('end', () => {
      const body = JSON.parse(raw); seen.push(body);
      const reject = msg => { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: { message: 'Provider returned error', metadata: { raw: msg, provider_name: 'Fake' } } })); };
      const reply = message => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ choices: [{ message }], usage: { prompt_tokens: 12, completion_tokens: 4, total_tokens: 16 } })); };
      if (body.tools && mode === 'no-tools') return reject('tools not supported');
      if (body.tools && body.tools.some(t => !/^[a-zA-Z0-9_-]{1,64}$/.test(t.function.name))) return reject('invalid function name');
      if (body.messages.filter(m => m.role === 'system').length > 1) return reject('only one system message');
      const last = body.messages[body.messages.length - 1];
      if (body.tools) {
        if (last.role === 'tool') return reply({ role: 'assistant', content: 'Hasilnya dari engine: 7024640.' });
        return reply({ role: 'assistant', content: null, tool_calls: [{ id: 'c1', type: 'function', function: { name: 'calculator_solve', arguments: '{"input":"5000000*(1+0.12)^3"}' } }] });
      }
      if (last.role === 'user' && /^HASIL_TOOL/.test(last.content)) return reply({ role: 'assistant', content: 'Hasilnya dari engine: 7024640.' });
      if (/MODE TEKS/.test(body.messages[0].content)) return reply({ role: 'assistant', content: '```json\n{"tool":"calculator.solve","arguments":{"input":"5000000*(1+0.12)^3"}}\n```' });
      return reply({ role: 'assistant', content: 'koneksi berhasil' });
    });
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({ server, seen, url: `http://127.0.0.1:${server.address().port}/v1/chat/completions` })));
}

async function scenario(mode, expectMode) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-aitools-'));
  const fake = await fakeProvider(mode);
  try {
    const storage = createStorage({ file: path.join(dir, 'db.json') });
    const config = new AIConfig(storage, dir);
    config.set('enabled', true);
    config.set('endpoint', fake.url); config.setKey('test-api-key-12345');
    const brain = new AIBrain({ config, pipeline, storage, dataDir: dir });
    const res = await brain.ask('Modal 5 juta untung 12% per tahun, berapa setelah 3 tahun majemuk?');
    assert.strictEqual(res.mode, expectMode);
    assert.deepStrictEqual(res.tools, ['calculator.solve']);
    assert.strictEqual(res.usage.requests, mode === 'no-tools' ? 2 : 1);
    assert.strictEqual(res.usage.totalTokens, 16);
    assert.strictEqual(res.answer, '');
    assert.deepStrictEqual(res.solved.map(item => item.input), ['5000000*(1+0.12)^3']);
    assert.strictEqual(res.solved[0].run.marker, 'single-run');
    const rows = await runDoctor({ config, brain, storage, dataDir: dir });
    assert.ok(!rows.some(r => r.status === 'fail'), JSON.stringify(rows.filter(r => r.status === 'fail')));
    assert.ok(rows.some(r => r.label === 'Tool calling bawaan'));
    const offline = await runDoctor({ config, brain, storage, dataDir: dir, offline: true });
    assert.ok(offline.some(r => r.label === 'Jaringan' && r.status === 'info'));
  } finally { fake.server.close(); fs.rmSync(dir, { recursive: true, force: true }); }
}

module.exports = async function run() {
  // Secret files must be regular files; a symlink must never redirect key reads.
  const secretDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-secret-'));
  try {
    const secretStorage = createStorage({ file: path.join(secretDir, 'db.json') });
    const secretConfig = new AIConfig(secretStorage, secretDir);
    secretConfig.setKey('test-api-key-12345');
    assert.strictEqual(secretConfig.getKey(), 'test-api-key-12345');
    assert.throws(() => secretConfig.setKey('x'.repeat(2049)), /8–2048 byte/i,
      'API key longer than the reader limit must be rejected before writing');
    assert.strictEqual(secretConfig.getKey(), 'test-api-key-12345', 'oversized key rejection must preserve the existing key');
    const target = path.join(secretDir, 'redirect.json');
    fs.writeFileSync(target, JSON.stringify({ key: 'redirected-secret-123' }), { mode: 0o600 });
    fs.unlinkSync(secretConfig.secretPath);
    try {
      fs.symlinkSync(target, secretConfig.secretPath);
      assert.throws(() => secretConfig.getKey(), /tidak aman/i);
      assert.equal(secretConfig.status().apiKeyStatus, 'invalid', 'status diagnostik tidak boleh crash saat API key symlink');
      assert.equal(secretConfig.status().apiKeyConfigured, false);
      const doctorRows = await runDoctor({
        config: secretConfig,
        brain: { registry: { list: () => [], schemas: () => [] }, logger: { list: () => [] } },
        storage: secretStorage,
        dataDir: secretDir,
        offline: true,
      });
      assert.ok(doctorRows.some(row => row.label === 'API key' && row.status === 'fail' && /tidak aman/i.test(row.detail)),
        'doctor must report an invalid API-key file rather than crash');
    } catch (error) {
      if (error.code !== 'EPERM' && error.code !== 'EACCES' && error.code !== 'ENOTSUP') throw error;
    }
  } finally { fs.rmSync(secretDir, { recursive: true, force: true }); }
  assert.strictEqual(wireName('calculator.solve'), 'calculator_solve');
  const reg = new ToolRegistry().register({ name: 'calculator.solve', description: 'x', parameters: { type: 'object' }, execute: () => 1 });
  assert.strictEqual(reg.schemas()[0].function.name, 'calculator_solve');
  assert.strictEqual(reg.get('calculator_solve').name, 'calculator.solve');
  assert.strictEqual(reg.canonicalName('calculator_solve'), 'calculator.solve');
  const colliding = new ToolRegistry();
  colliding.register({ name: 'safe.echo', description: 'x', parameters: { type: 'object' }, execute: () => 1 });
  assert.throws(() => colliding.register({ name: 'safe_echo', description: 'y', parameters: { type: 'object' }, execute: () => 2 }), /bentrok setelah normalisasi/i);
  assert.deepStrictEqual(extractTextToolCall('Oke:\n```json\n{"tool":"calculator.solve","arguments":{"input":"2+2"}}\n```'), { name: 'calculator.solve', arguments: { input: '2+2' } });
  assert.strictEqual(extractTextToolCall('Hasilnya 4, tanpa tool.'), null);
  assert.deepStrictEqual(
    extractTextToolCall('wrapper {"outer":{"tool":"calculator.solve","arguments":{"input":"2+2"}}} tail'),
    { name: 'calculator.solve', arguments: { input: '2+2' } },
    'tool JSON nested in provider prose must still be located',
  );
  assert.strictEqual(extractTextToolCall('{'.repeat(100000)), null,
    'unbalanced provider braces must be scanned linearly and stop at the depth cap');
  // Provider error metadata may itself contain hostile deep structures; diagnostics must not stringify recursively.
  let deepProviderRaw = 'leaf';
  for (let i = 0; i < 1400; i++) deepProviderRaw = { nested: deepProviderRaw };
  assert.doesNotThrow(() => describeError({ error: { message: 'upstream failed', metadata: { raw: deepProviderRaw } } }, 502));
  assert.doesNotThrow(() => describeError({ error: { message: { toString: {} }, metadata: { provider_name: { toString: {} } } } }, 502));
  // Native Fetch bodies are streamed with a hard cap to prevent oversized provider responses from exhausting memory.
  const savedLargeFetch = global.fetch;
  let trafficBytes = 0;
  try {
    global.fetch = async () => ({
      ok: true, status: 200, headers: { get: () => null },
      body: new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array(MAX_RESPONSE_BYTES + 1)); controller.close(); } }),
      text: async () => 'should-not-be-called',
    });
    const boundedProvider = new OpenAICompatibleProvider(
      { all: () => ({ ...DEFAULTS, endpoint: 'https://provider.example/v1/chat/completions' }) },
      { onTraffic: (event) => { trafficBytes = event.responseBytes; } },
    );
    await assert.rejects(() => boundedProvider.chat([{ role: 'user', content: 'hi' }], [], 'test-api-key'), /melebihi batas 2 MiB/i);
    assert.ok(trafficBytes > MAX_RESPONSE_BYTES, 'traffic accounting must record the bytes read before the cap rejected the body');
  } finally { global.fetch = savedLargeFetch; }
  // Sebagian provider hanya mengirim prompt/completion tokens tanpa total_tokens.
  const savedFetch = global.fetch;
  try {
    global.fetch = async () => ({ ok: true, json: async () => ({ choices: [{ message: { role: 'assistant', content: 'ok' } }], usage: { prompt_tokens: 7, completion_tokens: 3 } }) });
    const provider = new OpenAICompatibleProvider({ all: () => ({ ...DEFAULTS, endpoint: 'https://provider.example/v1/chat/completions' }) });
    const usageMessage = await provider.chat([{ role: 'user', content: 'hi' }], [], 'test-api-key');
    assert.deepStrictEqual(usageMessage._usage, { promptTokens: 7, completionTokens: 3, totalTokens: 10 });
  } finally { global.fetch = savedFetch; }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-unsup-'));
  try {
    const storage = createStorage({ file: path.join(dir, 'db.json') });
    const config = new AIConfig(storage, dir); config.set('enabled', true); config.setKey('test-api-key-12345');
    const brain = new AIBrain({ config, pipeline, storage, dataDir: dir });
    brain.provider.chat = async () => ({ role: 'assistant', content: 'TIDAK_DIDUKUNG: butuh pembuktian.' });
    const r = await brain.ask('Buktikan bahwa f(x) = A cos x + B sin x');
    assert.strictEqual(r.unsupported, 'butuh pembuktian.');
    assert.deepStrictEqual(r.solved, []);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-engerr-'));
  try {
    const storage = createStorage({ file: path.join(dir2, 'db.json') });
    const config = new AIConfig(storage, dir2); config.set('enabled', true); config.setKey('test-api-key-12345');
    const failing = { registry: [], execute: () => { throw new Error('Tidak ditemukan akar real pada selang [-100, 100]'); } };
    const brain = new AIBrain({ config, pipeline: failing, storage, dataDir: dir2 });
    let calls = 0;
    brain.provider.chat = async () => { calls++; return { role: 'assistant', content: null, tool_calls: [{ id: 'c', type: 'function', function: { name: 'calculator_solve', arguments: '{"input":"x^2+1=0"}' } }] }; };
    const r = await brain.ask('Tentukan x yang memenuhi x^2+1=0');
    assert.strictEqual(calls, 1, 'galat matematis sah tidak boleh diulang-ulang ke AI');
    assert.deepStrictEqual(r.solved, []);
    assert.strictEqual(r.engineError.input, 'x^2+1=0');
    assert.match(r.engineError.error, /akar real/);
  } finally { fs.rmSync(dir2, { recursive: true, force: true }); }
  await scenario('strict-names', 'native');   // penyebab asli: nama bertitik + 2 pesan system
  await scenario('no-tools', 'text');          // model tanpa tool calling -> mode teks otomatis
};
