'use strict';
const legacy = require('./evaluator');

function numericSubstitution(text) {
  if (typeof text !== 'string' || !text.trim()) return null;
  let value = text.trim();
  // Hanya potong label persamaan sederhana; baris deskriptif/multi-kesetaraan dilewati.
  const equals = (value.match(/=/g) || []).length;
  if (equals > 1) return null;
  if (equals === 1) value = value.slice(value.indexOf('=') + 1);
  value = value.replace(/\bRp\.?\s*/gi, '');
  // Hapus satuan gabungan sebagai satu token terlebih dahulu. Jika `km/jam`
  // dihapus per bagian, garis miringnya tertinggal dan membentuk `80 / * 2`.
  value = value.replace(/\b(?:km\s*\/\s*jam|km\s*\/\s*h|m\s*\/\s*s(?:²|\^2)?|cm\s*\/\s*s|m\s*\/\s*menit|km\s*\/\s*menit|liter\s*\/\s*(?:menit|detik|jam))\b/gi, ' ');
  value = value.replace(/\b(?:rupiah|hari|minggu|tahun|bulan|jam|menit|detik|km|cm|mm|dm|m|kg|mg|g|liter|ml|m²|cm²|m³|cm³)\b/gi, ' ');
  value = value.replace(/[×]/g, '*').replace(/[÷]/g, '/').replace(/[−–]/g, '-');
  // Format angka tampilan menggunakan koma untuk ribuan; koma tersisa diperlakukan sebagai desimal.
  value = value.replace(/(?<=\d),(?=\d{3}(?:,|[^0-9]|$))/g, '');
  value = value.replace(/(\d),(\d)/g, '$1.$2');
  // Persen sebagai input (20%) berarti 0.2, tetapi faktor skala "× 100%"
  // di rumus persentase berarti dikalikan 100, bukan dikalikan 1.
  value = value.replace(/\*\s*(\d+(?:\.\d+)?)\s*%/g, '*$1');
  value = value.replace(/(\d+(?:\.\d+)?)\s*%/g, '($1/100)');
  if (!/^[\d\s.+\-*/^()]+$/.test(value) || !/[+*/^()-]/.test(value)) return null;
  return value.trim();
}

/** Jalur kompatibilitas eksplisit untuk sintaks yang belum didukung parser kanonis. */
function execute(input, context, options = {}) {
  const result = legacy.execute(input, context);
  result.path = 'legacy';
  result.legacyAdapter = true;
  if (Array.isArray(result.segments)) {
    for (const segment of result.segments) {
      segment.path = 'legacy';
      if (segment.solved) segment.solved.path = 'legacy';
    }
  }
  if (result.final) {
    result.final.path = 'legacy';
    const moduleChain = Array.isArray(result.chain) ? result.chain : [];
    const isRemainderDescription = moduleChain.includes('bilangan.js') && /sisa/i.test(String(result.final.label || ''));
    if (!isRemainderDescription && !result.final.verificationSpec && !result.final.verification && typeof result.final.result === 'number' && Number.isFinite(result.final.result)) {
      const expression = numericSubstitution(result.final.subst);
      if (expression) result.final.verificationSpec = { kind: 'numeric-substitution', input: expression, context: { mode: 'substitution-only' } };
    }
  }
  if (options.logger && typeof options.logger.info === 'function') options.logger.info(`legacy adapter: ${input}`);
  return result;
}
module.exports = { execute, numericSubstitution };
