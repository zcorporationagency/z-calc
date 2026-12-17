# Bilingual Language Routing — Z-CALC 6.2.0

Arsitektur router bahasa terpisah diperkenalkan pada V5.0 dan menjadi bagian dari rilis stabil Z-CALC 6.2.0. Implementasi menggunakan dua input router dan satu shared calculation engine.

## Commands

- `lang:id` — activate the Indonesian input router.
- `lang:en` — activate the English input router.
- `lang` — show the active router.
- `lang:info` — show routing and number-format configuration.
- `lang:reset` — reset the input router to Indonesian.
- `node index.js --lang=en "..."` — select English for one CLI session without changing the saved preference.

The selected `lang` value is stored in the local settings database. A missing or invalid saved value falls back to Indonesian.

## Architecture

```text
language/router.js
  ├── language/router.id.js
  └── language/router.en.js
          │
          ▼
   canonical command vocabulary
          │
          ▼
   core/router.js (domain module selection)
          │
          ▼
   core/pipeline.js + shared engines + verifier
```

`core/router.js` is not replaced: it remains the calculation-module router. The language routers only normalize input. Neither language router owns formulas or numerical operations.

## English input examples

```text
Calculate force mass=10 kg acceleration=2 m/s2
An object has a mass of 10 kg and accelerates at 2 m/s2. Calculate the force.
Calculate kinetic energy mass=2 kg speed=3 m/s
Find force for a 2 kg object accelerating at 3 meters per second squared
Calculate heat mass=2 kg specific heat=4.2 kJ/(kg*K) temperature change=10 K
Find the weight of a 10 pound object
Calculate Ohm's law voltage=12 V resistance=4 ohms
Calculate electrical power voltage=12 V current=2 A
Calculate resistor series 100 ohms and 220 ohms
Calculate RC time constant resistance=1000 ohms capacitance=100 uF
What is 2 plus 3?
What is the area of a circle with radius=7?
Find the mean of 1, 2, 3, 4
Calculate the square root of 81
Convert 5 kilometers to meters
Derivative of x^3
```

The EN router is a deterministic offline normalizer for supported phrasing. It also recognizes common English unit names and abbreviations, rejects unknown trailing units instead of silently dropping them, and supports resistor sums such as `1ohm+1ohm` and `1Ω+1Ω`. It currently includes coverage for arithmetic, statistics, geometry, algebra/calculus, physics, electronics, unit conversion, number words, and short word problems. It is not a general-purpose machine translator. Unknown or ambiguous inputs must not be silently guessed. AI Brain remains optional and cannot replace the local calculation engine.

## Language vs number format

`lang` selects the natural-language input router. `angka id|en` separately selects number formatting/input conventions. Changing one does not implicitly change the other.

## Dataset

English test cases are stored in `bench/dataset/english_natural_language.json` (149 cases in the current stable dataset). Every record declares `language: "en"`, so the benchmark explicitly selects the EN router for that record. Run:

```bash
npm run bench -- --file english_natural_language
npm run dataset:check
```
