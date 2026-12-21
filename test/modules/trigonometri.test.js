'use strict';
const { assert, near } = require('../util');
const R = require('../../core/router');
const E = require('../../core/evaluator');
const T = require('../../modules/trigonometri');
module.exports = () => {
  const c = E.createContext({ registry: R.loadModules() });
  near(E.execute('sin 30', c).final.result, 0.5, 1e-10);
  near(E.execute('cos 60', c).final.result, 0.5, 1e-10);
  near(E.execute('tan 45', c).final.result, 1, 1e-10);
  near(E.execute('asin 0.5', c).final.result, 30, 1e-10);
  near(E.execute('acos 0.5', c).final.result, 60, 1e-10);
  near(E.execute('atan 1', c).final.result, 45, 1e-10);
  near(E.execute('sin 1 rad', c).final.result, Math.sin(1), 1e-10);
  assert.throws(() => E.execute('tan 90', c), /tidak terdefinisi/i);
  assert.throws(() => E.execute('asin 2', c), /domain/i);

  const special = E.execute('sin 210', c).final;
  assert.ok(special.notes.some(note => note.includes('−1/2') || note.includes('-1/2')));
  assert.equal(T.exactSpecialValue('cos', 60), '1/2');
  assert.equal(T.exactSpecialValue('tan', 90), null);
  assert.equal(T.exactSpecialValue('cot', 60), '√3/3');
  assert.equal(T.exactSpecialValue('sec', 60), '2');
  assert.equal(T.exactSpecialValue('csc', 60), '2√3/3');
  assert.equal(E.execute('eksak trig sin 210', c).final.result, '-1/2');
  assert.equal(E.execute('exact trig sec 60 degrees', c).final.result, '2');

  assert.equal(E.execute('identitas sin^2(x) + cos^2(x)', c).final.result, 1);
  assert.equal(E.execute('sederhanakan identitas 1+tan^2x=sec^2x', c).final.result, 1);
  assert.equal(E.execute('buktikan identitas 1+cot^2x=csc^2x', c).final.result, 1);
  assert.equal(E.execute('1 + tan^2(x) = sec^2(x)', c).final.result, 1);
  assert.equal(E.execute('buktikan identitas sin(x+y)=sin(x)*cos(y)+cos(x)*sin(y)', c).final.result, 1);
  assert.equal(E.execute('buktikan identitas cos(2*x)=cos(x)^2-sin(x)^2', c).final.result, 1);
  assert.equal(E.execute('buktikan identitas tan(x)=sin(x)/cos(x)', c).final.result, 1);
  assert.throws(() => E.execute('buktikan identitas sin(x)^2+cos(x)^2=2', c), /belum dapat dibuktikan/i);
  assert.throws(() => E.execute('buktikan identitas sin(x)=cos(x)', c), /belum dapat dibuktikan/i);

  const sine = E.execute('sin x = 0.5', c).final;
  assert.deepEqual(sine.result.map(value => Math.round(value)), [30, 150]);
  const cosine = E.execute('cos(x)=0.5', c).final;
  assert.deepEqual(cosine.result.map(value => Math.round(value)), [60, 300]);
  const tangent = E.execute('tan x = 1', c).final;
  assert.deepEqual(tangent.result.map(value => Math.round(value)), [45, 225]);
  assert.throws(() => E.execute('sin x = 2', c), /di luar/i);
};
