'use strict';

const { assert } = require('../util');
const { parseItems, parseLines, runBatch, formatBatchOutput, BatchInputError } = require('../../core/batch');

module.exports = () => {
  // A single numbered question must enter numbered mode and lose its prefix.
  assert.deepEqual(parseItems('1. Hitung 2 + 3.'), [
    { no: '1', text: 'Hitung 2 + 3.' },
  ]);
  assert.deepEqual(parseItems('1) Hitung 2 + 3.'), [
    { no: '1', text: 'Hitung 2 + 3.' },
  ]);

  // Continuation lines belong to the only numbered question, not new items.
  assert.deepEqual(parseItems([
    '1. Hitung luas persegi panjang dengan panjang 12 cm dan',
    '   lebar 5 cm.',
  ].join('\n')), [
    { no: '1', text: 'Hitung luas persegi panjang dengan panjang 12 cm dan lebar 5 cm.' },
  ]);

  // CRLF, blank lines, comments, and a missing trailing newline are supported.
  assert.deepEqual(parseItems([
    '# daftar soal',
    '',
    '1. Hitung 2 + 3',
    '   lalu kalikan hasilnya dengan 2.',
    '# catatan yang tidak boleh menjadi bagian soal',
    '',
    '2) Hitung 9 - 4',
  ].join('\r\n')), [
    { no: '1', text: 'Hitung 2 + 3 lalu kalikan hasilnya dengan 2.' },
    { no: '2', text: 'Hitung 9 - 4' },
  ]);

  // Decimal notation must not be mistaken for a numbered question.
  assert.deepEqual(parseItems('1.5 + 2.5\n3.25 * 2'), [
    { no: null, text: '1.5 + 2.5' },
    { no: null, text: '3.25 * 2' },
  ]);

  // Existing plain mode remains one non-empty, non-comment line per question.
  assert.deepEqual(parseItems('# abaikan\n2+3\n\n4*5'), [
    { no: null, text: '2+3' },
    { no: null, text: '4*5' },
  ]);
  assert.deepEqual(parseLines('1. Hitung 2 + 3.'), ['Hitung 2 + 3.']);
  const manyContinuations = parseItems(`1. awal\n${Array.from({ length: 5000 }, () => 'lanjutan').join('\n')}`);
  assert.equal(manyContinuations.length, 1);
  assert.equal(manyContinuations[0].text.split(' ').length, 5001);
};

  // Per-question failures do not stop subsequent work and retain a stable code.
  let executed = 0;
  const fakePipeline = {
    execute(input) {
      executed++;
      if (input === 'boom') throw Object.assign(new Error('simulated failure'), { code: 'SIMULATED_FAILURE' });
      return { final: { result: input === '2+3' ? 5 : 9 } };
    },
  };
  const batchResult = runBatch('1. 2+3\n2. boom\n3. 4+5', fakePipeline);
  assert.equal(batchResult.total, 3);
  assert.equal(batchResult.failed, 1);
  assert.equal(executed, 3);
  assert.equal(batchResult.entries[1].errorCode, 'SIMULATED_FAILURE');
  assert.equal(batchResult.entries[2].result, '9', 'processing resumes after one question fails');
  const longInteger = '9'.repeat(120);
  const longBatch = runBatch('100!', { execute() { return { final: { result: longInteger } }; } });
  assert.match(longBatch.lines[0], /…[0-9]{12} \(120 digit\)/, 'batch display should compact long integer output');
  assert.equal(longBatch.entries[0].result, longInteger, 'structured batch result must retain every digit');
  const longBatchFull = runBatch('100!', { execute() { return { final: { result: longInteger } }; } }, { fullOutput: true });
  assert.ok(longBatchFull.lines[0].includes(longInteger), '--full should preserve long batch output');
  assert.ok(formatBatchOutput(longBatch, 'json').includes(longInteger), 'JSON output must retain full machine-readable values');
  assert.ok(formatBatchOutput(longBatch, 'txt', { report: true }).includes('…'), 'text report should compact long integers by default');
  assert.ok(formatBatchOutput(longBatch, 'txt', { report: true, fullOutput: true }).includes(longInteger), 'full text report should preserve every digit');
  assert.ok(Number.isFinite(batchResult.metrics.durationMs));
  assert.ok(Number.isFinite(batchResult.metrics.questionsPerSecond));

  // The question-count guard runs before the first solver call.
  let guardedExecutions = 0;
  assert.throws(() => runBatch('2+3\n4+5', { execute() { guardedExecutions++; return { final: { result: 1 } }; } }, { maxQuestions: 1 }),
    (error) => error instanceof BatchInputError && error.code === 'BATCH_QUESTION_LIMIT');
  assert.equal(guardedExecutions, 0);

  // Overlong questions become per-item errors while later questions continue.
  const lengthResult = runBatch('abcde\nf', { execute(input) { return { final: { result: input.length } }; } }, { maxQuestionLength: 3 });
  assert.equal(lengthResult.failed, 1);
  assert.equal(lengthResult.entries[0].errorCode, 'BATCH_QUESTION_TOO_LONG');
  assert.equal(lengthResult.entries[1].result, '1');

  // JSON and CSV outputs expose stable machine-readable per-question records.
  const json = JSON.parse(formatBatchOutput(batchResult, 'json', { source: 'stdin' }));
  assert.equal(json.schemaVersion, 1);
  assert.deepEqual(json.summary, { total: 3, succeeded: 2, failed: 1 });
  assert.equal(json.results[1].error.code, 'SIMULATED_FAILURE');
  assert.match(formatBatchOutput(batchResult, 'csv'), /^number,input,status,result,error_code,error_message,steps\r\n/);
  assert.match(formatBatchOutput(batchResult, 'txt'), /2\. boom => GALAT:/);
  assert.throws(() => formatBatchOutput(batchResult, 'xml'), /tidak didukung/);
  const csvQuoted = formatBatchOutput(runBatch('label, \"quoted\"', {
    execute() { return { final: { result: 1 } }; },
  }), 'csv');
  assert.match(csvQuoted, /\"label, \"\"quoted\"\"\"/);
  const csvFormulaSafe = formatBatchOutput(runBatch('=HYPERLINK(\"https://example.invalid\")', {
    execute() { return { final: { result: 1 } }; },
  }), 'csv');
  assert.match(csvFormulaSafe, /'=HYPERLINK/);

  // A larger deterministic workload exercises sequential throughput and item accounting.
  const workload = Array.from({ length: 2500 }, () => '2+3').join('\n');
  const performanceBatch = runBatch(workload, { execute() { return { final: { result: 5 } }; } }, { maxQuestions: 2500 });
  assert.equal(performanceBatch.total, 2500);
  assert.equal(performanceBatch.failed, 0);
  assert.equal(performanceBatch.entries.length, 2500);
  assert.ok(performanceBatch.metrics.questionsPerSecond > 0);

