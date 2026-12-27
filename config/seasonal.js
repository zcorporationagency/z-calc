'use strict';
/** Satu kontrak untuk tema musiman; tema lain tidak mendapat dekorasi. */
const christmas = require('./christmas');
const halloween = require('./halloween');

const SEASONS = Object.freeze({
  christmas: {
    title: 'Z-CALC // CHRISTMAS', figure: christmas.snowman, edge: christmas.snowEdge,
    line: christmas.ICE, frame: 'primary', corner: christmas.SNOW, sky: { 2: '*', 9: '.' }, period: 14, crown: ' _===_ ',
  },
  halloween: {
    title: 'Z-CALC // HALLOWEEN', figure: halloween.pumpkin, edge: halloween.pumpkinEdge,
    line: halloween.PURPLE, frame: halloween.PURPLE, corner: halloween.PUMPKIN_ORANGE, sky: { 2: '^v^' }, period: 28, crown: null,
  },
});

/** Data dekorasi untuk tema, atau null. */
const get = (theme) => (Object.prototype.hasOwnProperty.call(SEASONS, theme) ? SEASONS[theme] : null);

module.exports = { get, MIN_DECOR_WIDTH: christmas.MIN_DECOR_WIDTH };
