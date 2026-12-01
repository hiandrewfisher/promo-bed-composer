# Musical Knowledge Engine — v4

Canonical aggregate source: `vocabulary.json`. Derived files: `index.json` (searchable recording index) and `model.json` (eight statistical families). `compact.mjs` is the dependency-free browser/Node runtime; `priors.mjs` is retained for compatibility with the earlier index reader.

67 recordings, 165,948 mixture-derived harmonic observations, 10,713.41 seconds. No reference audio, source waveforms or note sequences are included. The 19 new inputs bring the corpus from 48 to 67, not 68.

## Incremental update

Run from this directory using Python with NumPy, SciPy and FFmpeg installed locally:

```sh
python learn.py vocabulary.json /path/to/new/audio/*
python condense.py
```

The analyzer deduplicates by truncated SHA-256 of file bytes, preserves earlier measurements, and updates the index. The condenser rebuilds all eight families from the entire vocabulary using seeded clustering. Different encodings of the same recording are not necessarily detected as duplicates.

## Runtime

```js
import {generate} from './compact.mjs';
const model = await fetch('./model.json').then(r => {if (!r.ok) throw Error(r.status); return r.json()});
const targets = generate(model, 123);
```

Outputs are probabilistic composition and production targets, not audio or a complete composer. Harmonic observations are from mixed recordings, not identified isolated instruments. Tempo and key estimates are ambiguous; groove distributions are not measured performer microtiming. The eight families are statistical groupings, not validated genres. The live application is unchanged.

## Verified v4

Index and model reproduced from the local full vocabulary; model reproduced byte-for-byte. 10,000 seeded runtime tests checked determinism and normalized nonnegative distributions; 9,842 distinct outputs. Some seeds can yield identical targets, especially in the singleton family. No claim of verified original music quality.
