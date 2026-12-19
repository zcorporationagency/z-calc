'use strict';
/** Lightweight presentation localization. It does not touch calculation values or verification data. */
const PHRASES = [
  ['bukan bilangan prima', 'is not a prime number'], ['adalah bilangan prima', 'is a prime number'],
  ['Cocok dengan evaluator referensi independen', 'Matches the independent reference evaluator'],
  ['Jawaban tidak cocok dengan evaluator referensi independen', 'The result does not match the independent reference evaluator'],
  ['Model rangkaian ideal dan komponen ideal; toleransi, suhu, ESR, dan efek parasitik tidak dihitung kecuali disebutkan.', 'Ideal circuit and component model; tolerances, temperature, ESR, and parasitic effects are not included unless specified.'],
  ['Nilai input diinterpretasikan dalam satuan SI; konversi satuan yang dikenali diterapkan otomatis. Gravitasi default = 9,80665 m/s² bila tidak diberikan.', 'Input values are interpreted in SI units; recognized unit conversions are applied automatically. Default gravity = 9.80665 m/s² unless specified.'],
  ['Energi kinetik', 'Kinetic energy'], ['energi kinetik', 'kinetic energy'],
  ['Energi potensial', 'Potential energy'], ['energi potensial', 'potential energy'],
  ['Gaya sentripetal', 'Centripetal force'], ['gaya sentripetal', 'centripetal force'],
  ['Massa jenis', 'Density'], ['massa jenis', 'density'], ['Hukum Hooke', "Hooke's law"], ['hukum hooke', "Hooke's law"],
  ['Daya listrik', 'Electrical power'], ['daya listrik', 'electrical power'], ['Resistor seri', 'Resistors in series'], ['resistor seri', 'resistors in series'],
  ['Resistor paralel', 'Resistors in parallel'], ['resistor paralel', 'resistors in parallel'], ['Pembagi tegangan', 'Voltage divider'], ['pembagi tegangan', 'voltage divider'],
  ['Konstanta waktu RC', 'RC time constant'], ['konstanta waktu RC', 'RC time constant'], ['Energi kapasitor', 'Capacitor energy'], ['energi kapasitor', 'capacitor energy'],
  ['Energi', 'Energy'], ['energi', 'energy'], ['Kecepatan', 'Speed'], ['kecepatan', 'speed'], ['Percepatan', 'Acceleration'], ['percepatan', 'acceleration'],
  ['Tekanan hidrostatis', 'Hydrostatic pressure'], ['tekanan hidrostatis', 'hydrostatic pressure'], ['Gaya apung', 'Buoyant force'], ['gaya apung', 'buoyant force'],
  ['Kecepatan gelombang', 'Wave speed'], ['kecepatan gelombang', 'wave speed'], ['Kecepatan akhir', 'Final velocity'], ['kecepatan akhir', 'final velocity'],
  ['Impuls', 'Impulse'], ['impuls', 'impulse'], ['Panjang gelombang', 'Wavelength'], ['panjang gelombang', 'wavelength'],
  ['Massa jenis fluida', 'Fluid density'], ['massa jenis fluida', 'fluid density'], ['kedalaman', 'depth'],
  ['Kapasitansi total seri', 'Equivalent capacitance in series'], ['kapasitansi total seri', 'equivalent capacitance in series'],
  ['Kapasitansi total paralel', 'Equivalent capacitance in parallel'], ['kapasitansi total paralel', 'equivalent capacitance in parallel'],
  ['Reaktansi induktif', 'Inductive reactance'], ['reaktansi induktif', 'inductive reactance'],
  ['Reaktansi kapasitif', 'Capacitive reactance'], ['reaktansi kapasitif', 'capacitive reactance'],
  ['Impedansi seri RLC', 'Series RLC impedance'], ['impedansi seri RLC', 'series RLC impedance'],
  ['Frekuensi resonansi ideal', 'Ideal resonant frequency'], ['frekuensi resonansi ideal', 'ideal resonant frequency'],
  ['Besar gaya pemulih pegas', 'Magnitude of the spring restoring force'], ['besar gaya pemulih pegas', 'magnitude of the spring restoring force'],
  ['Arah gaya pegas berlawanan dengan arah simpangan.', 'The spring force acts opposite to the displacement.'],
  ['Perpindahan', 'Displacement'], ['perpindahan', 'displacement'], ['Jarak', 'Distance'], ['jarak', 'distance'], ['Waktu', 'Time'], ['waktu', 'time'],
  ['Massa', 'Mass'], ['massa', 'mass'], ['Gaya', 'Force'], ['gaya', 'force'], ['Berat', 'Weight'], ['berat', 'weight'],
  ['Tegangan', 'Voltage'], ['tegangan', 'voltage'], ['Arus', 'Current'], ['arus', 'current'], ['Hambatan', 'Resistance'], ['hambatan', 'resistance'],
  ['Kapasitansi', 'Capacitance'], ['kapasitansi', 'capacitance'], ['Muatan', 'Charge'], ['muatan', 'charge'], ['Frekuensi', 'Frequency'], ['frekuensi', 'frequency'],
  ['Kalor', 'Heat'], ['kalor', 'heat'], ['Perhitungan', 'Calculation'], ['Hasilnya', 'The result'], ['daring', 'online'], ['Tekanan', 'Pressure'], ['tekanan', 'pressure'], ['Usaha', 'Work'], ['usaha', 'work'],
  ['Luas', 'Area'], ['luas', 'area'], ['Keliling', 'Perimeter'], ['keliling', 'perimeter'], ['Volume', 'Volume'], ['volume', 'volume'],
  ['Dipahami sebagai:', 'Understood as:'], ['dipahami sebagai:', 'understood as:'],
  ['Fisika', 'Physics'], ['fisika', 'physics'], ['Elektronika', 'Electronics'], ['elektronika', 'electronics'],
  ['jari-jari', 'radius'], ['lingkaran', 'circle'], ['keliling', 'circumference'], ['luas', 'area'],
  ['akar kubik dari', 'cube root of'], ['akar dari', 'square root of'], ['dari', 'of'], ['dengan', 'with'], ['dan', 'and'], ['lalu', 'then'],
  ['Tidak ada hasil sebelumnya untuk dilanjutkan', 'There is no previous result to continue from'],
  ['Jalur', 'Path'], ['jalur', 'path'], ['Modul terpilih', 'Selected module'], ['modul terpilih', 'selected module'],
  ['Tahap', 'Stage'], ['tahap', 'stage'], ['Hasil sementara', 'Intermediate result'], ['hasil sementara', 'intermediate result'],
  ['Diketahui', 'Given'], ['diketahui', 'given'], ['Substitusi', 'Substitution'], ['substitusi', 'substitution'],
  ['Hasil sementara', 'Intermediate result'], ['hasil sementara', 'intermediate result'], ['Hasil', 'Result'], ['hasil', 'result'],
  ['Rumus', 'Formula'], ['rumus', 'formula'], ['Langkah', 'Steps'], ['langkah', 'steps'], ['Catatan', 'Notes'], ['catatan', 'notes'],
  ['Verifikasi', 'Verification'], ['verifikasi', 'verification'], ['Memilih modul...', 'Selecting module...'], ['memilih modul...', 'selecting module...'],
  ['Jalur', 'Path'], ['jalur', 'path'], ['HASIL', 'RESULT'], ['ERROR', 'ERROR'],
  ['tidak terdefinisi', 'is undefined'], ['harus lebih besar dari nol', 'must be greater than zero'],
  ['belum diberikan', 'has not been provided'], ['tidak boleh negatif', 'must not be negative'],
];
function translate(value) {
  let out = String(value ?? '');
  for (const [from, to] of PHRASES) {
    const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Translate complete words/phrases only. Unbounded substring replacement
    // corrupts Indonesian words such as 'hasilnya' and 'daring'.
    const pattern = new RegExp(`(^|[^\\p{L}\\p{N}_])(${escaped})(?=$|[^\\p{L}\\p{N}_])`, 'giu');
    out = out.replace(pattern, (_match, prefix, matched) => {
      let replacement = to;
      if (matched === matched.toUpperCase()) replacement = to.toUpperCase();
      else if (matched === matched.toLowerCase()) replacement = to.toLowerCase();
      else if (matched[0] === matched[0].toUpperCase() && matched.slice(1) === matched.slice(1).toLowerCase()) {
        replacement = to.charAt(0).toUpperCase() + to.slice(1).toLowerCase();
      }
      return prefix + replacement;
    });
  }
  return out;
}
module.exports = { translate };
