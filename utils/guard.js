'use strict';
/** Validasi input & penanganan error. Z-CALC tidak boleh crash: semua error jadi pesan ramah. */

class ZError extends Error {
  constructor(message, hint) {
    super(message);
    this.name = 'ZError';
    this.hint = hint || '';
    this.isZ = true;
  }
}

const assert = (cond, msg, hint) => { if (!cond) throw new ZError(msg, hint); };

function finite(v, what = 'Hasil') {
  if (typeof v === 'number' && !Number.isFinite(v)) {
    throw new ZError(`${what} tidak terdefinisi atau terlalu besar (${Number.isNaN(v) ? 'NaN' : 'tak hingga'})`);
  }
  return v;
}

/** Bersihkan karakter kontrol, rapikan spasi, batasi panjang. */
function sanitize(input, maxLength = 500) {
  const limit = Number.isFinite(maxLength) ? Math.max(0, Math.floor(maxLength)) : Number.MAX_SAFE_INTEGER;
  return String(input == null ? '' : input)
    .replace(/[\u0000-\u001f\u007f]/g, ' ') // eslint-disable-line no-control-regex
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, limit);
}

/** Ubah error apa pun menjadi { title, hint } yang human-readable. */
function humanize(e) {
  if (e && e.isZ) return { title: e.message, hint: e.hint };
  if (e instanceof RangeError) {
    return { title: 'Ekspresi terlalu dalam / rumit untuk diproses', hint: 'Sederhanakan ekspresi atau pecah jadi beberapa langkah' };
  }
  return {
    title: 'Terjadi kesalahan: ' + (e && e.message ? e.message : String(e)),
    hint: 'Coba tulis ulang input. Ketik "help" untuk melihat contoh',
  };
}

function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

/** Kata terdekat dari daftar (untuk saran "maksud kamu ...?"). */
function closest(word, list, max = 2) {
  let best = null, bd = max + 1;
  for (const w of list) {
    const d = levenshtein(word.toLowerCase(), w.toLowerCase());
    if (d < bd) { bd = d; best = w; }
  }
  return bd <= max ? best : null;
}

module.exports = { ZError, assert, finite, sanitize, humanize, levenshtein, closest };
