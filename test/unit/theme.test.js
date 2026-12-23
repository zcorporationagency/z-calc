'use strict';
const { assert } = require('../util');
const { createUI, THEMES } = require('../../config/terminal-theme');

module.exports = () => {
  const ui = createUI({ level: 0, unicode: true, theme: 'neon' });
  const expectedThemes = ['neon', 'mono', 'matrix', 'sunset', 'halloween', 'christmas'];

  for (const name of expectedThemes) {
    assert.ok(THEMES[name], `Tema ${name} harus tersedia`);
    assert.ok(ui.setTheme(name), `Tema ${name} harus dapat dipilih`);
    const subtitle = ui.sub()[1];
    assert.match(subtitle, new RegExp(`Z-CALC \u2022 ${name}`));
    assert.doesNotMatch(subtitle, /Offline Math Engine|V\.4\.3\.1|π>/);
  }
  ui.setTheme('christmas');
  assert.equal(ui.banner().length, 8, 'Banner christmas = 2 baris topi + 6 baris huruf');
  assert.match(ui.banner()[2], /^  ██▓+█╗/);
  const ascii = createUI({ level: 0, unicode: false, theme: 'christmas' });
  assert.ok(ascii.banner().every((row) => /^[\x20-\x7e]*$/.test(row)), 'Banner ASCII tanpa Unicode');
  const { renderDashboardScreen } = require('../../dashboard/tui/renderer');
  const screen = (width) => renderDashboardScreen({ width, height: 30, model: { title: 'OVERVIEW', rows: [] }, color: false, theme: 'christmas' });
  assert.match(screen(78), /\(•>•\)/);
  assert.ok(!screen(50).includes('(•>•)'), 'Layar sempit: boneka salju disembunyikan');
  assert.ok(screen(78).split('\n').every((row) => [...row].length <= 78));
  assert.ok(ui.setTheme('helloween'), 'Alias Helloween harus mengarah ke tema Halloween');
  assert.match(ui.sub()[1], /Z-CALC \u2022 halloween/);
};
