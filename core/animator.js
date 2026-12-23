'use strict';
/**
 * Animator: engine animasi "perumusan" — baris muncul bertahap (60–120 ms), spinner pemilihan modul,
 * centang ✓ hijau neon per langkah, kotak hasil neon, kotak error merah, dan fade-out saat keluar.
 */
const locale = require('../utils/locale');
const fmt = require('../utils/format');
const { mix } = require('../config/theme');
const christmas = require('../config/christmas');
const english = require('../language/output.en');
const calculationExperience = require('../reasoning/calculation_experience');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class Animator {
  /** ui = objek dari theme.createUI · opts = { anim, fast, debug } */
  constructor(ui, opts) { this.ui = ui; this.o = opts; this.out = process.stdout; this.language = 'id'; }
  text(value) { return this.language === 'en' ? english.translate(value) : String(value ?? ''); }

  get anim() { return this.o.anim; }
  delay() { return !this.anim ? 0 : this.o.fast ? 20 : 60 + Math.floor(Math.random() * 61); }
  write(s) { this.out.write(s); }
  async wait(ms) { if (this.anim && ms > 0) await sleep(ms); }

  /** Satu baris; check=true → ✓ hijau muncul sesaat setelah teks. */
  async line(text = '', { check = false } = {}) {
    const { ui } = this;
    const tick = ' ' + ui.paint('accent', ui.g.check);
    if (check && this.anim) {
      this.write(text);
      await this.wait(this.delay() / 2);
      this.write(tick + '\n');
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
  async emit(iconKey, label, color, lines) {
    const { ui } = this;
    const arr = [].concat(lines || []).filter((x) => x !== null && x !== undefined && x !== '');
    if (!arr.length) return;
    label = this.text(label);
    const prefix = `${ui.paint(color, ui.g.icons[iconKey])} ${ui.bold(ui.paint(color, label + ':'))} `;
    const pad = ' '.repeat(fmt.vlen(prefix));
    for (let i = 0; i < arr.length; i++) await this.line((i ? pad : prefix) + ui.paint('text', locale.localize(this.text(arr[i]))), { check: true });
  }

  /** Teks hasil akhir sebuah solve(). */
  resultLines(s) {
    if (s.resultLines) return s.resultLines;
    const v = typeof s.result === 'number' ? fmt.num(s.result, { digits: 12, thousands: true }) : String(s.result);
    return [(s.label ? s.label + ' = ' : '') + v + (s.unit ? ' ' + s.unit : '')];
  }

  /** Kotak neon ╔═╗ ║ ╚═╝ dengan judul. */
  async box(title, lines, color = 'secondary', titleColor = 'primary', lineColor = 'accent') {
    const { ui } = this, b = ui.g.box;
    const columns = this.out.columns || 80;
    const widest = Math.max(30, fmt.vlen(title) + 4, ...lines.map((l) => fmt.vlen(l)));
    const festive = ui.themeName === 'christmas' && title !== 'ERROR';
    if (festive && columns >= christmas.MIN_DECOR_WIDTH) {
      const inner = Math.max(widest, Math.min(54, columns - 8), fmt.vlen(title) + 16);
      if (inner + 6 <= columns) return this.snowBox(title, lines, inner);
    }
    const inner = widest;
    const W = inner + 2, ind = '  ';
    const top = b.tl + b.h.repeat(2) + ' ' + ui.bold(ui.paint(titleColor, title)) + ui.fg(color) + ' ' + b.h.repeat(W - fmt.vlen(title) - 4) + b.tr;
    await this.line(ind + (ui.level ? ui.fg(color) + top + '\x1b[0m' : top));
    for (const l of lines) await this.line(ind + ui.paint(color, b.v) + ' ' + ui.paint(lineColor, fmt.padEnd(l, inner)) + ' ' + ui.paint(color, b.v));
    await this.line(ind + ui.paint(color, b.bl + b.h.repeat(W) + b.br));
  }

  /** Panel HASIL tema christmas: boneka salju di tepi atas, salju di kedua sudut bawah. */
  async snowBox(title, lines, inner) {
    const { ui } = this, b = ui.g.box, W = inner + 2, ind = '  ';
    const man = christmas.snowman(ui.unicode).map((parts) => christmas.paintParts(ui, parts));
    const edge = christmas.snowEdge(ui.unicode), ice = (t) => ui.paint('primary', t);
    const lead = W - 7 - 3; // posisi boneka salju di dalam tepi atas
    for (const row of man.slice(0, 3)) await this.line(ind + ' '.repeat(lead + 1) + row);
    const head = ice(b.tl + b.h.repeat(2)) + ' ' + ui.bold(ui.paint('text', title)) + ' ' + ice(b.h.repeat(lead - fmt.vlen(title) - 4));
    await this.line(ind + head + man[3] + ice(b.h.repeat(3) + b.tr));
    for (const l of lines) await this.line(ind + ice(b.v) + ' ' + ui.paint('text', fmt.padEnd(l, inner)) + ' ' + ice(b.v));
    await this.line(ind + ui.paint(christmas.SNOW, edge.left) + ice(b.h.repeat(W + 2 - 6)) + ui.paint(christmas.SNOW, edge.right));
  }

  /** Mainkan seluruh proses perumusan dari hasil execute(). */
  async play(run, { debug = true } = {}) {
    const { ui } = this, segs = run.segments;
    if (debug) await this.line(`${ui.paint('secondary', ui.g.icons.module)} ${ui.paint('text', this.text('Modul terpilih:'))} ${ui.paint('primary', run.chain.join(` ${ui.g.arrow} `))}`);
    if (run.experience && segs.length <= 1) {
      const interpretation = run.experience.interpretation || { status: 'UNCHECKED', reason: 'Kecocokan makna input belum diperiksa secara independen.' };
      await this.line(ui.paint('secondary', `Interpretation Match [${String(interpretation.status || 'UNCHECKED').toUpperCase()}]`));
      await this.emit('info', 'Interpretation', 'purple', [interpretation.reason]);
      for (const [index, section] of run.experience.sections.entries()) {
        await this.line(ui.paint('secondary', `${String(index + 1).padStart(2, '0')}. ${this.text(section.title)} [${String(section.status).toUpperCase()}]`));
        if (section.id === 'formula-selection') {
          await this.emit('formula', 'Formula', 'primary', section.items.filter((item) => !/^Reason:/.test(item) && !/^Candidate/.test(item)));
          await this.emit('info', 'Formula note', 'purple', section.items.filter((item) => /^Reason:|^Candidate/.test(item)));
        } else if (section.id === 'calculation-process') {
          await this.emit('steps', 'Steps', 'yellow', section.items);
        } else if (section.id === 'unit-normalization') {
          await this.emit('info', 'Units', 'purple', section.items);
        } else if (section.id === 'final-answer') {
          await this.emit('info', 'Answer detail', 'accent', section.items);
        } else {
          await this.emit('info', 'Detail', index === 5 ? 'accent' : 'purple', section.items);
        }
      }
    } else {
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i].solved;
        if (segs.length > 1) await this.line(ui.dim(`── ${this.text('Tahap')} ${i + 1}/${segs.length}: ${segs[i].input}`));
        await this.pick(s.chain || run.chain || []);
        await this.emit('formula', 'Rumus', 'primary', s.formula);
        await this.emit('subst', s.substLabel || 'Substitusi', 'secondary', s.subst);
        await this.emit('steps', 'Langkah', 'yellow', s.steps);
        await this.emit('info', 'Catatan', 'purple', s.notes);
        if (i < segs.length - 1) await this.line(`${ui.paint('accent', ui.g.arrow)} ${ui.paint('text', this.text('hasil sementara:'))} ${ui.bold(ui.paint('accent', locale.localize(this.resultLines(s).join(' | '))))}`);
      }
    }
    const f = run.final, lines = this.resultLines(f).slice();
    if (typeof f.result === 'number' && !f.resultLines) {
      const fr = fmt.frac(f.result, 100);
      if (fr) lines.push(ui.dim(`${ui.g.approx} ${fr}`));
    }
    if (f.verification) {
      const v = f.verification, color = v.status === 'VERIFIED' ? 'accent' : v.status === 'FAILED' ? 'error' : 'yellow';
      lines.push(ui.paint(color, `${this.text('Verifikasi')}: ${v.status} — ${this.text(v.reason)}`));
    }
    if (debug && run.path) lines.push(`${this.text('Jalur')}: ${run.path}`);
    if (run.sources && run.sources.length) lines.push(...run.sources.map(source => `Sumber: ${source.source}/${source.id}`));
    await this.box(this.text('HASIL'), lines.map((l) => locale.localize(this.text(l))));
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
