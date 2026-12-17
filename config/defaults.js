'use strict';
const precision = require('./precision');
const limits = require('./limits');
const features = require('./features');
const packageMeta = require('../package.json');
module.exports = Object.freeze({
  app: { name: 'Z-CALC', version: packageMeta.version },
  precision: { decimalPlaces: precision.decimalPlaces, significantDigits: precision.significantDigits, tolerance: precision.tolerance, maxIterations: precision.maxIterations },
  limits,
  runtime: { dataDir: null, color: true, unicode: true, animation: true },
  features,
  theme: 'neon'
});
