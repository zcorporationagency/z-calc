'use strict';

const { assert } = require('../util');
const { spawnSync } = require('child_process');
const path = require('path');
const cli = path.join(__dirname, '../../index.js');

module.exports = () => {
  const cliHelp = spawnSync(process.execPath, [cli, '--help'], { encoding: 'utf8', timeout: 3000 });
  assert.equal(cliHelp.status, 0, cliHelp.stderr);
  assert.match(cliHelp.stdout, new RegExp(`Z-CALC V\\.${require('../../package.json').version.replaceAll('.', '\\.')}`));
  assert.match(cliHelp.stdout, /Ketik \"help\" di dalam program/);
  assert.match(cliHelp.stdout, /Ctrl\+C untuk kembali ke prompt/);
};
