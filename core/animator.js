'use strict';
/**
 * Animator: engine animasi "perumusan" — baris muncul bertahap (60–120 ms), spinner pemilihan modul,
 * centang ✓ hijau neon per langkah, kotak hasil neon, kotak error merah, dan fade-out saat keluar.
 */
const locale = require('../utils/locale');
const fmt = require('../utils/format');
const { mix } = require('../config/theme');
const christmas = require('../config/christmas');
const seasonal = require('../config/seasonal');
const english = require('../language/output.en');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const EXPERIENCE_TITLES = Object.freeze({
  id: {
    'Problem Recognition': 'Pengenalan Masalah',
    'Variable Detection': 'Deteksi Variabel',
    'Formula Selection': 'Pemilihan Rumus',
    'Unit Normalization': 'Normalisasi Satuan',
    'Calculation Process': 'Proses Perhitungan',
    'Result Verification': 'Verifikasi Hasil',
    'Final Answer': 'Jawaban Akhir',
    'Explanation': 'Penjelasan',
  },
  en: {
    'Problem Recognition': 'Problem Recognition',
    'Variable Detection': 'Variable Detection',
    'Formula Selection': 'Formula Selection',
    'Unit Normalization': 'Unit Normalization',
    'Calculation Process': 'Calculation Process',
    'Result Verification': 'Result Verification',
    'Final Answer': 'Final Answer',
    'Explanation': 'Explanation',
  },
});

const INDONESIAN_OUTPUT = Object.freeze([
  ['Interpretation Match', 'Kecocokan Interpretasi'],
  ['Interpretation', 'Interpretasi'],
  ['Formula note', 'Catatan rumus'],
  ['Formula', 'Rumus'],
  ['Steps', 'Langkah'],
  ['Units', 'Satuan'],
  ['Verification detail', 'Detail verifikasi'],
  ['Problem', 'Masalah'],
  ['Answer', 'Jawaban'],
  ['Domain: mathematics', 'Domain: matematika'],
  ['Domain: equation', 'Domain: persamaan'],
  ['Domain: arithmetic', 'Domain: aritmatika'],
  ['Domain: physics', 'Domain: fisika'],
  ['Domain: electronics', 'Domain: elektronika'],
  ['Expression structure analysis:', 'Analisis struktur ekspresi:'],
  ['Expression structure:', 'Struktur ekspresi:'],
  ['Structure:', 'Struktur:'],
  ['variables:', 'variabel:'],
  ['function:', 'fungsi:'],
  ['Domain: science', 'Domain: sains'],
  ['Reason for formula selection:', 'Alasan pemilihan rumus:'],
  ['Verification status:', 'Status verifikasi:'],
  ['Given:', 'Diketahui:'],
  ['Rounding:', 'Pembulatan:'],
  ['Origin:', 'Asal info:'],
  ['Final result:', 'Hasil akhir:'],
  ['Interpreted input:', 'Input yang dipahami:'],
  ['Asked:', 'Ditanyakan:'],
  ['No structured variable extraction was provided by this solver path.', 'Jalur solver ini tidak menyediakan ekstraksi variabel terstruktur.'],
  ['Not applicable: no physical unit was used or exposed for this calculation.', 'Tidak berlaku: perhitungan ini tidak menggunakan atau menampilkan satuan fisik.'],
  ['The calculation did not expose a verification record; no verification pass is claimed.', 'Perhitungan tidak menyediakan catatan verifikasi; tidak ada klaim bahwa verifikasi telah dilakukan.'],
  ['Calculation representation:', 'Representasi perhitungan:'],
  ['Output unit:', 'Satuan keluaran:'],
  ['Detected input', 'Input terdeteksi'],
  ['Method:', 'Metode:'],
  ['Reason:', 'Alasan:'],
  ['Tolerance:', 'Toleransi:'],
  ['Residual:', 'Residual:'],
  ['The values above are the input labels and substitution exposed by this solver path; conversion factors are not inferred by this report.', 'Nilai di atas adalah label input dan substitusi yang disediakan jalur solver ini; laporan ini tidak menyimpulkan faktor konversi.'],
  ['Status:', 'Status:'],
]);

function normalizeDisplayLine(value) {
  return fmt.stripAnsi(String(value ?? '')).replace(/\s+/g, ' ').trim();
}

class Animator {
  /** ui = objek dari theme.createUI · opts = { anim, fast, debug, steps, fullOutput } */
  constructor(ui, opts = {}) { this.ui = ui; this.o = opts; this.out = process.stdout; this.language = 'id'; }
  text(value) {
    let result = String(value ?? '');
    if (this.language === 'en') result = english.translate(result);
    else for (const [from, to] of INDONESIAN_OUTPUT) result = result.replaceAll(from, to);
    return fmt.compactLongIntegers(result, { full: this.o.fullOutput === true, language: this.language });
  }

  get anim() { return this.o.anim; }
  delay() { return !this.anim ? 0 : this.o.fast ? 20 : 60 + Math.floor(Math.random() * 61); }
  write(s) { this.out.write(s); }
  async wait(ms) { if (this.anim && ms > 0) await sleep(ms); }

  /** Satu baris; centang hanya untuk baris berisi data yang memang ditandai lengkap. */
  async line(text = '', { check = false } = {}) {
    const { ui } = this;
    const plain = fmt.stripAnsi(String(text));
    if (!plain.trim() || /\b(?:PARTIAL|UNCHECKED|UNAVAILABLE|FAILED)\b/i.test(plain)) check = false;
    const tick = ' ' + ui.paint('accent', ui.g.check);
    if (check && this.anim) {
      this.write(text + tick + '\n');
      await this.wait(this.delay() / 2);
      await this.wait(this.delay() / 2);
      return;
    }
    this.write(text + (check ? tick : '') + '\n');
    await this.wait(this.delay());
  }

  /** Banner: baris demi baris dengan gradient. */
  async banner() {
    for (const l of this.ui.banner()) { this.write(l + '\n'); await this.wait(this.o.fast ? 10 : 45); }
    for (const l of this.ui.sub()) { this.write(l + '\n'); await this.wait(this.o.fast ? 5 : 30); }
  }

  /** Spinner singkat "Memilih modul... → file.js ✓". */
  async pick(files) {
    const { ui } = this;
    const head = `${ui.paint('yellow', ui.g.icons.pick)} ${ui.paint('text', this.text('Memilih modul...'))}`;
    if (this.anim && this.out.isTTY) {
      const n = this.o.fast ? 3 : 8, fr = ui.g.spin;
      for (let i = 0; i < n; i++) {
        this.write('\r\x1b[K' + head + ' ' + ui.paint('primary', fr[i % fr.length]));
        await sleep(this.o.fast ? 15 : 45);
      }
      this.write('\r\x1b[K');
    }
    await this.line(`${head} ${ui.paint('secondary', ui.g.arrow)} ${ui.paint('primary', files.join(' + '))}`, { check: true });
  }

  /** Baris berlabel (ikon + label + isi); isi multi-baris diratakan di bawah label. */
  async emit(iconKey, label, color, lines, { check = true } = {}) {
    const { ui } = this;
    const arr = [].concat(lines || []).filter((x) => x !== null && x !== undefined && x !== '').map((x) => this.text(x));
    if (!arr.length) return;
    label = this.text(label);
    const prefix = `${ui.paint(color, ui.g.icons[iconKey])} ${ui.bold(ui.paint(color, label + ':'))} `;
    const pad = ' '.repeat(fmt.vlen(prefix));
    for (let i = 0; i < arr.length; i++) await this.line((i ? pad : prefix) + ui.paint('text', locale.localize(arr[i])), { check });
  }

  /** Ringkas integer sangat panjang untuk terminal; nilai internal/API tidak disentuh. */
  resultLines(s) {
    if (s.resultLines) return s.resultLines.map((line) => this.text(line));
    const value = typeof s.result === 'number' ? fmt.num(s.result, { digits: 12, thousands: true }) : String(s.result);
    return [this.text((s.label ? s.label + ' = ' : '') + value + (s.unit ? ' ' + s.unit : ''))];
  }

  /** Kotak neon ╔═╗ ║ ╚═╝ dengan lebar yang mengikuti terminal. */
  async box(title, lines, color = 'secondary', titleColor = 'primary', lineColor = 'accent', { preformatted = false } = {}) {
    // Grafik/ASCII art: spasi punya arti, jadi baris tidak boleh di-wrap ulang.
    const fit = (value, width) => (preformatted && fmt.vlen(value) <= width ? [value] : fmt.wrapAnsi(value, width));
    const { ui } = this, b = ui.g.box;
    const columns = Math.max(20, Number(this.out.columns) || 80);
    const maxInner = Math.max(12, columns - 6);
    const wrappedTitle = fmt.wrapAnsi(this.text(title), Math.max(8, maxInner - 3));
    const titleText = wrappedTitle.join(' ');
    const wrappedLines = [].concat(lines || []).flatMap((line) => fit(this.text(line), maxInner));
    const widest = Math.max(fmt.vlen(titleText) + 4, ...wrappedLines.map((line) => fmt.vlen(line)), 0);
    const inner = Math.min(maxInner, Math.max(Math.min(30, maxInner), widest));
    const season = title !== 'ERROR' ? seasonal.get(ui.themeName) : null;
    if (season && columns >= seasonal.MIN_DECOR_WIDTH) {
      const snowInner = Math.min(inner, Math.max(20, columns - 8));
      if (snowInner + 6 <= columns) return this.seasonBox(season, titleText, wrappedLines, snowInner, fit);
    }
    const W = inner + 2, ind = '  ';
    const titleWidth = fmt.vlen(titleText);
    const top = b.tl + b.h.repeat(2) + ' ' + ui.bold(ui.paint(titleColor, titleText)) + ui.fg(color) + ' ' + b.h.repeat(Math.max(1, W - titleWidth - 4)) + b.tr;
    await this.line(ind + (ui.level ? ui.fg(color) + top + '\x1b[0m' : top));
    for (const line of wrappedLines.flatMap((value) => fit(value, inner))) {
      await this.line(ind + ui.paint(color, b.v) + ' ' + ui.paint(lineColor, fmt.padEnd(line, inner)) + ' ' + ui.paint(color, b.v));
    }
    await this.line(ind + ui.paint(color, b.bl + b.h.repeat(W) + b.br));
  }

  /** Panel HASIL tema musiman dengan lebar terminal yang sama seperti kotak biasa. */
  async seasonBox(season, title, lines, inner, fit = fmt.wrapAnsi) {
    const { ui } = this, b = ui.g.box, columns = Math.max(20, Number(this.out.columns) || 80);
    const safeInner = Math.max(12, Math.min(Math.floor(inner || columns - 6), columns - 6));
    const wrapped = [].concat(lines || []).flatMap((line) => fit(line, safeInner));
    const W = safeInner + 2, ind = '  ';
    const man = season.figure(ui.unicode).map((parts) => christmas.paintParts(ui, parts));
    const edge = season.edge(ui.unicode), ice = (value) => ui.paint(season.frame, value);
    const lead = Math.max(1, W - 10);
    for (const row of man.slice(0, 3)) await this.line(ind + ' '.repeat(lead + 1) + row);
    const plainTitle = fmt.wrapAnsi(this.text(title), Math.max(8, safeInner - 3)).join(' ');
    const titleWidth = fmt.vlen(plainTitle);
    const headerFill = Math.max(1, lead - titleWidth - 4);
    const head = ice(b.tl + b.h.repeat(2)) + ' ' + ui.bold(ui.paint('text', plainTitle)) + ' ' + ice(b.h.repeat(headerFill));
    await this.line(ind + head + man[3] + ice(b.h.repeat(3) + b.tr));
    for (const line of wrapped) {
      await this.line(ind + ice(b.v) + ' ' + ui.paint('text', fmt.padEnd(line, safeInner)) + ' ' + ice(b.v));
    }
    await this.line(ind + ui.paint(season.corner, edge.left) + ice(b.h.repeat(Math.max(1, W - 4))) + ui.paint(season.corner, edge.right));
  }

  /** Mainkan proses perumusan; detail delapan tahap hanya ditampilkan saat diminta. */
  async play(run, { debug = true, steps = this.o.steps === true } = {}) {
    const { ui } = this, segs = run.segments || [];
    const final = run.final || {};
    const lines = this.resultLines(final).slice();
    const answerKeys = new Set(lines.map(normalizeDisplayLine).filter(Boolean));
    const seen = new Set();
    const uniqueDetails = (items) => [].concat(items || []).filter((item) => {
      const display = this.text(item);
      const key = normalizeDisplayLine(display);
      if (!key || seen.has(key) || answerKeys.has(key)) return false;
      if ([...answerKeys].some((answer) => answer.length > 12 && key.includes(answer))) return false;
      seen.add(key);
      return true;
    });

    if (debug) await this.line(`${ui.paint('secondary', ui.g.icons.module)} ${ui.paint('text', this.text('Modul terpilih:'))} ${ui.paint('primary', (run.chain || []).join(` ${ui.g.arrow} `))}`);
    if (!steps && segs.length <= 1) {
      // Keep the default response compact while retaining a useful formula
      // summary for solvers that expose one unambiguous executed formula.
      const formulas = Array.isArray(final.formula)
        ? final.formula
        : (typeof final.formula === 'string' ? [final.formula] : []);
      const conciseFormulas = formulas.filter((formula) => {
        const key = normalizeDisplayLine(this.text(formula));
        return key && !answerKeys.has(key) && !/^Evaluasi ekspresi dengan parser kanonis$/i.test(formula);
      });
      if (conciseFormulas.length === 1) {
        await this.emit('formula', 'Formula', 'primary', conciseFormulas, { check: false });
      }
    }
    if (steps && run.experience && segs.length <= 1) {
      const interpretation = run.experience.interpretation || { status: 'UNCHECKED', reason: 'Kecocokan makna input belum diperiksa secara independen.' };
      const interpretationStatus = String(interpretation.status || 'UNCHECKED').toUpperCase();
      await this.line(ui.paint('secondary', `${this.text('Interpretation Match')} [${interpretationStatus}]`));
      await this.emit('info', 'Interpretation', 'purple', [interpretation.reason], { check: interpretationStatus === 'CONFIRMED' });
      for (const [index, section] of run.experience.sections.entries()) {
        const status = String(section.status || 'unavailable').toUpperCase();
        const sectionTitle = EXPERIENCE_TITLES[this.language]?.[section.title] || this.text(section.title);
        await this.line(ui.paint('secondary', `${String(index + 1).padStart(2, '0')}. ${sectionTitle} [${status}]`));
        // Jawaban akhir sudah ditampilkan sekali pada kotak hasil; jangan ulangi di panel tahap.
        if (section.id === 'final-answer') continue;
        const items = uniqueDetails(section.items || []);
        const check = ['COMPLETE', 'VERIFIED'].includes(status);
        if (section.id === 'formula-selection') {
          await this.emit('formula', 'Formula', 'primary', items.filter((item) => !/^Reason:|^Candidate/i.test(item)), { check });
          await this.emit('info', 'Formula note', 'purple', items.filter((item) => /^Reason:|^Candidate/i.test(item)), { check: false });
        } else if (section.id === 'calculation-process') {
          await this.emit('steps', 'Steps', 'yellow', items, { check });
        } else if (section.id === 'unit-normalization') {
          await this.emit('info', 'Units', 'purple', items, { check });
        } else if (section.id === 'result-verification') {
          await this.emit('info', 'Verification detail', 'purple', items, { check: status === 'VERIFIED' });
        } else {
          const label = section.id === 'final-answer' ? 'Answer' : section.id === 'problem-recognition' ? 'Problem' : 'Detail';
          await this.emit('info', label, index === 5 ? 'accent' : 'purple', items, { check });
        }
      }
    } else if (steps) {
      for (let i = 0; i < segs.length; i++) {
        const solved = segs[i].solved || {};
        if (segs.length > 1) await this.line(ui.dim(`── ${this.text('Tahap')} ${i + 1}/${segs.length}: ${segs[i].input}`));
        await this.pick(solved.chain || run.chain || []);
        await this.emit('formula', 'Rumus', 'primary', solved.formula);
        await this.emit('subst', solved.substLabel || 'Substitusi', 'secondary', solved.subst);
        await this.emit('steps', 'Langkah', 'yellow', uniqueDetails(solved.steps || []));
        await this.emit('info', 'Catatan', 'purple', uniqueDetails(solved.notes || []));
        if (i < segs.length - 1) await this.line(`${ui.paint('accent', ui.g.arrow)} ${ui.paint('text', this.text('hasil sementara:'))} ${ui.bold(ui.paint('accent', locale.localize(this.resultLines(solved).join(' | '))))}`);
      }
    }
    if (typeof final.result === 'number' && !final.resultLines) {
      const fraction = fmt.frac(final.result, 100);
      if (fraction) lines.push(ui.dim(`${ui.g.approx} ${fraction}`));
    }
    for (const warning of [].concat(final.warnings || [])) lines.push(ui.paint('yellow', this.text(warning)));
    if (final.verification) {
      const verification = final.verification;
      const color = verification.status === 'VERIFIED' ? 'accent' : verification.status === 'FAILED' ? 'error' : 'yellow';
      lines.push(ui.paint(color, `${this.text('Verifikasi')}: ${verification.status} — ${this.text(verification.reason)}`));
    }
    if (debug && run.path) lines.push(`${this.text('Jalur')}: ${run.path}`);
    if (run.sources && run.sources.length) lines.push(...run.sources.map(source => `${this.text('Sumber')}: ${source.source}/${source.id}`));
    if (final.caption) lines.push(ui.dim(final.caption));
    await this.box(this.text('HASIL'), lines.map((line) => locale.localize(this.text(line))), undefined, undefined, undefined, { preformatted: final.preformatted === true });
  }

  /** Kotak error merah neon — tidak pernah crash, selalu kembali ke prompt. */
  async error({ title, hint }) {
    const { ui } = this, lines = fmt.wrap(`${ui.g.icons.error === '❌' ? '✗' : '!'} ${this.text(title)}`, 56);
    if (hint) lines.push('', ...fmt.wrap(`${this.language === 'en' ? 'Suggestion' : 'Saran'}: ${this.text(hint)}`, 56));
    await this.box('ERROR', lines, 'error', 'error', 'error');
  }

  /** Fade-out saat keluar. */
  async fade(text) {
    const { ui } = this;
    if (!this.anim || !ui.level) { this.write(ui.paint('primary', text) + '\n'); return; }
    for (let i = 0; i <= 10; i++) { this.write('\r\x1b[K' + ui.paint(mix(ui.pal.primary, '#14141E', i / 10), text)); await sleep(60); }
    this.write('\r\x1b[K' + ui.paint('dim', text) + '\n');
  }
}

module.exports = { Animator, sleep };
