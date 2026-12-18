# Z-CALC 7.1.0 — Scientific Engine and Natural Language Intelligence

**Status:** included in the 7.1.0 stable source package.
**Runtime:** Node.js `>=22`; local-first and dependency-free.

This document describes the scientific/NLP capabilities, bilingual data layer, anti-misrouting safeguards, and semantic routing included in Z-CALC 7.1.0. It is intentionally explicit about the supported model and its limits.

## Scientific Engine additions

### Projectile motion

Input form:

```text
fisika gerak proyektil kecepatan awal=20 m/s sudut=30 derajat
```

The solver calculates:

- Horizontal range: `R = v₀² sin(2θ) / g`.
- Flight time: `T = 2v₀ sin(θ) / g`.
- Maximum height: `Hmax = v₀² sin²(θ) / (2g)`.

Gravity defaults to `9.80665 m/s²` when omitted. An explicit gravity value can be supplied, for example `gravitasi=10 m/s2`. The model assumes no air resistance and that launch and landing heights are equal. The accepted launch angle is 0–90 degrees; radian inputs are converted to degrees by the unit reader before solving. The primary scalar result is horizontal range; all three values are listed in `resultLines`.

### Kirchhoff checks

KCL input form:

```text
elektronika KCL arus masuk=2 A arus keluar=2 A
```

KVL input form:

```text
elektronika KVL tegangan sumber=12 V total jatuh tegangan=12 V
```

Each mode compares two supplied magnitudes. It reports the absolute residual and `BALANCED` / `NOT BALANCED` status. A nonzero residual means the supplied totals do not satisfy that check within the solver tolerance.

These checks do **not** discover individual branch currents, solve arbitrary resistor networks, or replace circuit analysis by nodal/mesh methods.

### Series RLC impedance

The existing series RLC calculation now reports:

- `Z = R + j(XL − XC)`.
- `|Z| = √(R² + (XL − XC)²)`.
- `φ = atan2(XL − XC, R)` in degrees.

The magnitude remains the primary scalar result; the complex value and phase are supplementary result lines. The current model is ideal and does not include parasitic effects, component tolerances, temperature dependency, or transient response.

## Natural Language Intelligence 2.0 foundation

The NLP path is deterministic and local-first. It currently handles these topic families in Indonesian and English:

| Topic | Required information | Example |
|---|---|---|
| Projectile motion | Initial speed and launch angle | `A ball is projected at 20 m/s at an angle of 30 degrees. Calculate projectile motion.` |
| Kinetic energy | Mass and speed | `An object has a mass of 5 kg and moves at 20 m/s. Calculate kinetic energy.` |
| KCL | Aggregate incoming and outgoing current | `At a node, 2 A of current enters and 1.5 A leaves. Check KCL.` |
| KVL | Source voltage and total voltage drops | `For one loop, source voltage is 12 V and total voltage drops is 12 V. Check KVL.` |

Supported inputs may use explicit labels or selected narrative patterns. A launch verb, angle, and an explicit supported speed unit (for example `1,000 feet per second`) are sufficient to recognize a projectile narrative even when the word `speed` is omitted. The parser extracts only stated values. It does not fill missing physical variables from context or fabricate values. English and Indonesian numeric separators are normalized independently of the display-number preference.

### Clarification and validation behavior

- If a required variable is absent, the pipeline requests that variable.
- If one variable is provided with conflicting values, the pipeline reports the conflicting values and asks the user to clarify.
- An unsupported unit token recognized immediately after a supported variable value is rejected rather than ignored.
- Existing quantity/unit definitions perform unit conversion and dimensional validation downstream.
- Formula selection uses an explicit topic catalog and provides a reason for the selection.
- The current confidence value is a heuristic parser indicator, not a calibrated probability of correctness.

### Declarative bilingual JSON data layer

The 7.1.0 source package includes a strict local data layer under `language/data/`, loaded by `language/data.js`:

- `typing_variants.id.json` contains token-aware Indonesian spelling/shorthand normalization.
- `typing_variants.en.json` contains conservative English typo normalization.
- `synonyms.id.json` and `synonyms.en.json` map reviewed phrases in both languages to canonical topics.
- `intent_patterns.json` stores canonical topic metadata and Indonesian/English phrase patterns.
- `domain_schemas.json` declares required/optional slots, expected dimensions, and local clarification prompts.

The first data-driven topics are projectile motion, kinetic energy, KCL, and KVL. JavaScript performs normalization, phrase matching, quantity extraction, schema validation, clarification, routing, and calculation. The loader rejects unknown fields, malformed or duplicate phrases, invalid slot dimensions, and broken cross-file references. Data is frozen after loading.

This remains a bounded NLP data catalog, not a complete natural-language model: broader routing rules and other domain patterns remain in JavaScript until they can be moved with explicit schemas and regression tests. Contributor guidance and examples are in [`language-data.md`](language-data.md).

### Semantic tool adapter and local intent clarification

The continuation adds `reasoning/semantic_tool_registry.js`. The four supported topic handlers are registered by stable identifiers (`physics.projectileMotion`, `physics.kineticEnergy`, `electronics.kcl`, and `electronics.kvl`). The registry binds the JSON metadata and slot schema to explicit JavaScript functions, rejects duplicate registrations, and checks that every declared intent has a handler. The registry will execute only after resolving exactly one intent.

`intent.matchTopics()` now returns all supported topic matches. When one input contains more than one supported topic family, the pipeline stops before calculation and asks which calculation should be handled first. It does not select the first match by array order. `intent.detect()` exposes the same condition as `ambiguous` for diagnostics.

For a recognized tool, `domain_schemas.json` slot dimensions are checked against explicit recognized units before the normalized input reaches the solver. For example, a speed slot containing a degree or mass unit is rejected with a local clarification. Unknown unit suffixes remain errors. Unitless legacy inputs are retained where existing solvers already accept them; the schema does not invent a missing unit or conversion.

Regression coverage includes competing projectile/kinetic-energy intents, wrong-dimension speed values, duplicate tool registration, unresolved execution attempts, and the original anti-misrouting cases.

### Current limitations

- This is not unrestricted conversational understanding. It is a deliberately bounded set of domain templates and extraction rules.
- Requests outside the supported topic families continue through the existing language router and calculation modules.
- Competing explicit intents are clarified only for the four registered NLP topic families; ambiguity across the wider catalog of modules is still future work. Complex multi-step physics/electronics word problems and arbitrary equation inference also remain future work.
- The NLP path runs locally and does not require an AI provider or network access.

## Release and deployment status

These capabilities and the `7.1.0` package metadata are included in this source package. This local preparation does not itself create a Git commit or tag, publish the package to NPM, push to GitHub, or deploy a hosted service. Terminal behavior still requires direct verification on the target Termux and desktop environments.
