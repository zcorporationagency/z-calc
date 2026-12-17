'use strict';
const { assert } = require('../util');
const { createUI, THEMES } = require('../../config/terminal-theme');

module.exports = () => {
  const ui = createUI({ level: 0, unicode: true, theme: 'neon' });
  const expectedThemes = ['neon', 'mono', 'matrix', 'sunset', 'halloween'];

  for (const name of expectedThemes) {
    assert.ok(THEMES[name], `Tema ${name} harus tersedia`);
    assert.ok(ui.setTheme(name), `Tema ${name} harus dapat dipilih`);
    const subtitle = ui.sub()[1];
    assert.match(subtitle, new RegExp(`Z-CALC \u2022 ${name}`));
    assert.doesNotMatch(subtitle, /Offline Math Engine|V\.4\.3\.1|π>/);
  }
  assert.ok(ui.setTheme('helloween'), 'Alias Helloween harus mengarah ke tema Halloween');
  assert.match(ui.sub()[1], /Z-CALC \u2022 halloween/);
};
