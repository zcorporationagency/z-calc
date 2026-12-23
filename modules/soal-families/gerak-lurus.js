'use strict';
/** Pengisian slot gerak lurus berdasarkan satuan. */
const { ZError } = require('../../utils/guard');
const quantities = require('../lib/quantities');
const { show, out } = require('./shared');

const FAMILIES = [];
// Quantity-first slot filling for straight-line travel. Units determine the
// roles of the numbers; sentence word order and the vehicle noun are irrelevant.
const SPEED_TO_MPS = Object.freeze({
  'm/s': 1, 'km/h': 1 / 3.6, 'km/jam': 1 / 3.6,
  'cm/s': 0.01, 'mm/s': 0.001, mph: 0.44704, 'mi/h': 0.44704, 'ft/s': 0.3048,
});
const TIME_TO_SECONDS = Object.freeze({
  s: 1, sec: 1, detik: 1, sekon: 1, ms: 1e-3, us: 1e-6, 'µs': 1e-6,
  ns: 1e-9, min: 60, menit: 60, minute: 60, second: 1, seconds: 1,
  jam: 3600, h: 3600, hour: 3600, hours: 3600,
});
function linearMotionSlots(text) {
  if (!/\b(?:jaraknya|berapa(?:kah)?\s+(?:(?:km|kilometer|meter)\s+)?jarak|berapa(?:kah)?\s+(?:km|kilometer|meter)|berapa\s+jauh|seberapa\s+jauh)\b/i.test(text)) return null;
  const found = quantities.scan(text);
  const speeds = found.filter((item) => item.dimension === 'speed');
  const times = found.filter((item) => item.dimension === 'time');
  if (!speeds.length || !times.length) return null;
  return { speeds, times };
}
const LINEAR_MOTION_SLOTS = {
  id: 'gerak-lurus-quantity-slots',
  re: { exec(text) { return linearMotionSlots(text) ? [text] : null; } },
  run(_match, text) {
    const slots = linearMotionSlots(text);
    if (!slots || slots.speeds.length !== 1 || slots.times.length !== 1) {
      throw new ZError(
        'Soal jarak memiliki lebih dari satu kandidat kecepatan atau waktu',
        'Tegaskan satu nilai kecepatan dan satu nilai durasi yang harus dipakai.',
      );
    }
    const speed = slots.speeds[0], time = slots.times[0];
    const speedFactor = SPEED_TO_MPS[speed.unit];
    const timeFactor = TIME_TO_SECONDS[time.unit];
    if (!speedFactor || !timeFactor) {
      throw new ZError(
        `Kombinasi satuan ${speed.unit} dan ${time.unit} belum didukung untuk soal jarak`,
        'Gunakan satuan kecepatan dan waktu yang dikenal, misalnya 60 km/jam selama 2,5 jam.',
      );
    }
    const distanceMeters = speed.value * speedFactor * time.value * timeFactor;
    const useKilometers = ['km/h', 'km/jam'].includes(speed.unit) && ['jam', 'h', 'hour', 'hours'].includes(time.unit);
    const result = useKilometers ? distanceMeters / 1000 : distanceMeters;
    const unit = useKilometers ? 'km' : 'm';
    const expected = Number(result.toPrecision(12));
    return out({
      formula: ['s = v × t'],
      subst: `${show(speed.value)} ${speed.unit} × ${show(time.value)} ${time.unit}`,
      steps: [
        `Kecepatan yang dikenali: ${show(speed.value)} ${speed.unit}`,
        `Waktu yang dikenali: ${show(time.value)} ${time.unit}`,
        `Jarak = kecepatan × waktu = ${show(expected)} ${unit}`,
      ],
      result: expected, unit,
      verification: { kind: 'numeric-substitution', input: `${speed.value}*${speedFactor}*${time.value}*${timeFactor}${useKilometers ? '/1000' : ''}` },
      interpretationFit: {
        status: 'CONFIRMED',
        reason: 'Intent jarak gerak lurus cocok; satu slot kecepatan dan satu slot waktu diisi dari satuan eksplisit.',
      },
    });
  },
};
FAMILIES.push(LINEAR_MOTION_SLOTS);

module.exports = FAMILIES;
