# NLP Language Data — Contributor Guide

This guide describes the reviewed bilingual JSON data layer in the Z-CALC 7.4.0 development checkpoint. JSON is declarative configuration only. JavaScript remains responsible for tokenization, normalization, matching, extraction, slot validation, routing, clarification, and solver execution.

## Files and responsibilities

| File | Responsibility | Current scope |
|---|---|---|
| `language/data/typing_variants.id.json` | Safe token-level spelling and shorthand normalization | Indonesian tokens |
| `language/data/typing_variants.en.json` | Safe token-level spelling and common typo normalization | English tokens |
| `language/data/synonyms.id.json` | Alternate phrases associated with canonical topics | Four supported NLP topics |
| `language/data/synonyms.en.json` | English alternate phrases associated with canonical topics | The same four topics |
| `language/data/intent_patterns.json` | Canonical topic, domain, and Indonesian/English phrase patterns | Projectile motion, kinetic energy, KCL, and KVL |
| `language/data/domain_schemas.json` | Required/optional slots, expected dimensions, and local clarification text | The four semantic-tool topics |
| `language/data/module_intents.json` | Reviewed bilingual intent phrases and local module references | 21 module categories; classification metadata, not 21 new slot handlers |

## Current dataset versions and Phase 4 expansion

The current working tree has these dataset versions:

| File | Data version | Change in Phase 4 |
|---|---:|---|
| `typing_variants.id.json` | `1.3.0` | Additional reviewed Indonesian spelling variants for mathematics and science vocabulary. |
| `typing_variants.en.json` | `1.3.0` | Additional reviewed English spelling variants for mathematics and science vocabulary. |
| `synonyms.id.json` | `1.2.0` | Four additional phrases for each of the four already-supported topics. |
| `synonyms.en.json` | `1.2.0` | Four additional phrases for each of the four already-supported topics. |
| `intent_patterns.json` | `1.1.0` | Unchanged; no new intent definition was added. |
| `domain_schemas.json` | `1.1.0` | The four semantic-tool schemas remain unchanged. |
| `module_intents.json` | `1.0.0` | New catalogue of 21 bilingual module-intent categories with strict local module-reference validation. |

The semantic-tool registry remains intentionally limited to four topics with existing JavaScript handlers and domain schemas: projectile motion, kinetic energy, KCL, and KVL. Phase 4 separately adds `module_intents.json` with 21 reviewed module categories for bilingual topic classification. That catalogue does not create slot extractors or semantic handlers for every module, and category detection alone does not guarantee that arbitrary prose is executable. Tests check every semantic synonym against the runtime topic matcher and require exactly one matching canonical topic; Phase 4's separate NLP benchmark checks the module-intent taxonomy.

The loader is `language/data.js`. It loads and validates the files at startup, checks references between synonym groups, intent definitions, and domain schemas, then freezes the resulting data. `reasoning/semantic_tool_registry.js` binds each canonical topic to an explicitly registered JavaScript handler. It has no runtime dependency beyond Node.js built-ins.

## Safe typing variants

Example:

```json
{
  "version": "1.3.0",
  "language": "id",
  "variants": {
    "brp": "berapa",
    "klo": "kalau",
    "dgn": "dengan"
  }
}
```

Each key and value must be a single lowercase token. A source token cannot map to itself or to another source token; chained normalization is rejected. Normalization respects Unicode token boundaries and does not replace substrings inside longer words. Do not add entries that can change numeric values, operators, variables, units, negation, or exception meaning. In particular, preserve words such as `tidak`, `bukan`, `tanpa`, and `kecuali`.

## Synonyms and intent patterns

A synonym group key must match an intent key in `intent_patterns.json`. Intent phrases and reviewed synonyms are stored separately by language (`id` and `en`). Phrases are matched by JavaScript code with escaped, whitespace-tolerant patterns. Do not put regular expressions or executable code in JSON.

Example shape:

```json
{
  "version": "1.1.0",
  "intents": {
    "projectileMotion": {
      "domain": "physics",
      "topic": "projectileMotion",
      "intent": "physics",
      "tool": "physics.projectileMotion",
      "label": "Gerak proyektil",
      "description": "Calculate ideal projectile motion from explicit launch speed and angle.",
      "phrases": {
        "id": ["gerak proyektil"],
        "en": ["projectile motion", "projectile"]
      }
    }
  }
}
```

Use a stable canonical topic key. The topic must equal its intent key so schema references remain explicit. The `tool` identifier must be exactly `domain.topic`; `label` is a short user-facing Indonesian name and `description` briefly describes the route. Add a synonym only when it preserves the same meaning; ambiguous words should not be added as unconditional aliases.

## Domain schemas and slots

Example shape:

```json
{
  "version": "1.1.0",
  "domains": {
    "physics": {
      "projectileMotion": {
        "requiredSlots": ["initialSpeed", "angle"],
        "optionalSlots": ["gravity"],
        "slotDimensions": {
          "initialSpeed": "speed",
          "angle": "angle",
          "gravity": "acceleration"
        },
        "clarifications": {
          "initialSpeed": "Berapa kecepatan awalnya beserta satuannya?",
          "angle": "Berapa sudut peluncurannya?",
          "gravity": "Gravitasi opsional; solver memakai default yang didokumentasikan bila tidak diberikan."
        }
      }
    }
  }
}
```

Every slot must have an allowed physical dimension. Every required slot must have a clarification message. A domain/topic schema must reference an existing intent with the same domain and topic. The schema is metadata; JavaScript still checks the extracted values and invokes the solver. When a unit is explicitly present, its recognized dimension must match the slot schema; an incompatible unit is sent back for clarification. Unitless legacy inputs remain supported where existing solvers already accept them. The semantic tool registry refuses duplicate handlers, checks that every declared intent has a JavaScript handler, and will not execute unless one unique intent has been resolved.

Allowed domains and dimensions are deliberately allowlisted in `language/data.js`. To introduce a new domain or dimension, update the JavaScript validator, quantity/unit model, solver, and tests together. Do not expand the allowlist merely to make an unimplemented schema pass.

## Phase 4 module intent, fuzzy matching, and ambiguity

`module_intents.json` is a separate bilingual catalogue for 21 module categories. Every catalogue entry has an Indonesian and English phrase list, a label, and a local module reference. It is validated independently from `intent_patterns.json`: the latter still describes only the four semantic tools that have slot schemas and JavaScript handlers. A module-category match is classification metadata; it does not create a new free-form solver or imply that the original sentence is executable.

`reasoning/intent.js` exposes `detect(input, options)` and `normalizeForDetectionDetails(input, language)`. The latter returns a normalized detection copy plus `{ from, to }` spelling corrections. `detect()` includes correction metadata in its result and candidates. The caller's original string is not modified. Curated dictionary substitutions are token-bounded; fuzzy phrase matching permits at most one one-edit token (including an adjacent transposition) in a phrase, and only for words at least six characters long.

A result's `confidenceType` is `heuristic-not-calibrated`: its numeric score ranks candidates but is not a probability. An explicit conflict between reviewed catalogue categories returns `intent: "ambiguous"` and `needsClarification: true`. `contextIntent` may choose only one of the candidates already present; it must not invent missing quantities or a topic that was not detected. Broad legacy keywords remain a fallback and are ranked by specificity so a weak parameter word such as `area` does not override an explicit physics cue.

The NLP benchmark lives in `bench/nlp/nlp_intent_phase4.json` and runs with `npm run bench:nlp`. It is intentionally outside `bench/dataset/`, whose files are consumed by the mathematical calculation benchmark.

## Validation and tests

After changing these files, run:

```bash
node test/run.js unit
npm test
npm run dataset:check
npm run bench:quick
npm run bench:cross
npm run check:syntax
```

The unit tests include malformed roots, unknown properties, invalid tokens, duplicate phrases, regular-expression-like values, unsupported dimensions, module-reference existence, immutability, and token-boundary behavior. Phase 4 also includes a separate 42-case bilingual intent benchmark, explicit ambiguity tests, out-of-scope rejection, and reviewed typo recovery (`npm run bench:nlp`). Add a regression test for every new alias or topic so a data edit cannot silently alter an unrelated route.

The existing data includes conservative Indonesian chat shorthand/typo normalization (`itungin`, `tambahin`, `kaliin`, etc.) and English typo handling (`plz`, `calcluate`, etc.). Phase 4 adds reviewed single-token spelling corrections, a bilingual 21-category module-intent catalogue, and narrowly bounded one-edit fuzzy phrase matching. Corrections are returned as metadata; normalization is applied to a detection copy, not silently written into solver input. Scores are heuristic rankings, not calibrated probabilities. Regression tests explicitly preserve number/operator text and negation words such as `tidak`, `bukan`, `tanpa`, `kecuali`, `not`, `without`, and `except`.

Keep changes small and benchmarked. Do not add a large vocabulary dump, automatic self-learning, or a new NLP runtime dependency as part of this data layer. Broader natural-language rules remain in JavaScript until each migration has a clear schema and regression coverage. The 21-category catalogue supports topic classification only; the four dedicated slot-based semantic handlers remain the executable semantic-tool scope.
