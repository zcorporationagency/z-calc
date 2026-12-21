# Z-CALC 7.4.0 — Phase 6 Batch CLI Contract

**Status:** Phase 6 implementation documentation for the local `7.4.0` release candidate. Official publication and Git tagging are separate repository operations.

## 1. Scope

Phase 6 extends the existing batch CLI without replacing the parser, solver pipeline, or safe output writer. Supported input sources are a regular file (`-f <path>`) and stdin (pipe/redirection). Processing remains sequential and uses the existing calculator pipeline instance.

## 2. Input parsing

- Plain input: one non-empty, non-comment line per question.
- Numbered input: `1. question` or `1) question`; non-empty continuation lines are appended to the latest numbered item.
- CRLF, empty lines, comments beginning with `#`, and files without a trailing newline remain supported.
- Decimal expressions such as `1.5 + 2.5` are not interpreted as question numbers.

## 3. Bounds

The primary batch CLI and the `solve -f` file command share the configured limits from `config/limits.js`:

| Limit | Default | Enforcement |
|---|---:|---|
| `maxFileBytes` | 2,097,152 bytes | File metadata pre-check plus streaming byte counter; also applies to stdin. |
| `maxBatchQuestions` | 10,000 items | Applied in the parser before the next item is materialized and before any solver call. Exceeding it rejects the complete batch. |
| `inputLength` | 4,096 characters | Applied per question. An overlong item becomes an item-level error; subsequent items still execute. |

The stream is read in bounded chunks, and the size is checked during the read to protect against a file that grows after the initial stat. `runBatch()` also accepts explicit `maxQuestions` and `maxQuestionLength` options for library callers.

## 4. Output formats

Default output is `txt`; the legacy `question => result` stdout contract is retained. The following formats apply to file and stdin sources:

```bash
node index.js -f questions.txt --format txt
node index.js -f questions.txt --format json -o results.json
node index.js -f questions.txt --format csv -o results.csv
cat questions.txt | node index.js --format json
```

### JSON schema version 1

Top-level keys:

- `schemaVersion`: integer `1`.
- `source`: input basename or `stdin`.
- `summary`: `{ total, succeeded, failed }`.
- `metrics`: `{ durationMs, questionsPerSecond }` measured for per-item processing after parsing (solver plus result formatting; it excludes input reading and report serialization).
- `results`: per-question records with `number`, `input`, `status`, and either `result` or `error: { code, message }`, plus `steps`.

Result values are display strings, not machine-typed numeric values; this preserves units, exact formatting, and localized presentation. Consumers requiring typed values should use the public programmatic API rather than parse a display string.

### CSV

Header:

```text
number,input,status,result,error_code,error_message,steps
```

Cells follow RFC-style quoting: commas, quotes, CR, or LF trigger quoting and embedded quotes are doubled. Text cells beginning with spreadsheet formula characters (`=`, `+`, `-`, `@`, or control/space prefixes) receive a leading apostrophe to reduce formula-injection risk when opened in office software. `steps` is a JSON-encoded array in one cell when requested.

### TXT

Without `-o`, stdout retains the existing line-by-line display. With `-o`, a complete human-readable report with question text, answer/error, optional steps, and final totals is written.

## 5. Recovery and error contract

A question failure is recorded and the next question is still processed. Error codes are preserved when they are safe stable identifiers; otherwise `CALCULATION_ERROR` is used. An overlong item uses `BATCH_QUESTION_TOO_LONG`.

Whole-batch input rejection happens before solver work and uses `BATCH_INPUT_TOO_LARGE`, `BATCH_QUESTION_LIMIT`, or `BATCH_INPUT_NOT_FILE`.

CLI exit codes:

| Exit code | Meaning |
|---:|---|
| `0` | All items succeeded (including an empty/comment-only batch). |
| `1` | One or more individual questions failed; successful questions are still returned. |
| `2` | Invalid CLI option/format, input read or whole-batch limit failure, or output write failure. |

Output files continue to use temporary-file creation, fsync, and atomic rename. The interactive/one-shot `solve -f` alias uses the same bounded file reader and atomic TXT report writer. Writing to the input file itself is prohibited, including resolved symlink and hard-link aliases.

## 6. Performance and state

The CLI reads input with bounded streaming and solves items sequentially to preserve deterministic ordering and the existing stateful pipeline semantics. JSON metrics expose observed elapsed time and throughput. These measurements are diagnostic, machine-dependent values, not performance guarantees. Batch processing does not create independent calculator sessions per item.

## 7. Verification

Phase 6 regression coverage includes stdin/file reads, exact/over byte limits, item-count rejection before solver execution, per-question character limits, recovery after failure, JSON/CSV serialization, exit-code semantics, atomic output, and input/output path safety. See the Phase 6 completion report for the full test and benchmark results.
