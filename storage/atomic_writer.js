'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

/**
 * Create a file without replacing any existing directory entry.
 *
 * Use O_EXCL ('wx') instead of a hard-link commit: Android/Termux may deny
 * hard-link creation (EACCES) even inside a directory owned by the caller.
 * The file is opened exclusively before writing, so concurrent creators and
 * dangling symlinks are rejected by the filesystem itself.
 */
function writeExclusive(destination, data, mode, encoding) {
  let fd;
  let createdStat;
  try {
    fd = fs.openSync(destination, 'wx', mode);
    createdStat = fs.fstatSync(fd);
    fs.writeFileSync(fd, data, encoding);
    fs.fsyncSync(fd);
    fs.closeSync(fd);
    fd = undefined;
    return destination;
  } catch (error) {
    if (fd !== undefined) {
      try { fs.closeSync(fd); } catch {}
    }
    // Remove only the file created by this call; never unlink a replacement.
    if (createdStat) {
      try {
        const current = fs.lstatSync(destination);
        if (current.dev === createdStat.dev && current.ino === createdStat.ino) {
          fs.unlinkSync(destination);
        }
      } catch {}
    }
    throw error;
  }
}

function writeStaged(destination, data, mode, suffix, encoding) {
  const temporary = `${destination}.tmp-${suffix}`;
  let fd;
  try {
    fd = fs.openSync(temporary, 'wx', mode);
    fs.writeFileSync(fd, data, encoding);
    fs.fsyncSync(fd);
    fs.closeSync(fd);
    fd = undefined;
    // Same-directory rename atomically replaces the prior file on supported
    // POSIX filesystems. This path is only used when overwrite is permitted.
    fs.renameSync(temporary, destination);
    return destination;
  } catch (error) {
    if (fd !== undefined) { try { fs.closeSync(fd); } catch {} }
    try { if (fs.existsSync(temporary)) fs.unlinkSync(temporary); } catch {}
    throw error;
  }
}

function writeFile(target, data, options = {}) {
  const directory = path.dirname(target);
  fs.mkdirSync(directory, { recursive: true });
  const overwrite = options.overwrite !== false;
  if (!overwrite && fs.existsSync(target)) throw new Error(`File sudah ada; tidak ditimpa: ${target}`);

  const suffix = `${process.pid}-${crypto.randomBytes(6).toString('hex')}`;
  const mode = options.mode || 0o600;
  if (options.backup && fs.existsSync(target)) {
    const backup = options.backupPath || `${target}.bak-${Date.now()}-${suffix}`;
    if (path.resolve(backup) === path.resolve(target)) throw new Error('Path backup tidak boleh sama dengan file utama');
    const source = fs.readFileSync(target);
    writeStaged(backup, source, mode, `backup-${suffix}`);
  }

  if (overwrite) writeStaged(target, data, mode, suffix, options.encoding);
  else writeExclusive(target, data, mode, options.encoding);

  try {
    const dirFd = fs.openSync(directory, 'r');
    try { fs.fsyncSync(dirFd); } finally { fs.closeSync(dirFd); }
  } catch { /* Directory fsync is not supported on every platform. */ }
  return target;
}

module.exports = { writeFile };
