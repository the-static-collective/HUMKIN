# HUMKIN UNCEREMONIOUS 001 — review receipt

Base: PR #218, `design/humkin-radio-home-001` at `df60ec39e96219ac70982007fd5a5d34d8b6313a`. No worker, DNS, program, media, album-page, Android, or deployment edits.

## Listening
- Listen takes the existing home deck through Acer HLS (`/hls/live.m3u8`), cloud HOUSE HLS (`/autopilot/station-one/live.m3u8`), independent Long Wave (`/live.mp3`), then a personal music rotation. Road Shuffle explicitly bypasses the live transports.
- HLS cues tied to playback position are authoritative; the cloud wall-clock schedule is not passed off as currently heard audio. The backup and local states remain distinguishable in the small player. Retune explicitly returns to the first layer.
- Actual transport errors advance even when hidden. A 30-second progress watchdog samples the actual media clock; hidden tabs without affirmative stall evidence are not dropped merely because JS callbacks were throttled. Background execution is still browser/OS controlled. A blocked play gesture is retried on the selected source, not mistaken for a dead transmitter.
- Browser fallback uses the existing public RLS crate, approved R2 manifest, static overrides, artwork resolver, era mixing, featured/seasonal/Top 42 slots and local one-hour history. It is music-only personal rotation, not a reconstructed shared clock or full Classic FM editorial schedule/cart/program engine. Failed tracks are excluded until an explicit retry; after exhausting available tracks the catalog can reload.
- Removed duplicate dial tiles and kept Listen/Shuffle, albums and all existing directory destinations. Non-player exploration opens a separate tab so the original radio deck is not torn down by navigation; explicit album/alternate player links still leave the homepage, with clean music playback and original URLs. Closing the radio tab still stops it. This does not promise continuous playback across arbitrary same-tab navigation.

## Restored signal weather

Verified PR #56 head `8c16e1a6e46adb045f92d9dc16c77ad80c09d1e4`, path `apps/android/app/src/main/java/org/abundent/humkinradio/`. The same three Git blobs were read from `feat/android-028-living-virtual-tuner`, `feat/android-034-classic-radio-return`, and `fix/android-r2-native-playback-035`:
- `FractalSignalPattern.java`: `20e96c68d916db2cffc3fe3f8c0509d7d4f412a9`
- `WarmStaticBed.java`: `a5f97f7bffc0bcb51322d18659367d1b900eeddb`
- `RadioPlaybackService.java`: `a6406600c943b8c504826d47c003cc50e28ad22e`

Port retains unsigned 64-bit seed mixing, phi walk, smooth 48-iteration Mandelbrot escape, 92 BPM quantization, ~10–34 second spacing, 8–22% level dips for 280–640 ms, 20% attack/18% hold/62% recovery, independent 22.05 kHz stereo filtered noise, 37.8% texture reduced by factor .958, four-beat ±11.5% breathing and static-only narrowing. Seed is per page listening session, preserved across pause/retune. This is simulated analog reception, not RF telemetry.

The home Listen path is the web equivalent of native Same-Time listening, including its fallback sources; Road Shuffle and all independent album players are clean. Optional toggle is in the player options. On pause, buffering, source removal, disabling or stop, the noise source and scheduled dips are canceled and the base volume restored. Web Audio processes **only synthetic noise**, not remote music; this avoids CORS-related muting. Native media-element gain may be unsupported on iOS (no promise of music dips there); background Web Audio availability and acoustic equivalence need listening tests. The finite procedural noise buffer loops, unlike native continuously generated noise.

## Tests and rollout
Local: focused Node tests `node --test tests/humkin-unceremonious.test.mjs tests/fmstudio-live-dial.test.mjs` passed (11 tests); fixed-seed expected cue vectors independently computed from the Java algorithm, lifecycle, published/disabled sources, audible deck and background stall/fatal handoffs. Added test to existing validation workflow.
Local Chromium launch failed because its executable is missing; responsive layout, actual audio quality, background/lock-screen, and mobile Safari gesture behavior remain unverified. Full repository suite not run in this connector-fetched partial checkout; existing album routes were left intact. Prior PR #218 browser QA does not prove this revision.
Before merging: real Chrome, Android, and Safari listener tests; force each transport offline in turn (without modifying the live service); confirm pause, resume, volume and no static on albums/shuffle; listen through a real cloud track boundary and verify cue alignment; check 320–1440px, keyboard navigation and exploration tab behavior. Do not merge or deploy until owner review.
