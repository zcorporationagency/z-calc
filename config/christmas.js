'use strict';
/** Dekorasi tema christmas: topi sinterklas di banner, boneka salju, dan salju di ujung panel. */
const RED = '#E8394A', SNOW = '#F4FAFF', ICE = '#A9D4F5', ORANGE = '#FF9F40', BROWN = '#B08660';
const MIN_DECOR_WIDTH = 60;

/** Boneka salju 4 baris, tiap baris selebar 7 kolom. Setiap potongan = [warna, teks]. */
function snowman(unicode = true) {
  const [eye, nose] = unicode ? ['•', '>'] : ['o', '>'];
  return [
    [[SNOW, ' _===_ ']],
    [[SNOW, ` (${eye}`], [ORANGE, nose], [SNOW, `${eye}) `]],
    [[BROWN, '\\'], [SNOW, '( '], [RED, ':'], [SNOW, ' )'], [BROWN, '/']],
    [[SNOW, '(  :  )']],
  ];
}
const snowEdge = (unicode = true) => (unicode ? { left: '▓▒░', right: '░▒▓' } : { left: '#=:', right: ':=#' });
const paintParts = (ui, parts) => parts.map(([color, text]) => ui.paint(color, text)).join('');

/** Banner digeser 4 kolom, topi menempel di sudut kiri atas huruf Z. */
function banner(ui, rows, colors) {
  const u = ui.unicode, out = rows.map((r) => `    ${r}`);
  const red = (t) => ui.paint(RED, t), white = (t) => ui.paint(SNOW, t);
  if (!u) return [red('       /\\'), red('      /##\\'), white('     (::::)o'), ...out.map((row, n) => ui.paint(colors[n], row))];
  const top = [red('      ▄▄██▄▄'), red('   ▄█████████▄')];
  const lead = ['', ' ▟█▙  ', ' ▜█▛    '];
  const painted = out.map((row, i) => {
    if (i === 0) return '  ' + red('██') + white('▓▓▓▓▓▓▓▓') + ui.paint(colors[0], row.slice(12));
    return lead[i] ? white(lead[i]) + ui.paint(colors[i], row.slice(lead[i].length)) : ui.paint(colors[i], row);
  });
  return [...top, ...painted];
}

module.exports = { RED, SNOW, ICE, ORANGE, MIN_DECOR_WIDTH, snowman, snowEdge, paintParts, banner };
