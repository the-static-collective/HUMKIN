# HUMKIN DEEP LISTENER 001 — The whole journey

The problem: a thirty-second clip tells us almost nothing about a thirty-minute composition's development. This is a local listening instrument, not a provider substitute or a claim to human musical perception.

## Use it

1. Extract the ZIP. Have Python 3.10+, Node.js 20+, FFmpeg/FFprobe on PATH; install NumPy with SETUP-LISTEN.cmd (Windows) or `python3 -m pip install -r requirements.txt`. Setup may need internet; ordinary listening does not. Windows hardware has not been tested.
2. Double-click START-LISTEN.cmd, or drag a supported local audio file onto it. On Mac/Linux run `sh start-listen.sh "/path/to/your/audio.flac"`. If no filename, a desktop file chooser opens (Tkinter required).
3. Select one or more local recordings. For each one, a JSON receipt and a self-contained HTML report appear in your home folder's Static-Listening directory. If several recordings are selected, a local sequence index and total decoded duration are created; no audio files are copied or published.
4. The report shows acoustic energy, brightness, candidate changes and nonadjacent broad-texture echoes, plus tentative rhythmic periodicity where evidence exists. To play from a timestamp, choose the original local file in the report; the browser checks SHA-256 (up to 128 MiB). Bigger recordings can be navigated via timestamps in your normal player. Audio formats supported by the browser may differ from FFmpeg.
5. Human notes are separate from measurements. Export them as a JSON file; browser storage behavior may vary. Notes never overwrite evidence.
6. A deliberate focused re-listen packet can be made with `python listen.py "myfile.wav" --window 960000 975000` (times in ms; max 45 sec, source file max 128 MiB). This uses the original Autodisco audio-window and Look Twice contracts. It locally prepares two distinct listener questions for exactly the same verified window. It does not invoke a remote model, transmit audio, or claim anyone listened to it. Output retains window digest and bounds, no audio bytes. The API's later remote generation functions are not used.

## What's actually recovered

* **Toaster:** exact native inspectAudio, energy samples and section proposals, native Full Song Form, Listening Field and Listening Eye; each evaluated for the full local file. Its three-act frame is an editing guide, not proof of song meaning. Listening Eye is an interpretation/influence contract grounded in energy; not an actual semantic music model.
* **Autodisco:** native exact audio windows and independent first-listen packet preparation. Original model functions are retained in source but never invoked.
* **New independent numerical lens:** all decoded mono samples at 22,050Hz, non-overlapping 100ms frames; five-second RMS/peak, spectral centroid, coarse eight-band energy, spectral flux and rough pitch-class spectrum; candidate 30-second periodicity from onset correlation. Large files streamed, 24h decoded duration limit, no full-file audio in exported report. Late changes estimated from adjacent feature windows, returns from nonadjacent chapter descriptor distance. An approximate similarity is not a melodic identity.
* Exact source SHA-256 before and after analysis, two independently decoded duration observations, no invented coverage of unavailable originals. A full preview file still proves only the preview's coverage.
* HUMKIN's native feature desk, Phonography acoustic loci and Toaster's original lyric witness are source-pinned research candidates, not imported runtime modules. Next crosses: Fileport archive source binding, long-form arrangement / listening memory, actual audio-model comparisons, lyric alignment from authorized local materials and human calibration. Do not promote them by analogy alone.

Input is trusted, user-selected local audio only. FFmpeg must decode it; never pass remote URLs or untrusted manifests. The new numeric pass restricts protocols to local file/pipe. Native donor subprocesses are not a hardened sandbox. For sensitive recordings, use offline operation and keep reports private. No full-catalog download, no cloud upload, no audio reconstruction. Audio input is never modified. No inference about cultural origins, exact chords, instruments, lyrics, emotion or meter from broad acoustic signals alone.

## Verify

`python -m unittest -v test_listener` (32-minute generated diagnostic signal, not music). `node --test donors/autodisco/scripts/audio-window.test.mjs donors/autodisco/scripts/audio-look-twice.test.mjs`.
`PROOF_DIR=/tmp/listen-proof python -m unittest -v test_listener` creates a synthetic proof report for the browser check. `LISTEN_REPORT=/tmp/listen-proof/proof.html python browser_test.py` needs Playwright Chromium; optionally CHROMIUM_BIN. Actual donor bytes and source identities are in donors/pins.json.
