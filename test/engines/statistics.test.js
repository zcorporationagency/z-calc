'use strict';
const { assert, near } = require('../util');
const S = require('../../core/engines/statistics');
module.exports = () => {
  near(S.mean([1, 2, 3, 4]), 2.5);
  near(S.mean([Number.MAX_VALUE, Number.MAX_VALUE]), Number.MAX_VALUE);
  near(S.median([-Number.MAX_VALUE, Number.MAX_VALUE]), 0);
  assert.throws(() => S.variance([-Number.MAX_VALUE, Number.MAX_VALUE]));
  near(S.median([4, 1, 3, 2]), 2.5);
  near(S.variance([1, 2, 3]), 2 / 3);
  near(S.correlation([1, 2, 3], [2, 4, 6]), 1);
  near(S.covariance([1, 2, 3], [30, 10, 20]), -10 / 3);
  const regression = S.regression([1, 2, 3], [2, 4, 6]);
  near(regression.slope, 2); near(regression.intercept, 0); near(regression.rSquared, 1);
  const t = S.oneSampleTTest([2, 3, 4], 2);
  near(t.t, Math.sqrt(3)); near(t.pValue, 0.2254033307585166, 1e-7);
};
