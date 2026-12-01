# Musical Knowledge Engine — v6 / Promo Bed Composer v238

Canonical aggregate source: `vocabulary.json`. Derived files: `index.json` and `model.json`. Runtime: `compact.mjs` (native JavaScript, no external libraries). `priors.mjs` remains the legacy index reader.

67 recordings, 165,948 mixture-derived harmonic observations, eight statistical families. No reference audio, source waveforms or transcribed note sequences are stored in the repository.

## Shared behavior model

The eight families now contain a rank-four within-family covariance factor, shrunk toward the pooled within-family covariance, plus residual diagonal variance. The 21 jointly modeled descriptors include tempo, pulse strength, onset rate, RMS, dynamic range, crest, side energy, nine spectral bands, centroid, major-triad proportion, estimated root-change rate, within-beat flux contrast and sectional energy change. Each family also contains key-relative chroma, estimated root-motion weights, three eight-position spectral-flux profiles, and frequency-range harmonic observations. The generator chooses a family conditional on the existing composer's BPM and tonal mode; it samples the correlated factor once per composition candidate. These are statistical priors from mixed recordings, not verified genres, lead melodies, performance timings or isolated instrument models.

## Integrated composition and production

`index.html` v238 loads the fixed model asynchronously once for every generated arrangement and applies it inside the existing chord-progression search, melodic phrase judge and duration alternatives, role velocity shaping, percussion accents, whole-arrangement ranking, decoded-sample energy balance, and existing master EQ target. The existing genre constraints, voice alignment, sample selection, source audits, instrument and articulation banks, existing quality gates and user settings are retained. The mix refinement preserves the foreground role and makes only bounded gain changes if its regularized estimated spectral loss improves. The master target is blended conservatively (at most 2 dB change per target band). Solo preview uses the same composition knowledge but not full-mix balancing or mastering targets. Source-score arrangements now receive knowledge-guided performance and tonal processing; untouched uploaded audio and raw-recording-only output remain excluded. No extra rendering pass or new UI controls.

Knowledge processing is mandatory for all generated genres. Compare with the earlier commit for a baseline. Re-rendered older compositions may differ because the writing search has changed.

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

## v6 instrument color and fixed execution

All eight statistical families provide a register-relative tonal prior computed against pooled harmonic observations. This is a weak mixed-recording prior, not an isolated instrument target. A shared native high-shelf filter uses the actual decoded sample's high-frequency energy to limit correction, with four pressure-dependent gain points bounded to -1.8/+1.5 dB; it protects the attack and includes recorded transitions, releases and percussion. No new instrument source is created. Sample analysis is cached by decoded buffer in WeakMaps; persistent musician profiles, use/failure counters and learned novelty history are no longer read or updated for generation. Ratings remain export-only. Recent batch diversity choices and fixed quality evaluation remain. Existing four-family mastering calibration is bypassed when the eight-family target is available. Musical styles remain writing vocabulary rather than independent knowledge models.

Verification: 4,096 synthetic tonal-plan cases across all eight families and 2,000 mocked native-filter scheduling checks passed; 11 inline scripts parsed. These checks are not an audio listening test, browser rendering benchmark or proof of improved realism. GitHub Pages deployment is not independently verified.

## v7 / Composer v241: temporal corpus integration

The same model.json now contains 17 additional temporal descriptors aligned to the original eight families (67 recordings, 10,744 one-second windows, 2,710 four-second windows). Within-family temporal covariance is represented by four factors and residual variation, separately from the 21 acoustic descriptors. Temporal values were transferred at 1e-4 precision (scale at 1e-6); the 423 confidence-screened candidate triad pairs are preserved. The downloadable temporal analysis archive contains the original measurements and compilation script. Acoustic recurrence is not a recovered melody; candidate triads are not verified harmony transcriptions.

Original-composition whole-phrase writing uses family-conditioned density, hold, span and statement/variation/return targets. Harmony candidate scoring uses smoothed estimated chord transitions. Velocity and pressure shaping apply the interior source energy arc without copying source fades; the corpus score contributes 28% of candidate ranking when available, alongside existing symbolic safety and musicality scores. Mixing uses bounded objective-reducing gain search, master EQ gives more weight to corpus targets, and stereo width and bed leveling depend on the selected family. Actual PCM diagnostics are stored in master.corpusAudio (before final fade). No reference audio, ordered note sequence, ongoing training, or new UI is used.

Tests: 1,000 deterministic profile/phrase/performance/mix cases (948 decreased estimated mix loss, 52 unchanged); 64 whole-phrase arranger cases; 128 extracted mastering function tests with mocked Web Audio nodes across all eight families; 11 inline scripts parsed. This does not establish audible quality or live browser rendering. The previous composer remains the candidate/recorded-source infrastructure; no isolated instrument recovery or professional listening validation is claimed.

## v8 / Composer v242: fixed corpus director
All 67 existing aggregate records were reassigned to the same eight statistical families; family counts match the published model exactly. Additional fixed summaries cover grid-deviation quantiles, flatness, stereo correlation, spectral centroid spread, level quantiles and section changes. Original songs now select a family before tempo/mode, use a family-directed rhythm cell and generate new diatonic harmony proposals using smoothed root/triad transition statistics. Corpus weight in symbolic ranking is 58%, with existing radio/song gates mandatory. Final role accents and register-dependent recorded-sample EQ are corpus-directed. Bus compression, saturation, glue, stereo and room/delay returns use fixed reference-conditioned heuristics, not recovered studio settings. User mix overrides and source score handling are retained. No runtime fitting or training added. Verification: 1000 integrated fixed-director cases, 0 note velocity changes, 1000 mocked acoustic filter connections, 8 families exercised and 11 inline scripts parsed. No original audio was available for new source separation; instrument identities, isolated acoustic models and original effects chains remain unverified. Full browser rendering and audible quality remain unverified.

## v9 / Composer v243: corpus-directed lifecycle
Corpus selection occurs before genre variation and expression. Original compositions disable arbitrary pattern injection and derive initial density, motif articulation, expression, family-compatible tempo, phrase rhythm and note preference from the fixed blueprint. Existing genre eligibility, source-score preservation, explicit user overrides, recorded sample constraints and symbolic gates remain. The final symbolic corpus weight is 70% (not a measure of total artistic authority). The offline compiler retains 22 descriptor distributions, 15 shrinkage-weighted pairwise relationships per family and four register bands of harmonic IQR (8 partials each), aggregated from the same 67 recordings; no runtime training or per-song lookup. The fixed ensemble pass coordinates foreground, support and bass/drum accents, while casting and role strips use corpus-derived proxies. Decoded-sample harmonic color uses measured brightness and uncertainty; final EQ target influence increases, and bounded cut-only gain rides/side reduction are accepted only if measured PCM objective improves without increasing sampled peak. These are production heuristics, not recovered studio parameters. Verification against fetched final source: 256 whole-phrase/ensemble integration cases, 4825 generated lead notes, 16857 changed ensemble accents, 24/24 synthetic PCM correction cases accepted with objective improvement, 8 families and 11 parsed inline scripts. Earlier v9 tests additionally exercised 512 blueprint/phrase/casting/strip cases and 512 sample/master target cases. No fresh source separation, isolated instrument reconstruction, note-level transcription or real-browser listening validation was possible. The original 67 audio files were not available; this version uses their published aggregate observations. Runtime performance on full-length beds has not been benchmarked.

## v10 / Composer v244: standalone music
Narration is removed at both render and compose boundaries: zero voice length, no pitch, pauses, activity, tuning, source hash or register. The UI seed is independent of narration. Music starts at beat zero; optional narration placement is a separate mixer offset. Source music is reduced to aggregate tempo, mode and density hints (maximum 15% blend; no source melody or audio in new compositions). Voice-sensitive part gating, default speech EQ, voice-dependent gain weighting and automatic ending attenuation are disabled. Generated tracks use one constant music level and no speech-controlled presence EQ in the mixer. Imported direct recordings retain existing mixing controls. Foreground notes receive a separate symbolic coverage/pitch-change check and decoded-sample-energy mix protection. Voice upload is optional for generation. Verification: the actual composer and its loaded symbolic modules were executed in JavaScript for 24 seed/genre cases across eight genres; all 24 passed the foreground melody check and produced identical note and percussion event data when input voice features were changed. 23/24 passed existing radio and song gates; the remaining ambient candidate was rejected by an existing ensemble threshold. All 11 inline scripts parsed. No real browser sample rendering or listening verification performed. The 67 references remain represented by existing aggregate measurements; no fresh audio extraction.
