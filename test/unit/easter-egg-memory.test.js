'use strict';
const { EventEmitter } = require('events');
const { assert } = require('../util');
const egg = require('../../terminal/easter-egg-memory');

module.exports = async () => {
  assert.equal(egg.isTrigger('rm -rf ~/memory'), true);
  assert.equal(egg.isTrigger('  rm   -rf   ~/memory  '), true);
  assert.equal(egg.isTrigger('rm -rf /memory'), false);
  assert.equal(egg.isTrigger('rm -rf ~/memory/'), false);
  assert.equal(egg.isTrigger('echo rm -rf ~/memory'), false);
  assert.equal(egg.isTrigger(null), false);

  assert.equal(egg.SUCCESS_MEMORY_NAMES.length, 199);
  assert.equal(egg.MEMORY_PATHS.length, 200);
  assert.equal(new Set(egg.MEMORY_PATHS).size, 200, 'all memory paths must be unique');
  assert.equal(egg.MEMORY_PATHS[egg.MEMORY_PATHS.length - 1], egg.ERROR_MEMORY);
  assert.equal(egg.ERROR_MEMORY, '/memory/she/why_i_still_love_you');
  assert.equal(egg.PURGE_DURATION_MS, 30_000);
  assert.equal(egg.PURGE_END_MS, 32_000);
  assert.equal(egg.DURATION_MS, 38_350);
  assert.equal(egg.typewriter('cat status.log', 110, 55), 'ca');

  const opening = egg.renderFrame(80, 24, 1_950);
  assert.ok(opening.includes('loving you is losing game'));
  assert.equal(opening.split('\n').length, 24);

  const purge = egg.renderFrame(80, 24, 31_999);
  assert.ok(purge.includes('MEMORY PURGE'));
  assert.ok(purge.includes('DELETING 200 / 200'));
  assert.ok(purge.includes('[LOCKED ] /memory/she/why_i_still_love_you'));

  const statusCommand = egg.renderFrame(80, 24, 32_800);
  assert.ok(statusCommand.includes('cat status.log'));
  const statusOutput = egg.renderFrame(80, 24, 33_800);
  assert.ok(statusOutput.includes('99% Succeed'));
  assert.ok(statusOutput.includes('1% Error'));

  const errorCommand = egg.renderFrame(80, 24, 35_340);
  assert.ok(errorCommand.includes('cat error.log'));
  const errorOutput = egg.renderFrame(80, 24, 37_900);
  assert.ok(errorOutput.includes(egg.ERROR_MEMORY));

  for (const [width, height] of [[20, 8], [24, 10], [40, 12], [80, 24], [132, 40]]) {
    for (const time of [0, 1_950, 7_000, 31_999, 32_800, 33_800, 35_340, 37_900]) {
      const frame = egg.renderFrame(width, height, time);
      const lines = frame.split('\n');
      assert.equal(lines.length, height, `frame ${width}x${height} must have exact row count`);
      assert.ok(lines.every((line) => line.length <= width), `frame ${width}x${height} must not overflow`);
    }
  }

  const colored = egg.renderFrame(80, 24, 16_000, { color: true });
  assert.ok(!colored.includes('\u001b['), 'all terminal text should use the terminal default white without ANSI fading or accent colors');
  assert.ok(egg.staticFallback().includes('Simulasi selesai; tidak ada file yang dihapus.'));

  class FakeStream extends EventEmitter {
    constructor(isTTY = true) {
      super();
      this.isTTY = isTTY;
      this.columns = 80;
      this.rows = 24;
      this.destroyed = false;
      this.output = '';
    }
    write(value) { this.output += String(value); return true; }
    setRawMode(value) { this.isRaw = Boolean(value); }
    resume() { this.resumed = true; }
  }

  const pipeIn = new FakeStream(false);
  const pipeOut = new FakeStream(false);
  const fallbackResult = await egg.play({ stdin: pipeIn, stdout: pipeOut });
  assert.deepEqual(fallbackResult, { animated: false, reason: 'non-tty' });
  assert.ok(pipeOut.output.includes('cat status.log'));
  assert.ok(pipeOut.output.includes('99% Succeed'));
  assert.ok(pipeOut.output.includes(egg.ERROR_MEMORY));

  const stdin = new FakeStream(true);
  const stdout = new FakeStream(true);
  const rl = new EventEmitter();
  rl.line = 'unfinished input';
  rl.cursor = rl.line.length;
  rl.resume = () => { rl.wasResumed = true; };
  rl.pause = () => { rl.wasPaused = true; };
  let activeStop = null;
  const animatedResult = await egg.play({
    stdin,
    stdout,
    readlineInterface: rl,
    intervalMs: 500,
    durationMs: 80,
    onActiveChange: (stop) => { activeStop = stop; },
  });
  assert.deepEqual(animatedResult, { animated: true, reason: 'completed' });
  assert.equal(activeStop, null);
  assert.equal(rl.line, '');
  assert.equal(rl.cursor, 0);
  assert.equal(rl.wasResumed, true);
  assert.equal(rl.wasPaused, true);
  assert.ok(stdout.output.includes('\u001b[?1049h'), 'must enter alternate screen');
  assert.ok(stdout.output.includes('\u001b[?1049l'), 'must restore alternate screen');
  assert.ok(stdout.output.includes('\u001b[?25h'), 'must restore cursor');
};
