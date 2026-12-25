'use strict';

const SLOT_LABELS = Object.freeze({
  mass: 'massa', speed: 'kecepatan', initialSpeed: 'kecepatan awal', angle: 'sudut',
  gravity: 'gravitasi', incomingCurrent: 'arus masuk', outgoingCurrent: 'arus keluar',
  sourceVoltage: 'tegangan sumber', voltageDrops: 'penurunan tegangan',
  resistance: 'hambatan', voltage: 'tegangan', current: 'arus', distance: 'jarak',
  time: 'waktu', price: 'harga', rate: 'persentase', principal: 'modal',
});
const SLOT_LABELS_EN = Object.freeze({
  mass: 'mass', speed: 'speed', initialSpeed: 'initial speed', angle: 'angle',
  gravity: 'gravity', incomingCurrent: 'incoming current', outgoingCurrent: 'outgoing current',
  sourceVoltage: 'source voltage', voltageDrops: 'voltage drops', resistance: 'resistance',
  voltage: 'voltage', current: 'current', distance: 'distance', time: 'time',
  price: 'price', rate: 'rate', principal: 'principal',
});
const SLOT_PROMPTS_EN = Object.freeze({
  mass: "What is the object's mass, including its unit?",
  speed: "What is the object's speed, including its unit?",
  initialSpeed: 'What is the initial speed, including its unit?',
  angle: 'What is the launch angle?',
  incomingCurrent: 'What is the total incoming current?',
  outgoingCurrent: 'What is the total outgoing current?',
  sourceVoltage: 'What is the source voltage?',
  voltageDrops: 'What is the total voltage drop?',
});
const CANCEL_ID = /^(?:batal|batalkan|cancel|ganti soal|soal baru)$/i;
const CANCEL_EN = /^(?:cancel|never mind|new problem)$/i;

function slotLabel(slot, language = 'id') {
  const labels = language === 'en' ? SLOT_LABELS_EN : SLOT_LABELS;
  return labels[slot] || String(slot || (language === 'en' ? 'value' : 'nilai')).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
}

function createClarification(error, language = 'id') {
  const meta = error && error.clarification;
  if (!meta || typeof meta !== 'object') return null;
  const en = language === 'en';

  if (meta.kind === 'number_format' && typeof meta.token === 'string') {
    const token = meta.token;
    return {
      kind: 'number_format', token, mode: 'choice',
      question: en
        ? `Does "${token}" mean a thousands-grouped value or a decimal value? Reply "thousands" or "decimal".`
        : `Angka "${token}" maksudnya ribuan atau desimal? Balas "ribuan" atau "desimal".`,
    };
  }

  if (meta.kind === 'missing_data' && Array.isArray(meta.missing) && meta.missing.length) {
    const slot = meta.missing[0];
    const label = slotLabel(slot, language);
    const localizedQuestion = en ? SLOT_PROMPTS_EN[slot] : (meta.clarifications && meta.clarifications[slot]);
    return {
      kind: 'missing_data', mode: 'append_slot', slot, label,
      question: localizedQuestion || (en ? `Please provide the ${label} value, including its unit.` : `Berapa nilai ${label}? Sertakan satuannya bila diperlukan.`),
    };
  }

  if (meta.kind === 'ambiguous_intent') {
    return {
      kind: 'ambiguous_intent', mode: 'replace',
      question: en
        ? 'I found more than one possible calculation type. Please resend only the calculation you want to solve first, with its values.'
        : 'Ada lebih dari satu kemungkinan jenis perhitungan. Kirim ulang hanya perhitungan yang ingin dikerjakan terlebih dahulu, beserta nilainya.',
    };
  }

  if (meta.kind === 'conflicting_values' || meta.kind === 'invalid_unit') {
    const label = slotLabel(meta.slot, language);
    return {
      kind: meta.kind, mode: 'replace',
      question: en
        ? `The ${label} value is conflicting or has an incompatible unit. Please resend the complete problem with one corrected ${label} value.`
        : `Nilai ${label} bertentangan atau satuannya tidak sesuai. Kirim ulang soal lengkap dengan satu nilai ${label} yang sudah benar.`,
    };
  }
  return null;
}

function resolveClarification(pending, reply, language = 'id') {
  const answer = String(reply ?? '').trim();
  const en = language === 'en';
  if (!pending || !answer) return { status: 'invalid' };
  if (CANCEL_ID.test(answer) || CANCEL_EN.test(answer)) return { status: 'cancelled' };
  if (answer.length > 1000 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(answer)) return { status: 'invalid' };

  if (pending.kind === 'number_format') {
    const choice = en
      ? (/^(?:thousands?|grouped|1,000|seribu|ribuan)$/i.test(answer) ? 'thousands' : /^(?:decimal|fraction|1\.000|desimal)$/i.test(answer) ? 'decimal' : null)
      : (/^(?:ribuan|seribu|pemisah ribuan|thousands?|grouped)$/i.test(answer) ? 'thousands' : /^(?:desimal|pecahan|angka desimal|decimal)$/i.test(answer) ? 'decimal' : null);
    if (!choice) return { status: 'retry', question: pending.question };
    const token = String(pending.token);
    const replacement = choice === 'thousands' ? token.replace(/\./g, '') : token.replace(/\./g, ',');
    return { status: 'resolved', input: pending.original.replace(token, replacement), choice };
  }

  if (pending.mode === 'append_slot') {
    return { status: 'resolved', input: `${pending.original} ${pending.label} ${answer}`.trim() };
  }
  if (pending.mode === 'replace') return { status: 'resolved', input: answer };
  return { status: 'invalid' };
}

module.exports = { createClarification, resolveClarification, slotLabel };
