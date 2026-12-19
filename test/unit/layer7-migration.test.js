'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pkg = require('../../package.json');

module.exports = () => {
  const root = path.resolve(__dirname, '../..');
  assert.equal(fs.existsSync(path.join(root, 'adapters')), false, 'legacy root adapters directory must be removed');
  assert.equal(fs.existsSync(path.join(root, 'integrations')), false, 'legacy root integrations directory must be removed');
  assert.equal(fs.existsSync(path.join(root, 'layer7', 'adapters', 'index.js')), true);
  assert.equal(fs.existsSync(path.join(root, 'layer7', 'integrations', 'index.js')), true);
  assert.equal(pkg.exports['./adapters'], undefined, 'legacy adapter subpath must not remain exported');
  assert.equal(pkg.exports['./integrations/llm'], undefined, 'legacy LLM subpath must not remain exported');
  assert.equal(pkg.exports['./layer7/adapters'].require, './layer7/adapters/index.js');
  assert.equal(pkg.exports['./layer7/integrations'].require, './layer7/integrations/index.js');
  assert.equal(pkg.files.includes('layer7/'), true, 'Layer 07 must be included in the published package');
};
