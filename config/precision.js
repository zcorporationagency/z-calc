'use strict';
module.exports = { decimalPlaces: 30, significantDigits: 15, tolerance: 1e-12, maxIterations: 10000, get(options = {}) { return { decimalPlaces: options.decimalPlaces ?? this.decimalPlaces, significantDigits: options.significantDigits ?? this.significantDigits, tolerance: options.tolerance ?? this.tolerance, maxIterations: options.maxIterations ?? this.maxIterations }; } };
