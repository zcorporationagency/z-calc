'use strict';

const { assert } = require('../util');
const { EventEmitter } = require('events');
const { createPipeline } = require('../../core/pipeline');
const Router = require('../../core/router');
const { MODULE_GUIDES, buildHelpLines } = require('../../terminal/help-content');
const HelpScreen = require('../../terminal/help-screen');
const locale = require('../../utils/locale');

module.exports = async () => {
  const registry = Router.loadModules();
  const registryNames = new Set(registry.map((module) => String(module.file).replace(/\.js$/i, '')));
  const guidedNames = new Set(MODULE_GUIDES.map((guide) => guide.module));
  assert.equal(MODULE_GUIDES.length, 22, 'harus ada panduan untuk 22 modul');
  assert.equal(guidedNames.size, MODULE_GUIDES.length, 'nama modul panduan tidak boleh duplikat');
  assert.deepEqual([...registryNames].sort(), [...guidedNames].sort(), 'setiap modul terpasang wajib punya panduan khusus');

  const originalLocale = locale.get();
  locale.set('id');
  try {
    const pipeline = createPipeline({ context: require('../../core/evaluator').createContext({ registry }) });
    let examplesChecked = 0;
    for (const guide of MODULE_GUIDES) {
      assert.ok(guide.how && guide.examples.length > 0, `${guide.module} harus punya cara input dan contoh`);
      for (const input of guide.examples) {
        let run;
        assert.doesNotThrow(() => { run = pipeline.execute(input); }, `${guide.module}: ${input}`);
        assert.ok(run && run.final && Object.prototype.hasOwnProperty.call(run.final, 'result'), `${guide.module}: ${input} harus menghasilkan hasil kalkulasi`);
        assert.ok(run.ans !== undefined, `${guide.module}: ${input} harus mengembalikan nilai akhir`);
        examplesChecked++;
      }
    }
    assert.equal(examplesChecked, 85, 'seluruh contoh bantuan harus diuji');
  } finally {
    locale.set(originalLocale);
  }

  const lines = buildHelpLines(registry);
  const helpText = lines.map((line) => line.text || '').join('\n');
  assert.match(helpText, /bahasa sehari-hari/i);
  assert.match(helpText, /API key/i);
  assert.match(helpText, /tool calling/i);
  assert.match(helpText, /calculator\.solve/i);
  assert.match(helpText, /Ctrl\+C/);
  for (const name of registryNames) assert.ok(helpText.includes(`${name}.js`), `panduan tidak menampilkan ${name}.js`);

  const frame = HelpScreen.renderFrame({ width: 80, height: 24, lines, version: 'V.4.5.5', unicode: false });
  assert.equal(frame.split('\n').length, 24, 'frame harus pas dengan tinggi terminal');
  assert.match(frame, /PUSAT BANTUAN/);
  assert.match(frame, /Ctrl\+C/);
  assert.match(frame, /PANDUAN MEMASUKKAN SOAL/);
  const normalized = HelpScreen.normalizeLines(lines, 76);
  const arithmeticOffset = normalized.findIndex((line) => /Aritmatika/.test(line.text));
  assert.ok(arithmeticOffset >= 0, 'panduan aritmatika harus tersedia untuk navigasi');
  const arithmeticFrame = HelpScreen.renderFrame({ width: 80, height: 24, lines, offset: arithmeticOffset, version: 'V.4.5.5', unicode: false });
  assert.match(arithmeticFrame, /Aritmatika/);

  // Simulasikan lifecycle TTY: masuk alternate screen, navigasi, lalu keluar dengan Ctrl+C.
  const stdin = new EventEmitter();
  stdin.isTTY = true;
  const stdout = new EventEmitter();
  stdout.isTTY = true;
  stdout.columns = 80;
  stdout.rows = 24;
  stdout.destroyed = false;
  stdout.output = '';
  stdout.write = (value) => { stdout.output += value; return true; };
  const rl = new EventEmitter();
  rl.line = '';
  rl.cursor = 0;
  rl.resumed = false;
  rl.paused = false;
  rl.resume = () => { rl.resumed = true; };
  rl.pause = () => { rl.paused = true; };
  const activeChanges = [];
  let stopHelp;
  const opened = HelpScreen.open({
    stdin, stdout, readlineInterface: rl, lines, ui: null, unicode: false, version: 'V.4.5.5',
    onActiveChange: (stop) => { activeChanges.push(typeof stop); if (stop) stopHelp = stop; },
  });
  assert.ok(rl.resumed, 'readline harus dilanjutkan saat bantuan dibuka');
  assert.ok(stdout.output.includes('\u001b[?1049h'), 'bantuan harus masuk alternate screen');
  stdin.emit('keypress', '', { name: 'pagedown' });
  assert.ok(stdout.output.includes('Baris '), 'navigasi harus menggambar ulang footer');
  stopHelp('ctrl-c');
  const closedResult = await opened;
  assert.equal(closedResult.reason, 'ctrl-c');
  assert.ok(rl.paused, 'readline harus dijeda setelah bantuan ditutup');
  assert.ok(stdout.output.includes('\u001b[?1049l'), 'bantuan harus memulihkan layar terminal');
  assert.deepEqual(activeChanges, ['function', 'object']);
};
