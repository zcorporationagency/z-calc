'use strict';
const { assert } = require('../util');
const { Animator } = require('../../core/animator');
const format = require('../../utils/format');
const theme = require('../../config/theme');

function makeAnimator({ columns = 60, themeName = 'neon', level = 1, language = 'id', fullOutput = false } = {}) {
  const ui = theme.createUI({ level, unicode: true, theme: themeName });
  const animator = new Animator(ui, { anim: false, fast: true, fullOutput });
  animator.language = language;
  let output = '';
  animator.out = {
    columns,
    isTTY: false,
    write(value) { output += String(value); },
  };
  return { animator, output: () => output };
}

module.exports = async () => {
  const ansi = '\u001b[31m' + '1234567890'.repeat(8) + '\u001b[0m';
  const wrapped = format.wrapAnsi(ansi, 16);
  assert.ok(wrapped.length > 1, 'long ANSI text should wrap');
  assert.ok(wrapped.every((line) => format.vlen(line) <= 16), 'wrapped ANSI rows must fit visible width');
  assert.ok(wrapped.every((line) => line.includes('\u001b[31m')), 'active ANSI color should be reopened on wrapped rows');
  assert.ok(wrapped.every((line) => line.includes('\u001b[0m')), 'each wrapped ANSI row should close its active color');

  const longWord = format.wrap('x'.repeat(61), 20);
  assert.ok(longWord.length > 1);
  assert.ok(longWord.every((line) => format.vlen(line) <= 20));

  const regular = makeAnimator({ columns: 60 });
  await regular.animator.box('HASIL', ['angka: ' + '1234567890'.repeat(9), 'teks verifikasi yang cukup panjang untuk memicu pembungkusan baris di terminal kecil']);
  const regularLines = regular.output().trimEnd().split('\n');
  assert.ok(regularLines.length >= 4, 'box should wrap long text into multiple rows');
  assert.ok(regularLines.every((line) => format.vlen(line) <= 60), 'every regular box row must fit a 60-column terminal');

  const festive = makeAnimator({ columns: 60, themeName: 'christmas' });
  await festive.animator.box('HASIL', ['baris panjang '.repeat(8)]);
  const festiveLines = festive.output().trimEnd().split('\n');
  assert.ok(festiveLines.every((line) => format.vlen(line) <= 60), 'every snowBox row must fit a 60-column terminal');

  const value = '9'.repeat(120);
  const compact = makeAnimator({ columns: 80 });
  const compactLines = compact.animator.resultLines({ result: value });
  assert.match(compactLines.join(' '), /…/);
  assert.match(compactLines.join(' '), /120 digit/);
  const compactEnglish = makeAnimator({ columns: 80, language: 'en' });
  assert.match(compactEnglish.animator.resultLines({ result: value }).join(' '), /120 digits/);
  assert.ok(!compactLines.join(' ').includes(value));

  const full = makeAnimator({ columns: 80, fullOutput: true });
  assert.equal(full.animator.resultLines({ result: value })[0], value, '--full must preserve every digit');

  const defaultOutput = makeAnimator({ columns: 80 });
  await defaultOutput.animator.play({
    chain: [], segments: [],
    final: { result: 20, formula: ['F = m × a'], verification: { status: 'VERIFIED', reason: 'ok' } },
  }, { debug: false });
  assert.match(defaultOutput.output(), /Rumus:/, 'default output should retain a concise formula summary');
  assert.doesNotMatch(defaultOutput.output(), /01\. Pengenalan Masalah|Problem Recognition/, 'eight detailed stages are opt-in');

  const detailed = makeAnimator({ columns: 80 });
  await detailed.animator.play({
    chain: [], segments: [], final: { result: 20, resultLines: ['F = 20 N'], formula: ['F = m × a'] },
    experience: { interpretation: { status: 'UNCHECKED', reason: 'belum diverifikasi' }, sections: [
      { id: 'problem-recognition', title: 'Problem Recognition', status: 'complete', items: ['Diketahui: F = 20 N'] },
      { id: 'variable-detection', title: 'Variable Detection', status: 'partial', items: ['Tidak ada variabel terstruktur'] },
      { id: 'formula-selection', title: 'Formula Selection', status: 'complete', items: ['F = m × a'] },
      { id: 'unit-normalization', title: 'Unit Normalization', status: 'not_applicable', items: [] },
      { id: 'calculation-process', title: 'Calculation Process', status: 'partial', items: ['perhitungan parsial'] },
      { id: 'result-verification', title: 'Result Verification', status: 'unavailable', items: [] },
      { id: 'final-answer', title: 'Final Answer', status: 'complete', items: ['F = 20 N'] },
      { id: 'explanation', title: 'Explanation', status: 'partial', items: [] },
    ] },
  }, { debug: false, steps: true });
  const detailedText = detailed.output();
  assert.match(detailedText, /Pengenalan Masalah/);
  assert.match(detailedText, /08\. Penjelasan/);
  const detailedLines = detailedText.split('\n');
  assert.ok(!detailedLines.find((line) => /Interpretasi \[UNCHECKED\]/.test(line))?.includes('✓'), 'unchecked interpretation must not receive a checkmark');
  assert.ok(!detailedLines.find((line) => /02\. Deteksi Variabel \[PARTIAL\]/.test(line))?.includes('✓'), 'partial stages must not receive a checkmark');

  const statusLine = makeAnimator({ columns: 80 });
  await statusLine.animator.line('Status: PARTIAL', { check: true });
  await statusLine.animator.line('', { check: true });
  assert.doesNotMatch(statusLine.output(), /PARTIAL[^\n]*✓/);

  const english = makeAnimator({ columns: 80, language: 'en' });
  assert.equal(english.animator.text('HASIL'), 'RESULT');
  assert.equal(english.animator.text('Verifikasi: VERIFIED'), 'Verification: VERIFIED');
  assert.equal(english.animator.text('Formula'), 'Formula');
  assert.equal(english.animator.text('Pembulatan: format tampilan terminal; nilai internal tidak dibulatkan oleh verifier'), 'Rounding: terminal display formatting; internal values are not rounded by the verifier');
  const indonesian = makeAnimator({ columns: 80, language: 'id' });
  assert.equal(indonesian.animator.text('Expression structure: Structure: variables: x, function: sin'), 'Struktur ekspresi: Struktur: variabel: x, fungsi: sin');
};
