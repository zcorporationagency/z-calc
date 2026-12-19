'use strict';
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const Atomic = require('../storage/atomic_writer');

const nodeVersion = process.versions.node;
const nodeMajor = Number(nodeVersion.split('.')[0]);
const PACKAGE_DIR = path.resolve(__dirname, '..');
const LEGACY_DATA_DIR = path.join(PACKAGE_DIR, 'storage', 'data');
const MAX_MIGRATION_FILE_BYTES = 128 * 1024 * 1024;
const MAX_MIGRATION_TOTAL_BYTES = 512 * 1024 * 1024;

function isInsideNodeModules(directory = PACKAGE_DIR) {
  return path.resolve(directory).split(path.sep).some((part) => part.toLowerCase() === 'node_modules');
}

function safeDirectory(directory, { create = false } = {}) {
  const target = path.resolve(directory);
  if (create) fs.mkdirSync(target, { recursive: true, mode: 0o700 });
  const stat = fs.lstatSync(target);
  if (stat.isSymbolicLink() || !stat.isDirectory()) {
    throw new Error(`Direktori data bukan direktori reguler yang aman: ${target}`);
  }
  if (process.platform !== 'win32') {
    const flags = fs.constants.O_RDONLY | (fs.constants.O_DIRECTORY || 0) | (fs.constants.O_NOFOLLOW || 0);
    const fd = fs.openSync(target, flags);
    try {
      const opened = fs.fstatSync(fd);
      if (!opened.isDirectory() || opened.dev !== stat.dev || opened.ino !== stat.ino) {
        throw new Error(`Direktori data berubah ketika dibuka: ${target}`);
      }
      try { fs.fchmodSync(fd, 0o700); } catch { /* Best effort on filesystems without POSIX modes. */ }
      const after = fs.fstatSync(fd);
      if (!after.isDirectory() || after.dev !== opened.dev || after.ino !== opened.ino) {
        throw new Error(`Direktori data berubah ketika disiapkan: ${target}`);
      }
    } finally { fs.closeSync(fd); }
  }
  return target;
}

function hasRegularFiles(directory) {
  let stat;
  try { stat = fs.lstatSync(directory); }
  catch (error) { if (error.code === 'ENOENT') return false; throw error; }
  if (stat.isSymbolicLink() || !stat.isDirectory()) return false;
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.name === '.' || entry.name === '..') continue;
      const full = path.join(current, entry.name);
      let child;
      try { child = fs.lstatSync(full); } catch { continue; }
      if (child.isSymbolicLink()) continue;
      if (child.isFile()) return true;
      if (child.isDirectory() && walk(full)) return true;
    }
    return false;
  };
  return walk(directory);
}

function resolveDataDir(options = {}) {
  const env = options.env || process.env;
  const home = options.home || os.homedir();
  const packageDir = path.resolve(options.packageDir || PACKAGE_DIR);
  const legacyDir = path.resolve(options.legacyDir || path.join(packageDir, 'storage', 'data'));
  const configured = env.ZCALC_DATA_DIR;
  if (typeof configured === 'string' && configured.trim()) return path.resolve(configured.trim());

  // npm packages are installed under node_modules, which may be replaced or
  // read-only during upgrades. Never keep mutable user state inside the package.
  if (isInsideNodeModules(packageDir)) return path.join(home, '.zcalc', 'data');

  // Preserve source-checkout data in place for in-repository upgrades.
  const legacyDatabase = path.join(legacyDir, 'database.json');
  try {
    const directoryStat = fs.lstatSync(legacyDir);
    const databaseStat = fs.lstatSync(legacyDatabase);
    if (directoryStat.isDirectory() && !directoryStat.isSymbolicLink() && databaseStat.isFile() && !databaseStat.isSymbolicLink()) return legacyDir;
  } catch { /* No usable legacy database; choose the user data directory. */ }
  return path.join(home, '.zcalc', 'data');
}

function readRegularFile(source) {
  const stat = fs.lstatSync(source);
  if (stat.isSymbolicLink() || !stat.isFile()) throw new Error(`File legacy bukan file reguler: ${source}`);
  if (stat.size > MAX_MIGRATION_FILE_BYTES) throw new Error(`File legacy terlalu besar untuk migrasi aman: ${source}`);
  const fd = fs.openSync(source, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
  try {
    const opened = fs.fstatSync(fd);
    if (!opened.isFile() || opened.dev !== stat.dev || opened.ino !== stat.ino) throw new Error(`File legacy berubah ketika dibuka: ${source}`);
    const bytes = fs.readFileSync(fd);
    const after = fs.fstatSync(fd);
    if (after.dev !== opened.dev || after.ino !== opened.ino || after.size !== opened.size || after.mtimeMs !== opened.mtimeMs || bytes.length !== after.size) {
      throw new Error(`File legacy berubah ketika dibaca: ${source}`);
    }
    return bytes;
  } finally { fs.closeSync(fd); }
}

/**
 * One-time, idempotent migration for old npm installs that kept mutable data
 * below node_modules/z-calc/storage/data. Source-checkout installs are left in
 * place. Existing destination files win; the legacy source is never deleted.
 */
function migrateLegacyData(options = {}) {
  const packageDir = path.resolve(options.packageDir || PACKAGE_DIR);
  const from = path.resolve(options.legacyDir || path.join(packageDir, 'storage', 'data'));
  const to = path.resolve(options.dataDir || path.join(options.home || os.homedir(), '.zcalc', 'data'));
  const result = { attempted: false, migrated: [], preserved: [], skipped: [], bytes: 0 };
  if (!isInsideNodeModules(packageDir) || from === to || !hasRegularFiles(from)) return result;
  result.attempted = true;

  const sourceStat = fs.lstatSync(from);
  if (sourceStat.isSymbolicLink() || !sourceStat.isDirectory()) {
    throw new Error(`Folder data lama tidak aman; migrasi dibatalkan: ${from}`);
  }
  safeDirectory(to, { create: true });

  const copyTree = (sourceDir, relative = '') => {
    for (const entry of fs.readdirSync(sourceDir, { withFileTypes: true })) {
      const source = path.join(sourceDir, entry.name);
      const rel = path.join(relative, entry.name);
      const destination = path.join(to, rel);
      const stat = fs.lstatSync(source);
      if (stat.isSymbolicLink()) {
        result.skipped.push({ path: rel, reason: 'symlink' });
        continue;
      }
      if (stat.isDirectory()) {
        safeDirectory(destination, { create: true });
        copyTree(source, rel);
        continue;
      }
      if (!stat.isFile()) {
        result.skipped.push({ path: rel, reason: 'unsupported-file-type' });
        continue;
      }
      if (stat.size > MAX_MIGRATION_FILE_BYTES || result.bytes + stat.size > MAX_MIGRATION_TOTAL_BYTES) {
        throw new Error(`Batas ukuran migrasi legacy terlampaui pada ${rel}; data lama tetap utuh di ${from}`);
      }
      let destinationExists = false;
      try { fs.lstatSync(destination); destinationExists = true; }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
      if (destinationExists) {
        result.preserved.push(rel);
        continue;
      }
      const parent = path.dirname(destination);
      safeDirectory(parent, { create: true });
      const bytes = readRegularFile(source);
      try {
        Atomic.writeFile(destination, bytes, { mode: 0o600, overwrite: false });
        result.migrated.push(rel);
        result.bytes += bytes.length;
      } catch (error) {
        if (error.code === 'EEXIST') result.preserved.push(rel);
        else throw error;
      }
    }
  };

  copyTree(from);
  return result;
}

const packageInstalledUnderNodeModules = isInsideNodeModules(PACKAGE_DIR);
const dataDir = resolveDataDir();

module.exports = {
  resolveDataDir,
  migrateLegacyData,
  isInsideNodeModules,
  packageInstalledUnderNodeModules,
  legacyDataDir: LEGACY_DATA_DIR,
  nodeVersion,
  nodeMajor,
  minimumNodeMajor: 22,
  nodeSupported: Number.isInteger(nodeMajor) && nodeMajor >= 22,
  isTermux: Boolean(process.env.PREFIX && /com\.termux/.test(process.env.PREFIX)),
  platform: process.platform,
  arch: process.arch,
  dataDir,
  interactive: Boolean(process.stdin.isTTY && process.stdout.isTTY),
};
