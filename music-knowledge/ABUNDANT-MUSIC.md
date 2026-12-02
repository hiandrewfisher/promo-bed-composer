# Abundant Music integration (v257)

Actual upstream MIT-licensed composer by Per Nyblom, vendored in vendor/abundant-music.min.js (upstream blob 08403743f46915568dd3473fd0718cd5f7af2b55). Worker writes complete multi-section scores: lead, bass, inner voices, percussion, chord timeline. Bridge fits phrases and composed cadence to duration and casts onto corpus instruments. Dark renderer uses same writer. No GM playback or external audio. Existing MusicVAE code retained, not active default. Corpus controls style and rendering; not genre-specific neural training. Downstream safety/quality checks remain. Structural adapter tests with actual engine: 27 passed, 0 failed (after correcting upstream legacy Map shadowing); not full browser or listening verification.

Repeat with `node music-knowledge/abundant-test.mjs`. Existing downstream craft processing can alter imported pitches. Percussion is mapped only onto available corpus kit hit groups. The supplied original chord timeline is not a spectral or listening-quality certification.

Additional direct PCM checks: seeds 200–202, 18-second dark cinematic scores, 12 kHz test renders. All three craft checks passed and PCM had zero nonfinite samples. RMS: -20.37, -20.51, -20.51 dBFS. Peak: -3.32, -6.65, -5.16 dBFS. These are numerical health checks only, not listening-quality or spectrogram matching results.
