'use strict';
const { assert } = require('../util');
const { renderDashboardScreen } = require('../../dashboard/tui/renderer');

const screen = (theme, width, unicode = true) => renderDashboardScreen({ width, height: 30, model: { title: 'OVERVIEW', rows: [] }, color: false, theme, unicode });
const hasPumpkin = text => text.includes('\\vvv/') || text.includes('.-^-.');

module.exports = () => {
  for (const width of [60, 80, 120]) {
    const out = screen('halloween', width);
    assert.ok(hasPumpkin(out), `labu hilang di lebar ${width}`);
    assert.ok(out.split('\n').every(line => [...line].length <= width), 'baris melebihi lebar');
  }
  assert.ok(!hasPumpkin(screen('halloween', 50)), 'terminal sempit tanpa labu');
  for (const theme of ['neon', 'mono', 'matrix', 'sunset', 'christmas']) assert.ok(!hasPumpkin(screen(theme, 100)), theme);
  assert.ok(!screen('halloween', 100).includes('_===_'));
  assert.ok(screen('christmas', 100).includes('_===_'));
  assert.ok(/^[\x00-\x7f]*$/.test(require('../../config/halloween').pumpkin(false).flat().map(p => p[1]).join('')));
};
