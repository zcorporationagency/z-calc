'use strict';
/** Dekorasi tema halloween: Jack-o'-Lantern, sedikit kelelawar, dan sudut oranye-ungu. */
const PUMPKIN_ORANGE = '#FF8A00', PURPLE = '#9B4DFF', VINE_GREEN = '#B8FF3B';
const MIN_DECOR_WIDTH = 60;

/** Labu 4 baris, tiap baris selebar 7 kolom. Setiap potongan = [warna, teks]. */
function pumpkin(unicode = true) {
  const eye = unicode ? '▴' : '^';
  return [
    [[VINE_GREEN, '   )   ']],
    [[PUMPKIN_ORANGE, ' .-^-. ']],
    [[PUMPKIN_ORANGE, `( ${eye} ${eye} )`]],
    [[PUMPKIN_ORANGE, ' \\vvv/ ']],
  ];
}
const pumpkinEdge = (unicode = true) => (unicode ? { left: '▓▒░', right: '░▒▓' } : { left: '#=:', right: ':=#' });
const paintParts = (ui, parts) => parts.map(([color, text]) => ui.paint(color, text)).join('');

module.exports = { PUMPKIN_ORANGE, PURPLE, VINE_GREEN, MIN_DECOR_WIDTH, pumpkin, pumpkinEdge, paintParts };
