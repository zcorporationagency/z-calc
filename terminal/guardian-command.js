'use strict';

const Guardian = require('../integrity/guardian');

function tokenize(source) {
  const input = String(source || '');
  const tokens = [];
  let token = '', quote = null, escaped = false, active = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (escaped) { token += ch; escaped = false; active = true; continue; }
    if (quote && ch === '\\') { escaped = true; continue; }
    if (quote) {
      if (ch === quote) quote = null;
      else token += ch;
      active = true;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; active = true; continue; }
    if (/\s/.test(ch)) {
      if (active) { tokens.push(token); token = ''; active = false; }
      continue;
    }
    token += ch;
    active = true;
  }
  if (escaped || quote) throw new TypeError('Kutip atau escape argumen guardian tidak lengkap.');
  if (active) tokens.push(token);
  return tokens;
}

function parseOptions(tokens) {
  const options = {};
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token === '--root' || token === '--key-dir') {
      const value = tokens[++i];
      if (!value || value.startsWith('--')) throw new TypeError(`${token} membutuhkan path.`);
      const key = token === '--root' ? 'root' : 'keyDir';
      options[key] = value;
    } else if (token === '--json') {
      options.json = true;
    } else if (token === '--interval') {
      const value = Number(tokens[++i]);
      if (!Number.isInteger(value) || value < 2 || value > 3600) throw new TypeError('--interval harus berupa detik bulat 2 sampai 3600.');
      options.interval = value;
    } else {
      throw new TypeError(`Opsi guardian tidak dikenal: ${token}`);
    }
  }
  return options;
}

async function executeGuardianCommand(rawArguments) {
  const tokens = tokenize(rawArguments);
  const action = (tokens.shift() || 'help').toLowerCase();
  if (['help', '-h', '--help'].includes(action)) return { kind: 'help' };
  const options = parseOptions(tokens);

  if (action === 'init') return { kind: 'init', ...(await Guardian.init(options)) };
  if (action === 'keygen') {
    const paths = Guardian.defaultPaths(options.root, options.keyDir);
    const result = Guardian.generateKeyPair(paths);
    return { kind: 'keygen', ...result };
  }
  if (action === 'baseline' || action === 'create') return { kind: 'baseline', ...(await Guardian.createBaseline(options)) };
  if (action === 'verify' || action === 'check') return { kind: 'verify', ...(await Guardian.verifyBaseline(options)), json: options.json === true };
  if (action === 'status') return { kind: 'status', ...(await Guardian.status(options)) };
  if (action === 'restore-manifest') return { kind: 'restore-manifest', ...Guardian.restoreManifest(options) };
  if (action === 'watch') return { kind: 'watch', options };
  throw new TypeError('Subperintah guardian tidak dikenal. Gunakan init, keygen, baseline, verify, status, restore-manifest, watch, atau help.');
}

module.exports = { tokenize, executeGuardianCommand };
