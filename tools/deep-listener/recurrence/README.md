# HUMKIN Deep Listener 002 — Recurrence Atlas
Run after using Deep Listener 001 to analyze a local recording.

`python recurrence.py path/to/recording-report.json -o recording-recurrence.json`

Requires Python and NumPy (already used by Deep Listener 001). No original audio needed for this second pass; only the local private analysis receipt. The original source digest and the receipt digest are retained. Exact all-pairs comparison of complete five-second windows at 40, 75 and 120 seconds, 1500-window (125-minute) cap. Longer pieces need tiled comparisons. Both broad acoustic and pitch-profile rankings must be in the closest 1% at a given scale; observed temporal order must beat 100 shuffled-window controls by at least 10% in each lens. These are heuristic discriminators, not probabilities of a match. Independent musical structures remain candidates until a listener confirms them. Overlapping scales and windows are not independent. Do not mistake a similar texture, pitch distribution or order for an identified melody.

`python -m unittest -v test_recurrence` checks exact repeated feature sequence, constant false positive, scrambled control, nonoverlap, determinism, gaps, and status boundaries. All fixtures are synthetic feature vectors, not music.

The field receipt and human confirmation are private companion records, not included in this clean source kit. No network, model calls, audio uploads or publication.
