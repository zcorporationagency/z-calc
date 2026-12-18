# Z-CALC 7.1 Development — Scientific Engine and NLP Scope

**Status:** development worktree only; not a stable release.
**Branch:** `v7.1-dev`
**Baseline:** Z-CALC 7.0.0

This document describes the current Phase 2 and Phase 3 implementation. It is intentionally explicit about the supported model and its limits.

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

### Current limitations

- This is not unrestricted conversational understanding. It is a deliberately bounded set of domain templates and extraction rules.
- Requests outside the supported topic families continue through the existing language router and calculation modules.
- Complex multi-step physics/electronics word problems, arbitrary equation inference, and broad free-form ambiguity resolution remain future work.
- The NLP path runs locally and does not require an AI provider or network access.

## Development and release status

These additions are present only in the local `v7.1-dev` worktree described by the implementation status document. The package patch metadata target is `7.0.1`; this does not imply a 7.1 release, Git commit, NPM publication, or GitHub push.
