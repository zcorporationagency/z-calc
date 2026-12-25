# NLP Benchmark Data Policy

Z-CALC keeps NLP development prompts separate from the held-out benchmark:

- `dev/nlp_intent_dev.json` is the development set. Use it while editing intent phrases, synonyms, and routing behavior.
- `test/nlp_intent_test.json` is the held-out test set. Do not use its prompts to author or tune phrase catalogues. It is the default for `npm run bench:nlp`.

Commands:

```bash
npm run bench:nlp:dev
npm run bench:nlp:test
npm run bench:nlp
```

Both datasets track intent classification, ambiguity detection, unknown rejection, and typo recovery. The held-out file contains distinct complete prompts and contexts, not copies of the development prompts. This is a lexical holdout, not a claim of broad real-world generalization; future releases should add independently collected paraphrases and user-consented failure examples.

The confidence value printed by the benchmark is heuristic and is not a calibrated probability.
