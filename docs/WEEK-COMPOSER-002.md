# WEEK COMPOSER 002 — compositions as notes

Owner approved 2026-12-29. Stacked on 001 commit 2ae35945c8464787a71cb639ec5685043fc90ba2, PR #222. Uses existing iTwonCarp week core and receiver. Build a flat score, open Movements, create subgroups, insert current score as independent snapshot, reorder/remove, save selected groups to a reusable shelf, import/export any selected group, explicitly flatten to the existing playback score. Editing does not change live audio. Local save and PWA shell only, no cloud changes.

Movement JSON example: {"schema":"humkin.movement/v1","root":{"kind":"group","title":"Morning","children":[{"kind":"recording","ref":{"id":"mutant-pop-01","ms":165000,"sha256":null}}]}}.

Bounds: eight levels, 24,000 nodes, 20,000 positions, 168h plus 4h atomic allowance. No calendar/DST scheduling, crossfade, season-scale playback or publication. Reuse by value, not shared mutation. Imported references rechecked by 001 against loaded public catalog before playback.

Evidence sidecar example (fictional annotations, not facts about track):
{"schema":"humkin.composition-evidence/v1","records":[{"ref":{"id":"mutant-pop-01","ms":165000,"sha256":null},"source":"manual example","bpm":90,"key":"G major","created":"2026-12-29","motifs":["apricot"],"parents":["example-parent"]}]}.

Evidence is session-only, not exported or published. Source labels are claims; match ID, duration, hash if available. Missing/stale evidence excluded. Filter motif/parent/date substring, exact key, BPM range; compile with current flat settings. No automated Suno-to-crate crosswalk or private data imported. No therapeutic classification.

Proof: eight exact movement-factory assertions against a narrow v1 contract fixture and three source anchors passed. Node tests using actual v1 module added, not executed here. Run node --test tests/week-composer.test.cjs tests/movement-composer.test.cjs. Browser/PWA/mobile/audio acceptance pending. No merge/deploy.
