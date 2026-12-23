'use strict';
const { EventEmitter } = require('events');
const { assert } = require('../util');
const egg = require('../../terminal/easter-egg');

module.exports = async () => {
  assert.equal(egg.isTrigger('gua - dia'), true);
  assert.equal(egg.isTrigger(' GUA   -   DIA '), true);
  assert.equal(egg.isTrigger('gua-dia'), false);
  assert.equal(egg.isTrigger('gua - dia dong'), false);
  assert.equal(egg.isTrigger('aku bilang gua - dia'), false);
  assert.equal(egg.isTrigger(null), false);

  for (const [width, height] of [[20, 10], [20, 14], [24, 10], [24, 14], [32, 14], [40, 10], [80, 24], [132, 40]]) {
    const frame = egg.renderFrame(width, height, 3);
    const lines = frame.split('\n');
    assert.equal(lines.length, height, `frame ${width}x${height} must have exact row count`);
    assert.ok(lines.every(line => line.length <= width), `frame ${width}x${height} must not overflow horizontally`);
    const interior = lines.filter(line => line.includes('│'))
      .map(line => line.slice(line.indexOf('│') + 1, line.lastIndexOf('│')).trim())
      .join(' ').replace(/\s+/g, ' ');
    assert.ok(interior.includes(egg.MAIN_MESSAGE), `exact message missing or out of order at ${width}x${height}`);
    assert.ok(interior.includes(egg.SIGNATURE), `exact signature missing or out of order at ${width}x${height}`);
    assert.ok(frame.includes('Ctrl+C untuk'), 'exit hint must be visible');
    if (width >= 60 || height >= 14) assert.ok(frame.includes(':('), 'rain emoticons must be visible when the layout has free space');
    assert.ok(/[┌+]/.test(frame) && /[└+]/.test(frame), 'message must be framed by a box');
  }
  assert.notEqual(egg.renderFrame(80, 24, 0), egg.renderFrame(80, 24, 1), 'rain must animate between frames');
  const ascii = egg.renderFrame(80, 24, 0, { unicode: false });
  assert.ok(ascii.includes('+') && ascii.includes('|') && ascii.includes('-'));

  const snow = require('../../terminal/easter-egg-salju');
  assert.equal(snow.isTrigger(' SALJU '), true);
  assert.equal(snow.isTrigger('salju turun'), false);
  const boxText = (frame) => frame.split('\n').filter((l) => l.includes('│')).map((l) => l.slice(l.indexOf('│') + 1, l.lastIndexOf('│')).trim()).join(' ').replace(/\s+/g, ' ');
  for (const [width, height] of [[36, 24], [40, 30], [80, 24], [132, 40]]) {
    const frame = snow.renderFrame(width, height, 3);
    const lines = frame.split('\n');
    assert.equal(lines.length, height);
    assert.ok(lines.every((l) => [...l].length <= width));
    assert.ok(boxText(frame).includes(snow.MAIN_MESSAGE), `pesan utuh ${width}x${height}`);
    assert.ok(boxText(frame).includes(snow.SIGNATURE));
  }
  assert.ok(snow.renderFrame(80, 30, 0).includes('(•>•)'), 'boneka salju tampil bila muat');
  assert.ok(!snow.renderFrame(36, 16, 0).includes('(•>•)'), 'layar kecil: boneka disembunyikan');
  assert.equal(snow.renderFrame(80, 24, 5), snow.renderFrame(80, 24, 5));
  assert.notEqual(snow.renderFrame(80, 24, 0), snow.renderFrame(80, 24, 1));

  class FakeStream extends EventEmitter {
    constructor(isTTY = true) { super(); this.isTTY = isTTY; this.columns = 80; this.rows = 24; this.destroyed = false; this.output = ''; }
    write(value) { this.output += String(value); return true; }
    setRawMode(value) { this.isRaw = Boolean(value); }
    resume() { this.resumed = true; }
  }
  const stdin = new FakeStream(true);
  const stdout = new FakeStream(true);
  const rl = new EventEmitter();
  rl.line = 'stale input'; rl.cursor = 11;
  rl.resume = () => { rl.wasResumed = true; };
  rl.pause = () => { rl.wasPaused = true; };
  let activeStop = null;
  const running = egg.play({ stdin, stdout, readlineInterface: rl, intervalMs: 500, onActiveChange: stop => { activeStop = stop; } });
  assert.equal(typeof activeStop, 'function');
  assert.equal(rl.wasResumed, true);
  assert.ok(stdout.output.includes('\u001b[?1049h'), 'must enter alternate screen');
  const beforeResize = stdout.output.length;
  stdout.emit('resize');
  assert.ok(stdout.output.length > beforeResize, 'terminal resize must redraw the scene');
  rl.line = 'text typed during the egg'; rl.cursor = rl.line.length;
  stdin.emit('keypress', '\u0003', { ctrl: true, name: 'c' });
  const result = await running;
  assert.deepEqual(result, { animated: true, reason: 'ctrl-c' });
  assert.equal(activeStop, null);
  assert.equal(rl.line, '');
  assert.equal(rl.cursor, 0);
  assert.equal(rl.wasPaused, true);
  assert.ok(stdout.output.includes('\u001b[?25h'), 'must restore cursor');
  assert.ok(stdout.output.includes('\u001b[?1049l'), 'must leave alternate screen');

  const pipeOut = new FakeStream(false);
  const pipeIn = new FakeStream(false);
  const fallback = await egg.play({ stdin: pipeIn, stdout: pipeOut });
  assert.deepEqual(fallback, { animated: false, reason: 'non-tty' });
  assert.ok(pipeOut.output.includes('Z-CALC EASTER EGG'));
  assert.ok(pipeOut.output.includes('hanya dianimasikan'));

  const standaloneIn = new FakeStream(true);
  const standaloneOut = new FakeStream(true);
  standaloneIn.isRaw = false;
  const standaloneRun = egg.play({ stdin: standaloneIn, stdout: standaloneOut, intervalMs: 500 });
  assert.equal(standaloneIn.isRaw, true);
  standaloneIn.emit('data', Buffer.from('\u0003'));
  const standaloneResult = await standaloneRun;
  assert.deepEqual(standaloneResult, { animated: true, reason: 'ctrl-c' });
  assert.equal(standaloneIn.isRaw, false, 'standalone mode must restore prior raw-mode state');
  assert.ok(standaloneOut.output.includes('\u001b[?1049l'));
};
