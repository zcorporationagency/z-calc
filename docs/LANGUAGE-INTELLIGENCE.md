# Z-CALC 7.4.0 — NLP & Language Intelligence

**Status:** current reference for the documented language-intelligence capabilities in Z-CALC 7.4.0.  
**Source:** Z-CALC 7.4.0 local release candidate.  
**Runtime validated:** Node.js 22.16.0.  
**Package version:** `7.4.0` local release candidate; official publication is a separate repository operation.

## 1. Scope delivered

The language-intelligence layer adds a deterministic, local-first bilingual classification layer in front of the existing routers and solvers. It does not replace the calculation engine, introduce network access, or add a runtime NLP dependency.

### 1.1 Reviewed module-intent catalogue

`language/data/module_intents.json` contains 21 reviewed categories with Indonesian and English phrases. Each entry references a real local solver module and contains a display label. `language/data.js` strictly validates:

- semantic version and root shape;
- known properties only;
- allowed domains and canonical category keys;
- module identifier format and existence of the referenced `modules/<name>.js` file;
- Indonesian and English phrase arrays, size limits, and duplicate phrases;
- immutable data exposure through the loader.

The 21 categories are arithmetic, number theory, powers/roots, algebra, symbolic mathematics, logarithms, matrices, calculus, trigonometry, graphing, discrete mathematics, geometry, conversion, date/time, tables, statistics, probability, physics, electronics, finance, and word problems.

**Important distinction:** the catalogue classifies topic families; it does not automatically create a new semantic slot extractor or solver handler for every category. The declarative semantic-tool registry remains limited to its four independently implemented and schema-validated topic handlers: projectile motion, kinetic energy, KCL, and KVL. Other requests continue through existing deterministic module routing and solver contracts. A category label is not proof that arbitrary prose can be executed.

### 1.2 Intent recognition and confidence metadata

`reasoning/intent.js` now:

- matches reviewed topic phrases and the 21 module-intent categories;
- keeps a compatibility layer for legacy topic cues;
- ranks overlapping legacy cues by phrase specificity and domain-specific evidence;
- returns candidate categories and matched signals;
- detects competing explicit catalogue intents and requests clarification rather than selecting one by array order;
- supports `contextIntent` to resolve an already identified candidate when a calling application has legitimate context;
- returns `unknown` for unsupported natural-language requests instead of inventing a domain.

Every classification confidence is marked with `confidenceType: "heuristic-not-calibrated"`. Scores are ranking heuristics, not statistically calibrated probabilities and should not be interpreted as such.

### 1.3 Typing-error tolerance

Two complementary mechanisms are used:

1. Reviewed token-level Indonesian and English typing dictionaries (`typing_variants.id.json` and `typing_variants.en.json`).
2. Conservative fuzzy phrase matching that accepts at most one single-character edit or adjacent transposition in one token of a phrase. Fuzzy matching is restricted to words of at least six characters.

Corrections are surfaced as `{ from, to }` metadata. Detection normalization operates on a separate copy of the input; it does not mutate or silently rewrite the string passed to the solver. Numeric tokens, operators, variables, and negation terms remain unchanged by the reviewed dictionary.

### 1.4 Ambiguity and contextual interpretation

The pipeline asks for clarification only when at least two independently reviewed module-catalogue phrases identify competing categories within the configured score margin. Broad legacy tokens such as `area`, `mean`, and `current` do not independently create an ambiguity because they may be parameters or context inside another domain problem.

A caller may pass `contextIntent` to select one of the detected candidates. Context does not synthesize missing quantities, units, or mathematical assumptions.

### 1.5 NLP benchmark

The separate dataset the curated NLP intent dataset under `bench/nlp/` is consumed by `npm run bench:nlp`. It is deliberately kept outside `bench/dataset/`, because that directory is reserved for executable calculation benchmark records.

Current curated benchmark:

| Metric | Result |
|---|---:|
| Single-intent classification | 42/42 (100%) |
| Explicit ambiguity | 4/4 |
| Out-of-scope / unknown | 4/4 |
| Reviewed typo recovery | 5/5 |

The benchmark has two single-intent examples per category across the two languages. These results measure the curated regression set only; they are not evidence of 100% accuracy on arbitrary real-world language.

Run:

```bash
npm run bench:nlp
```

## 2. Final validation

All results below were run against the working tree on Node.js 22.16.0:

| Check | Result |
|---|---:|
| `npm test` | 108 passed, 0 failed (single process) |
| `npm run bench:nlp` | 42/42 intents, 4/4 ambiguous, 4/4 unknown, 5/5 typo recoveries |
| Golden regression | 141/141 |
| Syntax validation | 255/255 JavaScript files |
| Calculation dataset validation | 16,128 records, 1,515 patterns, schema valid |
| Quick calculation benchmark | 2,357/2,357 |
| Cross-route regression | 72/72 |
| Package consumer smoke | 254 files; CommonJS, ESM, adapters, LLM bridge, CLI pass |
| Performance audit | 16/16 scenarios VERIFIED; latency is observational only |
| npm package dry run | `language/data/module_intents.json` included in package contents |

`npm run quality:check` passed its carried-forward math correctness, syntax, dataset, quick benchmark, and performance sub-gates. Its final release-safety sub-gate did not pass because this source checkpoint has no `.git` directory; branch and `HEAD` checks therefore cannot run. This is a repository-metadata blocker, not a passing release gate. The source archive must be overlaid/reconciled with the actual Git repository before a release check can be considered complete.

Node.js 24/26 CI and official repository publication remain external release checks.

## 3. Files changed or added

- `language/data/module_intents.json` — new bilingual module-intent catalogue.
- `language/data.js` — strict validator, loader, accessor, and version exposure.
- `language/data/typing_variants.id.json` — reviewed Indonesian spelling variants, version `1.3.0`.
- `language/data/typing_variants.en.json` — reviewed English spelling variants, version `1.3.0`.
- `reasoning/intent.js` — module-intent matching, conservative fuzzy matching, correction metadata, legacy cue ranking, and context resolution.
- `reasoning/semantic_tool_registry.js` — fuzzy semantic-topic resolution and correction metadata propagation.
- `core/pipeline.js` — language-aware intent detection and explicit ambiguity clarification.
- the curated NLP intent dataset under `bench/nlp/` — new curated NLP regression set.
- `tools/nlp-benchmark.js` — new benchmark runner.
- the NLP unit regression suite under `test/unit/` — new regression suite.
- `test/unit/language-data.test.js` — catalog and data-version validation coverage.
- `package.json` — `bench:nlp` script.
- `docs/language-data.md` and this report — contributor and scope documentation.

## 4. Validation contract and limitations

- Local deterministic processing only; no cloud NLP or LLM is required.
- Indonesian and English catalog phrases are supported; this is not a general-purpose translator.
- Fuzzy matching is intentionally narrow and does not attempt arbitrary spell correction.
- The confidence score is heuristic and not calibrated.
- The 21 module categories support topic identification; only four semantic-tool topics currently have dedicated natural-language slot extraction handlers.
- A detected module category does not guarantee that every free-form sentence in that category is a valid solver input.
- Unsupported and ambiguous inputs must remain explicit; no solver result is fabricated to satisfy a language guess.

## Release and validation status

The package metadata is synchronized to `7.4.0`. The local candidate has been validated on Node.js 22.16.0. Node.js 24.x and 26.x still require CI results from the synchronized repository. No official Git tag, GitHub release, or npm publication is claimed by this document.
