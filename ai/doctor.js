'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { wireName } = require('./tool-registry');
const { validateEndpoint } = require('./config');

/**
 * Diagnosis Z-CALC (`doctor`). Mengembalikan daftar { status: 'ok'|'warn'|'fail'|'info', label, detail }.
 * Tidak pernah membocorkan API key (hanya panjangnya). offline=true melewati semua permintaan jaringan.
 */
async function runDoctor({ config, brain, storage, dataDir, offline = false, version = '' }) {
  const rows = [];
  const add = (status, label, detail = '') => rows.push({ status, label, detail });
  const guard = (label, fn) => { try { fn(); } catch (e) { add('fail', label, String(e && e.message || e)); } };

  // 1. Lingkungan
  const major = Number(process.versions.node.split('.')[0]);
  const minimumNodeMajor = Number(/^>=\s*(\d+)/.exec(require('../package.json').engines.node || '>=22')[1]);
  const nodeSupported = Number.isInteger(major) && major >= minimumNodeMajor;
  add(nodeSupported ? 'ok' : 'fail', 'Node.js', `v${process.versions.node}${nodeSupported ? '' : ` — butuh Node.js ${minimumNodeMajor}+ (pkg install nodejs)`}`);
  add(nodeSupported && typeof fetch === 'function' ? 'ok' : 'fail', 'fetch (permintaan jaringan)', nodeSupported && typeof fetch === 'function' ? 'tersedia' : `tidak tersedia pada runtime yang didukung; gunakan Node.js ${minimumNodeMajor}+`);
  const termux = /com\.termux/.test(process.env.PREFIX || '') || Boolean(process.env.TERMUX_VERSION);
  add('info', 'Platform', `${os.platform()} ${os.arch()}${termux ? ' · Termux' : ''}${version ? ` · Z-CALC ${version}` : ''}`);

  // 2. Penyimpanan
  guard('Folder data', () => {
    fs.mkdirSync(path.join(dataDir, 'ai'), { recursive: true });
    const probe = path.join(dataDir, `.doctor-${process.pid}.tmp`);
    fs.writeFileSync(probe, 'ok'); fs.unlinkSync(probe);
    add('ok', 'Folder data', `${dataDir} dapat ditulis`);
  });
  guard('Penyimpanan', () => { storage.settings.get('ai', {}); add('ok', 'Penyimpanan (settings)', 'terbaca'); });

  // 3. Konfigurasi AI
  const c = config.all();
  add(c.enabled ? 'ok' : 'warn', 'AI Brain', c.enabled ? 'aktif' : 'nonaktif — ketik: ai on');
  let key = '';
  let keyError = null;
  try { key = config.getKey(); }
  catch (error) { keyError = String(error && error.message || error); }
  if (keyError) add('fail', 'API key', `file tidak valid: ${keyError}`);
  else add(key ? 'ok' : 'fail', 'API key', key ? `tersimpan (${key.length} karakter)` : 'belum diatur — aisetting key');
  let urlOk = false;
  try {
    validateEndpoint(c.endpoint);
    const u = new URL(c.endpoint);
    urlOk = true;
    const localHttp = u.protocol === 'http:';
    add(localHttp ? 'info' : 'ok', 'Endpoint', `${c.endpoint}${localHttp ? ' (HTTP hanya untuk loopback lokal)' : ''}`);
  } catch (error) { add('fail', 'Endpoint', String(error.message || error)); }
  if (c.provider === 'openrouter' && /\/chat\/completions$/.test(c.endpoint) === false) add('warn', 'Endpoint', 'biasanya berakhiran /chat/completions');
  add(c.model ? 'ok' : 'fail', 'Model', c.model || 'kosong — aisetting model <MODEL_ID>');
  if (/:free$/.test(c.model || '')) add('warn', 'Model gratis', 'sering kena rate-limit/antre dan dukungan tool calling tidak stabil; Z-CALC otomatis memakai mode teks bila ditolak');
  if (c.maxTokens > 1024) add('warn', 'Max tokens', `${c.maxTokens} — batas keluaran tinggi untuk tugas penerjemahan; pertimbangkan 256–512.`);
  else add('ok', 'Max tokens', `${c.maxTokens} token keluaran maksimum per request`);

  // 4. Tool registry
  const bad = brain.registry.list().filter(t => !/^[a-zA-Z0-9_-]{1,64}$/.test(wireName(t.name)));
  add(bad.length ? 'fail' : 'ok', 'Tool registry', bad.length ? `nama tidak valid: ${bad.map(t => t.name).join(', ')}` : `${brain.registry.list().length} tool · nama kawat: ${brain.registry.schemas().map(s => s.function.name).join(', ')}`);

  // 5. Jaringan + tool calling
  if (offline) add('info', 'Jaringan', 'dilewati (mode offline)');
  else if (keyError || !key || !urlOk || !nodeSupported || typeof fetch !== 'function') add('warn', 'Jaringan', 'dilewati — perbaiki runtime, key, atau endpoint di atas dulu');
  else {
    const started = Date.now();
    try { const reply = await brain.test(); add('ok', 'Koneksi provider', `${Date.now() - started} ms · balasan: ${reply.slice(0, 40) || '(kosong)'}`); }
    catch (e) { add('fail', 'Koneksi provider', e.message); }
    if (rows[rows.length - 1].status === 'ok') {
      const probe = await brain.probeTools();
      if (probe.ok) add('ok', 'Tool calling bawaan', `diterima (${probe.ms} ms)`);
      else if (probe.toolsUnsupported) add('warn', 'Tool calling bawaan', `ditolak provider → memakai mode teks otomatis. Detail: ${probe.error}`);
      else add('fail', 'Tool calling bawaan', probe.error);
    }
  }

  // 6. Riwayat galat terakhir
  const failed = brain.logger.list().slice(-10).filter(r => !r.ok);
  if (failed.length) add('warn', 'Log AI', `${failed.length} dari 10 permintaan terakhir gagal; terakhir: ${failed[failed.length - 1].error || '-'}`);
  return rows;
}

module.exports = { runDoctor };
