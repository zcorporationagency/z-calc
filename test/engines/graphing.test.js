'use strict';
const { assert, near } = require('../util');
const G = require('../../core/engines/graphing');
module.exports = () => {
  const plot = G.plot('x^2', { width: 31, height: 11 });
  assert.ok(plot.ascii.includes('*'));
  assert.equal(plot.samples[0].length, 31);

  const parabola = G.analyze('x^2 - 4', { domain: { min: -5, max: 5 }, count: 201 });
  assert.equal(parabola.roots.length, 2);
  near(parabola.roots[0].x, -2, 1e-7);
  near(parabola.roots[1].x, 2, 1e-7);
  assert.equal(parabola.analytic.kind, 'polynomial');
  assert.equal(parabola.method, 'exact-rational-sturm-polynomial-analysis');
  assert.ok(parabola.roots.every(root => root.interval && Number.isFinite(root.interval.lower) && Number.isFinite(root.interval.upper)));
  assert.equal(parabola.globalRange.min, -4);
  assert.equal(parabola.globalRange.boundedBelow, true);

  const irrationalRoot = G.analyze('x^2 - 2', { domain: { min: 0, max: 2 }, count: 100 });
  assert.equal(irrationalRoot.roots.length, 1);
  near(irrationalRoot.roots[0].x, Math.sqrt(2), 1e-8);
  assert.equal(irrationalRoot.monotonicIntervals.length, 1, 'monotonic intervals are clipped to requested x-domain');
  assert.equal(irrationalRoot.monotonicIntervals[0].min, 0);
  assert.equal(irrationalRoot.monotonicIntervals[0].max, 2);

  const tangentRoot = G.analyze('x^2', { domain: { min: -2, max: 2 }, count: 201 });
  assert.equal(tangentRoot.roots.length, 1, 'sampled exact zero should retain an even-multiplicity root');
  near(tangentRoot.roots[0].x, 0);
  assert.equal(tangentRoot.extrema[0].type, 'minimum');
  near(tangentRoot.extrema[0].x, 0);

  const crossings = G.intersections('x', '-x', { domain: { min: -2, max: 2 }, count: 201 });
  assert.equal(crossings.intersections.length, 1);
  near(crossings.intersections[0].x, 0);
  near(crossings.intersections[0].y, 0);

  const reciprocal = G.analyze('1/x', { domain: { min: -2, max: 2 }, count: 201 });
  assert.equal(reciprocal.validIntervals.length, 2, 'undefined sample at x=0 splits observed intervals');
  const pole = G.analyze('1/(x-0.01)', { domain: { min: -1, max: 1 }, count: 200 });
  assert.equal(pole.roots.length, 0, 'a sign change across a pole must not be reported as a root');
  assert.ok(G.sample('x + 0.1', { min: 0, max: 1 }, 3).every(point => Number.isFinite(point.y)));
  assert.throws(() => G.sample('x', { min: 2, max: 2 }, 10), /domain/i);
  assert.throws(() => G.sample('x', { min: 0, max: 1 }, 1000), /jumlah sampel/i);
  assert.throws(() => G.sample('x', { min: -1e308, max: 1e308 }, 10), /domain/i);
  assert.throws(() => G.plot('x', { width: Infinity }), /finite/i);
  assert.throws(() => G.plot([], {}), /sedikitnya satu/i);

  const cubic = G.analyze('x^3 - 6*x^2 + 11*x - 6', { domain: { min: 0, max: 4 }, count: 101 });
  assert.deepEqual(cubic.roots.map(root => Math.round(root.x)), [1, 2, 3]);
  assert.equal(cubic.analytic.degree, 3);
  assert.equal(cubic.criticalPoints.filter(point => point.type === 'maximum').length, 1);
  assert.equal(cubic.criticalPoints.filter(point => point.type === 'minimum').length, 1);
  assert.equal(cubic.inflectionPoints.length, 1);
  assert.equal(cubic.monotonicIntervals.length, 3);

  const quartic = G.analyze('x^4 - 5*x^2 + 4', { domain: { min: -3, max: 3 }, count: 121 });
  assert.equal(quartic.roots.length, 4);
  near(quartic.globalRange.min, -2.25, 1e-7);

  const sine = G.analyze('sin(x)', { domain: { min: -4, max: 4 }, count: 201 });
  assert.equal(sine.analytic.kind, 'general-expression');
  assert.equal(sine.analytic.symbolicDerivativeAvailable, true);
  assert.ok(sine.criticalPoints.length >= 2);
};
