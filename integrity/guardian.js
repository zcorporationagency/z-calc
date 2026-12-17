'use strict';

/**
 * Z-CALC Integrity Guardian (6.2).
 * SHA-256 inventory + Ed25519-signed manifest, with an external trusted-head
 * copy that detects manifest rollback/replacement. Source files are never
 * auto-restored; restore-manifest only restores the signed manifest metadata.
 */
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { hashStream } = require('../utils/hash');
const { writeFile } = require('../storage/atomic_writer');
const { merkleRoot } = require('./merkle');

const FORMAT = 'Z-CALC-INTEGRITY';
const FORMAT_VERSION = 1; // Backward compatible with V6.0 manifests.
const HASH_ALGORITHM = 'sha256';
const MAX_FILES = 100000;
const MAX_FILE_BYTES = 100 * 1024 * 1024;
const MAX_TOTAL_BYTES = 500 * 1024 * 1024;
const MAX_MANIFEST_BYTES = 32 * 1024 * 1024;
const SKIP_DIRS = new Set(['.git', 'node_modules', 'coverage', '.nyc_output']);
const SENSITIVE_EXTENSIONS = new Set(['.pem', '.key', '.p12', '.pfx']);

function defaultPaths(rootDir, keyDir) {
  const root = path.resolve(rootDir || path.join(__dirname, '..'));
  const keys = path.resolve(keyDir || process.env.ZCALC_GUARDIAN_HOME || path.join(os.homedir(), '.zcalc', 'guardian'));
  return {
    root,
    keyDir: keys,
    privateKey: path.join(keys, 'ed25519-private.pem'),
    publicKey: path.join(keys, 'ed25519-public.pem'),
    headManifest: path.join(keys, 'manifest-head.json'),
    manifest: path.join(root, 'integrity', 'manifest.json'),
  };
}

function isInside(parent, candidate) {
  const relative = path.relative(path.resolve(parent), path.resolve(candidate));
  return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
}

function canonicalPathAllowMissing(target) {
  let cursor = path.resolve(target);
  const suffix = [];
  while (!fs.existsSync(cursor)) {
    const parent = path.dirname(cursor);
    if (parent === cursor) break;
    suffix.unshift(path.basename(cursor));
    cursor = parent;
  }
  return path.join(fs.realpathSync(cursor), ...suffix);
}

function assertExternalTrustFiles(paths) {
  const rootStat = fs.lstatSync(paths.root);
  if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) throw new Error('Root proyek harus berupa direktori biasa, bukan symlink.');
  const realRoot = fs.realpathSync(paths.root);
  for (const file of [paths.privateKey, paths.publicKey, paths.headManifest]) {
    if (pathEntryExists(file) && fs.lstatSync(file).isSymbolicLink()) throw new Error(`File trust Guardian tidak boleh berupa symlink: ${file}`);
    if (isInside(realRoot, canonicalPathAllowMissing(file))) {
      throw new Error(`File trust Guardian harus disimpan di luar folder proyek: ${file}`);
    }
  }
}

function pathEntryExists(filePath) {
  try { fs.lstatSync(filePath); return true; }
  catch (error) { if (error.code === 'ENOENT') return false; throw error; }
}

function assertRegularFile(filePath, label) {
  let stat;
  try { stat = fs.lstatSync(filePath); }
  catch (error) {
    if (error.code === 'ENOENT') throw new Error(`${label} tidak ditemukan: ${filePath}`);
    throw error;
  }
  if (stat.isSymbolicLink() || !stat.isFile()) throw new Error(`${label} harus berupa file biasa, bukan symlink/perangkat: ${filePath}`);
  return stat;
}

/** Read through an O_NOFOLLOW descriptor and verify identity/metadata afterward. */
function readStableRegularFile(filePath, label, maxBytes = MAX_MANIFEST_BYTES) {
  const beforePath = assertRegularFile(filePath, label);
  if (beforePath.size > maxBytes) throw new Error(`${label} melebihi batas ${maxBytes} byte.`);
  const noFollow = fs.constants.O_NOFOLLOW || 0;
  const fd = fs.openSync(filePath, fs.constants.O_RDONLY | noFollow);
  try {
    const before = fs.fstatSync(fd);
    if (!before.isFile() || before.dev !== beforePath.dev || before.ino !== beforePath.ino) {
      throw new Error(`${label} berubah sebelum dibaca.`);
    }
    const bytes = fs.readFileSync(fd);
    const after = fs.fstatSync(fd);
    const afterPath = assertRegularFile(filePath, label);
    if (before.dev !== after.dev || before.ino !== after.ino || before.size !== after.size || before.mtimeMs !== after.mtimeMs || before.ctimeMs !== after.ctimeMs || after.dev !== afterPath.dev || after.ino !== afterPath.ino || bytes.length !== after.size) {
      throw new Error(`${label} berubah saat dibaca; ulangi pemeriksaan.`);
    }
    return bytes;
  } finally {
    fs.closeSync(fd);
  }
}

function canonicalize(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonicalize(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

function fingerprint(publicKey) {
  const key = publicKey && publicKey.type === 'public' ? publicKey : crypto.createPublicKey(publicKey);
  if (key.asymmetricKeyType !== 'ed25519') throw new TypeError('Kunci publik harus menggunakan Ed25519.');
  return crypto.createHash(HASH_ALGORITHM).update(key.export({ type: 'spki', format: 'der' })).digest('hex');
}

function sha256(bytes) { return crypto.createHash(HASH_ALGORITHM).update(bytes).digest('hex'); }

function readPackageVersion(root) {
  try {
    const pkg = JSON.parse(readStableRegularFile(path.join(root, 'package.json'), 'package.json', 1024 * 1024).toString('utf8'));
    return typeof pkg.version === 'string' ? pkg.version : 'unknown';
  } catch { return 'unknown'; }
}

function shouldSkip(relativePath, isDirectory) {
  const normalized = relativePath.replace(/\\/g, '/');
  const parts = normalized.split('/');
  if (isDirectory && SKIP_DIRS.has(parts[parts.length - 1])) return true;
  if (normalized === 'storage/data' || normalized.startsWith('storage/data/')) return true;
  if (normalized === 'integrity/manifest.json') return true;
  const base = parts[parts.length - 1];
  if (/^\.env(?:\..*)?$/i.test(base)) return true;
  if (/\.log$/i.test(base) || /\.tmp(?:-|$)/i.test(base) || /\.bak(?:-|$|\.)/i.test(base)) return true;
  if (/\.sha256$/i.test(base) || base === '.DS_Store') return true;
  if (SENSITIVE_EXTENSIONS.has(path.extname(base).toLowerCase())) return true;
  return false;
}

async function hashStableFile(filePath, expectedParent) {
  const beforePath = assertRegularFile(filePath, 'Target integrity');
  if (beforePath.size > MAX_FILE_BYTES) throw new Error(`File melebihi batas ${MAX_FILE_BYTES} byte: ${filePath}`);
  const parentReal = fs.realpathSync(path.dirname(filePath));
  if (expectedParent && parentReal !== expectedParent) throw new Error(`Direktori berubah atau keluar dari root pemindaian: ${filePath}`);
  const noFollow = fs.constants.O_NOFOLLOW || 0;
  const handle = await fs.promises.open(filePath, fs.constants.O_RDONLY | noFollow);
  try {
    const before = await handle.stat();
    if (!before.isFile() || before.dev !== beforePath.dev || before.ino !== beforePath.ino) throw new Error(`File berubah sebelum hashing dimulai: ${filePath}`);
    const digest = await hashStream(handle.createReadStream({ autoClose: false }), { algorithm: HASH_ALGORITHM });
    const after = await handle.stat();
    const afterPath = assertRegularFile(filePath, 'Target integrity');
    if (before.dev !== after.dev || before.ino !== after.ino || before.size !== after.size || before.mtimeMs !== after.mtimeMs || before.ctimeMs !== after.ctimeMs || after.dev !== afterPath.dev || after.ino !== afterPath.ino || fs.realpathSync(path.dirname(filePath)) !== parentReal) {
      throw new Error(`File berubah saat proses hashing; ulangi pemeriksaan: ${filePath}`);
    }
    return { size: after.size, sha256: digest.hex };
  } finally {
    await handle.close();
  }
}

async function scanTree(rootDir) {
  const rootStat = fs.lstatSync(rootDir);
  if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) throw new Error('Root pemindaian harus berupa direktori biasa, bukan symlink.');
  const root = fs.realpathSync(rootDir);
  const entries = [];
  let totalBytes = 0;

  async function walk(directory, relativeDirectory) {
    const realDirectory = fs.realpathSync(directory);
    if (!isInside(root, realDirectory)) throw new Error(`Direktori keluar dari root pemindaian: ${relativeDirectory || '.'}`);
    const children = fs.readdirSync(directory, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const child of children) {
      const relative = relativeDirectory ? `${relativeDirectory}/${child.name}` : child.name;
      const absolute = path.join(directory, child.name);
      const stat = fs.lstatSync(absolute);
      if (stat.isSymbolicLink()) throw new Error(`Symlink ditemukan di area yang dipindai: ${relative}. Hapus atau ganti dengan file biasa sebelum membuat baseline.`);
      if (stat.isDirectory()) {
        if (!shouldSkip(relative, true)) await walk(absolute, relative);
        continue;
      }
      if (!stat.isFile() || shouldSkip(relative, false)) continue;
      if (entries.length >= MAX_FILES) throw new Error(`Jumlah file melewati batas ${MAX_FILES}.`);
      const result = await hashStableFile(absolute, realDirectory);
      totalBytes += result.size;
      if (totalBytes > MAX_TOTAL_BYTES) throw new Error(`Total ukuran file melewati batas ${MAX_TOTAL_BYTES} byte.`);
      entries.push({ path: relative.replace(/\\/g, '/'), size: result.size, sha256: result.sha256 });
    }
  }

  await walk(root, '');
  entries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  return entries;
}

function validatePayload(payload) {
  const onlyKeys = (value, allowed) => value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).every((key) => allowed.has(key));
  const allowedPayloadKeys = new Set([
    'schema', 'version', 'product', 'productVersion', 'createdAt', 'generation',
    'previousManifestSha256', 'algorithm', 'entryCount', 'merkleRoot', 'entries',
  ]);
  if (!onlyKeys(payload, allowedPayloadKeys)) throw new TypeError('Payload manifest memiliki field tidak dikenal atau format tidak valid.');
  if (payload.schema !== FORMAT || payload.version !== FORMAT_VERSION || payload.algorithm !== HASH_ALGORITHM) throw new TypeError('Format/versi/algoritma manifest tidak didukung.');
  if (payload.product !== undefined && (typeof payload.product !== 'string' || payload.product.length > 64)) throw new TypeError('Identitas produk manifest tidak valid.');
  if (payload.productVersion !== undefined && (typeof payload.productVersion !== 'string' || payload.productVersion.length > 64)) throw new TypeError('Versi produk manifest tidak valid.');
  if (payload.createdAt !== undefined && (typeof payload.createdAt !== 'string' || !Number.isFinite(Date.parse(payload.createdAt)))) throw new TypeError('Tanggal manifest tidak valid.');
  if (!Array.isArray(payload.entries) || payload.entries.length > MAX_FILES || payload.entryCount !== payload.entries.length) throw new TypeError('Daftar file pada manifest tidak valid.');
  if (payload.generation !== undefined && (!Number.isSafeInteger(payload.generation) || payload.generation < 1)) throw new TypeError('Nomor generasi manifest tidak valid.');
  if (payload.merkleRoot !== undefined && !/^[a-f0-9]{64}$/.test(payload.merkleRoot || '')) throw new TypeError('Merkle root manifest tidak valid.');
  if (payload.previousManifestSha256 !== undefined && payload.previousManifestSha256 !== null && !/^[a-f0-9]{64}$/.test(payload.previousManifestSha256)) throw new TypeError('Rantai manifest tidak valid.');
  const seen = new Set();
  let totalBytes = 0;
  const entryKeys = new Set(['path', 'size', 'sha256']);
  for (const entry of payload.entries) {
    if (!onlyKeys(entry, entryKeys) || typeof entry.path !== 'string' || entry.path.length > 4096 ||
        !Number.isSafeInteger(entry.size) || entry.size < 0 || entry.size > MAX_FILE_BYTES ||
        !/^[a-f0-9]{64}$/.test(entry.sha256 || '')) throw new TypeError('Entri manifest tidak valid.');
    const candidate = entry.path;
    if (!candidate || candidate.includes('\\') || candidate.includes('\0') || path.posix.isAbsolute(candidate) || /^[a-zA-Z]:/.test(candidate) || candidate.split('/').some((part) => !part || part === '.' || part === '..')) throw new TypeError(`Path manifest tidak aman: ${candidate}`);
    if (seen.has(candidate)) throw new TypeError(`Path duplikat pada manifest: ${candidate}`);
    seen.add(candidate);
    totalBytes += entry.size;
    if (totalBytes > MAX_TOTAL_BYTES) throw new TypeError('Total ukuran file manifest melewati batas.');
  }
}

function parseEnvelope(bytes, label = 'Manifest') {
  let envelope;
  try { envelope = JSON.parse(bytes.toString('utf8')); }
  catch { throw new TypeError(`${label} bukan JSON yang valid.`); }
  const onlyKeys = (value, allowed) => value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).every((key) => allowed.has(key));
  if (!onlyKeys(envelope, new Set(['format', 'formatVersion', 'payload', 'signature'])) ||
      envelope.format !== FORMAT || envelope.formatVersion !== FORMAT_VERSION ||
      !onlyKeys(envelope.signature, new Set(['algorithm', 'publicKeyFingerprintSha256', 'value'])) ||
      envelope.signature.algorithm !== 'Ed25519' ||
      typeof envelope.signature.publicKeyFingerprintSha256 !== 'string' || !/^[a-f0-9]{64}$/.test(envelope.signature.publicKeyFingerprintSha256) ||
      typeof envelope.signature.value !== 'string' || envelope.signature.value.length > 256) {
    throw new TypeError(`Envelope ${label.toLowerCase()} tidak didukung.`);
  }
  validatePayload(envelope.payload);
  return envelope;
}

function verifyEnvelope(envelope, publicKey) {
  const actualFingerprint = fingerprint(publicKey);
  if (envelope.signature.publicKeyFingerprintSha256 !== actualFingerprint) return { valid: false, reason: 'Fingerprint kunci publik tidak cocok dengan manifest.', fingerprint: actualFingerprint };
  const signatureText = envelope.signature.value;
  if (typeof signatureText !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(signatureText)) return { valid: false, reason: 'Format tanda tangan manifest tidak valid.', fingerprint: actualFingerprint };
  const signatureBytes = Buffer.from(signatureText, 'base64');
  if (signatureBytes.toString('base64') !== signatureText) return { valid: false, reason: 'Encoding tanda tangan manifest tidak valid.', fingerprint: actualFingerprint };
  const valid = crypto.verify(null, Buffer.from(canonicalize(envelope.payload)), publicKey, signatureBytes);
  return { valid, reason: valid ? null : 'Tanda tangan manifest tidak valid.', fingerprint: actualFingerprint };
}

function loadKeyPair(paths) {
  assertExternalTrustFiles(paths);
  const keyDirStat = fs.lstatSync(paths.keyDir);
  if (keyDirStat.isSymbolicLink() || !keyDirStat.isDirectory()) throw new Error('Direktori kunci harus berupa direktori biasa, bukan symlink.');
  if (process.platform !== 'win32' && (keyDirStat.mode & 0o077) !== 0) throw new Error('Permission direktori kunci terlalu terbuka; atur menjadi 700 (chmod 700).');
  const privateBytes = readStableRegularFile(paths.privateKey, 'Kunci privat', 1024 * 1024);
  const publicBytes = readStableRegularFile(paths.publicKey, 'Kunci publik', 1024 * 1024);
  const privateStat = fs.lstatSync(paths.privateKey);
  if (process.platform !== 'win32' && (privateStat.mode & 0o077) !== 0) throw new Error('Permission kunci privat terlalu terbuka; atur menjadi 600 (chmod 600).');
  const privateKey = crypto.createPrivateKey(privateBytes);
  const publicKey = crypto.createPublicKey(publicBytes);
  if (privateKey.asymmetricKeyType !== 'ed25519' || publicKey.asymmetricKeyType !== 'ed25519') throw new TypeError('Kunci Integrity Guardian harus Ed25519.');
  if (fingerprint(crypto.createPublicKey(privateKey)) !== fingerprint(publicKey)) throw new Error('Kunci privat dan publik tidak berpasangan.');
  return { privateKey, publicKey, fingerprint: fingerprint(publicKey) };
}

function loadPublicKey(paths) {
  assertExternalTrustFiles(paths);
  const publicKey = crypto.createPublicKey(readStableRegularFile(paths.publicKey, 'Kunci publik tepercaya', 1024 * 1024));
  if (publicKey.asymmetricKeyType !== 'ed25519') throw new TypeError('Kunci publik tepercaya bukan Ed25519.');
  return publicKey;
}

function generateKeyPair(paths) {
  assertExternalTrustFiles(paths);
  if (pathEntryExists(paths.privateKey) || pathEntryExists(paths.publicKey)) throw new Error('File kunci sudah ada. Guardian tidak akan menimpa kunci yang ada.');
  if (pathEntryExists(paths.keyDir)) {
    const dirStat = fs.lstatSync(paths.keyDir);
    if (dirStat.isSymbolicLink() || !dirStat.isDirectory()) throw new Error('Direktori kunci harus berupa direktori biasa, bukan symlink.');
  } else fs.mkdirSync(paths.keyDir, { recursive: true, mode: 0o700 });
  if (process.platform !== 'win32') fs.chmodSync(paths.keyDir, 0o700);
  const pair = crypto.generateKeyPairSync('ed25519', {
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  });
  let privateCreated = false;
  let publicCreated = false;
  try {
    writeFile(paths.privateKey, pair.privateKey, { overwrite: false, mode: 0o600, encoding: 'utf8' });
    privateCreated = true;
    writeFile(paths.publicKey, pair.publicKey, { overwrite: false, mode: 0o644, encoding: 'utf8' });
    publicCreated = true;
    if (process.platform !== 'win32') fs.chmodSync(paths.privateKey, 0o600);
  } catch (error) {
    if (privateCreated) { try { fs.unlinkSync(paths.privateKey); } catch {} }
    if (publicCreated) { try { fs.unlinkSync(paths.publicKey); } catch {} }
    throw error;
  }
  const publicKey = crypto.createPublicKey(pair.publicKey);
  return { fingerprint: fingerprint(publicKey), privateKeyPath: paths.privateKey, publicKeyPath: paths.publicKey };
}

function readTrustedHead(paths, publicKey) {
  if (!pathEntryExists(paths.headManifest)) return null;
  const bytes = readStableRegularFile(paths.headManifest, 'Trusted manifest head');
  const envelope = parseEnvelope(bytes, 'Trusted manifest head');
  const signature = verifyEnvelope(envelope, publicKey);
  if (!signature.valid) throw new Error(`Trusted manifest head tidak valid: ${signature.reason}`);
  return { bytes, envelope, digest: sha256(bytes) };
}

function readCurrentManifest(paths) {
  if (!pathEntryExists(paths.manifest)) return null;
  return readStableRegularFile(paths.manifest, 'Manifest integritas');
}

async function createBaseline(options = {}) {
  const paths = defaultPaths(options.root, options.keyDir);
  const keys = loadKeyPair(paths);
  let previousGeneration = 0;
  let previousDigest = null;
  const trustedHead = readTrustedHead(paths, keys.publicKey);
  const currentBytes = readCurrentManifest(paths);

  if (trustedHead) {
    if (!currentBytes || sha256(currentBytes) !== trustedHead.digest) {
      throw new Error('Manifest proyek tidak cocok dengan trusted head. Jalankan guardian restore-manifest sebelum membuat baseline baru.');
    }
    previousGeneration = trustedHead.envelope.payload.generation || 1;
    previousDigest = trustedHead.digest;
  } else if (currentBytes) {
    // Upgrade path from V6.0: establish an external head only after validating
    // the existing signed manifest with the already trusted public key.
    const oldEnvelope = parseEnvelope(currentBytes);
    const oldSignature = verifyEnvelope(oldEnvelope, keys.publicKey);
    if (!oldSignature.valid) throw new Error(`Manifest lama tidak tepercaya: ${oldSignature.reason}. Jangan menimpa sebelum memeriksa kunci.`);
    previousGeneration = oldEnvelope.payload.generation || 1;
    previousDigest = sha256(currentBytes);
  }

  const entries = await scanTree(paths.root);
  const payload = {
    schema: FORMAT,
    version: FORMAT_VERSION,
    product: 'Z-CALC',
    productVersion: readPackageVersion(paths.root),
    createdAt: new Date().toISOString(),
    generation: previousGeneration + 1,
    previousManifestSha256: previousDigest,
    algorithm: HASH_ALGORITHM,
    entryCount: entries.length,
    merkleRoot: merkleRoot(entries),
    entries,
  };
  const signature = crypto.sign(null, Buffer.from(canonicalize(payload)), keys.privateKey).toString('base64');
  const envelope = {
    format: FORMAT,
    formatVersion: FORMAT_VERSION,
    payload,
    signature: { algorithm: 'Ed25519', publicKeyFingerprintSha256: keys.fingerprint, value: signature },
  };
  const bytes = Buffer.from(`${JSON.stringify(envelope, null, 2)}\n`);
  // The external copy is the anti-rollback trust anchor. If the process stops
  // before the project copy is committed, restore-manifest can safely repair it.
  writeFile(paths.headManifest, bytes, { mode: 0o600, encoding: undefined });
  fs.mkdirSync(path.dirname(paths.manifest), { recursive: true, mode: 0o755 });
  writeFile(paths.manifest, bytes, { mode: 0o644 });
  return {
    manifestPath: paths.manifest,
    trustedHeadPath: paths.headManifest,
    entryCount: entries.length,
    productVersion: payload.productVersion,
    createdAt: payload.createdAt,
    generation: payload.generation,
    fingerprint: keys.fingerprint,
  };
}

async function verifyBaseline(options = {}) {
  const paths = defaultPaths(options.root, options.keyDir);
  const publicKey = loadPublicKey(paths);
  const trustedHead = readTrustedHead(paths, publicKey);
  let bytes;
  let envelope;
  if (trustedHead) {
    try { bytes = readCurrentManifest(paths); }
    catch (error) {
      return { status: 'ROLLBACK_DETECTED', valid: false, reason: error.message, manifestPath: paths.manifest, trustedHeadPath: paths.headManifest };
    }
    if (!bytes || sha256(bytes) !== trustedHead.digest) {
      return { status: 'ROLLBACK_DETECTED', valid: false, reason: 'Manifest proyek hilang atau berbeda dari trusted head eksternal.', manifestPath: paths.manifest, trustedHeadPath: paths.headManifest, trustedGeneration: trustedHead.envelope.payload.generation || 1 };
    }
    envelope = trustedHead.envelope;
  } else {
    bytes = readCurrentManifest(paths);
    if (!bytes) throw new Error(`Manifest integritas tidak ditemukan: ${paths.manifest}`);
    envelope = parseEnvelope(bytes);
  }

  const signature = verifyEnvelope(envelope, publicKey);
  if (!signature.valid) return { status: 'INVALID_SIGNATURE', valid: false, reason: signature.reason, manifestPath: paths.manifest };
  const expectedMerkleRoot = merkleRoot(envelope.payload.entries);
  if (envelope.payload.merkleRoot && envelope.payload.merkleRoot !== expectedMerkleRoot) {
    return { status: 'INVALID_SIGNATURE', valid: false, reason: 'Merkle root manifest tidak cocok dengan daftar file bertanda tangan.', manifestPath: paths.manifest };
  }

  const currentEntries = await scanTree(paths.root);
  const currentMerkleRoot = merkleRoot(currentEntries);
  const expected = new Map(envelope.payload.entries.map((entry) => [entry.path, entry]));
  const current = new Map(currentEntries.map((entry) => [entry.path, entry]));
  const changed = [], missing = [], added = [];
  for (const [file, oldEntry] of expected) {
    const now = current.get(file);
    if (!now) missing.push(file);
    else if (oldEntry.size !== now.size || oldEntry.sha256 !== now.sha256) changed.push({ path: file, expected: oldEntry.sha256, actual: now.sha256 });
  }
  for (const file of current.keys()) if (!expected.has(file)) added.push(file);
  const valid = changed.length === 0 && missing.length === 0 && added.length === 0;
  return {
    status: valid ? 'VALID' : 'MODIFIED',
    valid,
    verifiedCount: envelope.payload.entries.length - changed.length - missing.length,
    expectedCount: envelope.payload.entries.length,
    currentCount: currentEntries.length,
    changed,
    missing,
    added,
    manifestPath: paths.manifest,
    trustedHeadPath: trustedHead ? paths.headManifest : null,
    createdAt: envelope.payload.createdAt,
    productVersion: envelope.payload.productVersion,
    generation: envelope.payload.generation || 1,
    fingerprint: signature.fingerprint,
    merkleRoot: currentMerkleRoot,
    expectedMerkleRoot,
    rollbackProtection: Boolean(trustedHead),
  };
}

function restoreManifest(options = {}) {
  const paths = defaultPaths(options.root, options.keyDir);
  const publicKey = loadPublicKey(paths);
  const trustedHead = readTrustedHead(paths, publicKey);
  if (!trustedHead) throw new Error('Trusted head belum tersedia. Jalankan guardian baseline setelah memvalidasi manifest lama.');
  fs.mkdirSync(path.dirname(paths.manifest), { recursive: true, mode: 0o755 });
  writeFile(paths.manifest, trustedHead.bytes, { mode: 0o644 });
  return { manifestPath: paths.manifest, generation: trustedHead.envelope.payload.generation || 1, restored: true };
}

async function init(options = {}) {
  const paths = defaultPaths(options.root, options.keyDir);
  assertExternalTrustFiles(paths);
  const hasPrivate = pathEntryExists(paths.privateKey);
  const hasPublic = pathEntryExists(paths.publicKey);
  const hasManifest = pathEntryExists(paths.manifest);
  const hasHead = pathEntryExists(paths.headManifest);
  if (hasManifest || hasHead) {
    if (!hasPrivate || !hasPublic) throw new Error('Manifest/trusted head sudah ada tetapi pasangan kunci tidak lengkap. Pulihkan kunci dari backup; jangan membuat kunci baru.');
    throw new Error('Guardian sudah diinisialisasi. Jalankan guardian verify; untuk menyetujui update tepercaya gunakan guardian baseline secara sengaja.');
  }
  if (hasPrivate !== hasPublic) throw new Error('Pasangan kunci tidak lengkap. Pulihkan kedua kunci dari backup atau gunakan direktori kunci baru.');
  let keyInfo = null;
  if (!hasPrivate && !hasPublic) keyInfo = generateKeyPair(paths);
  else loadKeyPair(paths);
  const baseline = await createBaseline(options);
  return { ...baseline, keyCreated: Boolean(keyInfo), privateKeyPath: paths.privateKey, publicKeyPath: paths.publicKey };
}

async function status(options = {}) {
  const paths = defaultPaths(options.root, options.keyDir);
  assertExternalTrustFiles(paths);
  if (!pathEntryExists(paths.manifest) && !pathEntryExists(paths.headManifest)) return { initialized: false, manifestPath: paths.manifest, keyDir: paths.keyDir };
  let verification;
  try { verification = await verifyBaseline(options); }
  catch (error) { verification = { status: 'ERROR', valid: false, reason: error.message }; }
  const source = pathEntryExists(paths.headManifest) ? paths.headManifest : paths.manifest;
  let envelope = null;
  try { envelope = parseEnvelope(readStableRegularFile(source, 'Manifest status')); } catch {}
  return {
    initialized: true,
    manifestPath: paths.manifest,
    trustedHeadPath: pathEntryExists(paths.headManifest) ? paths.headManifest : null,
    keyDir: paths.keyDir,
    entryCount: envelope ? envelope.payload.entryCount : null,
    createdAt: envelope ? envelope.payload.createdAt : null,
    productVersion: envelope ? envelope.payload.productVersion : null,
    generation: envelope ? (envelope.payload.generation || 1) : null,
    fingerprint: envelope && envelope.signature ? envelope.signature.publicKeyFingerprintSha256 : null,
    trustStatus: verification.status,
    valid: verification.valid === true,
    reason: verification.reason || null,
    rollbackProtection: Boolean(pathEntryExists(paths.headManifest)),
    merkleRoot: verification && verification.merkleRoot || (envelope && envelope.payload && envelope.payload.merkleRoot) || null,
  };
}

module.exports = {
  FORMAT, FORMAT_VERSION, defaultPaths, scanTree, generateKeyPair,
  createBaseline, verifyBaseline, restoreManifest, init, status,
};
