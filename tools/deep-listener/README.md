# HUMKIN · Deep Listener + Single Seeker
Offline whole-recording measurements (Listener 001), recurrence hypotheses (002), and explicit preference profiles (Single Seeker 002). Recovered as a source-only workshop from the original releases. No audio assets, historical catalog, real title, real profile, private receipt, generated personal page or remote publishing configuration is included.

## First run
From this checkout, in this directory:
- Install Python 3.10+, NumPy (see `listener/requirements.txt`), Node.js 20+ and FFmpeg/FFprobe. Setup may require internet, but ordinary use does not.
- `node examples.cjs /your/local/path/demo.html` creates a fictional feature-vector demo. Open it in a browser. All five rows are fictional; none represent an actual audio recording or a published catalog match.
- `python seek.py "/your/local/recording.wav" --no-open` analyzes explicitly selected local recordings and makes an editable comparison report in your home directory under `Static-Listening/Single-Seeker`. Another local `--workspace` is optional. When no filenames are supplied, the local file chooser requires Tkinter.
- For the whole-recording report and its optional focused acoustic questions, see [listener/README.md](listener/README.md). The native Toaster and Autodisco code is retained; remote generation functions in the original donor are **not called** by the workshop. Use trusted local media only. Native FFmpeg subprocesses are not a hardened malicious-media sandbox.
- For nonadjacent recurrence candidates on a private local analysis receipt, see [recurrence/README.md](recurrence/README.md). Similar spectral or pitch distributions are **not** proof of a repeated melody or identified musical work.

## Compare ears
Each ear has six explicit 0–100 target percentiles and importance 0–5: typical active level, spectral centroid, spectral flux, dynamic arc, pitch-class concentration, and the first fifteen seconds relative to active median level. Percentiles are relative to the entire measured corpus, not all music. Changing the eligibility filter does not change calibration. Adding recordings can recalibrate it. Silence and inconsistent or noncontiguous coverage are refused; unknown weighted evidence holds a recording instead of guessing.

A fit is 100 minus weighted mean absolute distance from that ear's targets. Common ground is the weakest enabled fit, with mean as tie break. Other lenses include mean, individual ears, and a bounded Pareto frontier. These are transparent arithmetic on acoustic observations, **not** popularity, enjoyment, mood, genre, lyric, melody, chord, cultural origin or quality predictions.

Add examples to an ear, edit sliders, or explicitly request suggested agreement weights. With two or more examples, the mean selected percentiles set targets, and the optional agreement weighting is `round(1 + 4*(1 - spread/100)^2)`; unknown shared features receive zero weight. A small spread is merely a possible shared trait, not evidence of causation. Human choices and next unchosen candidates remain separate.

## Native iTwonCarp handoff
The runtime can accept a local owner-catalog metadata snapshot, supplied by the user. No catalog network query, audio fetch, catalog update, release or broadcast occurs. Admission checks exact digest, bytes, duration, enabled/published marker, an identity-shaped path and the R2 key when applicable; this matches local metadata, not an independent rights/availability proof. Select exact matching recordings to export a reference-only native Week Composer fixed score. It uses the existing HUMKIN `fm/iphone/week-core.js` module. The receiving composer must still verify the references against its own catalog. No private-only selections are exported as public recordings.

To rebuild from your local receipt directory:
```sh
node compile.cjs /local/receipts /local/catalog.json [/local/owner-catalog.json]
node render.cjs /local/catalog.json /local/Single-Seeker.html [/local/profile-seeds.json]
```
Square brackets denote an optional argument; do not type the brackets. Profile seeds are **explicit opt-in**, never read automatically from the repository. They use `humkin.taste-profiles/v1`, a nonempty `profiles` array, and optional `picks` by exact recording SHA-256. The renderer validates the profiles and resolves chosen titles from the supplied local catalog. Generated HTML embeds its catalog and chosen examples: treat it as private and never commit it. Ordinary output is outside this checkout. Back up the local catalog and profile JSON yourself.

## Verify locally
```sh
node --test tests.cjs
node --test listener/donors/autodisco/scripts/audio-window.test.mjs listener/donors/autodisco/scripts/audio-look-twice.test.mjs
(cd recurrence && python -m unittest -v test_recurrence)
(cd listener && python -m unittest -v test_listener)
```
The original Listener test creates a temporary 32-minute diagnostic test signal (not music), verifies decoded EOF, two late boundaries, nonadjacent returns, native evidence, window packet, refusal, report and source immutability. The recurrence fixtures and Seeker fixtures are fictional numeric vectors. Seeker's tests include the actual application module in a DOM adapter, independent arithmetic check, exact matching, native composition flattening, explicit example selection, and HTML serialization protection. No audio is bundled. Optional Listener Chromium check is documented in its README; a binary is needed.

## Provenance and limits
See `SOURCE-PROVENANCE.json`. All ten inherited native donor files were matched by Git blob and independently by SHA-256 against the original archive and GitHub-pinned coordinates. The original Listener and Recurrence files match their earlier source releases exactly. No duplicate native Week Composer module is added; the archived modules exactly matched the existing HUMKIN main module blobs at reconciliation.
The workshop code was adapted only to isolate the owner data, use explicit profile seeds, relocate default outputs outside the checkout, make chosen-example UI generic, and replace the private-pilot tests with new fictional controls. The original private workshop remains unchanged. Third-party tools (Python, NumPy, Node, FFmpeg, optionally Chromium/Playwright) are dependencies installed independently; their binaries and code are not vendored. The source donors are existing public repositories of the same project owner. A conventional root LICENSE, LICENSE.md, LICENSE.txt or COPYING was not found at the consulted revisions; this recovery carries no new licensing or redistribution claim, and does not change the original rights.

Reconciliation replay: 33 local tests passed (9 Seeker, 9 Autodisco, 7 Recurrence, 8 Listener). Real-browser replay in this environment was blocked before navigation because Chromium's executable was absent. Windows/device acceptance and new GitHub CI are not claimed. No machine scores establish what an actual listener enjoys.
