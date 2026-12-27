'use strict';
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const M = require('../../core/engines/matrix');
const { createZCalc } = require('../../lib');

module.exports = async () => {
const close = (a, b, t = 1e-10) => assert.ok(Math.abs(a - b) <= t, `${a} != ${b}`);
const A = [[3, 0], [4, 5]];
const { U, S, V } = M.svd(A);
close(S[0], Math.sqrt(45)); close(S[1], Math.sqrt(5));
A.forEach((row, i) => row.forEach((v, j) => close(S.reduce((s, sv, k) => s + U[i][k] * sv * V[j][k], 0), v)));
assert.strictEqual(M.svd([[1, 2], [2, 4]]).rank, 1);
assert.strictEqual(M.svd([[1, 2, 3]]).rank, 1);

const api = createZCalc();
close(api.measure('(10±0.1)+(5±0.2)').uncertainty, Math.hypot(0.1, 0.2));
close(api.leastSquares([[1, 1], [1, 2], [1, 3]], [1, 2, 3]).solution[1], 1);
assert.ok(api.certificate('2+3').verification.status);
assert.match(api.execute('ukur (10±0.1)*(5±0.2)').result.formatted, /50 ± 2\.06/);
assert.strictEqual(api.execute('elektronika resistor seri 0.1 ohm 0.2 ohm').result.value, 0.3);
assert.strictEqual(api.measure('x=10±0.1; x-x').uncertainty, 0);
close(api.measure('x=10±0.1; x*x').uncertainty, 2);
close(api.execute('ukur x=10±0.1; x+x').result.value, 20);
api.close();

const cli = path.join(__dirname, '../../cli.js');
const piped = execFileSync(process.execPath, [cli], { input: 'inv [[1,1],[1,1.000000001]]\n', encoding: 'utf8' });
assert.match(piped, /Peringatan/);
};
