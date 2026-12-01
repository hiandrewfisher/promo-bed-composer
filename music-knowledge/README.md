# Musical Knowledge Engine — v5 / Promo Bed Composer v237

Canonical aggregate source: `vocabulary.json`. Derived files: `index.json` and `model.json`. Runtime: `compact.mjs` (native JavaScript, no external libraries). `priors.mjs` remains the legacy index reader.

67 recordings, 165,948 mixture-derived harmonic observations, eight statistical families. No reference audio, source waveforms or transcribed note sequences are stored in the repository.

## Shared behavior model

The eight families now contain a rank-four within-family covariance factor, shrunk toward the pooled within-family covariance, plus residual diagonal variance. The 21 jointly modeled descriptors include tempo, pulse strength, onset rate, RMS, dynamic range, crest, side energy, nine spectral bands, centroid, major-triad proportion, estimated root-change rate, within-beat flux contrast and sectional energy change. Each family also contains key-relative chroma, estimated root-motion weights, three eight-position spectral-flux profiles, and frequency-range harmonic observations. The generator chooses a family conditional on the existing composer's BPM and tonal mode; it samples the correlated factor once per composition candidate. These are statistical priors from mixed recordings, not verified genres, lead melodies, performance timings or isolated instrument models.

## Integrated composition and production

`index.html` v237 loads the model asynchronously once for original compositions and applies it inside the existing chord-progression search, melodic phrase judge and duration alternatives, role velocity shaping, percussion accents, whole-arrangement ranking, decoded-sample energy balance, and existing master EQ target. The existing genre constraints, voice alignment, sample selection, source audits, instrument and articulation banks, existing quality gates and user settings are retained. The mix refinement preserves the foreground role and makes only bounded gain changes if its regularized estimated spectral loss improves. The master target is blended conservatively (at most 2 dB change per target band). Solo preview uses the same composition knowledge but not full-mix balancing or mastering targets. Uploaded recordings and source-score arrangements are excluded. No extra rendering pass or new UI controls.

Use the normal app for v237; append `?knowledge=off` for a baseline comparison. Hold seed, voice, genre and settings fixed. Re-rendered older compositions may differ because the writing search has changed.

## Incremental update

From this directory, with local Python/NumPy/SciPy/FFmpeg and Node.js installed:

```sh
python learn.py vocabulary.json /path/to/new/audio/*
python condense.py
```

The analyzer deduplicates file bytes by truncated SHA-256 and updates the index. The condenser rebuilds all families from the canonical vocabulary, then calls the same JS behavior-fit function used by the runtime module. Different encodings of the same recording are not necessarily deduplicated.

```js
import {load, generate} from './compact.mjs';
const targets = generate(await load(), 123, {bpm: 110, minor: false});
```

## Verification (v5)

- Published model behavior reproduced exactly by the fetched JS fitter against the full published vocabulary.
- 10,000 deterministic, distinct seeded parameter configurations, with finite normalized distributions.
- 1,000 synthetic phrase and part-refinement cases: all tested duration bounds and energy-preservation checks passed; all 1,000 phrase variants changed; 996/1,000 synthetic balance cases reduced the regularized estimated spectral loss, four unchanged, zero increased.
- All 11 inline classic scripts parsed after integration; integration hooks checked in published HTML.
- Runtime model 16,996 bytes; JS 9,693 bytes before minification. No external runtime dependencies introduced.

These are algorithmic and integration checks, not a listening test or evidence of improved human-rated musical quality. Full browser rendering and the GitHub Pages deployment have not been independently verified. The original acoustic recordings have not been reanalyzed for note-level or instrument-specific grammar in v5.
